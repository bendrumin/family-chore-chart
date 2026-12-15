import SwiftUI

/// Three-step flow for creating a chore — a lighter path than the full form,
/// which stays in AddEditChoreView for editing. Step 1 picks the child and
/// name (with suggestions), step 2 the look, step 3 the reward. Applying a
/// suggestion fills everything and jumps straight to the review step.
struct AddChoreWizardView: View {
    @EnvironmentObject var manager: SupabaseManager
    @Environment(\.dismiss) var dismiss

    let preselectedChildId: UUID?

    private enum Step: Int, CaseIterable {
        case whoAndWhat = 0
        case style = 1
        case reward = 2

        var title: String {
            switch self {
            case .whoAndWhat: return "Who & What"
            case .style: return "Make It Yours"
            case .reward: return "Reward"
            }
        }
    }

    @State private var step: Step = .whoAndWhat
    @State private var name = ""
    @State private var selectedChild: UUID?
    @State private var rewardDollars: Double = -1
    @State private var category = ChoreCategory.householdChores.rawValue
    @State private var selectedIcon = "📝"
    @State private var selectedColor = "blue"
    @State private var notes = ""
    @State private var daysOfWeek: [Int] = ChoreSchedule.everyDay
    @State private var requiresPhoto = false
    @State private var isSaving = false
    @State private var errorMessage: String?
    @State private var showingUpgradePrompt = false
    @State private var aiSuggestions: [ChoreSuggestion]?
    /// Shared chores (Premium): "none", "rotate" (turns weekly) or "grab" (bonus).
    @State private var shareMode = "none"
    @State private var shareWith: Set<UUID> = []
    @State private var showingPaywall = false

    init(preselectedChildId: UUID? = nil) {
        self.preselectedChildId = preselectedChildId
        _selectedChild = State(initialValue: preselectedChildId)
    }

    #if DEBUG
    /// App Store screenshot tooling (`-chorestar-sharechore`): opens on the
    /// last step with a weekly rotation set up for the first two kids.
    private var debugSharePreview = false
    init(debugSharePreview: Bool) {
        self.init(preselectedChildId: nil)
        self.debugSharePreview = debugSharePreview
        if debugSharePreview {
            _name = State(initialValue: "Unload the dishwasher")
            _selectedIcon = State(initialValue: "🍽️")
            _selectedColor = State(initialValue: "teal")
            _rewardDollars = State(initialValue: 0.5)
            _step = State(initialValue: .reward)
            _shareMode = State(initialValue: "rotate")
        }
    }
    #endif

    // One canonical catalog shared with the web picker — see ChoreIconCatalog.
    private let icons = ChoreIconCatalog.all
    private let colors = ["blue", "green", "orange", "purple", "pink", "red", "yellow", "teal", "indigo", "mint"]

    private let presetCents = [10, 25, 50, 100, 200, 500]
    private let maxRewardCents = 10_000

    private var rewardCents: Int { Int((rewardDollars * 100).rounded()) }

    private func stepCents(for cents: Int) -> Int { cents < 100 ? 5 : 25 }

    private func bumpReward(_ direction: Int) {
        let current = rewardCents
        let next = current + direction * stepCents(for: current)
        rewardDollars = Double(min(maxRewardCents, max(0, next))) / 100.0
    }

    private var suggestions: [ChoreSuggestion] {
        guard let childId = selectedChild,
              let child = manager.children.first(where: { $0.id == childId }) else { return [] }
        let existingNames = manager.chores.filter { $0.childId == childId }.map(\.name)
        let completionRate = manager.calculateWeeklyStats(for: childId).completionRate * 100
        return ChoreSuggestionEngine.suggestions(
            childName: child.name,
            childAge: child.age,
            existingChoreNames: existingNames,
            completionRate: completionRate
        )
    }

    private var displayedSuggestions: [ChoreSuggestion] { aiSuggestions ?? suggestions }

    private var canAdvance: Bool {
        switch step {
        case .whoAndWhat: return selectedChild != nil && !name.trimmingCharacters(in: .whitespaces).isEmpty
        case .style: return true
        case .reward: return !isSaving
        }
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                header
                #if DEBUG
                    .onAppear {
                        guard debugSharePreview, selectedChild == nil, let first = manager.children.first else { return }
                        selectedChild = first.id
                        shareWith = Set(manager.children.map(\.id))
                    }
                #endif

                ScrollViewReader { proxy in
                    ScrollView {
                        Group {
                            switch step {
                            case .whoAndWhat: whoAndWhatStep
                            case .style: styleStep
                            case .reward: rewardStep
                            }
                        }
                        .padding()
                    }
                    #if DEBUG
                    .task {
                        // Screenshot preview: bring the sharing section into view.
                        guard debugSharePreview else { return }
                        try? await Task.sleep(nanoseconds: 1_500_000_000)
                        withAnimation { proxy.scrollTo("share", anchor: .center) }
                    }
                    #endif
                }

                footer
            }
            .background(Color(.systemGroupedBackground))
            .navigationTitle("New Chore")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
            }
            .onAppear {
                // Web parity: on the flat daily rate the per-chore amount is
                // unused, so seed it from the family's daily number instead.
                if rewardDollars < 0 {
                    rewardDollars = manager.isPerChoreRewardMode
                        ? 0.10
                        : Double(manager.familySettings?.dailyRewardCents ?? 7) / 100.0
                }
            }
            .task(id: selectedChild) {
                aiSuggestions = nil
                guard let childId = selectedChild,
                      let child = manager.children.first(where: { $0.id == childId }) else { return }
                let existing = manager.chores.filter { $0.childId == childId }.map(\.name)
                let rate = manager.calculateWeeklyStats(for: childId).completionRate * 100
                aiSuggestions = await manager.fetchAISuggestions(
                    childName: child.name,
                    childAge: child.age,
                    existingChoreNames: existing,
                    completionRate: rate
                )
            }
            // Fallback: entry points open the paywall before this form at the
            // cap, but the count can change while the form is open.
            .sheet(isPresented: $showingUpgradePrompt) {
                PaywallView.choreLimit(manager.choreLimit)
            }
        }
    }

    // MARK: - Chrome

    private var header: some View {
        VStack(spacing: 6) {
            ProgressView(value: Double(step.rawValue + 1), total: Double(Step.allCases.count))
                .tint(.choreStarPrimary)
            HStack {
                Text("Step \(step.rawValue + 1) of \(Step.allCases.count)")
                    .font(.caption)
                    .foregroundColor(.choreStarTextSecondary)
                Spacer()
                Text(step.title)
                    .font(.caption)
                    .fontWeight(.semibold)
                    .foregroundColor(.choreStarTextPrimary)
            }
        }
        .padding(.horizontal)
        .padding(.top, 8)
    }

    private var footer: some View {
        VStack(spacing: 8) {
            if let errorMessage {
                Text(errorMessage)
                    .font(.caption)
                    .foregroundColor(.red)
                    .frame(maxWidth: .infinity, alignment: .leading)
            }

            HStack(spacing: 12) {
                if step != .whoAndWhat {
                    Button {
                        withAnimation { step = Step(rawValue: step.rawValue - 1) ?? .whoAndWhat }
                    } label: {
                        Text("Back")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding()
                            .background(Color.choreStarPrimary.opacity(0.12))
                            .foregroundColor(.choreStarPrimary)
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                    }
                }

                Button {
                    if step == .reward {
                        saveChore()
                    } else {
                        withAnimation { step = Step(rawValue: step.rawValue + 1) ?? .reward }
                    }
                } label: {
                    Group {
                        if isSaving {
                            ProgressView().tint(.white)
                        } else {
                            Text(step == .reward ? "Create Chore" : "Next")
                        }
                    }
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .padding()
                    .background(canAdvance ? Color.choreStarFill : Color.gray.opacity(0.4))
                    .foregroundColor(.white)
                    .clipShape(RoundedRectangle(cornerRadius: 14))
                }
                .disabled(!canAdvance)
            }
        }
        .padding()
        .background(.thinMaterial)
    }

    // MARK: - Step 1: who & what

    private var whoAndWhatStep: some View {
        VStack(alignment: .leading, spacing: 20) {
            VStack(alignment: .leading, spacing: 10) {
                Text("Who is this chore for?")
                    .font(.headline)
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 10) {
                        ForEach(manager.children) { child in
                            let isSelected = selectedChild == child.id
                            Button {
                                selectedChild = child.id
                            } label: {
                                HStack(spacing: 8) {
                                    Circle()
                                        .fill(Color.fromString(child.avatarColor))
                                        .frame(width: 22, height: 22)
                                    Text(child.name)
                                        .fontWeight(.semibold)
                                }
                                .padding(.horizontal, 14)
                                .padding(.vertical, 10)
                                .background(
                                    Capsule().fill(isSelected ? Color.choreStarFill : Color(.secondarySystemGroupedBackground))
                                )
                                .foregroundColor(isSelected ? .white : .choreStarTextPrimary)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
            }

            VStack(alignment: .leading, spacing: 10) {
                Text("What needs doing?")
                    .font(.headline)
                TextField("e.g., Make bed", text: $name)
                    .textFieldStyle(.roundedBorder)
                    .font(.title3)
            }

            if !displayedSuggestions.isEmpty {
                VStack(alignment: .leading, spacing: 10) {
                    Text(aiSuggestions != nil ? "Suggestions · personalized" : "Suggestions")
                        .font(.headline)
                    ForEach(displayedSuggestions.prefix(4)) { suggestion in
                        Button {
                            applySuggestion(suggestion)
                        } label: {
                            HStack(spacing: 12) {
                                AdaptiveIcon(icon: suggestion.icon, fallbackSymbol: "checklist", tint: Color.fromString(selectedColor), iconSize: 24)
                                    .frame(width: 28, height: 28)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text(suggestion.name)
                                        .font(.subheadline)
                                        .fontWeight(.semibold)
                                        .foregroundColor(.choreStarTextPrimary)
                                    Text(suggestion.reason)
                                        .font(.caption)
                                        .foregroundColor(.choreStarTextSecondary)
                                }
                                Spacer()
                                Text(manager.formatMoney(Double(suggestion.rewardCents) / 100.0))
                                    .font(.caption)
                                    .fontWeight(.semibold)
                                    .foregroundColor(.choreStarAccent)
                                Image(systemName: "arrow.right.circle.fill")
                                    .foregroundColor(.choreStarPrimary)
                            }
                            .padding(12)
                            .background(Color(.secondarySystemGroupedBackground))
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
        }
    }

    // MARK: - Step 2: style

    private var styleStep: some View {
        VStack(alignment: .leading, spacing: 20) {
            VStack(alignment: .leading, spacing: 10) {
                Text("Category")
                    .font(.headline)
                Picker("Category", selection: $category) {
                    ForEach(ChoreCategory.allCases) { cat in
                        Text("\(cat.emoji) \(cat.label)").tag(cat.rawValue)
                    }
                }
                .pickerStyle(.menu)
                .padding(10)
                .frame(maxWidth: .infinity, alignment: .leading)
                .background(Color(.secondarySystemGroupedBackground))
                .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            VStack(alignment: .leading, spacing: 10) {
                Text("Pick an icon")
                    .font(.headline)
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 50))], spacing: 12) {
                    ForEach(icons, id: \.self) { icon in
                        IconOption(
                            iconName: icon,
                            color: selectedColor,
                            isSelected: selectedIcon == icon,
                            onTap: { selectedIcon = icon }
                        )
                    }
                }
            }

            VStack(alignment: .leading, spacing: 10) {
                Text("Pick a color")
                    .font(.headline)
                LazyVGrid(columns: [GridItem(.adaptive(minimum: 50))], spacing: 12) {
                    ForEach(colors, id: \.self) { color in
                        SmallColorOption(
                            colorName: color,
                            isSelected: selectedColor == color,
                            onTap: { selectedColor = color }
                        )
                    }
                }
            }
        }
    }

    // MARK: - Step 3: reward & review

    private var rewardStep: some View {
        VStack(alignment: .leading, spacing: 20) {
            // Review card: what's about to be created.
            HStack(spacing: 12) {
                AdaptiveIcon(icon: selectedIcon, fallbackSymbol: "checklist", tint: Color.fromString(selectedColor), iconSize: 30)
                    .frame(width: 44, height: 44)
                    .background(Color.fromString(selectedColor).opacity(0.15))
                    .clipShape(RoundedRectangle(cornerRadius: 10))
                VStack(alignment: .leading, spacing: 2) {
                    Text(name.isEmpty ? "New chore" : name)
                        .font(.headline)
                    if let childId = selectedChild,
                       let child = manager.children.first(where: { $0.id == childId }) {
                        Text("For \(child.name) · \(ChoreCategory.label(for: category))")
                            .font(.caption)
                            .foregroundColor(.choreStarTextSecondary)
                    }
                }
                Spacer()
            }
            .padding(14)
            .background(Color(.secondarySystemGroupedBackground))
            .clipShape(RoundedRectangle(cornerRadius: 14))

            VStack(alignment: .leading, spacing: 10) {
                Text("Reward")
                    .font(.headline)

                HStack {
                    Text(manager.currencySymbol)
                        .font(.title2)
                        .foregroundColor(.choreStarAccent)
                    TextField("0.00", value: $rewardDollars, format: .number)
                        .keyboardType(.decimalPad)
                        .font(.title2)
                        .fontWeight(.semibold)
                    Stepper("", onIncrement: { bumpReward(1) }, onDecrement: { bumpReward(-1) })
                }
                .padding(12)
                .background(Color(.secondarySystemGroupedBackground))
                .clipShape(RoundedRectangle(cornerRadius: 12))

                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ForEach(presetCents, id: \.self) { cents in
                            let isSelected = rewardCents == cents
                            Button {
                                rewardDollars = Double(cents) / 100.0
                            } label: {
                                Text(manager.formatMoney(Double(cents) / 100.0))
                                    .font(.subheadline)
                                    .fontWeight(.bold)
                                    .padding(.horizontal, 14)
                                    .padding(.vertical, 7)
                                    .background(
                                        Capsule().fill(isSelected ? Color.choreStarAccent : Color.choreStarAccent.opacity(0.12))
                                    )
                                    .foregroundColor(isSelected ? .white : .choreStarAccent)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                    .padding(.vertical, 2)
                }

                if !manager.isPerChoreRewardMode {
                    HStack(alignment: .top, spacing: 8) {
                        Image(systemName: "info.circle.fill")
                            .foregroundColor(.choreStarAccent)
                        Text("Your family is on the Flat Daily Rate, so this amount isn't used yet. It's saved, and applies if you switch to Per Chore in Settings.")
                            .font(.caption)
                            .foregroundColor(.choreStarTextSecondary)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
            }

            VStack(alignment: .leading, spacing: 10) {
                Text("Which days?")
                    .font(.headline)
                DaysOfWeekPicker(
                    selection: $daysOfWeek,
                    weekendStyle: WeekendStyle.inferred(familyTimezone: manager.familySettings?.timezone)
                )
                    .padding(12)
                    .background(Color(.secondarySystemGroupedBackground))
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }

            Toggle(isOn: $requiresPhoto) {
                VStack(alignment: .leading, spacing: 2) {
                    HStack(spacing: 8) {
                        Image(systemName: "camera.fill")
                            .foregroundColor(requiresPhoto ? .choreStarAccent : .choreStarTextSecondary)
                        Text("Ask for a photo")
                            .font(.headline)
                    }
                    Text("Kids snap a picture when they check this off; it waits for your OK.")
                        .font(.caption)
                        .foregroundColor(.choreStarTextSecondary)
                }
            }
            .padding(12)
            .background(Color(.secondarySystemGroupedBackground))
            .clipShape(RoundedRectangle(cornerRadius: 12))

            if manager.children.count >= 2 {
                shareSection
                    .id("share")
            }

            VStack(alignment: .leading, spacing: 10) {
                Text("Notes (optional)")
                    .font(.headline)
                TextField("Anything your kid should know?", text: $notes, axis: .vertical)
                    .lineLimit(3...5)
                    .padding(12)
                    .background(Color(.secondarySystemGroupedBackground))
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
    }

    /// Other kids: "Every kid does it" (free, an ordinary copy each), or a
    /// shared chore with weekly turns or a bonus race (Premium; a free family
    /// picking one sees the paywall instead). Same four options as the web.
    private var shareSection: some View {
        VStack(alignment: .leading, spacing: 10) {
            HStack(spacing: 6) {
                Image(systemName: "person.2.fill")
                    .foregroundColor(shareMode == "none" ? .choreStarTextSecondary : .choreStarAccent)
                Text("Other kids")
                    .font(.headline)
            }
            VStack(spacing: 0) {
                shareOption("none", title: String(localized: "Just this kid"), premium: false)
                Divider()
                shareOption("each", title: String(localized: "Every kid does it"), premium: false)
                Divider()
                shareOption("rotate", title: String(localized: "Take turns weekly"), premium: true)
                Divider()
                shareOption("grab", title: String(localized: "Bonus"), premium: true)
            }
            Text(shareMode == "each"
                 ? String(localized: "Each kid gets their own copy to check off.")
                 : shareMode == "rotate"
                    ? String(localized: "One kid each week, switching every Sunday. Each kid keeps what they earn on their turn.")
                    : shareMode == "grab"
                        ? String(localized: "Every kid you pick sees it; the first to finish it that day earns the reward.")
                        : String(localized: "Give every kid their own copy, rotate it weekly, or post a bonus chore the fastest kid earns."))
                .font(.caption)
                .foregroundColor(.choreStarTextSecondary)
                .fixedSize(horizontal: false, vertical: true)
            if shareMode != "none" {
                ForEach(manager.children) { child in
                    let isThisKid = child.id == selectedChild
                    Toggle(isOn: Binding(
                        get: { isThisKid || shareWith.contains(child.id) },
                        set: { on in if on { shareWith.insert(child.id) } else { shareWith.remove(child.id) } }
                    )) {
                        Text(isThisKid
                             ? (shareMode == "rotate" ? String(localized: "\(child.name) (first)") : String(localized: "\(child.name) (this kid)"))
                             : child.name)
                    }
                    .disabled(isThisKid)
                }
            }
        }
        .padding(12)
        .background(Color(.secondarySystemGroupedBackground))
        .clipShape(RoundedRectangle(cornerRadius: 12))
        .sheet(isPresented: $showingPaywall) {
            PaywallView(source: "shared_chores")
        }
    }

    private func shareOption(_ mode: String, title: String, premium: Bool) -> some View {
        let locked = premium && !manager.isPremium
        let selected = shareMode == mode
        return Button {
            if locked {
                showingPaywall = true
                return
            }
            shareMode = mode
            if mode != "none", shareWith.isEmpty { shareWith = Set(manager.children.map(\.id)) }
            Haptics.light()
        } label: {
            HStack {
                Image(systemName: selected ? "largecircle.fill.circle" : "circle")
                    .foregroundColor(selected ? .choreStarAccent : .choreStarTextSecondary)
                Text(title)
                    .foregroundColor(.choreStarTextPrimary)
                Spacer()
                if locked {
                    Image(systemName: "crown.fill")
                        .font(.caption)
                        .foregroundColor(.choreStarAccent)
                        .accessibilityLabel("Premium")
                }
            }
            .padding(.vertical, 10)
            .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? .isSelected : [])
    }

    // MARK: - Actions

    private func applySuggestion(_ suggestion: ChoreSuggestion) {
        name = suggestion.name
        rewardDollars = Double(suggestion.rewardCents) / 100.0
        category = suggestion.editorCategory
        selectedIcon = suggestion.icon

        UIImpactFeedbackGenerator(style: .light).impactOccurred()

        // A suggestion carries name, category, icon, and reward — everything
        // except the finishing touches — so skip straight to review.
        withAnimation { step = .reward }
    }

    private func saveChore() {
        guard let childId = selectedChild else { return }

        if shareMode == "each" {
            // One plain copy per kid, in one statement, so the free-plan cap
            // takes all of it or none.
            let ids = [childId] + manager.children.map(\.id).filter { $0 != childId && shareWith.contains($0) }
            let template = CopyToKids.ChoreTemplate(
                name: name, rewardCents: rewardCents, category: category, icon: selectedIcon, color: selectedColor,
                notes: notes.isEmpty ? nil : notes, daysOfWeek: daysOfWeek, requiresPhoto: requiresPhoto
            )
            isSaving = true
            errorMessage = nil
            Task {
                let outcome = await manager.copyChores([template], to: ids)
                await MainActor.run {
                    isSaving = false
                    switch outcome {
                    case .done: dismiss()
                    case .limit: showingUpgradePrompt = true
                    case .failed(let text): errorMessage = text
                    }
                }
            }
            return
        }

        if shareMode != "none" {
            // This kid first: they take the first turn of a rotation.
            let others = manager.children.map(\.id).filter { $0 != childId && shareWith.contains($0) }
            guard !others.isEmpty else {
                errorMessage = String(localized: "Pick at least one more kid to share with.")
                return
            }
            isSaving = true
            errorMessage = nil
            Task {
                let err = await manager.createSharedChore(
                    name: name.trimmingCharacters(in: .whitespaces),
                    childIds: [childId] + others,
                    mode: shareMode,
                    rewardCents: rewardCents,
                    category: category,
                    icon: selectedIcon,
                    daysOfWeek: daysOfWeek,
                    requiresPhoto: requiresPhoto
                )
                await MainActor.run {
                    if let err {
                        errorMessage = err
                        isSaving = false
                    } else {
                        dismiss()
                    }
                }
            }
            return
        }

        if manager.chores.count >= manager.choreLimit {
            showingUpgradePrompt = true
            return
        }

        isSaving = true
        errorMessage = nil

        Task {
            do {
                try await manager.createChore(
                    name: name.trimmingCharacters(in: .whitespaces),
                    childId: childId,
                    rewardCents: rewardCents,
                    category: category,
                    icon: selectedIcon,
                    color: selectedColor,
                    notes: notes.isEmpty ? nil : notes,
                    daysOfWeek: daysOfWeek,
                    requiresPhoto: requiresPhoto
                )
                await MainActor.run {
                    dismiss()
                }
            } catch {
                await MainActor.run {
                    errorMessage = "Error: \(error.localizedDescription)"
                    isSaving = false
                }
            }
        }
    }
}

#Preview {
    AddChoreWizardView()
        .environmentObject(SupabaseManager.shared)
        .environmentObject(ThemeManager.shared)
}
