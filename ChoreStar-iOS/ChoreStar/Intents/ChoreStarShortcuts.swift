import AppIntents
import Foundation

// Siri, Spotlight and Shortcuts app actions (iOS 2.8).
//
// App target only: these run in the app's process, which holds the parent's
// Supabase session, launched in the background when needed. Checking a chore
// off goes through `completeChoreFromWidget`, the same rules as a widget tick:
// parent only, due today, not on vacation, never with a kid signed in on the
// device. The chore list comes from the widget snapshot, refreshed when it is
// old, so Siri offers exactly the rows the widget would.

// MARK: - Chores

struct ChoreEntity: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Chore"
    static var defaultQuery = ChoreEntityQuery()

    let id: String
    let name: String
    let childName: String

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(title: "\(name)", subtitle: "\(childName)")
    }
}

struct ChoreEntityQuery: EntityStringQuery {
    func entities(for identifiers: [String]) async throws -> [ChoreEntity] {
        await ChoreShortcuts.openChores().filter { identifiers.contains($0.id) }
    }

    func suggestedEntities() async throws -> [ChoreEntity] {
        await ChoreShortcuts.openChores()
    }

    func entities(matching string: String) async throws -> [ChoreEntity] {
        let all = await ChoreShortcuts.openChores()
        return all.filter { ChoreShortcuts.matches($0, query: string) }
    }
}

enum ChoreShortcuts {
    /// A snapshot older than this is reloaded before Siri answers from it.
    static let freshFor: TimeInterval = 120

    /// Today's snapshot, reloaded from the server when it is old, from another
    /// day, or missing. Falls back to whatever is saved when signed out.
    static func freshSnapshot() async -> WidgetSnapshot? {
        let saved = WidgetSnapshot.load()
        if let saved, saved.day == WidgetSnapshot.dayKey(for: Date()),
           Date().timeIntervalSince(saved.generatedAt) < freshFor {
            return saved
        }
        let manager = SupabaseManager.shared
        if !(await MainActor.run { manager.isAuthenticated }) {
            await manager.checkAuthStatus()
        }
        guard await MainActor.run(body: { manager.isAuthenticated }) else { return saved }
        await manager.loadRemoteData()
        await MainActor.run {
            if !manager.children.isEmpty { manager.publishWidgetSnapshot() }
        }
        return WidgetSnapshot.load() ?? saved
    }

    /// Chores still open today, one entity per kid's row.
    static func openChores() async -> [ChoreEntity] {
        guard let snapshot = await freshSnapshot(),
              snapshot.day == WidgetSnapshot.dayKey(for: Date()) else { return [] }
        return snapshot.children.flatMap { child in
            (child.remaining ?? []).map { ChoreEntity(id: $0.id.uuidString.lowercased(), name: $0.name, childName: child.name) }
        }
    }

    /// "bed", "Maya bed" and "make your bed for Maya" all find Maya's Make your bed.
    static func matches(_ chore: ChoreEntity, query: String) -> Bool {
        let haystack = "\(chore.name) \(chore.childName)".lowercased()
        let words = query.lowercased()
            .split(whereSeparator: { !$0.isLetter && !$0.isNumber })
            .map(String.init)
            .filter { !["for", "the", "a", "an", "and", "to"].contains($0) }
        guard !words.isEmpty else { return false }
        return words.allSatisfy { haystack.contains($0) }
    }

    /// What Siri says after a check-off attempt.
    static func reply(for decision: WidgetTicks.Decision, chore: String, child: String, saved: Bool) -> String {
        switch decision {
        case .complete, .approve:
            return saved
                ? String(localized: "Done. \(chore) is checked off for \(child).")
                : String(localized: "Couldn't reach ChoreStar. Check your connection and try again.")
        case .alreadyDone:
            return String(localized: "\(chore) is already done today.")
        case .notDueToday:
            return String(localized: "\(chore) isn't on \(child)'s list today.")
        case .onVacation:
            return String(localized: "Today is a vacation day, so chores are paused.")
        case .unknownChore:
            return String(localized: "That chore isn't on today's list anymore.")
        case .kidSessionActive:
            return String(localized: "A kid is signed in on this device. Only a parent can check off chores with Siri.")
        case .signedOut:
            return String(localized: "Sign in to ChoreStar first.")
        }
    }

    /// One sentence per kid: "Maya has 2 of 4 done."
    static func progressSummary(_ snapshot: WidgetSnapshot) -> String {
        let kids = snapshot.children.filter { $0.total > 0 }
        guard !kids.isEmpty else { return String(localized: "Nothing is due today.") }
        if snapshot.totalToday > 0, snapshot.completedToday >= snapshot.totalToday {
            return String(localized: "Everything is done today. \(snapshot.earnedTodayFormatted) earned.")
        }
        let lines = kids.map { kid in
            kid.done >= kid.total
                ? String(localized: "\(kid.name) is all done.")
                : String(localized: "\(kid.name) has \(kid.done) of \(kid.total) done.")
        }
        return lines.joined(separator: " ")
    }
}

struct CheckOffChoreIntent: AppIntent {
    static var title: LocalizedStringResource = "Check Off a Chore"
    static var description = IntentDescription("Marks one of today's chores done for your kid.")
    static var authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    @Parameter(title: "Chore")
    var chore: ChoreEntity

    static var parameterSummary: some ParameterSummary {
        Summary("Check off \(\.$chore)")
    }

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let id = UUID(uuidString: chore.id) else {
            return .result(dialog: IntentDialog(stringLiteral: ChoreShortcuts.reply(for: .unknownChore, chore: chore.name, child: chore.childName, saved: false)))
        }
        let manager = SupabaseManager.shared
        let decision = await manager.completeChoreFromWidget(choreId: id)
        let saved = await MainActor.run {
            manager.chores.first { $0.id == id }.map { manager.isChoreCompleted($0) } ?? false
        }
        return .result(dialog: IntentDialog(stringLiteral: ChoreShortcuts.reply(for: decision, chore: chore.name, child: chore.childName, saved: saved)))
    }
}

// MARK: - Today's progress

struct TodayProgressIntent: AppIntent {
    static var title: LocalizedStringResource = "Today's Progress"
    static var description = IntentDescription("Tells you how each kid is doing on today's chores.")
    static var authenticationPolicy: IntentAuthenticationPolicy = .requiresAuthentication

    init() {}

    func perform() async throws -> some IntentResult & ProvidesDialog {
        guard let snapshot = await ChoreShortcuts.freshSnapshot(),
              snapshot.day == WidgetSnapshot.dayKey(for: Date()) else {
            return .result(dialog: IntentDialog(stringLiteral: String(localized: "Open ChoreStar once to load today's chores.")))
        }
        return .result(dialog: IntentDialog(stringLiteral: ChoreShortcuts.progressSummary(snapshot)))
    }
}

// MARK: - Opening the app

struct OpenKidModeIntent: AppIntent {
    static var title: LocalizedStringResource = "Open Kid Mode"
    static var description = IntentDescription("Opens kid mode so your kid can check off chores and start a routine.")
    static var openAppWhenRun = true

    init() {}

    @MainActor
    func perform() async throws -> some IntentResult {
        DeepLinkRouter.shared.wantKidMode = true
        return .result()
    }
}

struct AddChoreIntent: AppIntent {
    static var title: LocalizedStringResource = "Add a Chore"
    static var description = IntentDescription("Opens ChoreStar to add a new chore.")
    static var openAppWhenRun = true

    init() {}

    @MainActor
    func perform() async throws -> some IntentResult {
        DeepLinkRouter.shared.wantNewChore = true
        return .result()
    }
}

// MARK: - Phrases

struct ChoreStarShortcuts: AppShortcutsProvider {
    static var shortcutTileColor: ShortcutTileColor = .purple

    static var appShortcuts: [AppShortcut] {
        AppShortcut(
            intent: CheckOffChoreIntent(),
            phrases: [
                "Check off \(\.$chore) in \(.applicationName)",
                "Mark \(\.$chore) done in \(.applicationName)",
                "Check off a chore in \(.applicationName)",
                "Mark a chore done in \(.applicationName)",
            ],
            shortTitle: "Check Off a Chore",
            systemImageName: "checkmark.circle.fill"
        )
        AppShortcut(
            intent: TodayProgressIntent(),
            phrases: [
                "How are the kids doing in \(.applicationName)",
                "Today's chores in \(.applicationName)",
                "Check \(.applicationName)",
            ],
            shortTitle: "Today's Progress",
            systemImageName: "chart.bar.fill"
        )
        AppShortcut(
            intent: OpenKidModeIntent(),
            phrases: [
                "Open kid mode in \(.applicationName)",
                "Start kid mode in \(.applicationName)",
            ],
            shortTitle: "Kid Mode",
            systemImageName: "figure.child.circle.fill"
        )
        AppShortcut(
            intent: AddChoreIntent(),
            phrases: [
                "Add a chore in \(.applicationName)",
                "New chore in \(.applicationName)",
            ],
            shortTitle: "Add a Chore",
            systemImageName: "plus.circle.fill"
        )
    }
}
