import XCTest

/// Walks the Year in Review on a signed-in device (Dec 15 to Jan 31, a family
/// with a recap) and keeps screenshots: Home's card, then the recap scrolled.
/// Not part of the regular suite's assertions on other screens.
final class YearReviewDeviceTests: XCTestCase {
    func testRecapScreens() throws {
        let app = XCUIApplication()
        app.launch()

        let open = app.buttons["See your year"]
        var tries = 0
        while !(open.exists && open.isHittable) && tries < 8 {
            if tries > 0 { app.swipeUp() }
            _ = open.waitForExistence(timeout: tries == 0 ? 25 : 3)
            tries += 1
        }
        guard open.exists else {
            shot("home-no-card")
            throw XCTSkip("No Year in Review card on Home (signed out, out of season, or dismissed)")
        }
        shot("home-card")
        open.tap()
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
