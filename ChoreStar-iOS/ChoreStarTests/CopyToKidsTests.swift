import XCTest
@testable import ChoreStar

/// Copy to other kids and step icon suggestions, matching
/// chorestar-nextjs/lib/chores/copy.ts and lib/routines/suggest-icon.ts.
final class CopyToKidsTests: XCTestCase {
    private let ava = UUID()
    private let ben = UUID()
    private let cal = UUID()

    private func chore(_ name: String) -> CopyToKids.ChoreTemplate {
        CopyToKids.ChoreTemplate(name: name, rewardCents: 25, category: "household_chores", icon: "🐟", color: "blue",
                                 notes: nil, daysOfWeek: ChoreSchedule.everyDay, requiresPhoto: false)
    }

    func testOneRowPerKidAndChore() {
        let plan = CopyToKids.planChores([chore("Feed the fish"), chore("Make bed")], to: [ben, cal], existing: [])
        XCTAssertEqual(plan.rows.count, 4)
        XCTAssertEqual(plan.skipped, 0)
        XCTAssertEqual(plan.kidsReached, 2)
    }

    func testSkipsKidsWhoAlreadyHaveItIgnoringCaseAndSpaces() {
        let plan = CopyToKids.planChores([chore("Feed the fish")], to: [ava, ben], existing: [(childId: ava, name: " feed THE fish ")])
        XCTAssertEqual(plan.rows.map(\.childId), [ben])
        XCTAssertEqual(plan.skipped, 1)
        XCTAssertEqual(plan.kidsReached, 1)
    }

    func testDuplicateNamesAndKidsCountOnce() {
        let plan = CopyToKids.planChores([chore("Dishes"), chore("dishes "), chore("  ")], to: [ben, ben], existing: [])
        XCTAssertEqual(plan.rows.count, 1)
        XCTAssertEqual(plan.rows.first?.template.name, "Dishes")
    }

    func testRoomLeft() {
        XCTAssertEqual(CopyToKids.roomLeft(activeChores: 19, limit: 20), 1)
        XCTAssertEqual(CopyToKids.roomLeft(activeChores: 25, limit: 20), 0)
        XCTAssertNil(CopyToKids.roomLeft(activeChores: 50, limit: .max))
    }

    func testSummaryWording() {
        XCTAssertEqual(CopyToKids.summary(added: 0, skipped: 2, kidsReached: 0), "Nothing new to copy: every kid you picked already has it.")
        XCTAssertEqual(CopyToKids.summary(added: 2, skipped: 0, kidsReached: 2), "Copied 1 chore to 2 kids.")
        XCTAssertEqual(CopyToKids.summary(added: 1, skipped: 1, kidsReached: 1), "Copied 1 chore to 1 kid. 1 copy was already there.")
        XCTAssertEqual(CopyToKids.summary(added: 4, skipped: 2, kidsReached: 2, choreCount: 2), "Copied 2 chores to 2 kids. 2 copies were already there.")
    }

    func testRoutineSummary() {
        XCTAssertEqual(CopyToKids.routineSummary(routineName: "Morning", copiedTo: ["Ben", "Cal"], skipped: [], photosDropped: 0), "Morning copied to Ben and Cal.")
        XCTAssertEqual(CopyToKids.routineSummary(routineName: "Morning", copiedTo: [], skipped: ["Ben", "Cal"], photosDropped: 0), "Ben and Cal already have Morning.")
        XCTAssertEqual(CopyToKids.routineSummary(routineName: "Morning", copiedTo: ["Ava"], skipped: ["Ben"], photosDropped: 0), "Morning copied to Ava. Ben already had it.")
        XCTAssertTrue(CopyToKids.routineSummary(routineName: "M", copiedTo: ["Ava"], skipped: [], photosDropped: 2).contains("needs Premium"))
        XCTAssertEqual(CopyToKids.nameList(["Ava", "Ben", "Cal"]), "Ava, Ben and Cal")
    }

    // MARK: Step icons

    func testSuggestsFromTitle() {
        XCTAssertEqual(StepIconSuggester.key(for: "Brush teeth"), "brush-teeth")
        XCTAssertEqual(StepIconSuggester.key(for: "Water the plants"), "water-plants")
        XCTAssertEqual(StepIconSuggester.key(for: "Walk the dog"), "walk-dog")
        XCTAssertEqual(StepIconSuggester.key(for: "Feed the dog"), "feed-pet")
        XCTAssertEqual(StepIconSuggester.key(for: "Put on PJs!"), "put-on-pajamas")
        XCTAssertEqual(StepIconSuggester.key(for: "Drink water"), "drink-water")
        XCTAssertEqual(StepIconSuggester.key(for: "Tidy your room"), "clean-room")
        XCTAssertNil(StepIconSuggester.key(for: "Vitamins"))
        XCTAssertNil(StepIconSuggester.key(for: "   "))
        XCTAssertEqual(StepIconSuggester.emoji(for: "Brush teeth"), "🪥")
    }

    func testSuggestionNeverReplacesAHandPickedIcon() {
        // New step with the placeholder: suggested.
        let first = StepIconSuggester.iconAfterTitleChange(title: "Feed the dog", currentIcon: "📝", wasSuggested: false)
        XCTAssertEqual(first?.icon, "🐶")
        XCTAssertEqual(first?.suggested, true)
        // A suggested icon follows the title, and falls back when nothing fits.
        XCTAssertEqual(StepIconSuggester.iconAfterTitleChange(title: "Brush teeth", currentIcon: "🐶", wasSuggested: true)?.icon, "🪥")
        XCTAssertEqual(StepIconSuggester.iconAfterTitleChange(title: "Vitamins", currentIcon: "🐶", wasSuggested: true)?.icon, "📝")
        // Picked by hand: left alone.
        XCTAssertNil(StepIconSuggester.iconAfterTitleChange(title: "Brush teeth", currentIcon: "⭐", wasSuggested: false))
        // Placeholder and no match: nothing to do.
        XCTAssertNil(StepIconSuggester.iconAfterTitleChange(title: "Vitamins", currentIcon: "📝", wasSuggested: false))
    }

    func testPickerIconsAreUniqueEmoji() {
        let emoji = StepIconSuggester.pickerIcons.map(\.emoji)
        XCTAssertEqual(emoji.count, Set(emoji).count)
        XCTAssertGreaterThan(emoji.count, 50)
        XCTAssertTrue(emoji.contains("🪥"))
    }
}
