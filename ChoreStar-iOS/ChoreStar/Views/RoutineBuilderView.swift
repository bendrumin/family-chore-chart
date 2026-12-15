import SwiftUI

struct RoutineBuilderView: View {
    @EnvironmentObject var manager: SupabaseManager
    @Environment(\.dismiss) var dismiss
    
    var existingRoutine: Routine?
    
    @State private var name = ""
    @State private var selectedChildId: UUID?
    @State private var selectedType: RoutineType = .morning
    @State private var selectedIcon = "sunrise.fill"
    @State private var selectedColor = "#f59e0b"
    @State private var rewardCents = 7
    @State private var steps: [EditableStep] = []
    @State private var isSaving = false
    @State private var errorMessage: String?
    @State private var showingTemplatePaywall = false
    // Routine upgrades (032)
    @State private var autoReadAloud = false
    @State private var finishByMinutes = 0
    @State private var originalTargetSeconds: Int?
    @State private var showingAI = false
    @State private var upgradePaywallSource: String?
    @State private var aiNote: String?
    @State private var iconPickerIndex: Int?
    @State private var showingCopy = false
    
    struct EditableStep: Identifiable {
        let id: UUID
        var title: String
        var icon: String
        var durationMinutes: Int?
        /// A picture for the step (Premium): its storage path and a preview URL.
        var imagePath: String? = nil
        var imageURL: URL? = nil
        /// The icon came from the title, so a new title may replace it.
        /// Builder-only; never saved.
        var iconSuggested = false
    }
    
    private var isEditing: Bool { existingRoutine != nil }
    
    private let availableIcons = [
        "sunrise.fill", "moon.stars.fill", "backpack.fill", "star.fill",
        "hands.sparkles.fill", "fork.knife", "book.fill", "figure.walk",
        "mouth.fill", "tshirt.fill", "shower.fill", "bed.double.fill",
        "gamecontroller.fill", "music.note", "paintbrush.fill", "pencil",
        "trash.fill", "leaf.fill", "heart.fill", "bolt.fill",
        "clock.fill", "bell.fill", "house.fill", "car.fill",
    ]
    
    private let availableColors = [
        "#f59e0b", "#8b5cf6", "#10b981", "#6366f1",
        "#ef4444", "#ec4899", "#14b8a6", "#f97316",
    ]
    
    var body: some View {
        NavigationStack {
            Form {
                if !isEditing {
                    templatesSection
                }
                
                detailsSection
                stepsSection
                extrasSection

                if existingRoutine != nil, manager.children.count > 1 {
                    Section {
                        Button {
                            showingCopy = true
                        } label: {
                            Label("Copy to other kids", systemImage: "doc.on.doc")
                        }
                    } footer: {
                        Text("Copies the saved routine. Save your changes first if you want them copied too.")
                    }
                }
                
                if let errorMessage = errorMessage {
                    Section {
                        Text(errorMessage)
                            .foregroundColor(.red)
                            .font(.subheadline)
                    }
                }
            }
            // On the Form itself, not inside the steps ForEach: a sheet on
            // lazy Form rows can tear down the builder sheet that presents it.
            .sheet(isPresented: Binding(get: { iconPickerIndex != nil }, set: { if !$0 { iconPickerIndex = nil } })) {
                if let index = iconPickerIndex, steps.indices.contains(index) {
                    StepIconPickerSheet(stepTitle: steps[index].title, current: steps[index].icon) { icon in
                        guard steps.indices.contains(index) else { return }
                        steps[index].icon = icon
                        steps[index].iconSuggested = false
                    }
                }
            }
            .sheet(isPresented: $showingCopy) {
                if let existing = existingRoutine {
                    CopyRoutineSheet(routine: existing)
                        .environmentObject(manager)
                }
            }
            .navigationTitle(isEditing ? "Edit Routine" : "New Routine")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button(isEditing ? "Save" : "Create") {
                        saveRoutine()
                    }
                    .disabled(isSaving || name.isEmpty || selectedChildId == nil || steps.isEmpty)
                    .fontWeight(.bold)
                }
            }
            .onAppear {
                if let routine = existingRoutine {
                    name = routine.name
                    selectedChildId = routine.childId
                    selectedType = RoutineType(rawValue: routine.type) ?? .custom
                    selectedIcon = routine.icon
                    selectedColor = routine.color
                    rewardCents = routine.rewardCents
                    autoReadAloud = routine.autoReadAloud
                    originalTargetSeconds = routine.targetDurationSeconds
                    finishByMinutes = (routine.targetDurationSeconds ?? 0) / 60
                    steps = routine.steps.map { step in
                        EditableStep(
                            id: step.id,
                            title: step.title,
                            icon: step.icon,
                            durationMinutes: step.durationSeconds.map { $0 / 60 },
                            imagePath: step.imagePath,
                            imageURL: step.imageURL
                        )
                    }
                } else if selectedChildId == nil {
                    selectedChildId = manager.children.first?.id
                }
            }
        }
    }
    
    // MARK: - Templates
    
    private var templatesSection: some View {
        Section("Quick Start Templates") {
            Button {
                if manager.isPremium { showingAI = true } else { upgradePaywallSource = RoutineUpgrades.paywallAI }
            } label: {
                HStack {
                    Label("Build with AI", systemImage: "sparkles")
                        .fontWeight(.semibold)
                    Spacer()
                    if !manager.isPremium {
                        Image(systemName: "crown.fill")
                            .foregroundColor(.choreStarAccent)
                            .accessibilityLabel("Premium")
                    }
                }
            }
            if let aiNote {
                Text(aiNote)
                    .font(.caption)
                    .foregroundColor(.choreStarTextSecondary)
            }

            LazyVGrid(columns: [GridItem(.adaptive(minimum: 150, maximum: 260), spacing: 12)], spacing: 12) {
                ForEach(RoutineTemplate.library, id: \.name) { template in
                    // The Premium library shows to everyone; a free family
                    // tapping one sees the paywall instead.
                    let locked = template.premium && !manager.isPremium
                    Button {
                        if locked { showingTemplatePaywall = true } else { applyTemplate(template) }
                    } label: {
                        VStack(spacing: 8) {
                            AdaptiveIcon(icon: template.icon, fallbackSymbol: "list.bullet", tint: Color.fromHex(template.type.defaultColor), iconSize: 26)
                                .overlay(alignment: .topTrailing) {
                                    if template.premium {
                                        Image(systemName: "crown.fill")
                                            .font(.caption2)
                                            .foregroundColor(.choreStarAccent)
                                            .offset(x: 10, y: -6)
                                            .accessibilityLabel("Premium")
                                    }
                                }

                            Text(RoutineTemplate.localizedName(template.name))
                                .font(.caption)
                                .fontWeight(.semibold)
                                .foregroundColor(.choreStarTextPrimary)
                                .multilineTextAlignment(.center)
                        }
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 16)
                        .background(Color.fromHex(template.type.defaultColor).opacity(0.1))
                        .cornerRadius(12)
                        .overlay(
                            RoundedRectangle(cornerRadius: 12)
                                .strokeBorder(Color.fromHex(template.type.defaultColor).opacity(0.3), lineWidth: 1)
                        )
                    }
                    .buttonStyle(PlainButtonStyle())
                    .opacity(locked ? 0.75 : 1)
                }
            }
        }
        .sheet(isPresented: $showingTemplatePaywall) {
            PaywallView(source: "routine_templates")
        }
        .sheet(isPresented: $showingAI) {
            BuildWithAISheet(childId: selectedChildId, routineType: selectedType.rawValue, onDraft: applyDraft)
                .environmentObject(manager)
        }
    }

    // MARK: - Extras (032)

    private var extrasSection: some View {
        Section {
            Toggle(isOn: $autoReadAloud) {
                Label("Read each step aloud", systemImage: "speaker.wave.2.fill")
            }
            if manager.isPremium {
                Stepper(value: $finishByMinutes, in: 0...120) {
                    HStack {
                        Label("Finish by", systemImage: "hourglass")
                        Spacer()
                        Text(finishByMinutes > 0 ? String(localized: "\(finishByMinutes) min") : String(localized: "Off"))
                            .foregroundColor(.choreStarTextSecondary)
                            .monospacedDigit()
                    }
                }
                if finishByMinutes == 0,
                   let suggested = RoutineUpgrades.suggestedTargetSeconds(stepDurations: steps.map { $0.durationMinutes.map { $0 * 60 } }) {
                    Button("Use \(suggested / 60) min (the step timers plus a little)") { finishByMinutes = suggested / 60 }
                        .font(.caption)
                }
            } else {
                PremiumUpsellCard(
                    title: "Finish-by timer",
                    message: "A calm bar for the whole routine. No fail state; finishing early is celebrated.",
                    source: RoutineUpgrades.paywallTimer,
                    icon: "hourglass"
                )
                if originalTargetSeconds != nil {
                    Button("Remove the finish-by time", role: .destructive) {
                        finishByMinutes = 0
                        originalTargetSeconds = nil
                    }
                }
            }
        } header: {
            Text("For younger kids")
        } footer: {
            Text("Read-aloud uses the device's voice. Pictures on steps help kids who don't read yet.")
        }
        .sheet(isPresented: Binding(get: { upgradePaywallSource != nil }, set: { if !$0 { upgradePaywallSource = nil } })) {
            PaywallView(source: upgradePaywallSource ?? RoutineUpgrades.paywallAI)
        }
    }

    private func applyDraft(_ response: RoutineUpgrades.DraftResponse) {
        let draft = response.draft
        name = draft.name
        if let type = RoutineType(rawValue: draft.type) {
            selectedType = type
            selectedIcon = type.systemImage
        }
        if draft.color.hasPrefix("#") { selectedColor = draft.color }
        steps = draft.steps.map { step in
            EditableStep(
                id: UUID(),
                title: step.title,
                icon: RoutineUpgrades.builderIcon(forDraftIcon: step.icon),
                durationMinutes: step.duration_seconds.flatMap { $0 > 0 ? max(1, Int((Double($0) / 60).rounded())) : nil }
            )
        }
        aiNote = response.source == "templates"
            ? String(localized: "The AI is busy, so this draft comes from our templates. Change anything you like.")
            : draft.tip
    }
    
    // MARK: - Details
    
    private var detailsSection: some View {
        Section("Routine Details") {
            TextField("Routine Name", text: $name)
            
            Picker("Assign To", selection: $selectedChildId) {
                ForEach(manager.children) { child in
                    Text(child.name).tag(child.id as UUID?)
                }
            }
            
            Picker("Type", selection: $selectedType) {
                ForEach(RoutineType.allCases, id: \.self) { type in
                    Label(type.displayName, systemImage: type.systemImage)
                        .tag(type)
                }
            }
            .onChange(of: selectedType) { _, newValue in
                selectedColor = newValue.defaultColor
                selectedIcon = newValue.systemImage
            }
            
            // Icon picker
            VStack(alignment: .leading, spacing: 8) {
                Text("Icon")
                    .font(.subheadline)
                    .foregroundColor(.choreStarTextSecondary)
                
                LazyVGrid(columns: Array(repeating: GridItem(.flexible()), count: 8), spacing: 8) {
                    ForEach(availableIcons, id: \.self) { icon in
                        Button {
                            selectedIcon = icon
                        } label: {
                            Image(systemName: icon)
                                .font(.body)
                                .foregroundColor(selectedIcon == icon ? .white : .choreStarTextPrimary)
                                .frame(width: 36, height: 36)
                                .background(selectedIcon == icon ? Color.choreStarFill : Color.choreStarBackground)
                                .cornerRadius(8)
                        }
                        .buttonStyle(PlainButtonStyle())
                    }
                }
            }
            
            // Color picker
            VStack(alignment: .leading, spacing: 8) {
                Text("Color")
                    .font(.subheadline)
                    .foregroundColor(.choreStarTextSecondary)
                
                HStack(spacing: 8) {
                    ForEach(availableColors, id: \.self) { color in
                        Button {
                            selectedColor = color
                        } label: {
                            Circle()
                                .fill(Color.fromHex(color))
                                .frame(width: 32, height: 32)
                                .overlay(
                                    Circle()
                                        .strokeBorder(Color.white, lineWidth: selectedColor == color ? 3 : 0)
                                )
                                .overlay(
                                    Circle()
                                        .strokeBorder(Color.fromHex(color).opacity(0.5), lineWidth: selectedColor == color ? 1 : 0)
                                        .padding(-2)
                                )
                        }
                        .buttonStyle(PlainButtonStyle())
                    }
                }
            }
            
            Stepper("Reward: \(rewardCents)¢ ($\(String(format: "%.2f", Double(rewardCents) / 100.0)))",
                    value: $rewardCents, in: 1...100)
        }
    }
    
    // MARK: - Steps
    
    private var stepsSection: some View {
        Section("Steps (\(steps.count))") {
            if steps.isEmpty {
                HStack {
                    Spacer()
                    VStack(spacing: 8) {
                        Image(systemName: "list.number")
                            .font(.title)
                            .foregroundColor(.choreStarTextSecondary)
                        Text("Add at least one step")
                            .font(.subheadline)
                            .foregroundColor(.choreStarTextSecondary)
                    }
                    .padding(.vertical, 20)
                    Spacer()
                }
            }
            
            ForEach(Array(steps.enumerated()), id: \.element.id) { index, step in
                HStack(spacing: 12) {
                    // The step's icon, tappable: pick any icon, or keep the
                    // one suggested from the title.
                    Button {
                        iconPickerIndex = index
                    } label: {
                        AdaptiveIcon(icon: steps[index].icon, fallbackSymbol: "circle", tint: .choreStarTextSecondary, iconSize: 22)
                            .font(.title3)
                            .frame(width: 40, height: 40)
                            .background(
                                RoundedRectangle(cornerRadius: 10)
                                    .strokeBorder(Color.fromHex(selectedColor).opacity(0.6), style: StrokeStyle(lineWidth: 1.5, dash: [4, 3]))
                            )
                    }
                    .buttonStyle(.borderless)
                    .accessibilityLabel(String(localized: "Change icon for step \(index + 1): \(steps[index].title)"))
                    
                    VStack(alignment: .leading, spacing: 4) {
                        TextField("Step title", text: Binding(
                            get: { steps[index].title },
                            set: { setStepTitle(index, $0) }
                        ))
                        .font(.subheadline)
                        
                        HStack {
                            if let minutes = steps[index].durationMinutes, minutes > 0 {
                                Text("\(minutes) min")
                                    .font(.caption)
                                    .foregroundColor(.choreStarTextSecondary)
                            }
                        }
                    }
                    
                    Spacer()

                    StepPhotoButton(
                        childId: selectedChildId,
                        imageURL: steps[index].imageURL,
                        hasImage: steps[index].imagePath != nil,
                        onUploaded: { path, url in
                            guard steps.indices.contains(index) else { return }
                            steps[index].imagePath = path
                            steps[index].imageURL = url
                        },
                        onRemove: {
                            guard steps.indices.contains(index) else { return }
                            steps[index].imagePath = nil
                            steps[index].imageURL = nil
                        }
                    )
                    
                    Stepper("", value: Binding(
                        get: { steps[index].durationMinutes ?? 0 },
                        set: { steps[index].durationMinutes = $0 > 0 ? $0 : nil }
                    ), in: 0...60)
                    .labelsHidden()
                    .frame(width: 94)
                }
            }
            .onDelete { indexSet in
                steps.remove(atOffsets: indexSet)
            }
            .onMove { source, destination in
                steps.move(fromOffsets: source, toOffset: destination)
            }
            Button {
                steps.append(EditableStep(id: UUID(), title: "", icon: "📝", durationMinutes: nil))
            } label: {
                Label("Add Step", systemImage: "plus.circle.fill")
                    .foregroundColor(.choreStarPrimary)
            }
        }
    }
    
    // MARK: - Actions

    /// A typed title suggests an icon, until the parent picks one themselves.
    private func setStepTitle(_ index: Int, _ title: String) {
        guard steps.indices.contains(index) else { return }
        steps[index].title = title
        if let next = StepIconSuggester.iconAfterTitleChange(
            title: title, currentIcon: steps[index].icon, wasSuggested: steps[index].iconSuggested
        ) {
            steps[index].icon = next.icon
            steps[index].iconSuggested = next.suggested
        }
    }
    
    private func applyTemplate(_ template: RoutineTemplate) {
        name = template.name
        selectedType = template.type
        selectedIcon = template.icon
        selectedColor = template.type.defaultColor
        
        steps = template.steps.map { step in
            EditableStep(
                id: UUID(),
                title: step.title,
                icon: step.icon,
                durationMinutes: step.durationSeconds.map { $0 / 60 }
            )
        }
    }
    
    private func saveRoutine() {
        guard let childId = selectedChildId else { return }
        let validSteps = steps.filter { !$0.title.isEmpty }
        guard !validSteps.isEmpty else {
            errorMessage = "Add at least one step with a title."
            return
        }
        
        isSaving = true
        errorMessage = nil
        
        let stepData = validSteps.map { step in
            SupabaseManager.RoutineStepInput(
                title: step.title,
                icon: step.icon,
                durationSeconds: step.durationMinutes.map { $0 * 60 },
                imagePath: step.imagePath
            )
        }
        let target = RoutineUpgrades.targetSeconds(fromMinutes: finishByMinutes)
        
        Task {
            do {
                if let existing = existingRoutine {
                    try await manager.updateRoutine(
                        routineId: existing.id,
                        name: name,
                        childId: childId,
                        type: selectedType.rawValue,
                        icon: selectedIcon,
                        color: selectedColor,
                        rewardCents: rewardCents,
                        stepInputs: stepData,
                        autoReadAloud: autoReadAloud == existing.autoReadAloud ? nil : autoReadAloud,
                        finishBy: RoutineUpgrades.FinishByChange.from(before: existing.targetDurationSeconds, after: target)
                    )
                } else {
                    try await manager.createRoutine(
                        name: name,
                        childId: childId,
                        type: selectedType.rawValue,
                        icon: selectedIcon,
                        color: selectedColor,
                        rewardCents: rewardCents,
                        stepInputs: stepData,
                        autoReadAloud: autoReadAloud,
                        targetDurationSeconds: target
                    )
                }
                
                await MainActor.run {
                    dismiss()
                }
            } catch {
                await MainActor.run {
                    errorMessage = "Failed to save: \(error.localizedDescription)"
                    isSaving = false
                }
            }
        }
    }
}

#Preview {
    RoutineBuilderView()
        .environmentObject(SupabaseManager.shared)
}
