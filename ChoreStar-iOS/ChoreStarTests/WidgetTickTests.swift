import XCTest
@testable import ChoreStar

final class WidgetTickTests: XCTestCase {

    private func makeChore(_ name: String, days: [Int] = ChoreSchedule.everyDay, icon: String? = nil) -> Chore {
        Chore(id: UUID(), name: name, childId: UUID(), reward: 0.25, description: nil,
              category: nil, icon: icon, color: nil, notes: nil, sortOrder: 0,
              daysOfWeek: days, createdAt: Date(), updatedAt: Date())
    }

    private func decide(
        _ chore: Chore,
        chores: [Chore]? = nil,
        today: Int = 2,
        vacation: Bool = false,
        done: Set<UUID> = [],
        pending: [UUID: UUID] = [:],
        kid: Bool = false
    ) -> WidgetTicks.Decision {
        WidgetTicks.decision(
            choreId: chore.id,
            chores: chores ?? [chore],
            todayIndex: today,
            onVacationToday: vacation,
            done: done,
            pending: pending,
            kidSessionActive: kid
        )
    }

    // MARK: - Decision

    func testDueUndoneChoreCompletes() {
        XCTAssertEqual(decide(makeChore("Make bed")), .complete)
    }

    func testChoreNotScheduledTodayIsRefused() {
        let monOnly = makeChore("Trash", days: [1])
        XCTAssertEqual(decide(monOnly, today: 2), .notDueToday)
        XCTAssertEqual(decide(monOnly, today: 1), .complete)
    }

    func testVacationDayRefusesEveryTick() {
        XCTAssertEqual(decide(makeChore("Make bed"), vacation: true), .onVacation)
    }

    func testDoneChoreIsNeverToggledOff() {
        let chore = makeChore("Make bed")
        XCTAssertEqual(decide(chore, done: [chore.id]), .alreadyDone)
    }

    func testPendingKidTickIsApproved() {
        let chore = makeChore("Make bed")
        let completionId = UUID()
        XCTAssertEqual(decide(chore, pending: [chore.id: completionId]), .approve(completionId: completionId))
    }

    func testKidSessionRefusesBeforeAnythingElse() {
        let chore = makeChore("Make bed")
        XCTAssertEqual(decide(chore, pending: [chore.id: UUID()], kid: true), .kidSessionActive,
                       "A kid on the device must not approve their own pending tick")
    }

    func testUnknownChoreIsRefused() {
        let chore = makeChore("Make bed")
        XCTAssertEqual(decide(chore, chores: [makeChore("Other")]), .unknownChore)
    }

    // MARK: - Remaining rows

    func testRemainingItemsDropDoneAndFlagPending() {
        let bed = makeChore("Make bed", icon: "🛏️")
        let dishes = makeChore("Dishes", icon: "fork.knife")
        let trash = makeChore("Trash")
        let items = WidgetTicks.remainingItems(due: [bed, dishes, trash], done: [bed.id], pending: [trash.id])
        XCTAssertEqual(items.map(\.name), ["Dishes", "Trash"], "Order follows the due list")
        XCTAssertNil(items[0].isPending)
        XCTAssertEqual(items[1].isPending, true)
        XCTAssertNil(items[0].emoji, "SF Symbol names are not emoji")
    }

    func testEmojiDetection() {
        XCTAssertEqual(WidgetTicks.emoji(from: "🧹"), "🧹")
        XCTAssertNil(WidgetTicks.emoji(from: "checklist"))
        XCTAssertNil(WidgetTicks.emoji(from: "1"), "ASCII digits count as emoji scalars but are not icons")
        XCTAssertNil(WidgetTicks.emoji(from: nil))
    }

    // MARK: - Snapshot

    private func snapshot(day: String?, canTick: Bool?) -> (WidgetSnapshot, UUID) {
        let choreId = UUID()
        let child = WidgetSnapshot.ChildProgress(
            id: UUID(), name: "Emma", colorName: "pink", done: 1, total: 3,
            remaining: [
                WidgetSnapshot.ChoreItem(id: choreId, name: "Dishes"),
                WidgetSnapshot.ChoreItem(id: UUID(), name: "Trash"),
            ]
        )
        let snap = WidgetSnapshot(
            completedToday: 1, totalToday: 3, earnedTodayFormatted: "$0.25",
            children: [child], generatedAt: Date(), day: day, canTick: canTick
        )
        return (snap, choreId)
    }

    func testMarkingDoneMovesTheRowIntoDone() throws {
        let (snap, choreId) = snapshot(day: nil, canTick: true)
        let marked = try XCTUnwrap(snap.markingDone(choreId: choreId))
        XCTAssertEqual(marked.completedToday, 2)
        XCTAssertEqual(marked.children[0].done, 2)
        XCTAssertEqual(marked.children[0].remaining?.map(\.name), ["Trash"])
        XCTAssertNil(marked.markingDone(choreId: choreId), "A chore can only be marked once")
    }

    func testTicksNeedAParentSnapshotFromToday() {
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = TimeZone(identifier: "America/Chicago")!
        let now = calendar.date(from: DateComponents(year: 2026, month: 9, day: 24, hour: 7))!
        let today = WidgetSnapshot.dayKey(for: now, calendar: calendar)
        XCTAssertEqual(today, "2026-09-24")

        XCTAssertTrue(snapshot(day: today, canTick: true).0.allowsTicks(at: now, calendar: calendar))
        XCTAssertFalse(snapshot(day: "2026-09-23", canTick: true).0.allowsTicks(at: now, calendar: calendar),
                       "Yesterday's rows are not tickable")
        XCTAssertFalse(snapshot(day: today, canTick: false).0.allowsTicks(at: now, calendar: calendar))
        XCTAssertFalse(snapshot(day: nil, canTick: nil).0.allowsTicks(at: now, calendar: calendar),
                       "A snapshot from an older build stays display-only")
    }

    func testOldSnapshotStillDecodes() throws {
        let json = """
        {"completedToday":1,"totalToday":2,"earnedTodayFormatted":"$1.00","generatedAt":0,
         "children":[{"id":"\(UUID().uuidString)","name":"Liam","colorName":"blue","done":1,"total":2}]}
        """
        let snap = try JSONDecoder().decode(WidgetSnapshot.self, from: Data(json.utf8))
        XCTAssertNil(snap.children[0].remaining)
        XCTAssertFalse(snap.allowsTicks())
    }
}

import SwiftUI

/// Siri shortcuts (ChoreStar/Intents/ChoreStarShortcuts.swift) and the Year
/// in Review card (DiscoverCard.swift), iOS 2.8.
final class ShortcutsAndRecapTests: XCTestCase {
    private let bed = ChoreEntity(id: "a", name: "Make your bed", childName: "Maya")
    private let dog = ChoreEntity(id: "b", name: "Feed the dog", childName: "Leo")

    func testChoreMatchingIgnoresFillerWordsAndOrder() {
        XCTAssertTrue(ChoreShortcuts.matches(bed, query: "bed"))
        XCTAssertTrue(ChoreShortcuts.matches(bed, query: "Maya bed"))
        XCTAssertTrue(ChoreShortcuts.matches(bed, query: "make your bed for Maya"))
        XCTAssertFalse(ChoreShortcuts.matches(bed, query: "Leo bed"))
        XCTAssertFalse(ChoreShortcuts.matches(dog, query: "bed"))
        XCTAssertFalse(ChoreShortcuts.matches(bed, query: "the"))
    }

    func testRepliesSaySavedOnlyWhenItSaved() {
        XCTAssertEqual(ChoreShortcuts.reply(for: .complete, chore: "Make your bed", child: "Maya", saved: true), "Done. Make your bed is checked off for Maya.")
        XCTAssertTrue(ChoreShortcuts.reply(for: .complete, chore: "Make your bed", child: "Maya", saved: false).hasPrefix("Couldn't reach ChoreStar"))
        XCTAssertEqual(ChoreShortcuts.reply(for: .alreadyDone, chore: "Make your bed", child: "Maya", saved: true), "Make your bed is already done today.")
        XCTAssertTrue(ChoreShortcuts.reply(for: .kidSessionActive, chore: "x", child: "y", saved: false).contains("Only a parent"))
    }

    private func snapshot(_ kids: [(String, Int, Int)]) -> WidgetSnapshot {
        WidgetSnapshot(
            completedToday: kids.reduce(0) { $0 + $1.1 },
            totalToday: kids.reduce(0) { $0 + $1.2 },
            earnedTodayFormatted: "$1.50",
            children: kids.map { .init(id: UUID(), name: $0.0, colorName: "indigo", done: $0.1, total: $0.2) },
            generatedAt: Date()
        )
    }

    func testProgressSummary() {
        XCTAssertEqual(ChoreShortcuts.progressSummary(snapshot([("Maya", 2, 4), ("Leo", 3, 3)])), "Maya has 2 of 4 done. Leo is all done.")
        XCTAssertEqual(ChoreShortcuts.progressSummary(snapshot([("Maya", 4, 4)])), "Everything is done today. $1.50 earned.")
        XCTAssertEqual(ChoreShortcuts.progressSummary(snapshot([("Maya", 0, 0)])), "Nothing is due today.")
    }

    func testRecapLinkDecodesBothSeasons() throws {
        let off = try JSONDecoder().decode(YearReviewLink.self, from: Data(#"{"inSeason":false}"#.utf8))
        XCTAssertFalse(off.inSeason)
        XCTAssertNil(off.url)
        let on = try JSONDecoder().decode(YearReviewLink.self, from: Data(#"{"inSeason":true,"year":2026,"eligible":true,"url":"https://chorestar.app/year-review/2026/x.y","totals":{"choresDone":273,"routinesDone":50,"earnedCents":9935,"badges":3,"activeDays":200}}"#.utf8))
        XCTAssertEqual(on.year, 2026)
        XCTAssertEqual(on.eligible, true)
        XCTAssertTrue(on.summary.hasPrefix("273 chores and 50 routines done this year."))
    }

    /// Renders the card in light and dark so it can be looked at.
    @MainActor
    func testRenderRecapCard() throws {
        let link = try JSONDecoder().decode(YearReviewLink.self, from: Data(#"{"inSeason":true,"year":2026,"eligible":true,"url":"https://chorestar.app/x","totals":{"choresDone":273,"routinesDone":50}}"#.utf8))
        for (scheme, name) in [(ColorScheme.light, "light"), (.dark, "dark")] {
            let view = YearReviewCard().card(link, url: URL(string: "https://chorestar.app/x")!)
                .padding(20)
                .frame(width: 402)
                .background(scheme == .dark ? Color.black : Color(white: 0.96))
                .environment(\.colorScheme, scheme)
            let renderer = ImageRenderer(content: view)
            renderer.scale = 3
            let png = try XCTUnwrap(renderer.uiImage?.pngData())
            // In the test host's tmp folder: `simctl get_app_container <device> com.chorestar.ChoreStar data`.
            try png.write(to: FileManager.default.temporaryDirectory.appendingPathComponent("recap-card-\(name).png"))
        }
    }
}

/// The native recap screen (YearReviewView.swift), rendered from a sample
/// /api/year-review/link?full=1 answer in light and dark for a visual check.
final class YearReviewScreenTests: XCTestCase {
    static let sample = #"""
    {"inSeason":true,"year":2026,"eligible":true,"url":"https://chorestar.app/year-review/2026/x.y","totals":{"choresDone":273,"routinesDone":50},
     "review":{"year":2026,"familyName":"Star","currencyCode":"USD","eligible":true,"busiestMonth":2,
      "totals":{"choresDone":273,"routinesDone":50,"earnedCents":9935,"badges":5,"activeDays":200},
      "kids":[
       {"id":"a","name":"Ava","avatarColor":"#ec4899","choresDone":155,"routinesDone":50,"activeDays":180,"perfectDays":40,"bestStreak":56,"earnedCents":4035,
        "topChores":[{"name":"Make your bed","icon":"🛏️","count":90},{"name":"Feed the cat","icon":"🐱","count":40},{"name":"Clear your plate","icon":"🍽️","count":25}],
        "topRoutine":{"name":"Morning Routine","icon":"wake-up","count":50},
        "badges":[{"name":"Week Warrior","icon":"🔥"},{"name":"Early Bird","icon":"🌅"},{"name":"Perfect Week","icon":"⭐"}],"busiestWeekday":1,"months":[1,2,3,4,5,6,7,8,9,10,11,12]},
       {"id":"b","name":"Leo","avatarColor":"#0ea5e9","choresDone":118,"routinesDone":0,"activeDays":120,"perfectDays":0,"bestStreak":12,"earnedCents":5900,
        "topChores":[{"name":"Take out the trash","icon":"🗑️","count":52}],"topRoutine":null,
        "badges":[{"name":"First Chore","icon":"🎉"},{"name":"Helper","icon":"🤝"}],"busiestWeekday":6,"months":[0,0,0,0,0,0,0,0,0,0,0,0]}
      ]}}
    """#

    private struct Answer: Decodable { let review: FamilyYearReview? }

    func testFullAnswerDecodes() throws {
        let answer = try JSONDecoder().decode(Answer.self, from: Data(Self.sample.utf8))
        let review = try XCTUnwrap(answer.review)
        XCTAssertEqual(review.title, "The Star family")
        XCTAssertEqual(review.kids.map(\.name), ["Ava", "Leo"])
        XCTAssertEqual(review.kids[0].topRoutine?.displayIcon, "☀️", "a web routine icon key shows as its emoji")
        XCTAssertEqual(review.facts.count, 3)
        XCTAssertEqual(review.kids[0].sentence, "Checked off 155 chores and finished 50 routines.")
        XCTAssertEqual(review.kids[1].stats(money: { "$\($0 / 100)" }).map(\.label), ["Earned", "Best streak", "Days with a check-off"])
    }

    @MainActor
    func testRenderRecapScreen() throws {
        let link = try JSONDecoder().decode(YearReviewLink.self, from: Data(Self.sample.utf8))
        let review = try XCTUnwrap(try JSONDecoder().decode(Answer.self, from: Data(Self.sample.utf8)).review)
        let money: (Int) -> String = { String(format: "$%.2f", Double($0) / 100) }
        let theme = ThemeManager.shared
        let saved = (theme.activeTheme, theme.customAccentHex)
        defer { theme.activeTheme = saved.0; theme.customAccentHex = saved.1 }
        let looks: [(ColorScheme, String, SeasonalTheme?, String?)] = [
            (.light, "light", nil, nil), (.dark, "dark", nil, nil),
            (.light, "winter", .winter, nil), (.dark, "teal", nil, "#0d9488"),
        ]
        for (scheme, name, seasonal, accent) in looks {
            theme.activeTheme = seasonal
            theme.customAccentHex = accent
            let view = YearReviewContent(review: review, link: link, image: Image(systemName: "photo"), money: money)
                .padding(20)
                .frame(width: 402)
                .background(Color(UIColor.systemGroupedBackground))
                .environment(\.colorScheme, scheme)
            let renderer = ImageRenderer(content: view)
            renderer.scale = 2
            let png = try XCTUnwrap(renderer.uiImage?.pngData())
            try png.write(to: FileManager.default.temporaryDirectory.appendingPathComponent("recap-screen-\(name).png"))
        }
    }
}

/// The seasonal calendar must match the web day for day, or a family sees
/// New Year on the laptop and Christmas on the phone. Expected transitions are
/// generated from lib/constants/seasonal-themes.ts (getCurrentSeasonalTheme)
/// over 2028, a leap year.
final class SeasonalCalendarTests: XCTestCase {
    private static let webTransitions = "01-01=newYear 01-06=winter 02-10=valentine 02-15=winter 03-15=stPatricks 03-18=winter 03-20=spring 04-01=easter 05-01=spring 06-01=summer 09-01=fall 10-01=halloween 11-01=fall 11-20=thanksgiving 12-01=christmas 12-28=newYear"

    func testEveryDayMatchesTheWeb() {
        let segments = Self.webTransitions.split(separator: " ").map { part -> (Int, String) in
            let pieces = part.split(separator: "=")
            let md = pieces[0].split(separator: "-").compactMap { Int($0) }
            return (md[0] * 100 + md[1], String(pieces[1]))
        }
        var calendar = Calendar(identifier: .gregorian)
        calendar.timeZone = .current
        var date = calendar.date(from: DateComponents(year: 2028, month: 1, day: 1, hour: 12))!
        var checked = 0
        while calendar.component(.year, from: date) == 2028 {
            let md = calendar.component(.month, from: date) * 100 + calendar.component(.day, from: date)
            let expected = segments.last(where: { $0.0 <= md })!.1
            let got = SeasonalTheme.current(date: date).map { ThemeManager.webSeasonalId(fromIOS: $0.rawValue) }
            XCTAssertEqual(got, expected, "day \(md)")
            date = calendar.date(byAdding: .day, value: 1, to: date)!
            checked += 1
        }
        XCTAssertEqual(checked, 366)
    }

    func testLateDecemberIsNewYear() {
        let date = Calendar(identifier: .gregorian).date(from: DateComponents(year: 2026, month: 12, day: 28, hour: 12))!
        XCTAssertEqual(SeasonalTheme.current(date: date), .newYear)
    }
}

/// Siri "Start Maya's morning routine" (2.8.2).
@MainActor
final class RoutineShortcutTests: XCTestCase {
    private func kid(_ name: String) -> Child {
        Child(id: UUID(), name: name, age: 8, avatarColor: "blue", avatarUrl: nil, avatarFile: nil,
              avatarPhotoPath: nil, userId: UUID(), createdAt: Date(), updatedAt: Date())
    }

    private func routine(_ name: String, for child: Child, active: Bool = true) -> Routine {
        Routine(id: UUID(), childId: child.id, name: name, type: "morning", icon: "sun", color: "#f59e0b",
                rewardCents: 0, isActive: active, createdAt: Date(), updatedAt: Date(), steps: [])
    }

    func testEntitiesNameTheKidAndSkipInactive() {
        let maya = kid("Maya"), leo = kid("Leo")
        let entities = RoutineShortcuts.entities(
            routines: [routine("Morning Routine", for: maya), routine("Bedtime", for: leo), routine("Old", for: leo, active: false)],
            children: [maya, leo], currentChild: nil)
        XCTAssertEqual(entities.map(\.name), ["Morning Routine", "Bedtime"])
        XCTAssertEqual(entities.first?.childName, "Maya")
        XCTAssertEqual(entities.first?.childId, maya.id.uuidString.lowercased())
    }

    func testKidDeviceUsesTheSignedInKid() {
        let maya = kid("Maya")
        let entities = RoutineShortcuts.entities(routines: [routine("Morning Routine", for: maya)], children: [], currentChild: maya)
        XCTAssertEqual(entities.first?.childName, "Maya")
    }

    func testMatchingFindsTheKidsRoutine() {
        let maya = RoutineEntity(id: "1", name: "Morning Routine", childId: "m", childName: "Maya")
        let leo = RoutineEntity(id: "2", name: "Morning Routine", childId: "l", childName: "Leo")
        XCTAssertTrue(RoutineShortcuts.matches(maya, query: "Maya's morning routine"))
        XCTAssertTrue(RoutineShortcuts.matches(maya, query: "morning"))
        XCTAssertTrue(RoutineShortcuts.matches(maya, query: "Maya\u{2019}s morning routine"))
        XCTAssertFalse(RoutineShortcuts.matches(leo, query: "Maya's morning routine"))
        XCTAssertFalse(RoutineShortcuts.matches(maya, query: "bedtime"))
        let rutina = RoutineEntity(id: "3", name: "Rutina de mañana", childId: "m", childName: "Maya")
        XCTAssertTrue(RoutineShortcuts.matches(rutina, query: "rutina de mañana de Maya"))
    }

    func testDeepLinkSetsThePendingRoutine() {
        let router = DeepLinkRouter.shared
        router.pendingRoutine = nil
        let r = UUID(), c = UUID()
        router.handle(URL(string: "chorestar://routine/\(r.uuidString)?child=\(c.uuidString)")!)
        XCTAssertEqual(router.pendingRoutine, .init(routineId: r, childId: c))
        router.pendingRoutine = nil
        router.handle(URL(string: "chorestar://routine/not-a-uuid?child=\(c.uuidString)")!)
        XCTAssertNil(router.pendingRoutine)
    }
}
