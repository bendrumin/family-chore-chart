import SwiftUI

/// Pick the kids to copy a chore or routine to. Every other kid starts ticked,
/// since the usual case is "they all do this". The sheet runs the copy itself
/// and shows how it went before closing.
struct CopyToKidsSheet: View {
    @EnvironmentObject var manager: SupabaseManager
    @Environment(\.dismiss) var dismiss

    let title: String
    let message: String
    /// Kids who already have it (the one it is copied from).
    let excludeChildIds: Set<UUID>
    let onCopy: ([UUID]) async -> CopyOutcome

    @State private var picked: Set<UUID> = []
    @State private var isCopying = false
    @State private var outcome: CopyOutcome?
    @State private var showingPaywall = false

    private var kids: [Child] { manager.children.filter { !excludeChildIds.contains($0.id) } }

    var body: some View {
        NavigationStack {
            Form {
                Section {
                    if kids.isEmpty {
                        Text("Add another kid first, then you can copy to them.")
                            .foregroundColor(.choreStarTextSecondary)
                    }
                    ForEach(kids) { kid in
                        Toggle(isOn: Binding(
                            get: { picked.contains(kid.id) },
                            set: { on in if on { picked.insert(kid.id) } else { picked.remove(kid.id) } }
                        )) {
                            HStack(spacing: 10) {
                                AvatarView(child: kid, size: 32)
                                Text(kid.name)
                            }
                        }
                    }
                } footer: {
                    Text(message)
                }

                if case .failed(let text) = outcome {
                    Section { Text(text).foregroundColor(.red).font(.subheadline) }
                }
                if case .limit(let text) = outcome {
                    Section {
                        Text(text).font(.subheadline)
                        Button("See Premium") { showingPaywall = true }
                            .fontWeight(.semibold)
                    }
                }
            }
            .navigationTitle(title)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(picked.count > 1 ? String(localized: "Copy to \(picked.count) kids") : String(localized: "Copy")) {
                        copy()
                    }
                    .fontWeight(.semibold)
                    .disabled(picked.isEmpty || isCopying)
                }
            }
            .onAppear { picked = Set(kids.map(\.id)) }
            .alert(
                doneMessage ?? "",
                isPresented: Binding(get: { doneMessage != nil }, set: { if !$0 { dismiss() } })
            ) {
                Button("OK") { dismiss() }
            }
            .sheet(isPresented: $showingPaywall) {
                PaywallView.choreLimit(manager.choreLimit)
            }
        }
    }

    private var doneMessage: String? {
        if case .done(let text) = outcome { return text }
        return nil
    }

    private func copy() {
        isCopying = true
        outcome = nil
        let ids = kids.map(\.id).filter { picked.contains($0) }
        Task {
            let result = await onCopy(ids)
            await MainActor.run {
                isCopying = false
                outcome = result
                if case .done = result { Haptics.success() }
            }
        }
    }
}

/// Every step icon, to pick one by hand.
struct StepIconPickerSheet: View {
    @Environment(\.dismiss) var dismiss
    let stepTitle: String
    let current: String
    let onPick: (String) -> Void

    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 56), spacing: 10)], spacing: 10) {
                    ForEach(StepIconSuggester.pickerIcons, id: \.emoji) { item in
                        Button {
                            onPick(item.emoji)
                            Haptics.light()
                            dismiss()
                        } label: {
                            Text(item.emoji)
                                .font(.system(size: 30))
                                .frame(width: 56, height: 56)
                                .background(
                                    RoundedRectangle(cornerRadius: 12)
                                        .fill(current == item.emoji ? Color.choreStarFill.opacity(0.2) : Color.choreStarBackground)
                                )
                                .overlay(
                                    RoundedRectangle(cornerRadius: 12)
                                        .strokeBorder(current == item.emoji ? Color.choreStarFill : Color.clear, lineWidth: 2)
                                )
                        }
                        .buttonStyle(.plain)
                        .accessibilityLabel(item.key.replacingOccurrences(of: "-", with: " "))
                        .accessibilityAddTraits(current == item.emoji ? .isSelected : [])
                    }
                }
                .padding()
            }
            .navigationTitle(stepTitle.isEmpty ? String(localized: "Step icon") : stepTitle)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
        }
        .presentationDetents([.medium, .large])
    }
}

/// CopyToKidsSheet for a routine: steps, timers and reward, and step pictures
/// on Premium (POST /api/routines/[id]/copy).
struct CopyRoutineSheet: View {
    @EnvironmentObject var manager: SupabaseManager
    let routine: Routine

    var body: some View {
        CopyToKidsSheet(
            title: String(localized: "Copy \"\(routine.name)\""),
            message: String(localized: "Copies the saved routine with its steps, timers and reward. Each kid gets their own copy. Kids who already have a routine with this name are skipped."),
            excludeChildIds: [routine.childId],
            onCopy: { ids in await manager.copyRoutine(routine, to: ids) }
        )
    }
}
