import SwiftUI

/// Three chores picked for a kid's age, ticked by default, added with one tap.
///
/// Shown right after a parent adds a kid, and from the getting-started card's
/// chores step. The setup funnel's biggest drop (October to November 2026:
/// 44 of 113 families) was a kid added and then no chores, at an empty
/// screen where the parent had to invent them. Picks come from the same
/// rule-based engine as the chore wizard, so they are age-filtered and
/// seasonal, and never repeat a chore the kid already has.
struct StarterChoresView: View {
    @EnvironmentObject var manager: SupabaseManager
    let child: Child
    /// Called when the parent adds the chores or skips; the presenter closes.
    let onDone: () -> Void

    @State private var picks: [ChoreSuggestion] = []
    @State private var chosen: Set<String> = []
    @State private var isSaving = false
    @State private var errorMessage: String?
    @State private var showingWizard = false
    @State private var showingPaywall = false

    static let count = 3

    static func picks(for child: Child, existing: [String]) -> [ChoreSuggestion] {
        ChoreSuggestionEngine.suggestions(childName: child.name, childAge: child.age, existingChoreNames: existing, completionRate: 0, count: count)
    }

    private var firstName: String { child.name.split(separator: " ").first.map(String.init) ?? child.name }

    var body: some View {
        List {
            Section {
                ForEach(picks) { pick in
                    Button {
                        if chosen.contains(pick.name) { chosen.remove(pick.name) } else { chosen.insert(pick.name) }
                    } label: {
                        HStack(spacing: 14) {
                            Text(pick.icon).font(.system(size: 28)).accessibilityHidden(true)
                            VStack(alignment: .leading, spacing: 2) {
                                Text(pick.name)
                                    .font(.body.weight(.semibold))
                                    .foregroundColor(.choreStarTextPrimary)
                                Text(manager.formatMoney(Double(pick.rewardCents) / 100.0))
                                    .font(.caption)
                                    .foregroundColor(.choreStarTextSecondary)
                            }
                            Spacer()
                            Image(systemName: chosen.contains(pick.name) ? "checkmark.circle.fill" : "circle")
                                .font(.system(size: 24))
                                .foregroundColor(chosen.contains(pick.name) ? .choreStarPrimary : .choreStarTextSecondary.opacity(0.4))
                        }
                        .padding(.vertical, 4)
                        .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(chosen.contains(pick.name) ? .isSelected : [])
                }
            } header: {
                Text("Picked for \(firstName)'s age. Change any of them later.")
                    .textCase(nil)
            } footer: {
                VStack(alignment: .leading, spacing: 8) {
                    Text("Each one shows up every day. Rewards are suggestions; set your own anytime.")
                    if let errorMessage {
                        Text(errorMessage).foregroundColor(.red)
                    }
                }
            }

            Section {
                Button {
                    Task { await add() }
                } label: {
                    HStack {
                        Spacer()
                        Text(isSaving ? String(localized: "Adding…") : addTitle)
                            .font(.headline)
                            .foregroundColor(.white)
                        Spacer()
                    }
                    .padding(.vertical, 6)
                }
                .listRowBackground(chosen.isEmpty ? Color.choreStarFill.opacity(0.4) : Color.choreStarFill)
                .disabled(chosen.isEmpty || isSaving)
                .accessibilityIdentifier("starterChores.add")

                Button(String(localized: "Write my own instead")) { showingWizard = true }
                    .frame(maxWidth: .infinity)
                    .foregroundColor(.choreStarPrimary)
            }
        }
        .navigationTitle(String(localized: "\(firstName)'s first chores"))
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .cancellationAction) {
                Button(String(localized: "Skip")) { onDone() }
                    .accessibilityIdentifier("starterChores.skip")
            }
        }
        .sheet(isPresented: $showingWizard, onDismiss: {
            // Wrote their own: nothing left to pick here.
            if manager.chores.contains(where: { $0.childId == child.id }) { onDone() }
        }) {
            AddChoreWizardView(preselectedChildId: child.id)
        }
        .sheet(isPresented: $showingPaywall) { PaywallView.choreLimit(manager.choreLimit) }
        .onAppear {
            guard picks.isEmpty else { return }
            let existing = manager.chores.filter { $0.childId == child.id }.map(\.name)
            picks = Self.picks(for: child, existing: existing)
            chosen = Set(picks.map(\.name))
        }
    }

    private var addTitle: String {
        chosen.count == 1 ? String(localized: "Add 1 chore") : String(localized: "Add \(chosen.count) chores")
    }

    private func add() async {
        let selected = picks.filter { chosen.contains($0.name) }
        // The free plan's chore cap counts every kid's chores.
        if manager.chores.count + selected.count > manager.choreLimit {
            showingPaywall = true
            return
        }
        isSaving = true
        errorMessage = nil
        do {
            for pick in selected {
                try await manager.createChore(
                    name: pick.name,
                    childId: child.id,
                    rewardCents: pick.rewardCents,
                    category: pick.editorCategory,
                    icon: pick.icon,
                    color: child.avatarColor,
                    notes: nil
                )
            }
            Haptics.success()
            onDone()
        } catch {
            errorMessage = String(localized: "Couldn't add the chores. Check your connection and try again.")
            isSaving = false
        }
    }
}
