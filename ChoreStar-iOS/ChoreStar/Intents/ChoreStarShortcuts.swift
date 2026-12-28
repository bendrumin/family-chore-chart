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

// MARK: - Routines (2.8.2)

/// One kid's routine. Siri hears "Start Maya's morning routine", so the kid's
/// name rides along as a synonym and in the subtitle for disambiguation when
/// siblings both have a "Morning Routine".
struct RoutineEntity: AppEntity {
    static var typeDisplayRepresentation: TypeDisplayRepresentation = "Routine"
    static var defaultQuery = RoutineEntityQuery()

    let id: String
    let name: String
    let childId: String
    let childName: String

    var displayRepresentation: DisplayRepresentation {
        DisplayRepresentation(
            title: "\(name)",
            subtitle: "\(childName)",
            // Spoken forms, kept verbatim (not catalog keys): "Maya Morning Routine",
            // "Maya's Morning Routine", and the "Morning Routine de Maya" order.
            synonyms: [
                LocalizedStringResource(stringLiteral: "\(childName) \(name)"),
                LocalizedStringResource(stringLiteral: "\(childName)'s \(name)"),
                LocalizedStringResource(stringLiteral: "\(name) \(childName)"),
            ]
        )
    }
}

struct RoutineEntityQuery: EntityStringQuery {
    func entities(for identifiers: [String]) async throws -> [RoutineEntity] {
        await RoutineShortcuts.all().filter { identifiers.contains($0.id) }
    }

    func suggestedEntities() async throws -> [RoutineEntity] {
        await RoutineShortcuts.all()
    }

    func entities(matching string: String) async throws -> [RoutineEntity] {
        await RoutineShortcuts.all().filter { RoutineShortcuts.matches($0, query: string) }
    }
}

enum RoutineShortcuts {
    /// Every active routine the device can see: all kids' for a parent, the
    /// signed-in kid's on a kid device. Loads once when the app has none yet.
    static func all() async -> [RoutineEntity] {
        let manager = SupabaseManager.shared
        if await MainActor.run(body: { manager.routines.isEmpty && !manager.isChildSession }) {
            if !(await MainActor.run { manager.isAuthenticated }) { await manager.checkAuthStatus() }
            if await MainActor.run(body: { manager.isAuthenticated }) { await manager.loadRemoteData() }
        }
        return await MainActor.run {
            entities(routines: manager.routines, children: manager.children, currentChild: manager.currentChild)
        }
    }

    static func entities(routines: [Routine], children: [Child], currentChild: Child?) -> [RoutineEntity] {
        routines.filter(\.isActive).compactMap { routine in
            let kid = children.first(where: { $0.id == routine.childId })
                ?? (currentChild?.id == routine.childId ? currentChild : nil)
            guard let kid else { return nil }
            return RoutineEntity(id: routine.id.uuidString.lowercased(), name: routine.name,
                                 childId: kid.id.uuidString.lowercased(), childName: kid.name)
        }
    }

    /// "morning", "Maya morning" and "Maya's morning routine" all find Maya's Morning Routine.
    static func matches(_ routine: RoutineEntity, query: String) -> Bool {
        let haystack = "\(routine.name) \(routine.childName)".lowercased()
        let words = query.lowercased()
            .replacingOccurrences(of: "'s", with: "")
            .replacingOccurrences(of: "\u{2019}s", with: "")
            .split(whereSeparator: { !$0.isLetter && !$0.isNumber })
            .map(String.init)
            // English, Spanish and Portuguese filler ("rutina de Maya", "rotina da Maya").
            .filter { !["for", "the", "a", "an", "and", "to", "routine", "de", "del", "la", "el", "da", "do", "o"].contains($0) }
        guard !words.isEmpty else { return false }
        return words.allSatisfy { haystack.contains($0) }
    }

    /// Why Siri won't open it, or nil to open the routine.
    @MainActor
    static func blocker(childId: String, manager: SupabaseManager) -> String? {
        guard manager.isChildSession else { return nil }
        guard let current = manager.currentChild else { return nil }
        if current.id.uuidString.lowercased() == childId { return nil }
        return String(localized: "\(current.name) is signed in on this device. Sign out of kid mode to start another kid's routine.")
    }
}

struct StartRoutineIntent: AppIntent {
    static var title: LocalizedStringResource = "Start a Routine"
    static var description = IntentDescription("Opens one of your kid's routines, step by step. On a parent's phone the kid enters their PIN first.")
    static var openAppWhenRun = true

    @Parameter(title: "Routine")
    var routine: RoutineEntity

    static var parameterSummary: some ParameterSummary {
        Summary("Start \(\.$routine)")
    }

    init() {}

    @MainActor
    func perform() async throws -> some IntentResult & ProvidesDialog {
        let manager = SupabaseManager.shared
        if let reason = RoutineShortcuts.blocker(childId: routine.childId, manager: manager) {
            return .result(dialog: IntentDialog(stringLiteral: reason))
        }
        guard let routineId = UUID(uuidString: routine.id), let childId = UUID(uuidString: routine.childId) else {
            return .result(dialog: IntentDialog(stringLiteral: String(localized: "That routine isn't available anymore.")))
        }
        DeepLinkRouter.shared.pendingRoutine = .init(routineId: routineId, childId: childId)
        return .result(dialog: IntentDialog(stringLiteral: String(localized: "Opening \(routine.name) for \(routine.childName).")))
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
            intent: StartRoutineIntent(),
            phrases: [
                "Start \(\.$routine) in \(.applicationName)",
                "Run \(\.$routine) in \(.applicationName)",
                "Start a routine in \(.applicationName)",
            ],
            shortTitle: "Start a Routine",
            systemImageName: "sparkles"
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
