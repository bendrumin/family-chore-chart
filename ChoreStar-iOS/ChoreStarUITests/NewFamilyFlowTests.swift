import XCTest

/// End-to-end pass over a brand-new family against the production backend:
/// login → first-run onboarding → add a child → create a chore through the
/// 3-step wizard (proving the `activity_category` enum insert) → delete the
/// account, which doubles as cleanup so the test is re-runnable with a fresh
/// signup. The account is created out-of-band (see scripts in the session that
/// added this test) because signup rate limiting makes in-test signup flaky.
final class NewFamilyFlowTests: XCTestCase {

    // Throwaway account, auto-confirmed by /api/auth/signup, deleted by the
    // final step of the test itself.
    // Alphanumeric password on purpose: typeText mistypes layout-dependent
    // symbols if the simulator keyboard is not US English.
    // Credentials come from the environment so nothing secret-shaped is
    // committed: run with CHORESTAR_UITEST_EMAIL / CHORESTAR_UITEST_PASSWORD
    // set to a THROWAWAY account (create one via POST /api/auth/signup).
    // Must be a virgin account (no children) or the onboarding assertion
    // fails; the final deletion step keeps it clean when a run completes.
    private var email: String {
        ProcessInfo.processInfo.environment["CHORESTAR_UITEST_EMAIL"] ?? ""
    }
    private var password: String {
        ProcessInfo.processInfo.environment["CHORESTAR_UITEST_PASSWORD"] ?? ""
    }


    private let childName = "Testy"
    private let choreName = "Feed the goldfish"

    /// Focuses the field, wipes any remembered value (the login form restores
    /// the last-used email), then types. Deleting via keystrokes is used
    /// instead of Select All because the edit menu is flaky across locales.
    private func clearAndType(_ element: XCUIElement, text: String, in app: XCUIApplication) {
        element.tap()
        if let current = element.value as? String,
           !current.isEmpty, current != "you@example.com" {
            // Move the caret to the end, then backspace everything out.
            let end = element.coordinate(withNormalizedOffset: CGVector(dx: 0.95, dy: 0.5))
            end.tap()
            element.typeText(String(repeating: XCUIKeyboardKey.delete.rawValue, count: current.count + 8))
        }
        element.typeText(text)
    }

    func testNewFamilyOnboardingChoreWizardAndDeletion() throws {
        guard !email.isEmpty, !password.isEmpty else {
            throw XCTSkip("Set CHORESTAR_UITEST_EMAIL / CHORESTAR_UITEST_PASSWORD to a throwaway account to run this")
        }
        let app = XCUIApplication()
        // DEBUG-only deterministic login (see ContentView launch overrides);
        // typing into the auth form is flaky: remembered emails, layouts.
        app.launchArguments = ["-chorestar-fresh", "-chorestar-signin", email, password]
        app.launch()

        // ── Onboarding wizard (fresh family ⇒ must appear) ───────────────
        let welcome = app.staticTexts["Welcome to ChoreStar!"]
        XCTAssertTrue(welcome.waitForExistence(timeout: 60), "Onboarding did not appear for a childless account")

        // Since November 5, 2026 the wizard first asks who is setting up.
        let ourFamily = app.buttons["onboarding.start.family"]
        XCTAssertTrue(ourFamily.waitForExistence(timeout: 10), "Onboarding should ask who is setting up")
        ourFamily.tap()

        // Then its pages (welcome, kids, rewards, chores & routines, hand it
        // to your kid): Next until the last page's call to action.
        let next = app.buttons["Next"]
        XCTAssertTrue(next.waitForExistence(timeout: 5))
        var pages = 0
        while !app.buttons["Add Your First Child"].exists && pages < 8 {
            next.tap()
            pages += 1
        }

        let cta = app.buttons["Add Your First Child"]
        XCTAssertTrue(cta.waitForExistence(timeout: 5))
        cta.tap()

        // ── Add a child (wizard lands on the Family tab) ─────────────────
        let addChildButton = app.buttons["family.addChildButton"]
        XCTAssertTrue(addChildButton.waitForExistence(timeout: 10), "No add-child button on Family tab")
        addChildButton.tap()

        let nameField = app.textFields["Enter name"]
        XCTAssertTrue(nameField.waitForExistence(timeout: 10))
        nameField.tap()
        nameField.typeText(childName)

        app.buttons["Add"].tap()

        // ── Starter chores (December 2026): a new kid goes straight to three
        // chores picked for their age, where most new families used to stop.
        let addStarters = app.buttons["starterChores.add"]
        XCTAssertTrue(addStarters.waitForExistence(timeout: 20), "Starter chores did not follow adding a kid")
        keepScreenshot(app, "starter-chores")
        addStarters.tap()

        // Child card should appear once the inserts round-trip and the sheet closes.
        XCTAssertTrue(app.staticTexts[childName].waitForExistence(timeout: 20), "Child was not created")

        // ── Getting-started card: chores are done, so it points at the kid's
        // own login, with the PIN set right there, then at handing them the phone.
        // Tab-bar taps race the sheet closing (see Settings below): retry.
        let homeTab = app.tabBars.buttons["Home"]
        XCTAssertTrue(homeTab.waitForExistence(timeout: 10))
        let homeNav = app.navigationBars["Home"]
        for _ in 0..<3 where !homeNav.exists {
            tapTab(homeTab, in: app)
            _ = homeNav.waitForExistence(timeout: 3)
        }
        XCTAssertTrue(homeNav.exists, "Never reached the Home tab")
        let pinField = app.secureTextFields["gettingStarted.pin"]
        var tries = 0
        while !pinField.exists && tries < 4 { app.swipeUp(); tries += 1 }
        XCTAssertTrue(pinField.waitForExistence(timeout: 15), "The card should ask for the kid's PIN once chores exist")
        keepScreenshot(app, "setup-card-pin")
        pinField.tap()
        pinField.typeText("2468")
        app.buttons["gettingStarted.setPin"].tap()
        XCTAssertTrue(app.buttons["gettingStarted.kidMode"].waitForExistence(timeout: 15), "After the PIN, the card should offer handing the kid this phone")
        keepScreenshot(app, "setup-card-handoff")

        // ── Create a chore through the 3-step wizard ─────────────────────
        let choresTab = app.tabBars.buttons["Chores"]
        XCTAssertTrue(choresTab.waitForExistence(timeout: 10))
        tapTab(choresTab, in: app)

        let newChore = app.buttons.matching(
            NSPredicate(format: "label CONTAINS[c] 'new chore' OR label CONTAINS[c] 'add chore'")
        ).firstMatch
        XCTAssertTrue(newChore.waitForExistence(timeout: 10), "No new-chore button on Chores tab")
        newChore.tap()

        // Step 1 — who & what
        XCTAssertTrue(app.staticTexts["Who is this chore for?"].waitForExistence(timeout: 10))
        app.buttons[childName].firstMatch.tap()

        let choreNameField = app.textFields["e.g., Make bed"]
        choreNameField.tap()
        choreNameField.typeText(choreName)

        app.buttons["Next"].tap()

        // Step 2 — style (defaults are fine)
        XCTAssertTrue(app.staticTexts["Pick an icon"].waitForExistence(timeout: 5))
        app.buttons["Next"].tap()

        // Step 3 — reward & create
        let create = app.buttons["Create Chore"]
        XCTAssertTrue(create.waitForExistence(timeout: 5))
        create.tap()

        // The wizard dismisses only on a successful insert — this is the
        // regression check for the activity_category enum bug.
        XCTAssertTrue(
            app.staticTexts[choreName].waitForExistence(timeout: 20),
            "Chore did not appear after creation — insert failed"
        )

        // ── Delete the account (cleanup + validates the flow) ────────────
        deleteAccount(app)
    }

    /// Cleanup only: signs in and deletes a throwaway account a failed run
    /// left behind (the full test deletes its account only when it gets to
    /// the end). Skipped unless CHORESTAR_UITEST_CLEANUP=1.
    func testDeleteLeftoverThrowawayAccount() throws {
        guard ProcessInfo.processInfo.environment["CHORESTAR_UITEST_CLEANUP"] == "1", !email.isEmpty, !password.isEmpty else {
            throw XCTSkip("Set CHORESTAR_UITEST_CLEANUP=1 with the throwaway account's email and password")
        }
        let app = XCUIApplication()
        app.launchArguments = ["-chorestar-fresh", "-chorestar-signin", email, password]
        app.launch()
        XCTAssertTrue(app.tabBars.buttons["Settings"].waitForExistence(timeout: 60), "Did not sign in")
        let setup = app.buttons["onboarding.start.family"]
        if setup.waitForExistence(timeout: 20) {
            setup.tap()
            let skip = app.buttons["Skip"]
            XCTAssertTrue(skip.waitForExistence(timeout: 10))
            skip.tap()
        }
        deleteAccount(app)
    }

    /// Kept in the result bundle even when the test passes, for a look at the new screens.
    private func keepScreenshot(_ app: XCUIApplication, _ name: String) {
        let shot = XCTAttachment(screenshot: app.screenshot())
        shot.name = name
        shot.lifetime = .keepAlways
        add(shot)
    }

    // iOS can return an invalid hit point for a tab immediately after a sheet closes.
    private func tapTab(_ button: XCUIElement, in app: XCUIApplication) {
        let frame = button.frame
        guard !frame.isEmpty, app.frame.contains(frame) else { button.tap(); return }
        app.coordinate(withNormalizedOffset: .zero)
            .withOffset(CGVector(dx: frame.midX - app.frame.minX, dy: frame.midY - app.frame.minY)).tap()
    }

    private func deleteAccount(_ app: XCUIApplication) {
        // ── Delete the account (cleanup + validates the flow) ────────────
        // Tab-bar taps race sheet-dismiss animations; retry until Settings
        // actually becomes the frontmost screen.
        let settingsTab = app.tabBars.buttons["Settings"]
        XCTAssertTrue(settingsTab.waitForExistence(timeout: 10))
        let settingsNav = app.navigationBars["Settings"]
        for _ in 0..<3 where !settingsNav.exists {
            tapTab(settingsTab, in: app)
            _ = settingsNav.waitForExistence(timeout: 3)
        }
        XCTAssertTrue(settingsNav.exists, "Never reached the Settings tab")

        // The row sits at the bottom of Settings; SwiftUI lists only put
        // on-screen rows in the accessibility tree, so scroll until found.
        let deleteRow = app.buttons["Delete Account"].firstMatch
        var swipes = 0
        while !deleteRow.exists && swipes < 8 {
            app.swipeUp()
            swipes += 1
        }
        XCTAssertTrue(deleteRow.waitForExistence(timeout: 10), "Delete Account row not found after scrolling")
        deleteRow.tap()

        let confirmField = app.textFields["Type DELETE to confirm account deletion"].firstMatch
        XCTAssertTrue(confirmField.waitForExistence(timeout: 10))
        confirmField.tap()
        confirmField.typeText("DELETE")

        let deleteButton = app.buttons["Delete My Account"]
        XCTAssertTrue(deleteButton.waitForExistence(timeout: 5))
        deleteButton.tap()

        // Deletion signs the user out; the login screen coming back is proof.
        XCTAssertTrue(
            app.textFields["auth.emailField"].waitForExistence(timeout: 30),
            "Did not return to login after account deletion"
        )
    }
}
