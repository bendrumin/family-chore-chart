import XCTest

/// Walks the Year in Review on a signed-in device (Dec 15 to Jan 31, a family
/// with a recap) and keeps screenshots: Home's card, then the recap scrolled.
/// Not part of the regular suite's assertions on other screens.
final class YearReviewDeviceTests: XCTestCase {
    func testRecapScreens() throws {
        let app = XCUIApplication()
        let env = ProcessInfo.processInfo.environment
        if let email = env["CHORESTAR_SHOTS_EMAIL"], let password = env["CHORESTAR_SHOTS_PASSWORD"] {
            app.launchArguments = ["-chorestar-fresh", "-chorestar-signin", email, password]
        }
        app.launch()

        let open = app.buttons["See your year"]
        var tries = 0
        while !(open.exists && open.isHittable) && tries < 8 {
            if tries > 0 { app.swipeUp() }
            _ = open.waitForExistence(timeout: tries == 0 ? 60 : 3)
            tries += 1
        }
        if open.exists && open.isHittable {
            shot("home-card")
            open.tap()
        } else {
            // Card hidden: Settings has the way back.
            shot("home-no-card")
            let tabBar = app.tabBars.buttons["Settings"]
            let settings = tabBar.waitForExistence(timeout: 5) ? tabBar : app.buttons["Settings"].firstMatch
            guard settings.exists else {
                print("BUTTONS:", app.buttons.allElementsBoundByIndex.map(\.label))
                throw XCTSkip("No Settings tab found")
            }
            settings.tap()
            sleep(2)
            if !app.navigationBars["Settings"].exists {
                print("BUTTONS:", app.buttons.allElementsBoundByIndex.map(\.label))
                settings.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
            }
            let row = app.buttons.containing(NSPredicate(format: "label CONTAINS 'on ChoreStar'")).firstMatch
            // Settings keeps its scroll position; the row sits at the top.
            for _ in 0..<6 where !row.exists { app.swipeDown() }
            guard row.waitForExistence(timeout: 20) else {
                shot("settings-no-row")
                throw XCTSkip("No Year in Review row in Settings (signed out or out of season)")
            }
            shot("settings-row")
            row.tap()
        }
        _ = app.navigationBars.firstMatch.waitForExistence(timeout: 10)
        sleep(5)
        shot("recap-1")
        for i in 2...7 {
            app.swipeUp()
            sleep(1)
            shot("recap-\(i)")
        }
    }

    private func shot(_ name: String) {
        let a = XCTAttachment(screenshot: XCUIScreen.main.screenshot())
        a.name = name
        a.lifetime = .keepAlways
        add(a)
    }
}
