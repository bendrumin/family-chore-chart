import SwiftUI
import StoreKit

// Several cards keep a zero-height placeholder mounted so their .task can
// fetch data. Only add a gap above cards that actually have content.
struct DashboardCardsLayout: Layout {
    static let gap: CGFloat = 24

    func sizeThatFits(proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) -> CGSize {
        let card = ProposedViewSize(width: proposal.width, height: nil)
        var size = CGSize(width: proposal.width ?? 0, height: 0)
        for view in subviews {
            let measured = view.sizeThatFits(card)
            size.width = max(size.width, measured.width)
            if measured.height > 0 { size.height += Self.gap + measured.height }
        }
        return size
    }

    func placeSubviews(in bounds: CGRect, proposal: ProposedViewSize, subviews: Subviews, cache: inout ()) {
        let card = ProposedViewSize(width: bounds.width, height: nil)
        var y = bounds.minY
        for view in subviews {
            let height = view.sizeThatFits(card).height
            if height > 0 { y += Self.gap }
            view.place(at: CGPoint(x: bounds.midX, y: y), anchor: .top, proposal: card)
            y += height
        }
    }
}

enum HomeSection: String, CaseIterable, Codable, Identifiable {
    case routines, challenges, pets, chores
    var id: Self { self }

    var title: LocalizedStringKey {
        switch self {
        case .routines: return "Happening now"
        case .challenges: return "Family challenges"
        case .pets: return "Star Pets"
        case .chores: return "Today's Chores"
        }
    }

    var icon: String {
        switch self {
        case .routines: return "timer"
        case .challenges: return "trophy.fill"
        case .pets: return "pawprint.fill"
        case .chores: return "checklist"
        }
    }
}

struct HomeLayout: Codable, Equatable {
    var order = HomeSection.allCases
    var hidden: Set<HomeSection> = []

    var visible: [HomeSection] {
        order.filter { $0 == .chores || !hidden.contains($0) }
    }

    static func load(for family: String, defaults: UserDefaults = .standard) -> Self {
        guard let data = defaults.data(forKey: "home.layout." + family),
              let saved = try? JSONDecoder().decode(Self.self, from: data),
              saved.order.count == HomeSection.allCases.count,
              Set(saved.order) == Set(HomeSection.allCases) else { return Self() }
        return saved
    }

    func save(for family: String, defaults: UserDefaults = .standard) {
        defaults.set(try? JSONEncoder().encode(self), forKey: "home.layout." + family)
    }
}

private struct DashboardStudio: View {
    @Environment(\.dismiss) private var dismiss
    @State var draft: HomeLayout
    let save: (HomeLayout) -> Void

    var body: some View {
        NavigationStack {
            List {
                Section {
                    ForEach(draft.order) { section in
                        HStack {
                            Label(section.title, systemImage: section.icon)
                            Spacer()
                            if section != .chores {
                                Toggle(section.title, isOn: Binding(
                                    get: { !draft.hidden.contains(section) },
                                    set: { show in
                                        if show { draft.hidden.remove(section) }
                                        else { draft.hidden.insert(section) }
                                    }
                                ))
                                .labelsHidden()
                            }
                        }
                    }
                    .onMove { draft.order.move(fromOffsets: $0, toOffset: $1) }
                } header: {
                    Text("Home sections")
                } footer: {
                    Text("Drag sections to reorder them. Turn off a section to hide it on this device. Happening now appears during live routines. Approvals stay above these sections.")
                }
                Button("Reset layout") { draft = HomeLayout() }
                    .disabled(draft == HomeLayout())
            }
            .environment(\.editMode, .constant(.active))
            .navigationTitle("Dashboard Studio")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Cancel") { dismiss() }
                }
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { save(draft); dismiss() }
                }
            }
        }
    }
}

struct DashboardView: View {
    @State private var layout = HomeLayout()
    @State private var showingStudio = false
    #if DEBUG && targetEnvironment(simulator)
    @State private var previewStudio = false
    #endif
    @EnvironmentObject var manager: SupabaseManager
    @EnvironmentObject var themeManager: ThemeManager
    @Environment(\.requestReview) private var requestReview
    @State private var showConfetti = false
    /// Set by TrialCard; the discover card waits while it shows.
    @State private var inTrial = false
    /// The iPhone Duo's fold in the Today grid's coordinates while half-open.
    @State private var choresFold: CGRect?
    @State private var showAchievementAlert = false
    @State private var earnedAchievements: [Achievement] = []
    // What's New no longer auto-presents — it fought the onboarding cover
    // for the modal slot on first launch, and interrupts everyone else.
    // It lives behind Settings → About → What's New instead.
    @State private var showingKidMode = false
    @State private var showPerfectDay = false
    @State private var showRateCard = false

    /// Home is a day view, so everything here counts chores DUE today.
    private var choresToday: [Chore] {
        manager.choresDueToday
    }

    private var completedChores: Int {
        choresToday.filter { manager.isChoreCompleted($0) }.count
    }

    private var totalChores: Int {
        choresToday.count
    }

    /// Time-of-day greeting with its seasonal-system emoji. The icons run
    /// sunrise → sun → sunset → moon so each slot reads at a glance (matches
    /// the web hero; the old evening 🌆 rendered as a night skyline).
    private var greeting: (emoji: String, text: String) {
        let hour = Calendar.current.component(.hour, from: Date())
        switch hour {
        case 0..<12:
            return ("🌅", "Good morning")
        case 12..<17:
            return ("☀️", "Good afternoon")
        case 17..<21:
            return ("🌇", "Good evening")
        default:
            return ("🌙", "Good night")
        }
    }

    /// `profiles.family_name`, the same field the web hero leads with.
    private var familyNameText: String {
        let name = manager.familyName?.trimmingCharacters(in: .whitespacesAndNewlines) ?? ""
        return name.isEmpty ? "My Family" : name
    }

    /// "through Sunday, September 13" while today sits inside the family's
    /// vacation window; nil the rest of the year.
    private var vacationThroughText: String? {
        guard manager.isOnVacationToday, let window = manager.vacationWindow else { return nil }
        return window.upperBound.formatted(.dateTime.weekday(.wide).month(.wide).day())
    }

    /// Chores done / due today for one child — the same per-child numbers the
    /// Family chips' rings use (dueChores + isChoreCompleted).
    private func childDayCounts(_ child: Child) -> (done: Int, total: Int) {
        let childChores = manager.dueChores(for: child.id)
        let done = childChores.filter { manager.isChoreCompleted($0) }.count
        return (done, childChores.count)
    }

    /// One hero ring: the child's avatar wrapped in their today-progress ring,
    /// drawn in the hero's ink (white on the seasonal gradient). On vacation
    /// the ring and counts rest: a plain avatar circle, slightly dimmed.
    @ViewBuilder
    private func heroChildRing(_ child: Child) -> some View {
        let firstName = child.name.split(separator: " ").first.map(String.init) ?? child.name

        if child.pausedByPlan == true {
            // Paused when Premium ended over the free limits: no progress to show.
            VStack(spacing: 6) {
                AvatarView(child: child, size: 50)
                    .frame(width: 62, height: 62)

                (Text("\(firstName) ").fontWeight(.bold).foregroundColor(.white)
                    + Text("paused").fontWeight(.semibold).foregroundColor(.white))
                    .font(.caption)
                    .lineLimit(1)
            }
            .opacity(0.5)
        } else if manager.isOnVacationToday {
            VStack(spacing: 6) {
                AvatarView(child: child, size: 50)
                    .frame(width: 62, height: 62)

                Text(firstName)
                    .font(.caption)
                    .fontWeight(.bold)
                    .foregroundColor(.white)
                    .lineLimit(1)
            }
            .opacity(0.85)
        } else {
            let counts = childDayCounts(child)
            let countText = counts.total > 0 ? "\(counts.done)/\(counts.total)" : "none today"

            VStack(spacing: 6) {
                ProgressRing(
                    progress: counts.total > 0 ? Double(counts.done) / Double(counts.total) : 0,
                    lineWidth: 4.5,
                    tint: .white,
                    trackOpacity: 0.28
                ) {
                    AvatarView(child: child, size: 50)
                }
                .frame(width: 62, height: 62)

                (Text("\(firstName) ").fontWeight(.bold).foregroundColor(.white)
                    + Text(countText).fontWeight(.semibold).foregroundColor(.white))
                    .font(.caption)
                    .lineLimit(1)
            }
        }
    }

    private var earnedTodayText: String {
        let total = manager.children.reduce(0.0) { $0 + manager.calculateTodayEarnings(for: $1.id) }
        return manager.formatMoney(total)
    }

    /// Today's chore cards, shared by the adaptive grid and the fold layout.
    @ViewBuilder private var todayChoreCards: some View {
        ForEach(choresToday, id: \.id) { chore in
            ChoreCard(
                chore: chore,
                manager: manager,
                onComplete: {
                    showConfetti = true
                },
                earnedAchievements: $earnedAchievements,
                showAchievementAlert: $showAchievementAlert
            )
            .scrollTransition { content, phase in
                content
                    .opacity(phase.isIdentity ? 1 : 0.5)
                    .scaleEffect(phase.isIdentity ? 1 : 0.95)
            }
        }
    }

    @ViewBuilder private var todaysChoresSection: some View {
        // Today's Chores
        if !manager.chores.isEmpty {
            VStack(alignment: .leading, spacing: 12) {
                AppSectionHeader(title: "Today's Chores", trailing: "\(completedChores)/\(totalChores)")
                    .padding(.horizontal, 20)

                // Flat rate: say what the day is worth, since the rows
                // deliberately carry no per-chore amounts. Rests on
                // vacation, when no day is worth anything.
                if !manager.isPerChoreRewardMode, !manager.isOnVacationToday,
                   let settings = manager.familySettings {
                    Text("Each child earns \(manager.formatMoney(Double(settings.dailyRewardCents) / 100.0)) for finishing all of their chores today.")
                        .font(.caption)
                        .foregroundColor(.choreStarTextSecondary)
                        .padding(.horizontal, 20)
                }

                if choresToday.isEmpty {
                    Text(manager.isOnVacationToday
                         ? "Vacation mode is on. Chores come back when it ends."
                         : "Nothing is due today. Chores scheduled for other days show up on their day.")
                        .font(.subheadline)
                        .foregroundColor(.choreStarTextSecondary)
                        .padding(.horizontal, 20)
                        .padding(.vertical, 8)
                }

                // Half-open on an iPhone Duo, two columns either side of
                // the fold so no checkbox lands on the hinge; otherwise
                // the adaptive grid.
                Group {
                    if let fold = choresFold {
                        FoldColumnsLayout(foldMinX: fold.minX, foldMaxX: fold.maxX) { todayChoreCards }
                    } else {
                        LazyVGrid(
                            columns: [GridItem(.adaptive(minimum: 330, maximum: 560), spacing: 12, alignment: .top)],
                            alignment: .center,
                            spacing: 8
                        ) { todayChoreCards }
                    }
                }
                .readFold($choresFold)
                .padding(.horizontal, 20)
            }
            .padding(.top, DashboardCardsLayout.gap)
        }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                LazyVStack(spacing: 0) {
                    // Hero: family-first — the family name leads, each kid
                    // carries their own progress ring, family total trails.
                    // Mirrors the web DashboardHero.
                    VStack(alignment: .leading, spacing: 0) {
                        // Greeting left, date right. On vacation the row says
                        // so, with the through-date where the date usually sits.
                        HStack(alignment: .firstTextBaseline) {
                            // The emoji is its own (decorative) Text: its glyph is taller
                            // than the line, which the audit read as clipped text.
                            HStack(spacing: 4) {
                                Text(vacationThroughText != nil ? "🏖️" : greeting.emoji)
                                    .accessibilityHidden(true)
                                Text(vacationThroughText != nil ? "On vacation" : greeting.text)
                            }
                                .font(.subheadline)
                                .fontWeight(.medium)
                                .foregroundColor(.white)

                            Spacer()

                            if let vacationThroughText {
                                Text("through \(vacationThroughText)")
                                    .font(.caption)
                                    .fontWeight(.semibold)
                                    .foregroundColor(.white)
                            } else {
                                Text(Date.now, format: .dateTime.weekday(.wide).month(.wide).day())
                                    .font(.caption)
                                    .fontWeight(.semibold)
                                    .foregroundColor(.white)
                            }
                        }

                        // The family leads
                        HStack(spacing: 8) {
                            Text(familyNameText)
                                .font(.display(28, weight: .heavy))
                                .foregroundColor(.white)
                                .lineLimit(1)
                                .minimumScaleFactor(0.6)

                            if manager.memberOfFamilyId != nil {
                                Text("Shared")
                                    .font(.caption2)
                                    .fontWeight(.bold)
                                    .foregroundColor(.white)
                                    .padding(.horizontal, 6)
                                    .padding(.vertical, 2)
                                    .background(Color.white.opacity(0.16))
                                    .clipShape(RoundedRectangle(cornerRadius: 6, style: .continuous))
                            }
                        }
                        .padding(.top, 4)

                        if manager.children.isEmpty {
                            Text("Add a child to start tracking chores.")
                                .font(.subheadline)
                                .fontWeight(.semibold)
                                .foregroundColor(.white)
                                .padding(.top, 8)
                        } else {
                            if !manager.isOnVacationToday && totalChores > 0 {
                                Capsule()
                                    .fill(Color.white.opacity(0.25))
                                    .overlay(alignment: .leading) {
                                        GeometryReader { proxy in
                                            let fraction = min(1, max(0, CGFloat(completedChores) / CGFloat(totalChores)))
                                            Capsule().fill(Color.white).frame(width: proxy.size.width * fraction)
                                        }
                                    }
                                    .frame(height: 8)
                                    .padding(.top, 12)
                                    .accessibilityHidden(true)
                            }
                            HStack(alignment: .center, spacing: 16) {
                                // Each kid carries their own progress
                                ScrollView(.horizontal, showsIndicators: false) {
                                    HStack(spacing: 16) {
                                        ForEach(manager.children) { child in
                                            NavigationLink(destination: ChildDetailView(child: child)) {
                                                heroChildRing(child)
                                            }
                                            .buttonStyle(PlainButtonStyle())
                                            .accessibilityLabel("Show \(child.name)'s chores")
                                        }
                                    }
                                    .padding(.vertical, 2)
                                }

                                // Family total — or, on vacation, the reason
                                // there isn't one and the way out early.
                                if manager.isOnVacationToday {
                                    VStack(alignment: .trailing, spacing: 6) {
                                        Text("Nothing due. Streaks are safe.")
                                            .font(.caption)
                                            .fontWeight(.semibold)
                                            .foregroundColor(.white)

                                        Button {
                                            Task { _ = await manager.clearVacation() }
                                        } label: {
                                            Text("End vacation early")
                                                .font(.caption)
                                                .fontWeight(.bold)
                                                .underline()
                                                .foregroundColor(.white)
                                        }
                                        .buttonStyle(.plain)
                                    }
                                    .fixedSize()
                                } else {
                                    VStack(alignment: .trailing, spacing: 2) {
                                        Text("\(completedChores) of \(totalChores)")
                                            .font(.display(24, weight: .heavy))
                                            .foregroundColor(.white)
                                            .contentTransition(.numericText(value: Double(completedChores)))
                                            .animation(.snappy, value: completedChores)

                                        Text(totalChores > 0
                                             ? "\(earnedTodayText) earned today"
                                             : "No chores due today")
                                            .font(.caption)
                                            .fontWeight(.semibold)
                                            .foregroundColor(.white)
                                            .contentTransition(.numericText())
                                            .animation(.snappy, value: earnedTodayText)
                                    }
                                    .fixedSize()
                                }
                            }
                            .padding(.top, 12)
                        }
                    }
                    .padding(20)
                    .background(
                        themeManager.gradient.overlay { FamilyHills() }
                    )
                    .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                    .overlay(
                        RoundedRectangle(cornerRadius: 20, style: .continuous)
                            .strokeBorder(Color.white.opacity(0.25), lineWidth: 1)
                    )
                    .shadow(color: themeManager.accentColor.opacity(0.35), radius: 22, x: 0, y: 10)
                    .padding(.horizontal, 20)
                    .padding(.top, 4)

                    if showRateCard {
                        RateChoreStarCard(
                            onRate: {
                                ReviewPrompter.completeRateCard()
                                withAnimation { showRateCard = false }
                            },
                            onNotNow: {
                                ReviewPrompter.snoozeRateCard()
                                withAnimation { showRateCard = false }
                            }
                        )
                        .padding(.top, DashboardCardsLayout.gap)
                        .transition(.opacity)
                    }

                    DashboardCardsLayout {
                        // Premium ending (renewal off) or ended with kids or
                        // chores paused over the free limits. Hidden otherwise.
                        PlanLimitsCard()

                        // Dec 15 to Jan 31, for families with a recap.
                        YearReviewCard()

                        // Monthly subscribers who've renewed: yearly at App Store prices.
                        YearlyUpsellCard()

                        // Setup checklist for new families.
                        GettingStartedCard()

                        // The free week: day N of 7 and one Premium feature to
                        // try. Hidden outside a trial.
                        TrialCard(inTrial: $inTrial)

                        // Once setup is done: one feature the family has not
                        // tried yet. Renders nothing when there is none, and
                        // waits during a trial, whose card offers it instead.
                        if !inTrial { DiscoverCard() }

                        // Ticks waiting for the parent's OK (approval mode / photo
                        // chores). Renders nothing when there is nothing to review.
                        ApprovalTrayView()
                    }
                    .padding(.horizontal, 20)

                    ForEach((manager.isPremium ? layout : HomeLayout()).visible) { section in
                        if section == .chores {
                            todaysChoresSection
                        } else {
                            DashboardCardsLayout {
                                switch section {
                                case .routines: LiveRoutinesCard()
                                case .challenges: FamilyChallengesCard()
                                case .pets: FamilyPetsCard()
                                case .chores: EmptyView()
                                }
                            }
                            .padding(.horizontal, 20)
                        }
                    }

                    Spacer(minLength: 100) // Bottom padding for tab bar
                }
                .padding(.top, 10)
            }
            .background(ThemedScreenBackground())
            .refreshable {
                manager.refreshData()
            }
            .navigationTitle("Home")
            .navigationBarTitleDisplayMode(.large)
            .toolbar {
                if manager.isPremium, manager.effectiveUserId != nil {
                    ToolbarItem(placement: .primaryAction) {
                        Button { showingStudio = true } label: {
                            Label("Dashboard Studio", systemImage: "slider.horizontal.3")
                        }
                    }
                }
                if manager.children.contains(where: { manager.childHasPin($0.id) }) {
                    ToolbarItem(placement: .primaryAction) {
                        Button {
                            showingKidMode = true
                        } label: {
                            Label("Kid Mode", systemImage: "figure.child.circle.fill")
                        }
                    }
                }
            }
            #if DEBUG && targetEnvironment(simulator)
            // Store photography uses an unsaved draft over the sample family's Home.
            .task(id: manager.children.isEmpty) {
                guard !manager.children.isEmpty,
                      ProcessInfo.processInfo.arguments.contains("-chorestar-studio-preview") else { return }
                previewStudio = true
            }
            .sheet(isPresented: $previewStudio) {
                DashboardStudio(draft: HomeLayout(order: [.chores, .pets, .challenges, .routines],
                                                  hidden: [.routines])) { _ in }
            }
            #endif
            .sheet(isPresented: $showingStudio) {
                if let family = manager.effectiveUserId {
                    DashboardStudio(draft: layout) { updated in
                        updated.save(for: family)
                        layout = updated
                    }
                }
            }
            .sheet(isPresented: $showingKidMode) {
                ChildAuthView()
            }
        }
        .onAppear {
            layout = manager.effectiveUserId.map { HomeLayout.load(for: $0) } ?? HomeLayout()
            showRateCard = ReviewPrompter.shouldShowRateCard()
        }
        .onChange(of: manager.effectiveUserId) { family in
            showingStudio = false
            layout = family.map { HomeLayout.load(for: $0) } ?? HomeLayout()
        }
        .onChange(of: completedChores) { oldValue, newValue in
            // Celebrate crossing the finish line (not on initial load)
            if totalChores > 0, newValue == totalChores, oldValue == totalChores - 1 {
                showPerfectDay = true
            }
        }
        .overlay {
            if showPerfectDay {
                PerfectDayOverlay {
                    withAnimation(.easeOut(duration: 0.3)) {
                        showPerfectDay = false
                    }
                    // Happiest parent-side moment in the app — the only place
                    // we ever ask for a rating (never in kid mode). The gate
                    // in ReviewPrompter keeps it to engaged families, rarely.
                    if ReviewPrompter.recordPerfectDayAndCheck() {
                        DispatchQueue.main.asyncAfter(deadline: .now() + 0.6) {
                            requestReview()
                        }
                    }
                }
            }
        }
        .confetti(isPresented: $showConfetti)
        .alert("Achievement unlocked", isPresented: $showAchievementAlert) {
            Button("OK", role: .cancel) { }
        } message: {
            if let first = earnedAchievements.first {
                Text("\(first.badgeIcon) \(first.badgeName)\n\(first.badgeDescription)")
            }
        }
    }
}

struct ChoreCard: View {
    let chore: Chore
    @ObservedObject var manager: SupabaseManager
    var onComplete: (() -> Void)? = nil
    @Binding var earnedAchievements: [Achievement]
    @Binding var showAchievementAlert: Bool
    
    private var isCompleted: Bool {
        manager.isChoreCompleted(chore)
    }

    /// The kid ticked it; it is waiting for this parent. Tapping approves.
    private var isPending: Bool {
        manager.isChorePending(chore)
    }

    private var childName: String {
        manager.children.first(where: { $0.id == chore.childId })?.name ?? "Unknown"
    }

    private var childColor: Color {
        Color.fromString(manager.children.first(where: { $0.id == chore.childId })?.avatarColor ?? "")
    }

    var body: some View {
        Button(action: toggle) {
            HStack(spacing: 12) {
                Image(systemName: isCompleted ? "checkmark.circle.fill" : (isPending ? "clock.fill" : "circle"))
                    .font(.system(size: 26, weight: .medium))
                    .foregroundColor(isCompleted ? .choreStarSuccess : (isPending ? .choreStarWarning : Color.choreStarTextSecondary.opacity(0.45)))
                    .symbolEffect(.bounce, value: isCompleted)
                    .contentShape(Circle())
                    .animation(.spring(response: 0.35, dampingFraction: 0.65), value: isCompleted)
                    .accessibilityLabel(isPending ? "Waiting for your OK, tap to approve" : (isCompleted ? "Done" : "Not done"))

                AdaptiveIcon(icon: chore.icon, fallbackSymbol: "checklist", tint: childColor, iconSize: 26)
                    .font(.title3)
                    .frame(width: 30, height: 30)
                    .saturation(isCompleted ? 0.3 : 1)
                    .opacity(isCompleted ? 0.5 : 1)

                VStack(alignment: .leading, spacing: 3) {
                    Text(chore.name)
                        .font(.body)
                        .fontWeight(.medium)
                        .foregroundColor(isCompleted ? .choreStarTextSecondary : .choreStarTextPrimary)
                        .strikethrough(isCompleted, color: .choreStarTextSecondary)
                        .lineLimit(1)

                    Text(childName)
                        .font(.caption)
                        .foregroundColor(.choreStarTextSecondary)
                }

                Spacer()

                // Per-chore money is only real in per-chore mode. On the flat
                // daily rate these amounts are ignored by the earnings math, and
                // stamping them on every row is exactly what made a family think
                // three 8c chores paid 24c. Web hides them the same way.
                if manager.isPerChoreRewardMode {
                    Text(manager.formatMoney(chore.reward))
                        .font(.system(.subheadline, design: .rounded).weight(.semibold))
                        .foregroundColor(isCompleted ? .choreStarSuccess : .choreStarTextSecondary)
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 13)
            .background(Color.choreStarCardBackground)
            .clipShape(RoundedRectangle(cornerRadius: 14, style: .continuous))
            .opacity(isCompleted ? 0.75 : 1.0)
        }
        .buttonStyle(PlainButtonStyle())
    }

    private func toggle() {
        let wasCompleted = isCompleted
        if wasCompleted {
            Haptics.light()
        } else {
            Haptics.success()
        }

        Task {
            let achievements = await manager.toggleChoreCompletion(chore)
            if !wasCompleted {
                SoundManager.shared.play(.success)
                await MainActor.run {
                    onComplete?()

                    if !achievements.isEmpty {
                        earnedAchievements = achievements
                        showAchievementAlert = true
                    }
                }
            }
        }
    }
}

#Preview {
    DashboardView()
        .environmentObject(SupabaseManager.shared)
        .environmentObject(ThemeManager.shared)
}

// MARK: - Needs your OK

/// The parent's approval tray: every chore a kid checked off that is waiting
/// (approval mode, or a chore that asks for a photo). Approve makes it count;
/// Send back removes it so the chore reappears on the kid's list. Mirrors the
/// web dashboard's ApprovalTray.
/// One row of the approval tray: icon and text, then its buttons. Side by
/// side when they fit; on narrow screens (the iPhone Duo's closed display)
/// the buttons drop to their own line instead of crushing the text.
private struct TrayRow<Info: View, Actions: View>: View {
    private let info: Info
    private let actions: Actions

    init(@ViewBuilder info: () -> Info, @ViewBuilder actions: () -> Actions) {
        self.info = info()
        self.actions = actions()
    }

    @Environment(\.horizontalSizeClass) private var horizontalSizeClass

    // Chosen by size class, not ViewThatFits: ViewThatFits kept a squeezed,
    // unused side-by-side copy whose title the accessibility audit read as
    // clipped text. iPad (regular) has the room; iPhone stacks.
    var body: some View {
        if horizontalSizeClass == .regular {
            HStack(spacing: 12) {
                info
                Spacer(minLength: 4)
                actions
            }
        } else {
            VStack(alignment: .leading, spacing: 10) {
                HStack(spacing: 12) {
                    info
                    Spacer(minLength: 0)
                }
                HStack(spacing: 12) {
                    Spacer(minLength: 0)
                    actions
                }
            }
        }
    }
}

struct ApprovalTrayView: View {
    @EnvironmentObject var manager: SupabaseManager
    @State private var lightbox: SupabaseManager.PendingApproval?
    @State private var showingPetPaywall = false
    @Environment(\.requestReview) private var requestReview

    /// "Maya wants the Owl 🦉", in the app's language (StarPets.speciesName).
    private func petAskTitle(_ r: SupabaseManager.PendingPetRequest) -> String {
        String(localized: "\(r.childName) wants the \(StarPets.speciesName(r.species))") + " " + r.emoji
    }

    private var trayCount: Int {
        manager.pendingApprovals.count + manager.pendingRedemptions.count + manager.pendingPetRequests.count
    }

    var body: some View {
        Group {
            // The empty branch must still be a REAL view: modifiers on a Group
            // whose content is nothing never install, so the .task below never
            // fired when the tray mounted empty — which is every launch where
            // completions load fast. The tray then never fetched at all.
            if trayCount == 0 {
                Color.clear.frame(width: 0, height: 0)
            } else {
                VStack(alignment: .leading, spacing: 12) {
                    HStack {
                        Image(systemName: "clock.badge.checkmark.fill")
                            .foregroundColor(.choreStarWarning)
                        Text("Needs your OK")
                            .font(.headline)
                            .foregroundColor(.choreStarTextPrimary)
                        Spacer()
                        Text("\(trayCount)")
                            .font(.subheadline.weight(.semibold))
                            .foregroundColor(.choreStarTextSecondary)
                    }

                    // Star Pet asks (039): yes is Premium (paywall, source
                    // pet_request), which closes the ask; Not now dismisses it.
                    ForEach(manager.pendingPetRequests) { r in
                        TrayRow {
                            Text(r.emoji)
                                .font(.system(size: 28))
                                .frame(width: 52, height: 52)
                                .background(Color.choreStarBackground)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                                .accessibilityHidden(true)

                            VStack(alignment: .leading, spacing: 2) {
                                // Built here, not the server's English title, so it's translated.
                                Text(petAskTitle(r))
                                    .font(.body.weight(.semibold))
                                    .foregroundColor(.choreStarTextPrimary)
                                Text("Premium unlocks all six Star Pets")
                                    .font(.caption.weight(.medium))
                                    .foregroundColor(.choreStarTextSecondary)
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                        } actions: {
                            Button {
                                Haptics.light()
                                Task { await manager.dismissPetRequest(id: r.id) }
                            } label: {
                                Text("Not now")
                                    .font(.subheadline.weight(.semibold))
                                    .lineLimit(1)
                                    .fixedSize(horizontal: true, vertical: false)
                                    .padding(.horizontal, 10)
                                    .frame(height: 40)
                                    .background(Color.choreStarTextSecondary.opacity(0.12))
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("Not now: \(petAskTitle(r))")

                            Button {
                                Haptics.light()
                                showingPetPaywall = true
                            } label: {
                                Text("See Premium")
                                    .font(.subheadline.weight(.bold))
                                    .lineLimit(1)
                                    .fixedSize(horizontal: true, vertical: false)
                                    .padding(.horizontal, 14)
                                    .frame(height: 40)
                                    .background(Color.choreStarSuccessFill)
                                    .foregroundColor(.white)
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("See Premium for \(r.childName)'s Star Pet")
                        }
                        .padding(10)
                        .background(Color.choreStarBackground)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                    }

                    // Store requests (2.0): Yes spends the money, Not now declines.
                    ForEach(manager.pendingRedemptions) { r in
                        TrayRow {
                            Text(r.itemEmoji ?? "🎁")
                                .font(.system(size: 28))
                                .frame(width: 52, height: 52)
                                .background(Color.choreStarBackground)
                                .clipShape(RoundedRectangle(cornerRadius: 10))

                            VStack(alignment: .leading, spacing: 2) {
                                Text(r.itemTitle)
                                    .font(.body.weight(.semibold))
                                    .foregroundColor(.choreStarTextPrimary)
                                HStack(spacing: 4) {
                                    Text("\(r.childName) wants this")
                                        .foregroundColor(Color.fromString(r.childColor ?? "").inkOnCard)
                                    Text("· \(manager.formatMoney(Double(r.priceCents) / 100.0))")
                                        .foregroundColor(.choreStarTextSecondary)
                                }
                                .font(.caption.weight(.medium))
                            }
                            .frame(maxWidth: .infinity, alignment: .leading)
                        } actions: {
                            Button {
                                Haptics.light()
                                Task { await manager.reviewRedemption(id: r.id, action: "reject") }
                            } label: {
                                Text("Not now")
                                    .font(.subheadline.weight(.semibold))
                                    .lineLimit(1)
                                    .fixedSize(horizontal: true, vertical: false)
                                    .padding(.horizontal, 10)
                                    .frame(height: 40)
                                    .background(Color.choreStarTextSecondary.opacity(0.12))
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                            }
                            .buttonStyle(.plain)

                            Button {
                                Haptics.success()
                                Task {
                                    if let err = await manager.reviewRedemption(id: r.id, action: "approve") {
                                        await MainActor.run { manager.debugLastError = err }
                                    } else if ReviewPrompter.recordMoneyMomentAndCheck() {
                                        // Store request approved: money moved.
                                        DispatchQueue.main.asyncAfter(deadline: .now() + 1.2) {
                                            requestReview()
                                        }
                                    }
                                }
                            } label: {
                                Text("Yes")
                                    .font(.subheadline.weight(.bold))
                                    .padding(.horizontal, 14)
                                    .frame(height: 40)
                                    .background(Color.choreStarSuccessFill)
                                    .foregroundColor(.white)
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("Yes to \(r.itemTitle) for \(r.childName)")
                        }
                        .padding(10)
                        .background(Color.choreStarBackground)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                    }

                    ForEach(manager.pendingApprovals) { item in
                        TrayRow {
                            if item.hasPhoto, let urlString = item.photoUrl, let url = URL(string: urlString) {
                                Button { lightbox = item } label: {
                                    AsyncImage(url: url) { phase in
                                        if let image = phase.image {
                                            image.resizable().scaledToFill()
                                        } else {
                                            Color.choreStarBackground
                                        }
                                    }
                                    .frame(width: 52, height: 52)
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                                }
                                .buttonStyle(.plain)
                                .accessibilityLabel("See \(item.childName)'s photo for \(item.choreName)")
                            } else {
                                AdaptiveIcon(icon: item.choreIcon, fallbackSymbol: "checklist", tint: Color.fromString(item.childColor ?? ""), iconSize: 26)
                                    .accessibilityHidden(true)
                                    .frame(width: 52, height: 52)
                                    .background(Color.choreStarBackground)
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                            }

                            VStack(alignment: .leading, spacing: 2) {
                                Text(item.choreName)
                                    .font(.body.weight(.semibold))
                                    .foregroundColor(.choreStarTextPrimary)
                                    .lineLimit(2)
                                    .fixedSize(horizontal: false, vertical: true)
                                HStack(spacing: 4) {
                                    Text(item.childName)
                                        .foregroundColor(Color.fromString(item.childColor ?? "").inkOnCard)
                                    Text("· \(item.dayName)")
                                        .foregroundColor(.choreStarTextSecondary)
                                    if item.hasPhoto {
                                        Image(systemName: "camera.fill")
                                            .foregroundColor(.choreStarTextSecondary)
                                    }
                                }
                                .font(.caption.weight(.medium))
                            }
                        } actions: {
                            Button {
                                Haptics.light()
                                Task { await manager.rejectCompletion(id: item.id) }
                            } label: {
                                Image(systemName: "arrow.uturn.backward")
                                    .font(.subheadline.weight(.semibold))
                                    .frame(width: 40, height: 40)
                                    .background(Color.choreStarTextSecondary.opacity(0.12))
                                    .clipShape(RoundedRectangle(cornerRadius: 10))
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("Send \(item.choreName) back to \(item.childName)")

                            Button {
                                Haptics.success()
                                Task { await manager.approveCompletion(id: item.id) }
                            } label: {
                                HStack(spacing: 6) {
                                    Image(systemName: "checkmark")
                                        .font(.subheadline.weight(.bold))
                                    Text("Approve")
                                        .font(.subheadline.weight(.bold))
                                        .lineLimit(1)
                                }
                                .fixedSize(horizontal: true, vertical: false)
                                .padding(.horizontal, 12)
                                .frame(height: 40)
                                .background(Color.choreStarSuccessFill)
                                .foregroundColor(.white)
                                .clipShape(RoundedRectangle(cornerRadius: 10))
                            }
                            .buttonStyle(.plain)
                            .accessibilityLabel("Approve \(item.choreName) for \(item.childName)")
                        }
                        .padding(10)
                        .background(Color.choreStarBackground)
                        .clipShape(RoundedRectangle(cornerRadius: 14))
                    }
                }
                .appCard()
            }
        }
        .task { await manager.loadPendingApprovals() }
        .sheet(isPresented: $showingPetPaywall) {
            PaywallView(source: "pet_request")
        }
        // A kid's tick on this device lands in pendingCompletions first; refresh
        // the tray so the parent sees it without pulling.
        .onChange(of: manager.pendingCompletions.count) { _, _ in
            Task { await manager.loadPendingApprovals() }
        }
        .sheet(item: $lightbox) { item in
            NavigationStack {
                VStack(spacing: 16) {
                    if let urlString = item.photoUrl, let url = URL(string: urlString) {
                        AsyncImage(url: url) { phase in
                            if let image = phase.image {
                                image.resizable().scaledToFit()
                            } else {
                                ProgressView()
                            }
                        }
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                        .clipShape(RoundedRectangle(cornerRadius: 16))
                        .padding(.horizontal, 16)
                    }
                    HStack(spacing: 12) {
                        Button {
                            Task { await manager.rejectCompletion(id: item.id) }
                            lightbox = nil
                        } label: {
                            Text("Send back")
                                .font(.headline)
                                .frame(maxWidth: .infinity)
                                .padding()
                                .background(Color.choreStarTextSecondary.opacity(0.12))
                                .clipShape(RoundedRectangle(cornerRadius: 14))
                        }
                        .buttonStyle(.plain)
                        Button {
                            Haptics.success()
                            Task { await manager.approveCompletion(id: item.id) }
                            lightbox = nil
                        } label: {
                            Text("Approve")
                                .font(.headline)
                                .frame(maxWidth: .infinity)
                                .padding()
                                .background(Color.choreStarSuccessFill)
                                .foregroundColor(.white)
                                .clipShape(RoundedRectangle(cornerRadius: 14))
                        }
                        .buttonStyle(.plain)
                    }
                    .padding(.horizontal, 16)
                    .padding(.bottom, 16)
                }
                .navigationTitle("\(item.childName) · \(item.choreName)")
                .navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) {
                        Button("Close") { lightbox = nil }
                    }
                }
            }
        }
    }
}

/// A decorative layer over the selected gradient, shared with Kid Mode.
struct FamilyHills: View {
    var body: some View {
        GeometryReader { proxy in
            Image("FamilyHills")
                .resizable()
                .opacity(0.38)
                .frame(width: proxy.size.width, height: proxy.size.height / 2)
                .frame(maxHeight: .infinity, alignment: .bottom)
        }
        .accessibilityHidden(true)
        .allowsHitTesting(false)
    }
}
