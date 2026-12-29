import SwiftUI

struct ChildMainView: View {
    @EnvironmentObject var manager: SupabaseManager
    /// The family's theme. The kid screen used to be the one place it never
    /// reached: a flat card header and an avatar-tinted wash, whatever the
    /// parent picked. Observed directly rather than via the environment so a
    /// standalone kid launch cannot crash on a missing environment object.
    @ObservedObject private var themeManager = ThemeManager.shared
    @Environment(\.horizontalSizeClass) private var horizontalSizeClass
    @State private var activeRoutine: Routine?
    @ObservedObject private var deepLinks = DeepLinkRouter.shared
    /// The iPhone Duo's fold while it is half-open (Book), in this view's
    /// coordinates; nil when flat, closed, or not a Duo.
    @State private var foldFrame: CGRect?
    @State private var showPerfectDay = false
    // The parent manager toggles optimistically. Hold the previous state until
    // it knows whether the chore was approved, queued or declined.
    @State private var saving: [UUID: Bool] = [:]
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var showBadges = false

    /// Current streak. A standalone kid session gets it from /api/kid/stats;
    /// on a parent's device the local week math already has it.
    private var streak: Int {
        guard let child = manager.currentChild else { return 0 }
        if manager.kidModeSession != nil { return manager.kidStats?.streak ?? 0 }
        // Cross-week and schedule-aware; the weekly-stats streak resets to
        // this week only and read "1" every Sunday morning.
        return manager.currentStreak(for: child.id)
    }

    private var badgeProgress: [AchievementProgressInfo] {
        guard let child = manager.currentChild else { return [] }
        return manager.achievementProgress(for: child.id)
    }

    private var earnedBadgeCount: Int { badgeProgress.filter(\.earned).count }

    /// The closest unearned badge, so the row always points somewhere.
    private var nextBadge: AchievementProgressInfo? {
        badgeProgress.filter { !$0.earned }.max { $0.progress < $1.progress }
    }
    
    /// Only what is due today. A Tuesday-only chore is not on Wednesday's list.
    private var childChores: [Chore] {
        guard let child = manager.currentChild else { return [] }
        return manager.dueChores(for: child.id)
    }
    
    private var completedChores: [Chore] {
        childChores.filter { saving[$0.id] ?? manager.isChoreCompleted($0) }
    }
    
    private var pendingChores: [Chore] {
        childChores.filter { !(saving[$0.id] ?? manager.isChoreCompleted($0)) }
    }
    
    private var totalEarnings: Double {
        manager.calculateTodayEarnings(for: manager.currentChild?.id ?? UUID())
    }
    
    private var childRoutines: [Routine] {
        guard let child = manager.currentChild else { return [] }
        return manager.routines.filter { $0.childId == child.id && $0.isActive }
    }
    
    private var exitButton: some View {
        Button(action: {
            manager.signOutChild()
        }) {
            HStack(spacing: 6) {
                Image(systemName: "rectangle.portrait.and.arrow.right")
                Text(manager.isStandaloneKidSession ? "Sign out" : "Exit kid mode")
            }
            .font(.subheadline.weight(.semibold))
            .foregroundColor(.white)
            .padding(.horizontal, 14)
            .frame(minHeight: 44)
            .background(Color.white.opacity(0.2))
            .clipShape(Capsule())
        }
        .accessibilityLabel(manager.isStandaloneKidSession ? "Sign out" : "Exit kid mode")
    }

    var body: some View {
        if let child = manager.currentChild {
            ZStack {
                // A soft wash of the family's theme under the list.
                LinearGradient(
                    colors: [
                        themeManager.primaryColor.opacity(0.14),
                        themeManager.secondaryColor.opacity(0.05),
                        Color.choreStarBackground
                    ],
                    startPoint: .top,
                    endPoint: .bottom
                )
                .ignoresSafeArea()

                VStack(spacing: 0) {
                    // Header: the theme gradient with white type, the same
                    // white-on-gradient kid surface the web uses.
                    VStack(spacing: 16) {
                        VStack(alignment: .leading, spacing: 4) {
                            if horizontalSizeClass != .regular {
                                exitButton.frame(maxWidth: .infinity, alignment: .trailing)
                            }
                            HStack {
                                VStack(alignment: .leading, spacing: 4) {
                                    Text("Hi, \(child.name)! 👋")
                                        .font(.system(size: 32, weight: .bold, design: .rounded))
                                        .foregroundColor(.white)
                                        .minimumScaleFactor(0.75)
                                        .lineLimit(2)

                                    // Flat rate: the whole-day deal, stated once, kid-sized.
                                    // familySettings is nil in STANDALONE kid sessions (no parent
                                    // client), so this shows on a parent's device and hides rather
                                    // than guessing a wrong number when the rate is unknown.
                                    if manager.isOnVacationToday {
                                        Text("No chores today. Enjoy your break! 🌴")
                                            .font(.headline)
                                            .foregroundColor(.white.opacity(0.92))
                                            .lineLimit(3)
                                            .fixedSize(horizontal: false, vertical: true)
                                    } else if !manager.isPerChoreRewardMode, let settings = manager.familySettings {
                                        Text("Finish ALL your chores to earn \(manager.formatMoney(Double(settings.dailyRewardCents) / 100.0)) today! 🌟")
                                            .font(.headline)
                                            .foregroundColor(.white.opacity(0.92))
                                            .lineLimit(3)
                                            .fixedSize(horizontal: false, vertical: true)
                                    } else {
                                        Text("Let's get some chores done!")
                                            .font(.headline)
                                            .foregroundColor(.white.opacity(0.92))
                                            .lineLimit(3)
                                            .fixedSize(horizontal: false, vertical: true)
                                    }
                                }

                                if horizontalSizeClass == .regular {
                                    Spacer()
                                    exitButton
                                }
                            }
                        }
                        .padding(.horizontal, 20)
                        .padding(.top, horizontalSizeClass == .regular ? 20 : 8)

                        if !manager.isOnVacationToday && !childChores.isEmpty {
                            HStack(spacing: 8) {
                                ProgressView(value: Double(completedChores.count), total: Double(childChores.count))
                                    .tint(.white)
                                    .animation(reduceMotion ? nil : .easeOut(duration: 0.35), value: completedChores.count)
                                Image(systemName: "star.fill")
                                    .foregroundColor(pendingChores.isEmpty ? .yellow : .white)
                            }
                            .padding(.horizontal, 20)
                            .accessibilityHidden(true)
                        }

                        // Stats and badges stack on a phone; side by side on a wide
                        // screen, where height is the scarce thing (an open iPhone
                        // Duo is 669 pt tall) and stacking pushed the chores down.
                        // Half-open like a book, the row would cross the fold (the
                        // Streak tile sat on the hinge), so stats take the left
                        // page and badges the right. The row is inset 20 pt.
                        let statsLayout: AnyLayout = {
                            if horizontalSizeClass == .regular, let fold = foldFrame {
                                return AnyLayout(FoldSplitLayout(foldMinX: fold.minX - 20, foldMaxX: fold.maxX - 20))
                            }
                            return horizontalSizeClass == .regular
                                ? AnyLayout(HStackLayout(alignment: .center, spacing: 16))
                                : AnyLayout(VStackLayout(spacing: 16))
                        }()
                        statsLayout {
                        // Big stats card
                        HStack(spacing: 16) {
                            StatBubble(
                                icon: "checkmark.circle.fill",
                                value: "\(completedChores.count)",
                                label: String(localized: "stat.done", defaultValue: "Done"),
                                color: .choreStarSuccess,
                                onGradient: true
                            )

                            StatBubble(
                                icon: "clock.fill",
                                value: "\(pendingChores.count)",
                                label: String(localized: "To Do"),
                                color: .choreStarWarning,
                                onGradient: true
                            )

                            StatBubble(
                                icon: "star.fill",
                                value: manager.formatMoney(totalEarnings),
                                label: String(localized: "Earned"),
                                color: .choreStarAccent,
                                onGradient: true
                            )

                            StatBubble(
                                icon: "flame.fill",
                                value: "\(streak)",
                                label: String(localized: "Streak"),
                                color: .orange,
                                onGradient: true
                            )
                        }

                        // Badge cabinet. The data existed for the parent's
                        // Achievements screen; the kid never saw it.
                        Button {
                            showBadges = true
                        } label: {
                            HStack(spacing: 12) {
                                Text("🏆")
                                    .font(.title2)
                                VStack(alignment: .leading, spacing: 2) {
                                    Text("\(earnedBadgeCount) of \(badgeProgress.count) badges")
                                        .font(.headline)
                                        .foregroundColor(.white)
                                    if let next = nextBadge {
                                        Text("Next: \(next.definition.icon) \(next.definition.name)")
                                            .font(.caption)
                                            .foregroundColor(.white.opacity(0.85))
                                    } else if !badgeProgress.isEmpty {
                                        Text("You earned them all!")
                                            .font(.caption)
                                            .foregroundColor(.white.opacity(0.85))
                                    }
                                }
                                Spacer()
                                Image(systemName: "chevron.right")
                                    .font(.subheadline.weight(.semibold))
                                    .foregroundColor(.white.opacity(0.85))
                            }
                            .padding(.horizontal, 16)
                            .padding(.vertical, 12)
                            .background(
                                RoundedRectangle(cornerRadius: 16)
                                    .fill(Color.white.opacity(0.18))
                            )
                        }
                        .buttonStyle(.plain)
                        .frame(maxWidth: horizontalSizeClass == .regular ? 300 : .infinity)
                        .accessibilityLabel("\(earnedBadgeCount) of \(badgeProgress.count) badges earned. Open badges.")
                        .sheet(isPresented: $showBadges) {
                            NavigationStack {
                                AchievementsView(child: child)
                                    .environmentObject(manager)
                                    .toolbar {
                                        ToolbarItem(placement: .confirmationAction) {
                                            Button("Done") { showBadges = false }
                                        }
                                    }
                            }
                        }
                        }
                        .padding(.horizontal, 20)
                    }
                    .padding(.bottom, 20)
                    .background(
                        themeManager.gradient.overlay { FamilyHills() }
                        // .horizontal too: on the iPhone Duo's closed display the
                        // status column insets the trailing edge, and the hero
                        // stopped short of it, leaving a pale strip by the clock.
                        .ignoresSafeArea(edges: [.top, .horizontal])
                    )
                    .shadow(color: themeManager.accentColor.opacity(0.25), radius: 14, x: 0, y: 6)
                    
                    // Chores & Routines: one column on a phone, two when there is
                    // room (iPad, an open iPhone Duo). Width, not device, decides.
                    GeometryReader { geo in
                        if horizontalSizeClass == .regular && geo.size.width >= 700 {
                            twoColumns(child)
                        } else {
                            singleColumn(child)
                        }
                    }
                }
            }
            .readFold($foldFrame)
            .fullScreenCover(item: $activeRoutine) { routine in
                RoutinePlayerView(routine: routine, childId: child.id)
            }
            // Siri "Start Maya's morning routine": open it once routines load.
            .task(id: deepLinks.pendingRoutine) {
                guard let pending = deepLinks.pendingRoutine, pending.childId == child.id else { return }
                for _ in 0..<40 {
                    if let routine = childRoutines.first(where: { $0.id == pending.routineId }) {
                        deepLinks.pendingRoutine = nil
                        activeRoutine = routine
                        return
                    }
                    try? await Task.sleep(nanoseconds: 250_000_000)
                }
                deepLinks.pendingRoutine = nil
            }
            #if DEBUG
            // Screenshot tooling: `-chorestar-kid <name> -chorestar-routine`
            // opens the kid's first routine once routines have loaded.
            .task {
                guard ProcessInfo.processInfo.arguments.contains("-chorestar-routine") else { return }
                for _ in 0..<60 {
                    if let first = childRoutines.first {
                        activeRoutine = first
                        return
                    }
                    try? await Task.sleep(nanoseconds: 500_000_000)
                }
            }
            #endif
            .onChange(of: pendingChores.count) { oldValue, newValue in
                // The kid just finished their last chore of the day
                if newValue == 0, oldValue == 1, !childChores.isEmpty, saving.isEmpty, !manager.isOnVacationToday {
                    showPerfectDay = true
                }
            }
            .overlay {
                if showPerfectDay {
                    PerfectDayOverlay {
                        withAnimation(.easeOut(duration: 0.3)) {
                            showPerfectDay = false
                        }
                    }
                }
            }
        } else {
            Text("No child selected")
                .foregroundColor(.choreStarTextSecondary)
        }
    }

    // MARK: - Sections
    // Shared by the single-column layout (iPhone) and the two-column one
    // (iPad, an open iPhone Duo), so the two can never drift apart.

    @ViewBuilder private func vacationSection() -> some View {
        // Vacation: nothing is due, the streak is parked,
        // and this card is the whole story. The reward
        // store below stays open for spending.
        if manager.isOnVacationToday {
            KidVacationCard(
                streak: streak,
                resumeDate: manager.vacationResumeDate
            )
            .padding(.horizontal, 20)
            .padding(.top, 20)
        }
    }

    @ViewBuilder private func goalSection(_ child: Child) -> some View {
        // What the money is FOR (2.0).
        KidGoalCardView(child: child)
            .padding(.top, 20)
    }

    @ViewBuilder private func moneySection(_ child: Child) -> some View {
        // Jars, "you owe", screen time and money news (Premium, 2.5.3).
        // Renders nothing for a free family.
        KidMoneyCard(child: child)
    }

    @ViewBuilder private func challengesSection(_ child: Child) -> some View {
        // Team challenges with siblings (Premium, 2.5.3). Nothing when none.
        KidChallengesCard(child: child)
    }

    @ViewBuilder private func petSection(_ child: Child) -> some View {
        // Star Pets: adopt, grow, dress up. Nothing when a parent switched
        // this kid's pet off.
        KidPetCard(child: child)
    }

    @ViewBuilder private func routinesSection() -> some View {
        // Routines section
        if !childRoutines.isEmpty {
            VStack(alignment: .leading, spacing: 16) {
                Text("My Routines")
                    .font(.title2)
                    .fontWeight(.bold)
                    .foregroundColor(.choreStarTextPrimary)
                    .padding(.horizontal, 20)

                ForEach(childRoutines) { routine in
                    KidRoutineCard(routine: routine) {
                        activeRoutine = routine
                    }
                    .padding(.horizontal, 20)
                    .scrollTransition { content, phase in
                        content
                            .opacity(phase.isIdentity ? 1 : 0.5)
                            .scaleEffect(phase.isIdentity ? 1 : 0.94)
                    }
                }
            }
            .padding(.top, 20)
        }
    }

    @ViewBuilder private func pendingSection(_ child: Child) -> some View {
        // Pending chores
        if !pendingChores.isEmpty {
            VStack(alignment: .leading, spacing: 16) {
                Text("Your Chores")
                    .font(.title2)
                    .fontWeight(.bold)
                    .foregroundColor(.choreStarTextPrimary)
                    .padding(.horizontal, 20)

                ForEach(pendingChores) { chore in
                    BigChoreCard(chore: chore, child: child, manager: manager, saving: $saving)
                        .padding(.horizontal, 20)
                        .scrollTransition { content, phase in
                            content
                                .opacity(phase.isIdentity ? 1 : 0.5)
                                .scaleEffect(phase.isIdentity ? 1 : 0.94)
                        }
                }
            }
            .padding(.top, 20)
        }
    }

    @ViewBuilder private func completedSection(_ child: Child) -> some View {
        // Completed chores
        if !completedChores.isEmpty {
            VStack(alignment: .leading, spacing: 16) {
                Text("Completed! 🎉")
                    .font(.title2)
                    .fontWeight(.bold)
                    .foregroundColor(.choreStarSuccess)
                    .padding(.horizontal, 20)

                ForEach(completedChores) { chore in
                    BigChoreCard(chore: chore, child: child, manager: manager, saving: $saving)
                        .padding(.horizontal, 20)
                }
            }
            .padding(.top, 20)
        }
    }

    @ViewBuilder private func storeSection(_ child: Child) -> some View {
        // Things money cannot buy, priced by the family (2.0).
        KidStoreSection(child: child)
    }

    @ViewBuilder private func emptySection() -> some View {
        if childChores.isEmpty && !manager.isOnVacationToday {
            VStack(spacing: 20) {
                Image(systemName: "party.popper.fill")
                    .font(.system(size: 60))
                    .foregroundStyle(Color.choreStarGradient)

                Text("No Chores Yet!")
                    .font(.title)
                    .fontWeight(.bold)
                    .foregroundColor(.choreStarTextPrimary)

                Text("Check back later")
                    .font(.headline)
                    .foregroundColor(.choreStarTextSecondary)
            }
            .padding(40)
        }
    }

    // MARK: - Layouts

    /// Snapshot selects a real card inside the scroll view. Coordinate drags
    /// near the screen edges can move the iPad window or open the app switcher.
    @ViewBuilder private func kidScroll<Content: View>(@ViewBuilder content: @escaping () -> Content) -> some View {
        #if DEBUG
        let args = ProcessInfo.processInfo.arguments
        if let i = args.firstIndex(of: "-chorestar-card"), i + 1 < args.count {
            ScrollViewReader { proxy in
                ScrollView { content() }
                    .task {
                        // Cards load independently and can move the target as they arrive.
                        for _ in 0..<60 {
                            do { try await Task.sleep(nanoseconds: 500_000_000) } catch { return }
                            proxy.scrollTo("snapshot-" + args[i + 1], anchor: .top)
                        }
                    }
            }
        } else {
            ScrollView { content() }
        }
        #else
        ScrollView { content() }
        #endif
    }


    /// On a phone, show today's actions before collectibles and rewards.
    private func singleColumn(_ child: Child) -> some View {
        kidScroll {
            VStack(spacing: 24) {
                vacationSection()
                pendingSection(child)
                routinesSection()
                completedSection(child)
                challengesSection(child)
                    #if DEBUG
                    .id("snapshot-challenges")
                    #endif
                petSection(child)
                    #if DEBUG
                    .id("snapshot-pet")
                    #endif
                goalSection(child)
                moneySection(child)
                    #if DEBUG
                    .id("snapshot-money")
                    #endif
                storeSection(child)
                    #if DEBUG
                    .id("snapshot-store")
                    #endif
                emptySection()
                Spacer(minLength: 40)
            }
        }
    }

    /// Wide screens: what to do today on one side, what it is all for (goal,
    /// store) on the other, each scrolling on its own. On an open iPhone Duo
    /// the 669 pt height put the chores below the fold in one column.
    private func todayColumn(_ child: Child) -> some View {
        ScrollView {
            VStack(spacing: 24) {
                vacationSection()
                routinesSection()
                pendingSection(child)
                completedSection(child)
                emptySection()
                Spacer(minLength: 40)
            }
        }
    }

    private func rewardsColumn(_ child: Child) -> some View {
        kidScroll {
            VStack(spacing: 24) {
                goalSection(child)
                moneySection(child)
                    #if DEBUG
                    .id("snapshot-money")
                    #endif
                challengesSection(child)
                    #if DEBUG
                    .id("snapshot-challenges")
                    #endif
                petSection(child)
                    #if DEBUG
                    .id("snapshot-pet")
                    #endif
                storeSection(child)
                    #if DEBUG
                    .id("snapshot-store")
                    #endif
                Spacer(minLength: 40)
            }
        }
    }

    /// iOS 27.1's ArrangementView lets the system place the split, so on an
    /// iPhone Duo held like a book the two columns fall either side of the
    /// fold instead of a card straddling it. Earlier iOS gets a plain split.
    ///
    /// The canImport guard is on the SDK, not the OS: ArrangementView is not
    /// in the iOS 27.0 SDK, so Xcode 27.0 compiles only the plain split.
    /// SwiftUICore 8.0.85 is the iOS 27.1 SDK (27.0 ships 8.0.84).
    @ViewBuilder private func twoColumns(_ child: Child) -> some View {
        #if canImport(SwiftUICore, _version: 8.0.85)
        // On portrait iPads ArrangementView can stack the independent scroll
        // views vertically. Keep a side-by-side split at the existing breakpoint.
        if #available(iOS 27.1, *), UIDevice.current.userInterfaceIdiom != .pad {
            ArrangementView {
                todayColumn(child)
            } secondary: {
                rewardsColumn(child)
            }
            .arrangementViewStyle(.split)
        } else {
            plainSplit(child)
        }
        #else
        plainSplit(child)
        #endif
    }

    private func plainSplit(_ child: Child) -> some View {
        HStack(spacing: 0) {
            todayColumn(child)
                .frame(maxWidth: .infinity)
            rewardsColumn(child)
                .frame(width: 380)
        }
    }
}

/// The kid-mode vacation card: the one celebratory place that explains why
/// today's list is empty. Localized like the rest of kid mode (es, pt-BR, ar).
struct KidVacationCard: View {
    /// The kid's current streak; the safe-and-waiting line only appears when
    /// there is a streak to keep safe.
    let streak: Int
    /// First day chores come back (the day after the window ends).
    let resumeDate: Date?

    /// "Saturday" when chores come back within the week, else "September 21"
    /// — both localized by the system formatter.
    private var resumeDayText: String {
        guard let resumeDate else { return "" }
        let calendar = Calendar.current
        let days = calendar.dateComponents(
            [.day],
            from: calendar.startOfDay(for: Date()),
            to: calendar.startOfDay(for: resumeDate)
        ).day ?? 7
        if days <= 6 {
            return resumeDate.formatted(.dateTime.weekday(.wide))
        }
        return resumeDate.formatted(.dateTime.month(.wide).day())
    }

    private var subtitle: String {
        var text = String(localized: "No chores until \(resumeDayText).")
        if streak > 0 {
            text += " " + String(localized: "Your \(streak)-day streak is safe and waiting for you. 🔥")
        }
        return text
    }

    var body: some View {
        VStack(spacing: 10) {
            Text("🏖️")
                .font(.system(size: 54))
                .accessibilityHidden(true)

            Text("You're on vacation!")
                .font(.system(size: 26, weight: .bold, design: .rounded))
                .foregroundColor(.choreStarTextPrimary)
                .multilineTextAlignment(.center)

            Text(subtitle)
                .font(.headline)
                .foregroundColor(.choreStarTextSecondary)
                .multilineTextAlignment(.center)
                .fixedSize(horizontal: false, vertical: true)
        }
        .frame(maxWidth: .infinity)
        .padding(24)
        .background(Color.choreStarCardBackground)
        .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
        .shadow(color: .black.opacity(0.06), radius: 10, x: 0, y: 4)
    }
}

struct StatBubble: View {
    let icon: String
    let value: String
    let label: String
    let color: Color
    /// On the themed header the bubble is a white card with fixed dark ink,
    /// the web kid-mode look, instead of a tinted card with system label
    /// colors (which go white in dark mode and vanish on the gradient).
    var onGradient: Bool = false

    var body: some View {
        VStack(spacing: 8) {
            Image(systemName: icon)
                .font(.title)
                .foregroundColor(color)

            Text(value)
                .font(.system(size: 24, weight: .bold, design: .rounded))
                .foregroundColor(onGradient ? Color.black.opacity(0.85) : .choreStarTextPrimary)
                .lineLimit(1)
                .minimumScaleFactor(0.7)

            Text(label)
                .font(.caption)
                .fontWeight(.semibold)
                .foregroundColor(onGradient ? Color.black.opacity(0.6) : .choreStarTextSecondary)
        }
        .frame(maxWidth: .infinity)
        .padding(.vertical, 20)
        .background(
            RoundedRectangle(cornerRadius: 16)
                .fill(onGradient ? Color.white.opacity(0.92) : color.opacity(0.1))
        )
        .overlay(
            RoundedRectangle(cornerRadius: 16)
                .strokeBorder(color.opacity(0.3), lineWidth: 2)
        )
    }
}

struct BigChoreCard: View {
    let chore: Chore
    let child: Child
    @ObservedObject var manager: SupabaseManager
    
    @Binding var saving: [UUID: Bool]
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    private var isCompleted: Bool {
        saving[chore.id] ?? manager.isChoreCompleted(chore)
    }

    /// Ticked, waiting for a grown-up (approval mode or a photo chore).
    private var isPending: Bool {
        manager.isChorePending(chore)
    }

    @State private var showCamera = false
    @State private var proofError: String?

    var body: some View {
        Button(action: {
            let impact = UIImpactFeedbackGenerator(style: .heavy)
            impact.impactOccurred()
            // A photo chore opens the camera first; the tick rides along with
            // the picture. Un-ticking (done or waiting) goes the normal way.
            if !isCompleted && !isPending && chore.requiresPhoto {
                showCamera = true
                return
            }
            saving[chore.id] = isCompleted
            Task { @MainActor in
                defer { saving[chore.id] = nil }
                _ = await manager.toggleChoreCompletion(chore)
            }
        }) {
            VStack(spacing: 16) {
                HStack {
                    // Chore icon (OpenMoji line art, falls back to emoji)
                    if chore.icon != nil {
                        ChoreIconChip(
                            icon: chore.icon,
                            tint: Color.fromString(chore.color ?? child.avatarColor),
                            size: 60
                        )
                    }
                    
                    VStack(alignment: .leading, spacing: 6) {
                        Text(chore.name)
                            .font(.title3)
                            .fontWeight(.bold)
                            .foregroundColor(isCompleted ? .choreStarTextSecondary : .choreStarTextPrimary)
                            .strikethrough(isCompleted)
                        
                        if let description = chore.description, !description.isEmpty {
                            Text(description)
                                .font(.subheadline)
                                .foregroundColor(.choreStarTextSecondary)
                                .lineLimit(2)
                        }
                    }
                    
                    Spacer()
                    
                    // Completion checkmark (or the waiting clock / camera hint)
                    ZStack {
                        Circle()
                            .strokeBorder(
                                isCompleted ? Color.choreStarSuccess : (isPending ? Color.choreStarWarning : Color.choreStarTextSecondary.opacity(0.3)),
                                lineWidth: 3
                            )
                            .frame(width: 40, height: 40)

                        if saving[chore.id] != nil {
                            ProgressView()
                        } else if isCompleted {
                            Image(systemName: "checkmark")
                                .font(.title3)
                                .fontWeight(.bold)
                                .foregroundColor(.choreStarSuccess)
                                .transition(.scale.combined(with: .opacity))
                        } else if isPending {
                            Image(systemName: "clock.fill")
                                .font(.title3)
                                .foregroundColor(.choreStarWarning)
                        } else if chore.requiresPhoto {
                            Image(systemName: "camera.fill")
                                .font(.subheadline)
                                .foregroundColor(.choreStarTextSecondary)
                        }
                    }
                    .animation(reduceMotion ? nil : .spring(response: 0.4, dampingFraction: 0.6), value: isCompleted)
                }

                if manager.bonusTakenChoreId == chore.id && !isCompleted {
                    HStack(spacing: 6) {
                        Image(systemName: "hare.fill")
                        Text("Someone beat you to it today!")
                            .fontWeight(.bold)
                    }
                    .font(.subheadline)
                    .foregroundColor(.choreStarTextSecondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
                } else if !isCompleted && !isPending && chore.rotationMode == "grab" {
                    HStack(spacing: 6) {
                        Image(systemName: "star.fill")
                        Text("Bonus: first to finish earns it")
                            .fontWeight(.bold)
                    }
                    .font(.subheadline)
                    .foregroundColor(.choreStarWarning)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }

                if isPending {
                    HStack(spacing: 6) {
                        Image(systemName: "hourglass")
                        Text("Waiting for a grown-up")
                            .fontWeight(.bold)
                    }
                    .font(.subheadline)
                    .foregroundColor(.choreStarWarning)
                    .frame(maxWidth: .infinity, alignment: .leading)
                } else if !isCompleted && chore.requiresPhoto {
                    HStack(spacing: 6) {
                        Image(systemName: "camera.fill")
                        Text("Take a photo to check it off")
                            .fontWeight(.semibold)
                    }
                    .font(.subheadline)
                    .foregroundColor(.choreStarTextSecondary)
                    .frame(maxWidth: .infinity, alignment: .leading)
                }

                if let proofError {
                    Text(proofError)
                        .font(.caption)
                        .foregroundColor(.choreStarDanger)
                        .frame(maxWidth: .infinity, alignment: .leading)
                }
                
                // Reward — per-chore mode only. On the flat rate, promising a kid
                // "Earn $0.08" PER CHORE is a promise the math won't keep; the day
                // banner up top carries the real deal instead.
                if manager.isPerChoreRewardMode {
                HStack {
                    Spacer()
                    HStack(spacing: 6) {
                        Image(systemName: "star.fill")
                            .foregroundColor(.choreStarAccent)
                        Text("Earn \(manager.formatMoney(chore.reward))")
                            .font(.headline)
                            .fontWeight(.bold)
                            .foregroundColor(.choreStarAccent)
                    }
                    .padding(.horizontal, 16)
                    .padding(.vertical, 10)
                    .background(Color.choreStarAccent.opacity(0.15))
                    .cornerRadius(12)
                }
                }
            }
            .padding(20)
            .background(
                LinearGradient(
                    colors: [
                        Color.choreStarCardBackground,
                        isCompleted ? Color.choreStarSuccess.opacity(0.08) : Color.choreStarCardBackground
                    ],
                    startPoint: .topLeading,
                    endPoint: .bottomTrailing
                )
            )
            .cornerRadius(20)
            .shadow(color: isCompleted ? Color.choreStarSuccess.opacity(0.15) : Color.black.opacity(0.08), radius: 12, x: 0, y: 4)
            .overlay(
                RoundedRectangle(cornerRadius: 20)
                    .strokeBorder(
                        isCompleted ? Color.choreStarSuccess.opacity(0.4) : Color.fromString(chore.color ?? child.avatarColor).opacity(0.2),
                        lineWidth: 2
                    )
            )
        }
        .buttonStyle(PlainButtonStyle())
        .disabled(saving[chore.id] != nil)
        .scaleEffect(isCompleted && !reduceMotion ? 0.98 : 1.0)
        .animation(reduceMotion ? nil : .spring(response: 0.4, dampingFraction: 0.7), value: isCompleted)
        .fullScreenCover(isPresented: $showCamera) {
            CameraPicker(
                onCapture: { image in
                    Task {
                        let error = await manager.submitChoreProof(chore: chore, image: image)
                        await MainActor.run {
                            proofError = error
                            if error == nil { SoundManager.shared.play(.success) }
                        }
                    }
                },
                cameraDevice: .rear,
                allowsEditing: false
            )
            .ignoresSafeArea()
        }
    }
}

#Preview {
    ChildMainView()
        .environmentObject(SupabaseManager.shared)
}

// MARK: - Goals & Reward Store (2.0)

/// The thing the kid is saving for, fed by their unspent balance. Mirrors the
/// web's KidGoalCard: a white card on the themed screen, a big bar, and a
/// picker sheet when there is no goal yet.
struct KidGoalCardView: View {
    let child: Child
    @EnvironmentObject var manager: SupabaseManager
    @State private var editingGoal: SupabaseManager.KidWallet.Goal?
    @State private var addingGoal = false

    private var wallet: SupabaseManager.KidWallet? { manager.wallets[child.id] }
    /// Every active goal; older servers only sent the one.
    private var goals: [SupabaseManager.KidWallet.Goal] {
        wallet?.goals ?? (wallet?.goal.map { [$0] } ?? [])
    }
    /// Offered only when the plan allows another, so a kid never meets a paywall.
    private var canAddAnother: Bool {
        guard let wallet, !goals.isEmpty else { return false }
        guard let limit = wallet.limits.goalLimit else { return true }
        return goals.count < limit
    }
    private var reachedSignature: String {
        goals.map { "\($0.id):\($0.reached):\($0.status)" }.joined(separator: ",")
    }

    private func money(_ cents: Int) -> String { manager.formatMoney(Double(cents) / 100.0) }

    var body: some View {
        Group {
            if let wallet {
                VStack(alignment: .leading, spacing: 14) {
                    if goals.isEmpty {
                        Button { addingGoal = true } label: {
                            HStack(spacing: 14) {
                                Image(systemName: "target")
                                    .font(.title2.weight(.bold))
                                    .foregroundColor(.white)
                                    .frame(width: 52, height: 52)
                                    .background(ThemeManager.shared.gradient)
                                    .clipShape(RoundedRectangle(cornerRadius: 14))
                                VStack(alignment: .leading, spacing: 2) {
                                    Text("What are you saving for?")
                                        .font(.title3.weight(.bold))
                                        .foregroundColor(.choreStarTextPrimary)
                                    Text("You have \(money(wallet.owedCents)). Pick a goal and watch the bar fill up.")
                                        .font(.subheadline)
                                        .foregroundColor(.choreStarTextSecondary)
                                }
                                Spacer()
                                Image(systemName: "chevron.right")
                                    .foregroundColor(.choreStarTextSecondary)
                            }
                        }
                        .buttonStyle(.plain)
                    } else {
                        ForEach(Array(goals.enumerated()), id: \.element.id) { index, goal in
                            if index > 0 { Divider().padding(.vertical, 4) }
                            goalRow(goal)
                        }
                        if canAddAnother {
                            Button { addingGoal = true } label: {
                                Label("Save for something else too", systemImage: "target")
                                    .font(.subheadline.weight(.bold))
                                    .frame(maxWidth: .infinity, minHeight: 44)
                                    .overlay(
                                        RoundedRectangle(cornerRadius: 14)
                                            .strokeBorder(Color.choreStarTextSecondary.opacity(0.3), style: StrokeStyle(lineWidth: 1.5, dash: [6]))
                                    )
                            }
                            .buttonStyle(.plain)
                            .foregroundColor(.choreStarTextSecondary)
                        }
                    }

                    if !wallet.reachedGoals.isEmpty {
                        Text("🏆 \(wallet.reachedGoals.count == 1 ? String(localized: "1 goal reached") : String(localized: "\(wallet.reachedGoals.count) goals reached"))")
                            .font(.caption.weight(.bold))
                            .foregroundColor(.choreStarTextSecondary)
                    }
                }
                .padding(18)
                .background(Color.choreStarCardBackground)
                .clipShape(RoundedRectangle(cornerRadius: 20, style: .continuous))
                .shadow(color: .black.opacity(0.06), radius: 10, x: 0, y: 4)
                .padding(.horizontal, 20)
                .sheet(item: $editingGoal) { goal in
                    GoalEditorSheet(child: child, goal: goal)
                        .environmentObject(manager)
                }
                .sheet(isPresented: $addingGoal) {
                    GoalEditorSheet(child: child, goal: nil)
                        .environmentObject(manager)
                }
                .onChange(of: reachedSignature) { _, _ in
                    // The first time the balance covers a target: a proper
                    // celebration, once per goal per device.
                    var celebrate = false
                    for goal in goals where goal.reached && goal.status == "active" {
                        let key = "goalCelebrated:\(goal.id.uuidString)"
                        guard !UserDefaults.standard.bool(forKey: key) else { continue }
                        UserDefaults.standard.set(true, forKey: key)
                        celebrate = true
                    }
                    guard celebrate else { return }
                    SoundManager.shared.play(.success)
                    Haptics.success()
                }
            }
        }
        .task(id: manager.weekCompletions.count) {
            // First load, and again whenever ticks land (money moves).
            await manager.loadWallet(for: child.id)
        }
    }

    @ViewBuilder private func goalRow(_ goal: SupabaseManager.KidWallet.Goal) -> some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack(alignment: .top, spacing: 12) {
                Text(goal.emoji ?? "🎯")
                    .font(.system(size: 40))
                VStack(alignment: .leading, spacing: 2) {
                    Text("SAVING FOR")
                        .font(.caption2.weight(.bold))
                        .foregroundColor(.choreStarTextSecondary)
                    Text(goal.title)
                        .font(.title2.weight(.bold))
                        .foregroundColor(.choreStarTextPrimary)
                        .lineLimit(2)
                }
                Spacer()
                Button { editingGoal = goal } label: {
                    Image(systemName: "pencil")
                        .font(.subheadline.weight(.semibold))
                        .frame(width: 40, height: 40)
                        .background(Color.choreStarTextSecondary.opacity(0.12))
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                }
                .buttonStyle(.plain)
                .accessibilityLabel("Change goal")
            }

            GeometryReader { geo in
                ZStack(alignment: .leading) {
                    Capsule().fill(Color.choreStarBackground)
                    Capsule()
                        .fill(goal.reached ? AnyShapeStyle(Color.choreStarWarningGradient) : AnyShapeStyle(ThemeManager.shared.gradient))
                        .frame(width: max(geo.size.width * CGFloat(min(goal.percent, 100)) / 100, goal.percent > 0 ? 14 : 0))
                        .animation(.spring(response: 0.7, dampingFraction: 0.8), value: goal.percent)
                }
            }
            .frame(height: 18)
            .accessibilityElement()
            .accessibilityLabel("\(money(goal.progressCents)) of \(money(goal.targetCents))")

            HStack(alignment: .firstTextBaseline) {
                Text(money(goal.progressCents))
                    .font(.title3.weight(.heavy))
                    .foregroundColor(.choreStarTextPrimary)
                + Text(" of \(money(goal.targetCents))")
                    .font(.subheadline.weight(.bold))
                    .foregroundColor(.choreStarTextSecondary)
                Spacer()
                Text(goal.reached ? "You did it! 🎉" : "\(money(goal.targetCents - goal.progressCents)) to go")
                    .font(.subheadline.weight(.bold))
                    .foregroundColor(goal.reached ? .choreStarWarning : .choreStarTextSecondary)
            }

            if goal.reached {
                Text("Ask a grown-up to pay it out and pick your next goal!")
                    .font(.subheadline.weight(.semibold))
                    .foregroundColor(.choreStarWarning)
                    .padding(12)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(Color.choreStarWarning.opacity(0.12))
                    .clipShape(RoundedRectangle(cornerRadius: 12))
            }
        }
    }
}

/// Pick or change a goal: a picture, a name, an amount. Kid-sized controls.
struct GoalEditorSheet: View {
    let child: Child
    let goal: SupabaseManager.KidWallet.Goal?
    @EnvironmentObject var manager: SupabaseManager
    @Environment(\.dismiss) private var dismiss

    private static let emojis = ["🧱", "🎮", "🧸", "📚", "⚽", "🎨", "🚲", "🎧", "👟", "🐶", "🎁", "💰"]
    private static let presetCents = [500, 1000, 2000, 5000]

    @State private var emoji: String
    @State private var title: String
    @State private var cents: Int
    @State private var customDollars: String = ""
    @State private var busy = false
    @State private var error: String?

    init(child: Child, goal: SupabaseManager.KidWallet.Goal?) {
        self.child = child
        self.goal = goal
        _emoji = State(initialValue: goal?.emoji ?? "🧱")
        _title = State(initialValue: goal?.title ?? "")
        _cents = State(initialValue: goal?.targetCents ?? 1000)
    }

    private func money(_ c: Int) -> String { manager.formatMoney(Double(c) / 100.0) }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 22) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("Pick a picture").font(.subheadline.weight(.bold)).foregroundColor(.choreStarTextSecondary)
                        LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 8), count: 6), spacing: 8) {
                            ForEach(Self.emojis, id: \.self) { e in
                                Button { emoji = e; Haptics.light() } label: {
                                    Text(e)
                                        .font(.system(size: 26))
                                        .frame(maxWidth: .infinity)
                                        .frame(height: 48)
                                        .background(
                                            RoundedRectangle(cornerRadius: 12)
                                                .fill(emoji == e ? ThemeManager.shared.accentColor.opacity(0.25) : Color.choreStarBackground)
                                        )
                                        .overlay(
                                            RoundedRectangle(cornerRadius: 12)
                                                .strokeBorder(emoji == e ? ThemeManager.shared.accentColor : Color.clear, lineWidth: 2)
                                        )
                                }
                                .buttonStyle(.plain)
                                .accessibilityLabel(e)
                                .accessibilityAddTraits(emoji == e ? [.isSelected] : [])
                            }
                        }
                    }

                    VStack(alignment: .leading, spacing: 8) {
                        Text("What is it?").font(.subheadline.weight(.bold)).foregroundColor(.choreStarTextSecondary)
                        TextField("A Lego set, a scooter, a book...", text: $title)
                            .font(.title3.weight(.semibold))
                            .padding(14)
                            .background(Color.choreStarBackground)
                            .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    VStack(alignment: .leading, spacing: 8) {
                        Text("How much?").font(.subheadline.weight(.bold)).foregroundColor(.choreStarTextSecondary)
                        HStack(spacing: 8) {
                            ForEach(Self.presetCents, id: \.self) { c in
                                let on = cents == c && customDollars.isEmpty
                                Button { cents = c; customDollars = ""; Haptics.light() } label: {
                                    Text(money(c))
                                        .font(.headline)
                                        .frame(maxWidth: .infinity)
                                        .frame(height: 46)
                                        .background(RoundedRectangle(cornerRadius: 12).fill(on ? ThemeManager.shared.accentColor : Color.choreStarBackground))
                                        .foregroundColor(on ? .white : .choreStarTextPrimary)
                                }
                                .buttonStyle(.plain)
                            }
                        }
                        HStack {
                            Text(manager.currencySymbol).font(.headline).foregroundColor(.choreStarTextSecondary)
                            TextField("or type an amount", text: $customDollars)
                                .keyboardType(.decimalPad)
                                .font(.headline)
                                .onChange(of: customDollars) { _, raw in
                                    let cleaned = raw.filter { "0123456789.".contains($0) }
                                    if let d = Double(cleaned), d > 0 { cents = min(50_000, Int((d * 100).rounded())) }
                                }
                        }
                        .padding(14)
                        .background(Color.choreStarBackground)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                    }

                    if let error {
                        Text(error)
                            .font(.subheadline.weight(.semibold))
                            .foregroundColor(.choreStarDanger)
                    }

                    HStack(spacing: 12) {
                        if let goal {
                            Button(role: .destructive) {
                                Task {
                                    busy = true
                                    let err = await manager.archiveGoal(childId: child.id, goalId: goal.id)
                                    await MainActor.run { busy = false; if err == nil { dismiss() } else { error = err } }
                                }
                            } label: {
                                Text("Remove goal")
                                    .font(.headline)
                                    .padding(.horizontal, 16)
                                    .frame(height: 52)
                                    .background(Color.choreStarTextSecondary.opacity(0.12))
                                    .foregroundColor(.choreStarTextPrimary)
                                    .clipShape(RoundedRectangle(cornerRadius: 14))
                            }
                            .buttonStyle(.plain)
                            .disabled(busy)
                        }
                        Button {
                            Task {
                                busy = true
                                error = nil
                                let trimmed = title.trimmingCharacters(in: .whitespaces)
                                let err: String?
                                if let goal {
                                    err = await manager.updateGoal(childId: child.id, goalId: goal.id, title: trimmed, emoji: emoji, targetCents: cents)
                                } else {
                                    err = await manager.createGoal(childId: child.id, title: trimmed, emoji: emoji, targetCents: cents)
                                }
                                await MainActor.run {
                                    busy = false
                                    if err == nil { SoundManager.shared.play(.success); dismiss() } else { error = err }
                                }
                            }
                        } label: {
                            Group {
                                if busy { ProgressView().tint(.white) } else { Text(goal == nil ? "Start saving!" : "Save changes") }
                            }
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .frame(height: 52)
                            .background(ThemeManager.shared.gradient)
                            .foregroundColor(.white)
                            .clipShape(RoundedRectangle(cornerRadius: 14))
                        }
                        .buttonStyle(.plain)
                        .disabled(busy || title.trimmingCharacters(in: .whitespaces).isEmpty || cents < 100)
                    }
                }
                .padding(20)
            }
            .background(Color.choreStarCardBackground)
            .navigationTitle(goal == nil ? "Pick a goal" : "Change your goal")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button("Cancel") { dismiss() } }
            }
        }
    }
}

/// The family's reward store on the kid screen: what is affordable lights up.
struct KidStoreSection: View {
    let child: Child
    @EnvironmentObject var manager: SupabaseManager
    @State private var confirming: SupabaseManager.KidWallet.StoreItem?
    @State private var notice: String?
    @State private var busyId: UUID?

    private var wallet: SupabaseManager.KidWallet? { manager.wallets[child.id] }
    private func money(_ cents: Int) -> String { manager.formatMoney(Double(cents) / 100.0) }

    var body: some View {
        if let wallet, !wallet.store.isEmpty {
            VStack(alignment: .leading, spacing: 14) {
                HStack(alignment: .firstTextBaseline) {
                    Label("Reward Store", systemImage: "bag.fill")
                        .font(.title2.weight(.bold))
                        .foregroundColor(.choreStarTextPrimary)
                    Spacer()
                    // Spend when the jars are on: the server checks the store against it.
                    Text("\(money(wallet.spendable)) to spend")
                        .font(.subheadline.weight(.bold))
                        .foregroundColor(.choreStarTextSecondary)
                }
                .padding(.horizontal, 20)

                if let notice {
                    Text(notice)
                        .font(.subheadline.weight(.semibold))
                        .foregroundColor(.choreStarTextPrimary)
                        .padding(12)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Color.choreStarCardBackground)
                        .clipShape(RoundedRectangle(cornerRadius: 12))
                        .padding(.horizontal, 20)
                }

                LazyVGrid(columns: [GridItem(.flexible(), spacing: 12), GridItem(.flexible(), spacing: 12)], spacing: 12) {
                    ForEach(wallet.store) { item in
                        let pending = item.pendingRequestId != nil
                        VStack(alignment: .leading, spacing: 6) {
                            Text(item.emoji ?? "🎁")
                                .font(.system(size: 34))
                                .saturation(item.affordable || pending ? 1 : 0)
                                .opacity(item.affordable || pending ? 1 : 0.6)
                            Text(item.title)
                                .font(.headline)
                                .foregroundColor(.choreStarTextPrimary)
                                .lineLimit(2)
                                .fixedSize(horizontal: false, vertical: true)
                            Text(money(item.priceCents))
                                .font(.subheadline.weight(.bold))
                                .foregroundColor(.choreStarTextSecondary)
                            Spacer(minLength: 0)
                            if pending {
                                HStack {
                                    Label("Asked!", systemImage: "clock.fill")
                                        .font(.caption.weight(.bold))
                                        .foregroundColor(.choreStarWarning)
                                    Spacer()
                                    Button("Never mind") {
                                        guard let id = item.pendingRequestId else { return }
                                        Task { await manager.cancelRewardRequest(childId: child.id, redemptionId: id) }
                                    }
                                    .font(.caption.weight(.bold))
                                    .foregroundColor(.choreStarTextSecondary)
                                }
                            } else if item.affordable {
                                Button { confirming = item; Haptics.light() } label: {
                                    Text("Get it!")
                                        .font(.headline)
                                        .frame(maxWidth: .infinity)
                                        .frame(height: 44)
                                        .background(ThemeManager.shared.gradient)
                                        .foregroundColor(.white)
                                        .clipShape(RoundedRectangle(cornerRadius: 12))
                                }
                                .buttonStyle(.plain)
                                .disabled(busyId == item.id)
                            } else {
                                Text("\(money(item.shortByCents)) more")
                                    .font(.caption.weight(.bold))
                                    .foregroundColor(.choreStarTextSecondary)
                            }
                        }
                        .padding(14)
                        .frame(maxWidth: .infinity, minHeight: 170, alignment: .topLeading)
                        .background(pending ? Color.choreStarWarning.opacity(0.10) : Color.choreStarCardBackground)
                        .clipShape(RoundedRectangle(cornerRadius: 18, style: .continuous))
                        .shadow(color: .black.opacity(item.affordable ? 0.07 : 0.03), radius: 10, x: 0, y: 4)
                        .opacity(item.affordable || pending ? 1 : 0.8)
                    }
                }
                .padding(.horizontal, 20)
            }
            .padding(.top, 20)
            .alert(item: $confirming) { item in
                Alert(
                    title: Text("\(item.emoji ?? "🎁") \(item.title)"),
                    message: Text("Spend \(money(item.priceCents)) of your \(money(wallet.spendable))? A grown-up will say yes or no."),
                    primaryButton: .default(Text("Yes, please!")) {
                        busyId = item.id
                        Task {
                            let err = await manager.requestReward(childId: child.id, itemId: item.id)
                            await MainActor.run {
                                busyId = nil
                                if let err { notice = err } else {
                                    SoundManager.shared.play(.success)
                                    Haptics.success()
                                    notice = String(localized: "Asked! A grown-up will say yes or no to \(item.title).")
                                }
                            }
                        }
                    },
                    secondaryButton: .cancel(Text("Not now"))
                )
            }
        }
    }
}
