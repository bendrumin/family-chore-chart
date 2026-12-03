import AuthenticationServices
import CryptoKit
import Foundation
import UIKit

/// Continue with Google, without Google's SDK (docs/SIGN-IN-WITH-GOOGLE.md).
///
/// The same OAuth flow GoogleSignIn-iOS runs: Google's page opens in an
/// ASWebAuthenticationSession ("ChoreStar wants to use google.com to sign
/// in"), returns a code to the iOS client's reversed-ID URL scheme, and the
/// code plus its PKCE verifier buys an ID token. SupabaseManager.signInWithGoogle
/// then trades that token for a session, exactly like Sign in with Apple.
///
/// The nonce: Google is sent SHA-256(raw) and puts it in the token; Supabase is
/// sent the raw value and checks the pair, so a lifted token can't be replayed.
enum GoogleSignIn {
    /// The iOS OAuth client in the chorestar-app Cloud project (public, not a secret).
    static var clientID: String? {
        let id = Bundle.main.object(forInfoDictionaryKey: "GOOGLE_IOS_CLIENT_ID") as? String
        return (id?.isEmpty == false) ? id : nil
    }

    static var isConfigured: Bool { clientID != nil }

    /// "123-abc.apps.googleusercontent.com" -> "com.googleusercontent.apps.123-abc",
    /// the URL scheme Google redirects iOS clients to (registered in Info.plist).
    static func redirectScheme(for clientID: String) -> String {
        clientID.split(separator: ".").reversed().joined(separator: ".")
    }

    static func redirectURI(for clientID: String) -> String {
        "\(redirectScheme(for: clientID)):/oauth2redirect"
    }

    struct Token {
        let idToken: String
        let rawNonce: String
    }

    enum Failure: Error {
        case cancelled
        case notConfigured
        case failed
    }

    // MARK: Pieces (pure, unit-tested)

    /// RFC 7636: 43-128 characters from the unreserved set.
    static func newCodeVerifier() -> String {
        var bytes = [UInt8](repeating: 0, count: 32)
        _ = SecRandomCopyBytes(kSecRandomDefault, bytes.count, &bytes)
        return base64URL(Data(bytes))
    }

    static func codeChallenge(for verifier: String) -> String {
        base64URL(Data(SHA256.hash(data: Data(verifier.utf8))))
    }

    static func base64URL(_ data: Data) -> String {
        data.base64EncodedString()
            .replacingOccurrences(of: "+", with: "-")
            .replacingOccurrences(of: "/", with: "_")
            .replacingOccurrences(of: "=", with: "")
    }

    static func authorizeURL(clientID: String, codeChallenge: String, hashedNonce: String, state: String) -> URL {
        var c = URLComponents(string: "https://accounts.google.com/o/oauth2/v2/auth")!
        c.queryItems = [
            URLQueryItem(name: "client_id", value: clientID),
            URLQueryItem(name: "redirect_uri", value: redirectURI(for: clientID)),
            URLQueryItem(name: "response_type", value: "code"),
            URLQueryItem(name: "scope", value: "openid email profile"),
            URLQueryItem(name: "code_challenge", value: codeChallenge),
            URLQueryItem(name: "code_challenge_method", value: "S256"),
            URLQueryItem(name: "nonce", value: hashedNonce),
            URLQueryItem(name: "state", value: state),
            URLQueryItem(name: "prompt", value: "select_account"),
        ]
        return c.url!
    }

    /// The code from Google's redirect, if it carries ours (state matches) and no error.
    static func code(from callback: URL, expectedState: String) -> String? {
        let items = URLComponents(url: callback, resolvingAgainstBaseURL: false)?.queryItems ?? []
        func value(_ name: String) -> String? { items.first { $0.name == name }?.value }
        guard value("error") == nil, value("state") == expectedState else { return nil }
        return value("code")
    }

    // MARK: Flow

    @MainActor
    static func requestToken() async throws -> Token {
        guard let clientID else { throw Failure.notConfigured }
        let verifier = newCodeVerifier()
        let rawNonce = SignInWithAppleSection.randomNonce()
        let state = UUID().uuidString
        let url = authorizeURL(
            clientID: clientID,
            codeChallenge: codeChallenge(for: verifier),
            hashedNonce: SignInWithAppleSection.sha256(rawNonce),
            state: state
        )

        let callback: URL = try await withCheckedThrowingContinuation { continuation in
            let session = ASWebAuthenticationSession(url: url, callbackURLScheme: redirectScheme(for: clientID)) { url, error in
                if let url {
                    continuation.resume(returning: url)
                } else if (error as? ASWebAuthenticationSessionError)?.code == .canceledLogin {
                    continuation.resume(throwing: Failure.cancelled)
                } else {
                    continuation.resume(throwing: Failure.failed)
                }
            }
            // Reuse the Google account already signed in to Safari: one tap, no password.
            session.prefersEphemeralWebBrowserSession = false
            session.presentationContextProvider = PresentationAnchor.shared
            if !session.start() { continuation.resume(throwing: Failure.failed) }
        }

        guard let code = code(from: callback, expectedState: state) else { throw Failure.failed }

        // iOS clients have no secret: the PKCE verifier proves this app asked for the code.
        var request = URLRequest(url: URL(string: "https://oauth2.googleapis.com/token")!)
        request.httpMethod = "POST"
        request.setValue("application/x-www-form-urlencoded", forHTTPHeaderField: "Content-Type")
        var form = URLComponents()
        form.queryItems = [
            URLQueryItem(name: "grant_type", value: "authorization_code"),
            URLQueryItem(name: "code", value: code),
            URLQueryItem(name: "client_id", value: clientID),
            URLQueryItem(name: "redirect_uri", value: redirectURI(for: clientID)),
            URLQueryItem(name: "code_verifier", value: verifier),
        ]
        request.httpBody = form.percentEncodedQuery?.data(using: .utf8)
        let (data, response) = try await URLSession.shared.data(for: request)
        guard (response as? HTTPURLResponse)?.statusCode == 200,
              let json = try JSONSerialization.jsonObject(with: data) as? [String: Any],
              let idToken = json["id_token"] as? String
        else { throw Failure.failed }
        return Token(idToken: idToken, rawNonce: rawNonce)
    }

    private final class PresentationAnchor: NSObject, ASWebAuthenticationPresentationContextProviding {
        static let shared = PresentationAnchor()
        func presentationAnchor(for session: ASWebAuthenticationSession) -> ASPresentationAnchor {
            let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            return scenes.flatMap(\.windows).first { $0.isKeyWindow } ?? ASPresentationAnchor()
        }
    }
}
