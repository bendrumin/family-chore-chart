import XCTest
@testable import ChoreStar

/// Continue with Google's OAuth pieces (GoogleSignIn): Google and Supabase
/// reject anything off by a character, so the exact forms are behavior.
final class GoogleSignInTests: XCTestCase {
    private let clientID = "788183806625-abc123.apps.googleusercontent.com"

    func testRedirectUsesTheReversedClientID() {
        XCTAssertEqual(GoogleSignIn.redirectScheme(for: clientID), "com.googleusercontent.apps.788183806625-abc123")
        XCTAssertEqual(GoogleSignIn.redirectURI(for: clientID), "com.googleusercontent.apps.788183806625-abc123:/oauth2redirect")
    }

    func testCodeChallengeIsUnpaddedBase64URLOfSHA256() {
        // Cross-checked with Python: urlsafe_b64encode(sha256(v)).rstrip("=").
        XCTAssertEqual(
            GoogleSignIn.codeChallenge(for: "dBjftJeZ4CVP-mJ92K27uhbUJU1p1r_wW1gFWFOEjXk"),
            "ngF5GsXcbwljx6u133FFr3Xht9xooA_DuaX_3QwODtc"
        )
    }

    func testVerifiersAreFreshAndURLSafe() {
        let a = GoogleSignIn.newCodeVerifier(), b = GoogleSignIn.newCodeVerifier()
        XCTAssertNotEqual(a, b)
        XCTAssertEqual(a.count, 43)
        XCTAssertNil(a.rangeOfCharacter(from: CharacterSet(charactersIn: "+/=")))
    }

    func testAuthorizeURLCarriesPKCEAndTheHashedNonce() throws {
        let url = GoogleSignIn.authorizeURL(clientID: clientID, codeChallenge: "chal", hashedNonce: "hashed", state: "s1")
        let items = try XCTUnwrap(URLComponents(url: url, resolvingAgainstBaseURL: false)?.queryItems)
        func v(_ n: String) -> String? { items.first { $0.name == n }?.value }
        XCTAssertEqual(url.host, "accounts.google.com")
        XCTAssertEqual(v("client_id"), clientID)
        XCTAssertEqual(v("response_type"), "code")
        XCTAssertEqual(v("code_challenge"), "chal")
        XCTAssertEqual(v("code_challenge_method"), "S256")
        XCTAssertEqual(v("nonce"), "hashed")
        XCTAssertEqual(v("state"), "s1")
        XCTAssertEqual(v("redirect_uri"), GoogleSignIn.redirectURI(for: clientID))
    }

    func testCallbackNeedsOurStateAndNoError() {
        let ok = URL(string: "com.googleusercontent.apps.x:/oauth2redirect?state=s1&code=c0de")!
        XCTAssertEqual(GoogleSignIn.code(from: ok, expectedState: "s1"), "c0de")
        XCTAssertNil(GoogleSignIn.code(from: ok, expectedState: "other"))
        let denied = URL(string: "com.googleusercontent.apps.x:/oauth2redirect?state=s1&error=access_denied")!
        XCTAssertNil(GoogleSignIn.code(from: denied, expectedState: "s1"))
    }
}
