import SwiftUI
import TipKit

/// TipKit: teaches the swipe-to-complete gesture on first visits.
struct SwipeToCompleteTip: Tip {
    var title: Text {
        Text("Swipe to complete")
    }

    var message: Text? {
        Text("Swipe a chore to the right to check it off, or drag with a long press to reorder.")
    }

    var image: Image? {
        Image(systemName: "hand.draw.fill")
    }
}

struct ChoresView: View {
    @EnvironmentObject var manager: SupabaseManager
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @State private var selectedFilter: ChoreFilter = .all
    /// The iPhone Duo's fold while half-open, in the switcher row's and the
    /// card grid's own coordinates.
    @State private var screenFold: CGRect?
    @State private var gridFold: CGRect?
    @State private var showingAddChore = false
    @State private var showingChoreLimitPaywall = false
    // Chore being edited. Presented from the LIST, not from inside a row:
    // a row-owned sheet dies with its row when loadRemoteData() replaces
    // the chores array after saving, which intermittently crashed mid-
    // dismissal. sheet(item:) at this level survives any list rebuild.
    @State private var editingChore: Chore?
    // Delete confirmation is lifted for the same reason — a row-owned alert
    // dies (or re-binds to a NEIGHBORING row, deleting the wrong chore) when
    // the array refreshes underneath it.
    @State private var choreToDelete: Chore?
    @State private var deleteErrorText: String?
    @State private var selectedTab: ChoresTab = ChoresView.initialSegment()
    @State private var searchText = ""
    // Week segment: which child's week is showing. Falls back to the first
    // child, so it self-heals if the selected child is deleted.
    @State private var selectedWeekChildId: UUID?

    /// Chores segment: which child's chores are listed; nil is everyone.
    @State private var selectedChildId: UUID?
    @Environment(\.colorScheme) private var colorScheme

    enum ChoresTab: String, CaseIterable {
        case chores = "Chores"
        case routines = "Routines"
        case week = "Week"
    }

    /// DEBUG-only: `-chorestar-tab routines` opens the Routines segment for
    /// screenshot tooling (which can't tap the segmented control).
    static func initialSegment() -> ChoresTab {
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("routines") { return .routines }
        if ProcessInfo.processInfo.arguments.contains("week") { return .week }
        #endif
        return .chores
    }

    enum ChoreFilter: String, CaseIterable {
        case all = "All"
        case pending = "Pending"
        case completed = "Completed"
    }

    private var navigationTitle: String {
        switch selectedTab {
        case .chores: return "Chores"
        case .routines: return "Routines"
        case .week: return "This Week"
        }
    }

    // MARK: - Week segment

    private var weekChild: Child? {
        manager.children.first(where: { $0.id == selectedWeekChildId }) ?? manager.children.first
    }

    private var weekContent: some View {
        VStack(spacing: 0) {
            if let child = weekChild {
                if manager.children.count > 1 {
                    childSwitcher(selected: child)
                }
                WeekCalendarView(child: child)
                    // Fresh view state (mode picker, celebrations) per child
                    .id(child.id)
            } else {
                weekEmptyState
            }
        }
    }

    private func childSwitcher(selected: Child) -> some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 8) {
                ForEach(manager.children) { child in
                    let isSelected = child.id == selected.id
                    Button {
                        selectedWeekChildId = child.id
                    } label: {
                        Text(child.name)
                            .font(.subheadline)
                            .fontWeight(isSelected ? .bold : .semibold)
                            .foregroundColor(isSelected ? .choreStarLink : .choreStarTextPrimary)
                            .padding(.horizontal, 14)
                            .padding(.vertical, 8)
                            .background(
                                Capsule()
                                    .fill(isSelected ? Color.choreStarLink.opacity(0.15) : Color.choreStarCardBackground)
                            )
                            .overlay(
                                Capsule()
                                    .strokeBorder(isSelected ? Color.choreStarLink : Color.choreStarTextSecondary.opacity(0.2), lineWidth: 1.5)
                            )
                    }
                    .buttonStyle(PlainButtonStyle())
                    .accessibilityAddTraits(isSelected ? [.isSelected] : [])
                }
            }
            .padding(.horizontal, 20)
            .padding(.vertical, 4)
        }
    }

    private var weekEmptyState: some View {
        VStack(spacing: 12) {
            Spacer()
            Image(systemName: "calendar.badge.exclamationmark")
                .font(.system(size: 48))
                .foregroundColor(.choreStarTextSecondary)
            Text("No children yet")
                .font(.headline)
                .foregroundColor(.choreStarTextPrimary)
            Text("Add your first child on the Family tab to see their week here.")
                .font(.subheadline)
                .foregroundColor(.choreStarTextSecondary)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 40)
            Spacer()
        }
        .frame(maxWidth: .infinity)
    }

    private var filteredChores: [Chore] {
        let base: [Chore]
        switch selectedFilter {
        case .all:
            // Everything the family has, whatever day it falls on.
            base = manager.chores
        case .pending:
            // "Still to do" is about today, so only today's list qualifies.
            base = manager.choresDueToday.filter { !manager.isChoreCompleted($0) }
        case .completed:
            base = manager.chores.filter { manager.isChoreCompleted($0) }
        }

        let mine = selectedChildId.map { id in base.filter { $0.childId == id } } ?? base
        guard !searchText.isEmpty else { return mine }
        return mine.filter { $0.name.localizedCaseInsensitiveContains(searchText) }
    }

    private var groupedChores: [String: [Chore]] {
        Dictionary(grouping: filteredChores) { chore in
            manager.children.first(where: { $0.id == chore.childId })?.name ?? "Unassigned"
        }
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                // Keep search and the segment picker in one layout. The navigation
                // drawer could cover all three segments during text size changes.
                if selectedTab == .chores {
                    HStack(spacing: 8) {
                        Image(systemName: "magnifyingglass").accessibilityHidden(true)
                        TextField("Search chores", text: $searchText)
                            .textInputAutocapitalization(.never)
                            .autocorrectionDisabled()
                            .submitLabel(.search)
                        if !searchText.isEmpty {
                            Button { searchText = "" } label: {
                                Image(systemName: "xmark.circle.fill")
                                    .frame(width: 44, height: 44)
                            }
                            .accessibilityLabel("Clear search")
                        }
                    }
                    .foregroundStyle(Color(uiColor: .label))
                    .padding(.leading, 14)
                    .padding(.trailing, 4)
                    .frame(minHeight: 44)
                    .background(Color(uiColor: .secondarySystemGroupedBackground), in: RoundedRectangle(cornerRadius: 16))
                    .padding(.horizontal, 20)
                    .padding(.top, 8)
                }
                Picker("View", selection: $selectedTab) {
                    ForEach(ChoresTab.allCases, id: \.self) { tab in
                        Text(tab.rawValue).tag(tab)
                    }
                }
                .pickerStyle(.segmented)
                // Half-open, the switcher stops short of the fold; across it,
                // "Routines" sat right on the hinge.
                .frame(maxWidth: screenFold.map { max(240, $0.minX - 12) } ?? .infinity, alignment: .leading)
                .frame(maxWidth: .infinity, alignment: .leading)
                .readFold($screenFold)
                .padding(.horizontal, 20)
                .padding(.vertical, 10)
                
                switch selectedTab {
                case .chores:
                    choresContent
                        .scrollDismissesKeyboard(.immediately)
                case .routines:
                    RoutinesListView()
                case .week:
                    weekContent
                }
            }
            .background(ThemedScreenBackground())
            .refreshable {
                manager.refreshData()
            }
            .navigationTitle(navigationTitle)
            .navigationBarTitleDisplayMode(.large)
            .toolbar {
                if selectedTab == .chores {
                    if horizontalSizeClass == .compact {
                        ToolbarItem(placement: .secondaryAction) {
                            EditButton()
                        }
                    }

                    ToolbarItem(placement: .primaryAction) {
                        Button(action: {
                            if manager.isAtChoreLimit {
                                showingChoreLimitPaywall = true
                            } else {
                                showingAddChore = true
                            }
                        }) {
                            Label("New Chore", systemImage: "plus")
                        }
                    }
                }
            }
            .sheet(isPresented: $showingAddChore) {
                AddChoreWizardView()
            }
            .sheet(isPresented: $showingChoreLimitPaywall) {
                PaywallView.choreLimit(manager.choreLimit)
            }
            .sheet(item: $editingChore) { chore in
                AddEditChoreView(chore: chore)
            }
            .alert(
                "Delete \(choreToDelete?.name ?? "this chore")?",
                isPresented: Binding(
                    get: { choreToDelete != nil },
                    set: { if !$0 { choreToDelete = nil } }
                ),
                presenting: choreToDelete
            ) { chore in
                Button("Cancel", role: .cancel) { }
                Button("Delete", role: .destructive) {
                    Task {
                        do {
                            try await manager.deleteChore(choreId: chore.id)
                        } catch {
                            await MainActor.run {
                                deleteErrorText = "Couldn't delete \(chore.name). Please try again."
                            }
                        }
                    }
                }
            } message: { _ in
                Text("This action cannot be undone.")
            }
            .alert(
                "Delete Failed",
                isPresented: Binding(
                    get: { deleteErrorText != nil },
                    set: { if !$0 { deleteErrorText = nil } }
                )
            ) {
                Button("OK", role: .cancel) { }
            } message: {
                Text(deleteErrorText ?? "")
            }
            .task {
                #if DEBUG
                if ProcessInfo.processInfo.arguments.contains("-chorestar-addchore") {
                    showingAddChore = true
                }
                #endif
            }
        }
    }

    /// The kid switcher and the All / Pending / Completed filter, in the list
    /// where they can be seen, instead of a menu behind a toolbar icon.
    private var filterChips: some View {
        VStack(alignment: .leading, spacing: 8) {
            if manager.children.count > 1 {
                ScrollView(.horizontal, showsIndicators: false) {
                    HStack(spacing: 8) {
                        ThemeChip(title: "All", selected: selectedChildId == nil) { selectedChildId = nil }
                        ForEach(manager.children) { child in
                            ThemeChip(title: child.name, selected: selectedChildId == child.id, leadingColor: Color.fromString(child.avatarColor), leadingInitial: String(child.name.prefix(1))) {
                                selectedChildId = selectedChildId == child.id ? nil : child.id
                            }
                        }
                    }
                    .padding(.horizontal, 20)
                }
            }
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    ForEach(ChoreFilter.allCases, id: \.self) { filter in
                        ThemeChip(title: filter.rawValue, selected: selectedFilter == filter) {
                            withAnimation(.easeInOut(duration: 0.15)) { selectedFilter = filter }
                        }
                    }
                }
                .padding(.horizontal, 20)
            }
        }
        .padding(.bottom, 6)
    }

    @ViewBuilder
    private var choresContent: some View {
        VStack(spacing: 0) {
            filterChips
            choresBody
        }
    }

    @ViewBuilder
    private var choresBody: some View {
        if filteredChores.isEmpty {
            if !searchText.isEmpty {
                ContentUnavailableView.search(text: searchText)
            } else {
                ScrollView {
                    EmptyChoresView(filter: selectedFilter)
                        .padding(.top, 60)
                }
            }
        } else if horizontalSizeClass == .compact {
            nativeList
        } else {
            choresList
        }
    }

    // iPhone: native inset-grouped list with swipe actions (Reminders-style)
    // and long-press drag reordering (persisted to chores.sort_order)
    private var canReorder: Bool {
        selectedFilter == .all && searchText.isEmpty
    }

    private var nativeList: some View {
        List {
            if canReorder {
                TipView(SwipeToCompleteTip())
                    .listRowBackground(Color.clear)
                    .listRowInsets(EdgeInsets())
            }

            ForEach(groupedChores.keys.sorted(), id: \.self) { childName in
                Section {
                    ForEach(groupedChores[childName] ?? [], id: \.id) { chore in
                        ChoreListRow(
                            chore: chore,
                            manager: manager,
                            onEdit: { editingChore = chore },
                            onDelete: { choreToDelete = chore }
                        )
                        .moveDisabled(!canReorder)
                    }
                    .onMove { source, destination in
                        var sectionChores = groupedChores[childName] ?? []
                        sectionChores.move(fromOffsets: source, toOffset: destination)
                        Haptics.medium()
                        Task {
                            await manager.updateChoreOrder(sectionChores)
                        }
                    }
                } header: {
                    // Primary ink: the default grey header failed contrast on the tinted background.
                    Text(childName)
                        .font(.subheadline.weight(.semibold))
                        .foregroundColor(.choreStarTextPrimary)
                        .textCase(nil)
                }
            }
        }
        .listStyle(.insetGrouped)
        .scrollContentBackground(.hidden)
    }
    
    private var choreGroupCards: some View {
        ForEach(groupedChores.keys.sorted(), id: \.self) { childName in
            ChoreGroupCard(
                childName: childName,
                chores: groupedChores[childName] ?? [],
                manager: manager,
                onEditChore: { editingChore = $0 },
                onDeleteChore: { choreToDelete = $0 }
            )
        }
    }

    // iPad: adaptive grid of per-child cards
    private var choresList: some View {
        ScrollView {
            LazyVStack(spacing: 20) {
                // Half-open on an iPhone Duo, one card either side of the fold.
                Group {
                    if let fold = gridFold {
                        FoldColumnsLayout(foldMinX: fold.minX, foldMaxX: fold.maxX, rowSpacing: 16) { choreGroupCards }
                    } else {
                        LazyVGrid(
                            columns: [GridItem(.adaptive(minimum: 330, maximum: 560), spacing: 16, alignment: .top)],
                            alignment: .center,
                            spacing: 16
                        ) { choreGroupCards }
                    }
                }
                .readFold($gridFold)
                .padding(.horizontal, 20)

                Spacer(minLength: 100)
            }
            .padding(.top, 10)
        }
    }
}

/// Native list row with leading swipe-to-complete and trailing edit/delete.
struct ChoreListRow: View {
    let chore: Chore
    @ObservedObject var manager: SupabaseManager
    let onEdit: () -> Void
    let onDelete: () -> Void

    private var isCompleted: Bool {
        manager.isChoreCompleted(chore)
    }

    private var childColor: Color {
        Color.fromString(manager.children.first(where: { $0.id == chore.childId })?.avatarColor ?? "")
    }

    private var rowAccessibilityLabel: String {
        let state = isCompleted ? String(localized: "done") : String(localized: "not done")
        if manager.isPerChoreRewardMode {
            return "\(chore.name), \(manager.formatMoney(chore.reward)), \(state)"
        }
        return "\(chore.name), \(state)"
    }

    var body: some View {
        // 8, not 12: the 44pt checkbox and edit targets took width the name needs.
        HStack(spacing: 8) {
            Button(action: toggle) {
                Image(systemName: isCompleted ? "checkmark.circle.fill" : "circle")
                    .font(.system(size: 24, weight: .medium))
                    .foregroundColor(isCompleted ? .choreStarSuccessInk : .choreStarTextPrimary)
                    .symbolEffect(.bounce, value: isCompleted)
                    .animation(.spring(response: 0.35, dampingFraction: 0.65), value: isCompleted)
                    // The 24pt glyph inside Apple's 44pt minimum tap area.
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(PlainButtonStyle())

            AdaptiveIcon(icon: chore.icon, fallbackSymbol: "checklist", tint: childColor, iconSize: 24)
                // Decorative: the name follows. VoiceOver read the asset name ("ChoreIcons/1F9F8").
                .accessibilityHidden(true)
                .font(.title3)
                .frame(width: 28, height: 28)
                .saturation(isCompleted ? 0.3 : 1)
                .opacity(isCompleted ? 0.5 : 1)

            Text(chore.name)
                .font(.body)
                .foregroundColor(.choreStarTextPrimary)
                .strikethrough(isCompleted, color: .choreStarTextSecondary)
                .fixedSize(horizontal: false, vertical: true)
                .layoutPriority(1)

            Spacer()

            if manager.isPerChoreRewardMode {
                Text(manager.formatMoney(chore.reward))
                    .font(.system(.subheadline, design: .rounded).weight(.semibold))
                    .foregroundColor(isCompleted ? .choreStarSuccessInk : .choreStarTextPrimary)
                    // Never wrap an amount ("$0.2 / 5"); the name wraps instead.
                    .fixedSize()
            }

            Button {
                onEdit()
            } label: {
                Image(systemName: "pencil")
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(.choreStarLink)
                    .frame(width: 32, height: 32)
                    .background(Color.choreStarPrimary.opacity(0.12))
                    .clipShape(Circle())
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.borderless)
            .accessibilityLabel("Edit \(chore.name)")
        }
        .contentShape(Rectangle())
        .onTapGesture(perform: toggle)
        // One VoiceOver element per chore. The whole row is the tap target,
        // so its icon and amount counted as targets of their own, each under
        // 44pt (the audit's hit-area failures). Swipe actions stay available.
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(rowAccessibilityLabel)
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { toggle() }
        .accessibilityAction(named: Text("Edit")) { onEdit() }
        .swipeActions(edge: .leading, allowsFullSwipe: true) {
            Button(action: toggle) {
                Label(isCompleted ? "Undo" : "Done",
                      systemImage: isCompleted ? "arrow.uturn.backward" : "checkmark")
            }
            .tint(isCompleted ? .orange : .choreStarSuccess)
        }
        // allowsFullSwipe: false + NO .destructive role on the swipe button.
        // Both make the List "helpfully" remove the row before any
        // confirmation: full swipe executes the button, and a destructive-
        // role swipe action removes the row optimistically on tap. The row
        // then detaches, its alert re-binds to a neighbor, and the WRONG
        // chore gets deleted (or nothing does, and the row pops back).
        .swipeActions(edge: .trailing, allowsFullSwipe: false) {
            Button {
                onDelete()
            } label: {
                Label("Delete", systemImage: "trash")
            }
            .tint(.red)

            Button {
                onEdit()
            } label: {
                Label("Edit", systemImage: "pencil")
            }
            .tint(.blue)
        }
    }

    private func toggle() {
        if isCompleted {
            Haptics.light()
        } else {
            Haptics.success()
            SoundManager.shared.play(.success)
        }
        Task {
            let _ = await manager.toggleChoreCompletion(chore)
        }
    }
}

struct ChoreGroupCard: View {
    let childName: String
    let chores: [Chore]
    let manager: SupabaseManager
    let onEditChore: (Chore) -> Void
    let onDeleteChore: (Chore) -> Void
    
    private var child: Child? {
        manager.children.first { $0.name == childName }
    }

    /// The header ring is about today: chores due today, done today.
    private var todayChores: [Chore] {
        chores.filter { $0.isDueToday }
    }

    private var completedCount: Int {
        todayChores.filter { manager.isChoreCompleted($0) }.count
    }
    
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            // Header: avatar with the child's own progress ring
            HStack(spacing: 12) {
                if let child = child {
                    ProgressRing(
                        progress: todayChores.isEmpty ? 0 : Double(completedCount) / Double(todayChores.count),
                        lineWidth: 3.5,
                        tint: Color.fromString(child.avatarColor)
                    ) {
                        Circle()
                            .fill(Color.fromString(child.avatarColor))
                            .frame(width: 34, height: 34)
                            .overlay(
                                Text(child.initials)
                                    .font(.footnote)
                                    .fontWeight(.bold)
                                    .foregroundColor(.white)
                            )
                    }
                    .frame(width: 44, height: 44)
                    // Decorative: the name sits right beside it.
                    .accessibilityHidden(true)
                }

                VStack(alignment: .leading, spacing: 2) {
                    Text(childName)
                        .font(.headline)
                        .foregroundColor(.choreStarTextPrimary)

                    Text(todayChores.isEmpty ? "Nothing due today" : "\(completedCount) of \(todayChores.count) done today")
                        .font(.caption)
                        .foregroundColor(.choreStarTextSecondary)
                }

                Spacer()
            }
            .padding(.bottom, 2)

            // Chores list
            VStack(spacing: 2) {
                ForEach(chores, id: \.id) { chore in
                    EnhancedChoreRow(
                        chore: chore,
                        manager: manager,
                        onEdit: { onEditChore(chore) },
                        onDelete: { onDeleteChore(chore) }
                    )

                    if chore.id != chores.last?.id {
                        Divider()
                            .padding(.leading, 40)
                    }
                }
            }
        }
        .appCard()
    }
}

struct EnhancedChoreRow: View {
    let chore: Chore
    @ObservedObject var manager: SupabaseManager
    let onEdit: () -> Void
    let onDelete: () -> Void

    private var isCompleted: Bool {
        manager.isChoreCompleted(chore)
    }

    private var childColor: Color {
        Color.fromString(manager.children.first(where: { $0.id == chore.childId })?.avatarColor ?? "")
    }
    
    private var rowAccessibilityLabel: String {
        let state = isCompleted ? String(localized: "done") : String(localized: "not done")
        if manager.isPerChoreRewardMode {
            return "\(chore.name), \(manager.formatMoney(chore.reward)), \(state)"
        }
        return "\(chore.name), \(state)"
    }

    var body: some View {
        HStack(spacing: 12) {
            Button(action: toggle) {
                Image(systemName: isCompleted ? "checkmark.circle.fill" : "circle")
                    .font(.system(size: 24, weight: .medium))
                    .foregroundColor(isCompleted ? .choreStarSuccess : Color.choreStarTextSecondary.opacity(0.45))
                    .symbolEffect(.bounce, value: isCompleted)
                    .animation(.spring(response: 0.35, dampingFraction: 0.65), value: isCompleted)
                    // The 24pt glyph inside Apple's 44pt minimum tap area.
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.borderless)

            AdaptiveIcon(icon: chore.icon, fallbackSymbol: "checklist", tint: childColor, iconSize: 22)
                // Decorative: the name follows. VoiceOver read the asset name ("ChoreIcons/1F9F8").
                .accessibilityHidden(true)
                .font(.subheadline)
                .frame(width: 26, height: 26)
                .saturation(isCompleted ? 0.3 : 1)
                .opacity(isCompleted ? 0.5 : 1)

            // Chore info
            VStack(alignment: .leading, spacing: 3) {
                Text(chore.name)
                    .font(.body)
                    .fontWeight(.medium)
                    .foregroundColor(isCompleted ? .choreStarTextSecondary : .choreStarTextPrimary)
                    .strikethrough(isCompleted, color: .choreStarTextSecondary)
                    .fixedSize(horizontal: false, vertical: true)
                    .layoutPriority(1)

                if let description = chore.description, !description.isEmpty {
                    Text(description)
                        .font(.caption)
                        .foregroundColor(.choreStarTextSecondary)
                        .lineLimit(1)
                }

                if !chore.isEveryDay {
                    HStack(spacing: 4) {
                        Image(systemName: "calendar")
                            .font(.system(size: 9))
                        Text(chore.scheduleLabel)
                            .font(.caption)
                    }
                    // Not dimmed further on days it isn't due: the days already say so,
                    // and 70% grey failed contrast (the audit caught it on a Tuesday).
                    .foregroundColor(.choreStarTextSecondary)
                }
            }
            // Wrap only when the row is actually out of room ("Make / your bed" otherwise).
            .layoutPriority(1)

            Spacer()

            // Reward
            if manager.isPerChoreRewardMode {
                Text(manager.formatMoney(chore.reward))
                    .font(.system(.subheadline, design: .rounded).weight(.semibold))
                    .foregroundColor(isCompleted ? .choreStarSuccessInk : .choreStarTextSecondary)
                    // Never wrap an amount ("$0.2 / 5"); the name wraps instead.
                    .fixedSize()
            }

            Button {
                onEdit()
            } label: {
                Image(systemName: "pencil")
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(.choreStarPrimary)
                    .frame(width: 32, height: 32)
                    .background(Color.choreStarPrimary.opacity(0.12))
                    .clipShape(Circle())
                    .frame(width: 44, height: 44)
                    .contentShape(Rectangle())
            }
            .buttonStyle(.borderless)
            .accessibilityLabel("Edit \(chore.name)")
        }
        .padding(.vertical, 10)
        .contentShape(Rectangle())
        // One VoiceOver element per chore. The whole row is the tap target,
        // so its icon and amount counted as targets of their own, each under
        // 44pt (the audit's hit-area failures). Swipe actions stay available.
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(rowAccessibilityLabel)
        .accessibilityAddTraits(.isButton)
        .accessibilityAction { toggle() }
        .accessibilityAction(named: Text("Edit")) { onEdit() }
        // No whole-row fade when done: on top of the grey, struck-through
        // name it took the text below AA contrast.
        .onTapGesture(perform: toggle)
        .contextMenu {
            Button(action: { onEdit() }) {
                Label("Edit", systemImage: "pencil")
            }

            Button(role: .destructive, action: { onDelete() }) {
                Label("Delete", systemImage: "trash")
            }
        }
    }

    private func toggle() {
        if isCompleted {
            Haptics.light()
        } else {
            Haptics.success()
            SoundManager.shared.play(.success)
        }
        Task {
            let _ = await manager.toggleChoreCompletion(chore)
        }
    }
}

struct EmptyChoresView: View {
    let filter: ChoresView.ChoreFilter
    
    var body: some View {
        VStack(spacing: 20) {
            Image(systemName: emptySymbol)
                .font(.system(size: 48))
                .foregroundColor(.choreStarTextSecondary)

            Text(emptyMessage)
                .font(.title2)
                .fontWeight(.bold)
                .foregroundColor(.choreStarTextPrimary)

            Text(emptySubtitle)
                .font(.subheadline)
                .foregroundColor(.choreStarTextSecondary)
                .multilineTextAlignment(.center)
                .padding(.horizontal, 40)
        }
        .padding(40)
    }

    private var emptySymbol: String {
        switch filter {
        case .all:
            return "list.bullet.clipboard"
        case .pending:
            return "checkmark.circle"
        case .completed:
            return "clock"
        }
    }

    private var emptyMessage: String {
        switch filter {
        case .all:
            return "No chores yet"
        case .pending:
            return "All done"
        case .completed:
            return "No completed chores"
        }
    }

    private var emptySubtitle: String {
        switch filter {
        case .all:
            return "Tap the + button to create your first chore."
        case .pending:
            return "All chores for today are done."
        case .completed:
            return "Chores show up here once they're checked off."
        }
    }
}

#Preview {
    ChoresView().environmentObject(SupabaseManager.shared)
}

/// A filter chip coloured from the family's theme: the accent's pale step as
/// the selected fill in light mode, its deep step in dark, ink that clears AA.
struct ThemeChip: View {
    let title: String
    let selected: Bool
    var leadingColor: Color? = nil
    var leadingInitial: String? = nil
    let action: () -> Void

    @Environment(\.colorScheme) private var colorScheme
    @ObservedObject private var themeManager = ThemeManager.shared

    var body: some View {
        let pair = themeManager.accentColor.selectionPair(dark: colorScheme == .dark)
        Button(action: { Haptics.light(); action() }) {
            HStack(spacing: 6) {
                if let leadingColor {
                    ZStack {
                        // A colour dot: the kid's name is right beside it. An initial
                        // in white on light avatar colours failed contrast, and the
                        // fixed 18pt circle couldn't grow with Dynamic Type.
                        Circle().fill(leadingColor)
                    }
                    .frame(width: 12, height: 12)
                    .accessibilityHidden(true)
                }
                if selected {
                    Image(systemName: "checkmark")
                        .font(.caption.bold())
                        .accessibilityHidden(true)
                }
                Text(LocalizedStringKey(title))
                    .font(.subheadline.weight(selected ? .semibold : .medium))
                    .lineLimit(1)
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 8)
            .foregroundStyle(Color(uiColor: .label))
            .background {
                Capsule().fill(Color(uiColor: .systemBackground))
            }
            .overlay(
                Capsule().strokeBorder(selected ? pair.ink : Color.choreStarTextSecondary.opacity(0.3), lineWidth: selected ? 2 : 1)
            )
        }
        .buttonStyle(PlainButtonStyle())
        .accessibilityAddTraits(selected ? .isSelected : [])
    }
}
