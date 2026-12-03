# Continue with Google: one-time setup

The console steps that have to happen before the Android button can work.
No secret values appear here, only names and where they go. Until step 4 is
done the button stays hidden (`GOOGLE_WEB_CLIENT_ID` is blank).

| Thing | Value |
|---|---|
| Android package | `com.chorestar.family` |
| Supabase project | `kyzgmhcismrnjlnddyyl` |
| Supabase callback URL | `https://kyzgmhcismrnjlnddyyl.supabase.co/auth/v1/callback` |
| Debug key SHA-1 (this Mac's `~/.android/debug.keystore`) | `AF:26:FC:CA:5B:87:8C:7E:39:75:2C:CC:53:33:CD:E3:B2:F9:5F:43` |
| Play app signing key SHA-1 (read from Play's signed APK of build 12; its SHA-256 `EF:A0:9B:A6:…:00:C4` matches Play) | `E7:6C:04:DF:7A:65:D8:44:EB:A5:0B:75:09:D0:01:2C:8A:49:F2:12` |
| Upload key SHA-1 (CN=ChoreStar, from a local release build) | `65:29:98:BF:D0:59:E0:50:D4:A8:90:D3:C0:6F:87:01:95:C2:32:80` |

Use the Google Cloud project that already backs Firebase (FCM):
**`chorestar-app`** (project number 788183806625). Firebase has made no OAuth
clients for it (Firebase Auth isn't used), so steps 2 and 3 create them by
hand. The debug SHA-1 is already on the Firebase Android app
`1:788183806625:android:04e1ee40687e23218076e0`, which doesn't by itself
make a Google sign-in client.

## 1. OAuth consent screen

Google Cloud console → **APIs & Services → OAuth consent screen** (Google Auth
Platform → Branding).

- App name `ChoreStar`, support email `hi@chorestar.app`, logo optional
- Authorized domains: `chorestar.app` and `kyzgmhcismrnjlnddyyl.supabase.co` (plain `supabase.co` is refused: it is a public suffix, so the project subdomain is the "top private domain")
- Home page: `https://chorestar.app`
- Privacy policy `https://chorestar.app/privacy`, terms `https://chorestar.app/terms`
- Scopes: only the defaults (`openid`, `email`, `profile`). These need no Google review.
- Audience: **External**, then **Publish app** (in "Testing" only listed test users can sign in)

## 2. Web client (Supabase + the token's audience)

**Credentials → Create credentials → OAuth client ID → Web application**

- Name: `ChoreStar Web (Supabase)`
- Authorized JavaScript origins: `https://chorestar.app`
- Authorized redirect URIs: `https://kyzgmhcismrnjlnddyyl.supabase.co/auth/v1/callback`

Copy the **Client ID** (`….apps.googleusercontent.com`, public) and the
**Client secret** (secret: it goes only into Supabase, never into git).

## 3. Android clients (one per signing key)

Google only answers an app whose package and signing key it knows. Create
**OAuth client ID → Android** three times, package `com.chorestar.family`, with
these SHA-1s:

1. **Play app signing key**: Play Console → ChoreStar → Test and release →
   **App integrity** → App signing → "App signing key certificate" SHA-1.
   This is the one every Play install (testers and production) is signed with.
2. **Upload key**: same page, "Upload key certificate" SHA-1 (sideloaded release builds).
3. **Debug key**: the SHA-1 in the table above (builds from Android Studio / gradle).

Android clients have no secret and nothing to copy; they just need to exist.

## 4. Turn Google on in Supabase

Supabase dashboard → Authentication → **Sign In / Providers → Google** → enable.

- **Client ID**: the Web client ID from step 2
- **Client secret**: the Web client secret from step 2
- **Skip nonce check**: leave **off** (the app sends a nonce)

Save. Check: `curl -s -o /dev/null -w '%{http_code}' 'https://kyzgmhcismrnjlnddyyl.supabase.co/auth/v1/authorize?provider=google'`
answers `302` (it is `400 provider is not enabled` before this step).

## 5. Put the Web client ID in the app

`ChoreStar-Android-Native/app/build.gradle.kts`:
`val GOOGLE_WEB_CLIENT_ID = "<web client id>.apps.googleusercontent.com"`.
It is public (it ships inside every app), so it is committed. A
`GOOGLE_WEB_CLIENT_ID=` line in `supabase.properties` overrides it locally.

## iOS

- **iOS OAuth client** (Credentials → Create → iOS): bundle ID
  `com.chorestar.ChoreStar`, team `5ANRA6JZC2`. Client ID
  `788183806625-0nnoccnmbeq1cj83mt6f1a400dgg1o47.apps.googleusercontent.com`
  is in `Info.plist` as `GOOGLE_IOS_CLIENT_ID`, with its reversed form
  `com.googleusercontent.apps.788183806625-0nnoccnmbeq1cj83mt6f1a400dgg1o47`
  registered as a URL scheme (Google returns there).
- **Supabase Google → Client IDs** lists both, Web first:
  `<web client id>,<ios client id>`. iOS tokens are issued to the iOS client
  and are refused unless it is listed.
- No Google SDK: `ChoreStar/Logic/GoogleSignIn.swift` runs the OAuth code
  flow in an ASWebAuthenticationSession with PKCE and a hashed nonce, then
  `SupabaseManager.signInWithGoogle` does what Sign in with Apple does.

## How the sign-in works

1. Credential Manager shows Google's account sheet and returns an ID token
   addressed to the Web client, carrying SHA-256 of a one-time nonce.
2. The app sends the token and the raw nonce to Supabase
   (`/auth/v1/token?grant_type=id_token`) and gets a session.
3. `POST /api/auth/ensure-profile` makes the family on a first sign-in (kid
   login code, `signup_source` = `android_app` / `google`) through
   `lib/auth/signup-profile.ts`, and does nothing for a returning parent.
4. Only then is the session imported, so the app never opens on a parent with
   no family. If the family was named from the Google profile, Home asks for
   a real name once (Skip keeps it).

A Google account and an email/password account with the same address are the
same Supabase user once the email is verified, so a parent who signed up with
email can later tap Continue with Google and land in the same family.
