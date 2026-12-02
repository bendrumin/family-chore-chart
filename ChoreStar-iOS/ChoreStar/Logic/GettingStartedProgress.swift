import Foundation

/// The setup-funnel state behind the dashboard's getting-started card.
/// Pure so the step logic is unit-testable; the view derives one of these
/// from SupabaseManager's published state.
///
/// Same five steps, in the same order, as the web card
/// (components/dashboard/getting-started-card.tsx, September 26, 2026): the
/// kid gets their own login BEFORE the first check-off, because a parent
/// ticking the box is not the habit that keeps a family. Families with chores
/// and a kid PIN were active a month later far more often (December 2026:
/// 25% against 4%), and families with a routine about 2.6 times as often.
struct GettingStartedProgress: Equatable {
    let hasKids: Bool
    let hasChores: Bool
    var hasPin: Bool = false
    let hasCompletion: Bool
    var hasRoutine: Bool = false

    init(hasKids: Bool, hasChores: Bool, hasPin: Bool = false, hasCompletion: Bool, hasRoutine: Bool = false) {
        self.hasKids = hasKids
        self.hasChores = hasChores
        self.hasPin = hasPin
        self.hasCompletion = hasCompletion
        self.hasRoutine = hasRoutine
    }

    static let stepCount = 5

    var allDone: Bool { steps.allSatisfy { $0 } }

    /// Step states in display order: add a kid, give them chores, their own
    /// login, first check-off, a routine.
    var steps: [Bool] { [hasKids, hasChores, hasPin, hasCompletion, hasRoutine] }

    /// The first incomplete step (0-based), or nil when the funnel is done.
    var nextStep: Int? { steps.firstIndex(of: false) }
}
