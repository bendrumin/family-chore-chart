import SwiftUI

/// The family's Year in Review, drawn natively (the web page is
/// components/year-review/year-review-story.tsx; both read the same numbers
/// from lib/year-review via GET /api/year-review/link?full=1). Opened from
/// YearReviewCard on Home. Saving and sharing use the web's image route, the
/// same picture the web page offers.
struct YearReviewView: View {
    let link: YearReviewLink
    @EnvironmentObject var manager: SupabaseManager
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    @State private var review: FamilyYearReview?
    @State private var failed = false
    @State private var image: Image?
    @State private var showConfetti = false

    var body: some View {
        NavigationStack {
            ZStack {
                ThemedScreenBackground()

                if let review {
                    ScrollView {
                        YearReviewContent(review: review, link: link, image: image, money: money)
                            .padding(.horizontal, 20)
                            .padding(.top, 8)
                    }
                } else if failed {
                    ContentUnavailableView(
                        "Couldn't load your year",
                        systemImage: "wifi.exclamationmark",
                        description: Text("Check your connection and try again.")
                    )
                } else {
                    ProgressView()
                }

                if showConfetti {
                    ConfettiView(palette: [ThemeManager.shared.primaryColor, ThemeManager.shared.secondaryColor, .choreStarAccent, .yellow, .white])
                        .allowsHitTesting(false)
                }
            }
            .navigationTitle(Text("Your \(String(link.year))"))
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
        }
        .task { await load() }
    }

    private func money(_ cents: Int) -> String {
        manager.formatMoney(Double(cents) / 100)
    }

    // MARK: Loading

    private func load() async {
        guard review == nil else { return }
        guard let (data, status) = await manager.parentAPI("/api/year-review/link", query: ["full": "1", "year": String(link.year)]),
              status == 200,
              let answer = try? JSONDecoder().decode(FullAnswer.self, from: data),
              let full = answer.review else {
            failed = true
            return
        }
        withAnimation { review = full }
        if !reduceMotion {
            try? await Task.sleep(for: .milliseconds(350))
            showConfetti = true
        }
        if let url = URL(string: (link.url ?? "") + "/image"),
           let (bytes, _) = try? await URLSession.shared.data(from: url),
           let ui = UIImage(data: bytes) {
            image = Image(uiImage: ui)
        }
    }

    private struct FullAnswer: Decodable {
        let review: FamilyYearReview?
    }
}

/// The recap's cards, in order. Separate from the screen so it can be
/// rendered in tests (ImageRenderer can't draw a ScrollView).
struct YearReviewContent: View {
    @ObservedObject private var theme = ThemeManager.shared
    let review: FamilyYearReview
    let link: YearReviewLink
    let image: Image?
    let money: (Int) -> String

    var body: some View {
        VStack(spacing: 16) {
            hero(review)
            facts(review)
            ForEach(review.kids) { kid in
                YearReviewKidCard(kid: kid, money: money)
            }
            keepIt(review)
            Text("Only people with your link can see this recap.")
                .font(.caption)
                .foregroundColor(.choreStarTextSecondary)
                .padding(.bottom, 12)
        }
    }

    // MARK: Hero

    private func hero(_ review: FamilyYearReview) -> some View {
        VStack(alignment: .leading, spacing: 18) {
            VStack(alignment: .leading, spacing: 6) {
                Text("\(String(review.year)) on ChoreStar")
                    .font(.caption)
                    .fontWeight(.bold)
                    .textCase(.uppercase)
                    .tracking(1)
                    .foregroundColor(.white.opacity(0.9))
                Text(review.title)
                    .font(.display(30, weight: .bold))
                    .foregroundColor(.white)
                    .fixedSize(horizontal: false, vertical: true)
            }

            LazyVGrid(columns: [GridItem(.flexible(), alignment: .topLeading), GridItem(.flexible(), alignment: .topLeading)], alignment: .leading, spacing: 16) {
                heroStat(symbol: "checkmark.circle.fill", value: review.totals.choresDone.formatted(), label: String(localized: "Chores checked off"))
                if review.totals.routinesDone > 0 {
                    heroStat(symbol: "sparkles", value: review.totals.routinesDone.formatted(), label: String(localized: "Routines finished"))
                }
                if review.totals.earnedCents > 0 {
                    heroStat(symbol: "banknote.fill", value: money(review.totals.earnedCents), label: String(localized: "Earned together"))
                }
                if review.totals.badges > 0 {
                    heroStat(symbol: "rosette", value: review.totals.badges.formatted(), label: String(localized: "Badges earned"))
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding(22)
        .background(
            // The family's theme, like Home's hero: AA-safe under white text,
            // brand indigo to purple when no theme is set.
            ZStack {
                theme.gradient
                if let glyph = ThemeParticleOverlay.glyph(for: theme.activeTheme) {
                    ThemeParticleOverlay(glyph: glyph)
                }
            }
        )
        .clipShape(RoundedRectangle(cornerRadius: 22, style: .continuous))
        .accessibilityElement(children: .combine)
    }

    private func heroStat(symbol: String, value: String, label: String) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Image(systemName: symbol)
                .font(.system(size: 18, weight: .semibold))
                .foregroundColor(.white.opacity(0.9))
                .accessibilityHidden(true)
            Text(value)
                .font(.display(30, weight: .bold))
                .foregroundColor(.white)
                .monospacedDigit()
                .minimumScaleFactor(0.6)
                .lineLimit(1)
            Text(label)
                .font(.subheadline)
                .foregroundColor(.white.opacity(0.9))
        }
    }

    // MARK: Facts

    @ViewBuilder
    private func facts(_ review: FamilyYearReview) -> some View {
        let rows = review.facts
        if !rows.isEmpty {
            VStack(alignment: .leading, spacing: 14) {
                ForEach(rows, id: \.text) { fact in
                    HStack(spacing: 12) {
                        Image(systemName: fact.symbol)
                            .font(.system(size: 16, weight: .semibold))
                            .foregroundColor(theme.accentInk)
                            .frame(width: 34, height: 34)
                            .background(theme.accentColor.opacity(0.14))
                            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                            .accessibilityHidden(true)
                        Text(fact.text)
                            .font(.body)
                            .foregroundColor(.choreStarTextPrimary)
                            .fixedSize(horizontal: false, vertical: true)
                    }
                }
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            .cardStyle(padding: 18)
        }
    }

    // MARK: Keep it

    private func keepIt(_ review: FamilyYearReview) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            AppSectionHeader(title: String(localized: "Keep it"))
            Text("A picture of your year for the family group chat. It shows first names and totals, nothing else.")
                .font(.subheadline)
                .foregroundColor(.choreStarTextSecondary)
                .fixedSize(horizontal: false, vertical: true)

            HStack(spacing: 10) {
                if let image {
                    ShareLink(item: image, preview: SharePreview(Text("\(review.title)'s \(String(review.year))"), image: image)) {
                        Label("Share image", systemImage: "square.and.arrow.up")
                            .font(.subheadline.weight(.bold))
                            .lineLimit(1)
                            .fixedSize()
                            .foregroundColor(.white)
                            .padding(.horizontal, 16)
                            .frame(minHeight: 44)
                            .background(ThemeManager.whiteInkSafe(theme.accentColor))
                            .clipShape(RoundedRectangle(cornerRadius: 10, style: .continuous))
                    }
                } else {
                    ProgressView().frame(minHeight: 44)
                }
                if let url = URL(string: link.url ?? "") {
                    ShareLink(item: url) {
                        Label("Share link", systemImage: "link")
                            .font(.subheadline.weight(.bold))
                            .lineLimit(1)
                            .fixedSize()
                            .foregroundColor(.choreStarTextPrimary)
                            .padding(.horizontal, 16)
                            .frame(minHeight: 44)
                            .overlay(RoundedRectangle(cornerRadius: 10, style: .continuous).strokeBorder(Color.choreStarTextSecondary.opacity(0.3)))
                    }
                }
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .cardStyle(padding: 18)
    }

}

// MARK: - Kid card

struct YearReviewKidCard: View {
    let kid: FamilyYearReview.Kid
    let money: (Int) -> String

    private var tint: Color { Color(hexString: kid.avatarColor ?? "") ?? .choreStarPrimary }

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            HStack(spacing: 12) {
                Text(String(kid.name.prefix(1)).uppercased())
                    .font(.system(size: 20, weight: .bold))
                    .foregroundColor(.white)
                    .frame(width: 46, height: 46)
                    .background(tint)
                    .clipShape(Circle())
                    .accessibilityHidden(true)
                Text(kid.name)
                    .font(.display(24, weight: .bold))
                    .foregroundColor(.choreStarTextPrimary)
            }

            Text(kid.sentence)
                .font(.body)
                .foregroundColor(.choreStarTextPrimary)
                .fixedSize(horizontal: false, vertical: true)

            if !kid.stats(money: money).isEmpty {
                LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 10) {
                    ForEach(kid.stats(money: money), id: \.label) { stat in
                        HStack(spacing: 10) {
                            Image(systemName: stat.symbol)
                                .font(.system(size: 15, weight: .semibold))
                                .foregroundColor(tint)
                                .accessibilityHidden(true)
                            VStack(alignment: .leading, spacing: 1) {
                                Text(stat.value)
                                    .font(.display(18, weight: .bold))
                                    .foregroundColor(.choreStarTextPrimary)
                                    .monospacedDigit()
                                Text(stat.label)
                                    .font(.caption)
                                    .foregroundColor(.choreStarTextSecondary)
                                    .lineLimit(2)
                            }
                            Spacer(minLength: 0)
                        }
                        .padding(10)
                        .background(tint.opacity(0.08))
                        .clipShape(RoundedRectangle(cornerRadius: 12, style: .continuous))
                        .accessibilityElement(children: .combine)
                    }
                }
            }

            if !kid.topChores.isEmpty {
                VStack(alignment: .leading, spacing: 10) {
                    Text("Most checked off")
                        .font(.subheadline.weight(.semibold))
                        .foregroundColor(.choreStarTextSecondary)
                    ForEach(kid.topChores, id: \.name) { chore in
                        HStack(spacing: 12) {
                            ChoreIconChip(icon: chore.displayIcon, tint: tint, size: 34)
                                .accessibilityHidden(true)
                            Text(chore.name)
                                .foregroundColor(.choreStarTextPrimary)
                                .lineLimit(1)
                            Spacer()
                            Text(chore.count == 1 ? String(localized: "1 time") : String(localized: "\(chore.count) times"))
                                .font(.subheadline)
                                .foregroundColor(.choreStarTextSecondary)
                                .monospacedDigit()
                        }
                        .accessibilityElement(children: .combine)
                    }
                }
            }

            if let routine = kid.topRoutine {
                HStack(spacing: 12) {
                    ChoreIconChip(icon: routine.displayIcon, tint: tint, size: 34)
                        .accessibilityHidden(true)
                    VStack(alignment: .leading, spacing: 1) {
                        Text("Favorite routine")
                            .font(.caption)
                            .foregroundColor(.choreStarTextSecondary)
                        Text(routine.count == 1 ? String(localized: "\(routine.name), 1 time") : String(localized: "\(routine.name), \(routine.count) times"))
                            .foregroundColor(.choreStarTextPrimary)
                    }
                }
                .accessibilityElement(children: .combine)
            }

            if !kid.badges.isEmpty {
                VStack(alignment: .leading, spacing: 8) {
                    Text(kid.badges.count == 1 ? String(localized: "1 badge earned") : String(localized: "\(kid.badges.count) badges earned"))
                        .font(.subheadline.weight(.semibold))
                        .foregroundColor(.choreStarTextSecondary)
                    LazyVGrid(columns: [GridItem(.adaptive(minimum: 140), alignment: .leading)], alignment: .leading, spacing: 8) {
                        ForEach(Array(kid.badges.enumerated()), id: \.offset) { _, badge in
                            HStack(spacing: 6) {
                                Text(badge.icon).accessibilityHidden(true)
                                Text(badge.name)
                                    .font(.subheadline)
                                    .foregroundColor(.choreStarTextPrimary)
                                    .lineLimit(1)
                            }
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .overlay(Capsule().strokeBorder(Color.choreStarTextSecondary.opacity(0.25)))
                        }
                    }
                }
            }

            if let day = kid.busiestWeekday, (0...6).contains(day) {
                Label(String(localized: "Busiest day of the week: \(Calendar.current.weekdaySymbols[day])"), systemImage: "calendar")
                    .font(.subheadline)
                    .foregroundColor(.choreStarTextSecondary)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .cardStyle(padding: 18)
    }
}

// MARK: - Model (web lib/year-review/compute.ts FamilyYear)

struct FamilyYearReview: Decodable {
    struct Ranked: Decodable {
        let name: String
        let icon: String?
        let count: Int

        /// A chore's emoji, or a web routine icon key mapped to its emoji.
        var displayIcon: String? {
            guard let icon, !icon.isEmpty else { return nil }
            return RoutineUpgrades.emoji(forWebIcon: icon) ?? icon
        }
    }
    struct Badge: Decodable { let name: String; let icon: String }
    struct Kid: Decodable, Identifiable {
        let id: String
        let name: String
        let avatarColor: String?
        let choresDone: Int
        let routinesDone: Int
        let activeDays: Int
        let perfectDays: Int
        let bestStreak: Int
        let earnedCents: Int
        let topChores: [Ranked]
        let topRoutine: Ranked?
        let badges: [Badge]
        let busiestWeekday: Int?

        var sentence: String {
            if choresDone > 0 && routinesDone > 0 {
                return String(localized: "Checked off \(choresDone) chores and finished \(routinesDone) routines.")
            }
            if choresDone > 0 { return String(localized: "Checked off \(choresDone) chores.") }
            return String(localized: "Finished \(routinesDone) routines.")
        }

        struct Stat { let symbol: String; let value: String; let label: String }

        func stats(money: (Int) -> String) -> [Stat] {
            var out: [Stat] = []
            if earnedCents > 0 { out.append(Stat(symbol: "banknote.fill", value: money(earnedCents), label: String(localized: "Earned"))) }
            if bestStreak > 1 { out.append(Stat(symbol: "flame.fill", value: String(localized: "\(bestStreak) days"), label: String(localized: "Best streak"))) }
            if perfectDays > 0 { out.append(Stat(symbol: "star.fill", value: perfectDays.formatted(), label: String(localized: "Perfect days"))) }
            if routinesDone > 0 { out.append(Stat(symbol: "sparkles", value: routinesDone.formatted(), label: String(localized: "Routines"))) }
            if activeDays > 0 { out.append(Stat(symbol: "calendar", value: activeDays.formatted(), label: String(localized: "Days with a check-off"))) }
            return out
        }
    }
    struct Totals: Decodable {
        let choresDone: Int
        let routinesDone: Int
        let earnedCents: Int
        let badges: Int
        let activeDays: Int
    }

    let year: Int
    let familyName: String
    let currencyCode: String?
    let kids: [Kid]
    let totals: Totals
    let busiestMonth: Int?
    let eligible: Bool

    /// "The Smiths" stays; "Smith" becomes "The Smith family" (web familyTitle).
    var title: String {
        let n = familyName.trimmingCharacters(in: .whitespaces)
        if n.isEmpty || n == "Your family" { return String(localized: "Your family") }
        let lower = n.lowercased()
        if lower.hasPrefix("the ") || lower.hasSuffix("family") { return n }
        return String(localized: "The \(n) family")
    }

    struct Fact { let symbol: String; let text: String }

    var facts: [Fact] {
        var out: [Fact] = []
        if let m = busiestMonth, (0...11).contains(m) {
            out.append(Fact(symbol: "calendar", text: String(localized: "\(Calendar.current.monthSymbols[m]) was your busiest month.")))
        }
        if totals.activeDays > 0 {
            out.append(Fact(symbol: "sun.max.fill", text: String(localized: "Something got checked off on \(totals.activeDays) days.")))
        }
        if let streak = kids.map(\.bestStreak).max(), streak > 1 {
            out.append(Fact(symbol: "flame.fill", text: String(localized: "The longest streak was \(streak) days in a row.")))
        }
        return out
    }
}
