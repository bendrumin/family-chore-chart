import SwiftUI
import XCTest
@testable import ChoreStar

/// The getting-started card's step logic (GettingStartedProgress). The card
/// aims at the measured signup-funnel leaks (kid added then no chores; chores
/// added then never handed to the kid), so the step order and the all-done
/// latch are behavior, not decoration. Order matches the web card.
final class GettingStartedTests: XCTestCase {

    func testFreshAccountHasEverythingToDo() {
        let p = GettingStartedProgress(hasKids: false, hasChores: false, hasCompletion: false)
        XCTAssertFalse(p.allDone)
        XCTAssertEqual(p.nextStep, 0)
        XCTAssertEqual(p.steps, [false, false, false, false, false])
    }

    func testTheMeasuredLeak_kidAddedNoChores() {
        let p = GettingStartedProgress(hasKids: true, hasChores: false, hasCompletion: false)
        XCTAssertEqual(p.nextStep, 1, "kid added, chores pending: the card should point at chores")
    }

    func testTheKidsOwnLoginComesBeforeTheFirstCheckOff() {
        let p = GettingStartedProgress(hasKids: true, hasChores: true, hasPin: false, hasCompletion: false)
        XCTAssertEqual(p.nextStep, 2, "chores exist: the card should point at the kid's own login, not a parent tick")
        let ticked = GettingStartedProgress(hasKids: true, hasChores: true, hasPin: false, hasCompletion: true)
        XCTAssertEqual(ticked.nextStep, 2, "a parent's tick doesn't skip the login step")
    }

    func testPinSetPointsAtTheFirstCheckOffThenARoutine() {
        XCTAssertEqual(GettingStartedProgress(hasKids: true, hasChores: true, hasPin: true, hasCompletion: false).nextStep, 3)
        XCTAssertEqual(GettingStartedProgress(hasKids: true, hasChores: true, hasPin: true, hasCompletion: true).nextStep, 4)
    }

    func testCompleteFunnelIsDone() {
        let p = GettingStartedProgress(hasKids: true, hasChores: true, hasPin: true, hasCompletion: true, hasRoutine: true)
        XCTAssertTrue(p.allDone)
        XCTAssertNil(p.nextStep)
        XCTAssertFalse(GettingStartedProgress(hasKids: true, hasChores: true, hasCompletion: true).allDone, "the old three steps are no longer the whole list")
    }

    func testOutOfOrderStateStillPointsAtFirstGap() {
        // A shared-device oddity: completions synced but the kid rows were
        // deleted. The card points at the first gap, never crashes on order.
        let p = GettingStartedProgress(hasKids: false, hasChores: true, hasCompletion: true)
        XCTAssertEqual(p.nextStep, 0)
        XCTAssertFalse(p.allDone)
    }

    // MARK: Starter chores (shown right after a kid is added)

    private func kid(age: Int) -> Child {
        Child(id: UUID(), name: "Maya Lee", age: age, avatarColor: "blue", avatarUrl: nil, avatarFile: nil,
              avatarPhotoPath: nil, userId: UUID(), createdAt: Date(), updatedAt: Date())
    }

    func testStarterChoresAreThreeAndFitTheAge() {
        let little = StarterChoresView.picks(for: kid(age: 4), existing: [])
        XCTAssertEqual(little.count, 3)
        XCTAssertFalse(little.contains { $0.name == "Unload dishwasher" }, "a 4-year-old isn't handed a 7+ chore")
        XCTAssertTrue(little.allSatisfy { $0.rewardCents > 0 && !$0.icon.isEmpty })
    }

    func testStarterChoresNeverRepeatOnesTheKidHas() {
        let first = StarterChoresView.picks(for: kid(age: 9), existing: [])
        let again = StarterChoresView.picks(for: kid(age: 9), existing: first.map(\.name))
        XCTAssertEqual(again.count, 3)
        XCTAssertTrue(Set(first.map(\.name)).isDisjoint(with: again.map(\.name)))
    }

    func testStarterChoresSaveWithADatabaseCategory() {
        // The insert fails on any category outside the activity_category enum.
        let valid = Set(ChoreCategory.allCases.map(\.rawValue))
        for age in [3, 7, 12, 16] {
            XCTAssertTrue(StarterChoresView.picks(for: kid(age: age), existing: []).allSatisfy { valid.contains($0.editorCategory) })
        }
    }
}

final class DashboardCardsLayoutTests: XCTestCase {
    @MainActor
    func testHiddenCardsLeaveNoGapsAtBothDuoWidths() {
        for width: CGFloat in [337, 827] {
            for heights: [CGFloat] in [[0, 0], [0, 0, 0, 0, 0, 0, 118], [118, 0, 80, 0]] {
                let stack = DashboardCardsLayout {
                    ForEach(heights.indices, id: \.self) { index in
                        Color.clear.frame(height: heights[index])
                    }
                }
                let host = UIHostingController(rootView: stack)
                let size = host.sizeThatFits(in: CGSize(width: width, height: 1000))
                let expected = heights.filter { $0 > 0 }.reduce(CGFloat.zero) { $0 + 24 + $1 }
                XCTAssertEqual(size.height, expected, accuracy: 0.5)
            }
        }
    }
}

final class HomeLayoutTests: XCTestCase {
    func testReorderHideAndResetAreLocalToFamily() throws {
        let suite = UUID().uuidString
        let defaults = try XCTUnwrap(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }

        XCTAssertEqual(HomeLayout().visible, [.routines, .challenges, .pets, .chores])
        var layout = HomeLayout()
        layout.order = [.chores, .pets, .routines, .challenges]
        layout.hidden = [.challenges, .chores]
        layout.save(for: "first", defaults: defaults)
        XCTAssertEqual(HomeLayout.load(for: "first", defaults: defaults).visible, [.chores, .pets, .routines])
        XCTAssertEqual(HomeLayout.load(for: "second", defaults: defaults), HomeLayout())
        HomeLayout().save(for: "first", defaults: defaults)
        XCTAssertEqual(HomeLayout.load(for: "first", defaults: defaults), HomeLayout())
    }
}
