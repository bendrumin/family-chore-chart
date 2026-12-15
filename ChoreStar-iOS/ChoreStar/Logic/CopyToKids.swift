import Foundation

/// Copying chores and routines from one kid to others (December 2026 request:
/// "my children have a lot of chores that they all do"). Same rules as the web
/// (chorestar-nextjs/lib/chores/copy.ts and lib/routines/copy.ts), so a family
/// gets the same result on every platform.
enum CopyToKids {
    /// What a chore copy carries. Rotation and bonus settings never copy: each
    /// kid gets an ordinary chore of their own.
    struct ChoreTemplate: Equatable {
        var name: String
        var rewardCents: Int
        var category: String?
        var icon: String?
        var color: String?
        var notes: String?
        var daysOfWeek: [Int]
        var requiresPhoto: Bool
    }

    struct PlannedChore: Equatable {
        let childId: UUID
        let template: ChoreTemplate
    }

    struct ChorePlan: Equatable {
        let rows: [PlannedChore]
        /// Copies left out because the kid already has a chore with that name.
        let skipped: Int
        /// Kids who got at least one new chore.
        let kidsReached: Int
    }

    /// Names compare without case or surrounding spaces, so "Feed the fish"
    /// and "feed the fish " are the same chore.
    static func nameKey(_ name: String) -> String {
        name.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
    }

    /// One row per (chore, kid), skipping a kid who already has an active chore
    /// with the same name. Two chores with the same name in `chores` count once.
    static func planChores(_ chores: [ChoreTemplate], to targets: [UUID], existing: [(childId: UUID, name: String)]) -> ChorePlan {
        var have = Set(existing.map { "\($0.childId.uuidString.lowercased())|\(nameKey($0.name))" })
        var seenTemplates = Set<String>()
        let unique = chores.filter { seenTemplates.insert(nameKey($0.name)).inserted && !nameKey($0.name).isEmpty }
        var seenKids = Set<UUID>()
        let kids = targets.filter { seenKids.insert($0).inserted }

        var rows: [PlannedChore] = []
        var skipped = 0
        var reached = Set<UUID>()
        for kid in kids {
            for chore in unique {
                let key = "\(kid.uuidString.lowercased())|\(nameKey(chore.name))"
                if have.contains(key) { skipped += 1; continue }
                have.insert(key)
                var template = chore
                template.name = chore.name.trimmingCharacters(in: .whitespacesAndNewlines)
                rows.append(PlannedChore(childId: kid, template: template))
                reached.insert(kid)
            }
        }
        return ChorePlan(rows: rows, skipped: skipped, kidsReached: reached.count)
    }

    /// How many more active chores a free family may add (nil = no limit).
    static func roomLeft(activeChores: Int, limit: Int) -> Int? {
        limit == Int.max ? nil : max(0, limit - activeChores)
    }

    /// The line shown after a copy. Same wording as the web's copySummary.
    static func summary(added: Int, skipped: Int, kidsReached: Int, choreCount: Int = 1) -> String {
        if added == 0 {
            return choreCount > 1
                ? String(localized: "Nothing new to copy: every kid you picked already has them.")
                : String(localized: "Nothing new to copy: every kid you picked already has it.")
        }
        let chores = choreCount == 1 ? String(localized: "1 chore") : String(localized: "\(choreCount) chores")
        let kids = kidsReached == 1 ? String(localized: "1 kid") : String(localized: "\(kidsReached) kids")
        let base = String(localized: "Copied \(chores) to \(kids).")
        if skipped == 0 { return base }
        let extra = skipped == 1
            ? String(localized: "1 copy was already there.")
            : String(localized: "\(skipped) copies were already there.")
        return "\(base) \(extra)"
    }

    /// "Ben", "Ben and Cal", "Ava, Ben and Cal".
    static func nameList(_ names: [String]) -> String {
        let names = names.filter { !$0.isEmpty }
        guard let last = names.last else { return "" }
        if names.count == 1 { return last }
        return String(localized: "\(names.dropLast().joined(separator: ", ")) and \(last)")
    }

    /// Toast after a routine copy (POST /api/routines/[id]/copy).
    static func routineSummary(routineName: String, copiedTo: [String], skipped: [String], photosDropped: Int) -> String {
        if copiedTo.isEmpty {
            if skipped.isEmpty { return String(localized: "Nothing to copy.") }
            return skipped.count == 1
                ? String(localized: "\(nameList(skipped)) already has \(routineName).")
                : String(localized: "\(nameList(skipped)) already have \(routineName).")
        }
        var line = String(localized: "\(routineName) copied to \(nameList(copiedTo)).")
        if !skipped.isEmpty { line += " " + String(localized: "\(nameList(skipped)) already had it.") }
        if photosDropped > 0 {
            line += " " + String(localized: "Step pictures weren't copied: adding pictures to steps needs Premium. The steps show their icons instead.")
        }
        return line
    }
}

/// A routine step's icon from what the parent typed ("Brush teeth" -> 🪥), so
/// typed steps stop all showing the same placeholder. Same ordered rules as the
/// web (chorestar-nextjs/lib/routines/suggest-icon.ts): the first match wins,
/// so "water the plants" and "walk the dog" come before "water" and "feed".
enum StepIconSuggester {
    private static let rules: [(String, String)] = [
        (#"\bwater(ing)? (the )?(plants?|garden|flowers?)\b|\bplants?\b"#, "water-plants"),
        (#"\bwalk (the )?dog\b|\bdog walk"#, "walk-dog"),
        (#"\b(feed|fed)\b|\bpets?\b|\bfish\b|\bcat\b|\bhamster\b"#, "feed-pet"),
        (#"\bfloss"#, "floss-teeth"),
        (#"\bteeth\b|\btooth|\btoothbrush"#, "brush-teeth"),
        (#"\bhair\b|\bcomb\b"#, "brush-hair"),
        (#"\b(wash|clean) (your |my )?face\b|\bface\b"#, "wash-face"),
        (#"\bhands?\b"#, "wash-hands"),
        (#"\b(pajamas?|pyjamas?|pjs?|jammies)\b"#, "put-on-pajamas"),
        (#"\b(shoes?|socks?|boots?|sneakers?)\b"#, "put-on-shoes"),
        (#"\bmake (the |your |my )?bed\b|\bbed made\b"#, "make-bed"),
        (#"\b(dress(ed)?|clothes|uniform|outfit)\b"#, "get-dressed"),
        (#"\bbreakfast\b"#, "eat-breakfast"),
        (#"\blunch\b"#, "eat-lunch"),
        (#"\b(dinner|supper)\b"#, "eat-dinner"),
        (#"\bsnack\b"#, "have-snack"),
        (#"\bmilk\b"#, "drink-milk"),
        (#"\b(fruit|apple|banana)\b"#, "eat-fruit"),
        (#"\b(veggies|vegetables?|greens)\b"#, "eat-veggies"),
        (#"\b(water|drink)\b"#, "drink-water"),
        (#"\b(set|setting) (the )?table\b"#, "set-table"),
        (#"\b(dishes|plates?|dishwasher)\b"#, "clear-dishes"),
        (#"\b(backpack|book ?bag|school ?bag)\b"#, "pack-backpack"),
        (#"\bhomework\b"#, "do-homework"),
        (#"\bmath\b"#, "practice-math"),
        (#"\bstory\b"#, "bedtime-story"),
        (#"\b(read|reading|book)\b"#, "read-book"),
        (#"\bstudy|\bspelling\b"#, "study"),
        (#"\bdesk\b"#, "organize-desk"),
        (#"\bshower\b"#, "take-shower"),
        (#"\bbath\b"#, "take-bath"),
        (#"\b(potty|toilet|bathroom|pee)\b"#, "use-bathroom"),
        (#"\bdeodorant\b"#, "put-on-deodorant"),
        (#"\bnails?\b"#, "clip-nails"),
        (#"\b(trash|garbage|recycling|bins?)\b"#, "take-out-trash"),
        (#"\btoys?\b|\blegos?\b"#, "put-away-toys"),
        (#"\blaundry\b|\bfold\b"#, "fold-laundry"),
        (#"\bvacuum"#, "vacuum"),
        (#"\bdust"#, "dust"),
        (#"\b(clean|tidy|pick up)\b.*\broom\b|\broom\b"#, "clean-room"),
        (#"\b(cook|bake|baking)\b"#, "help-cook"),
        (#"\b(piano|guitar|violin|drums?|instrument|cello|flute)\b"#, "play-instrument"),
        (#"\bmusic\b|\bsong\b"#, "calm-music"),
        (#"\bdance|\bdancing\b"#, "dance"),
        (#"\byoga\b"#, "yoga"),
        (#"\bstretch"#, "stretch"),
        (#"\b(exercise|workout|push ?ups?|jumping jacks)\b"#, "exercise"),
        (#"\b(soccer|basketball|baseball|football|hockey|sports?|practice)\b"#, "sports"),
        (#"\b(bike|scooter)\b"#, "ride-bike"),
        (#"\boutside\b|\bplay outdoors\b"#, "play-outside"),
        (#"\bpuzzle"#, "do-puzzle"),
        (#"\b(draw|paint|color|colour)"#, "draw-paint"),
        (#"\b(blocks?|build)\b"#, "build-blocks"),
        (#"\bgames?\b"#, "play-game"),
        (#"\balarm\b"#, "set-alarm"),
        (#"\b(hugs?|kiss(es)?|cuddle)\b"#, "hugs-kisses"),
        (#"\b(lights? out|sleep|bedtime|go to bed)\b"#, "lights-out"),
        (#"\b(wake|get up|rise)\b"#, "wake-up"),
    ]

    private static let compiled: [(NSRegularExpression, String)] = rules.compactMap { pattern, key in
        (try? NSRegularExpression(pattern: pattern)).map { ($0, key) }
    }

    /// The web icon key for a step title, or nil when nothing fits.
    static func key(for title: String) -> String? {
        let cleaned = title.lowercased().replacingOccurrences(of: #"[^a-z0-9' ]+"#, with: " ", options: .regularExpression)
        guard !cleaned.trimmingCharacters(in: .whitespaces).isEmpty else { return nil }
        let text = " \(cleaned) "
        let range = NSRange(text.startIndex..., in: text)
        for (regex, key) in compiled where regex.firstMatch(in: text, range: range) != nil {
            return key
        }
        return nil
    }

    /// The emoji the iOS builder stores for a step title, or nil.
    static func emoji(for title: String) -> String? {
        key(for: title).flatMap { RoutineUpgrades.emoji(forWebIcon: $0) }
    }

    /// Icons a new step starts with (and a draft step with no match gets), which
    /// the suggestion may replace. Anything else was picked on purpose.
    static let placeholders: Set<String> = ["📝", "✅", "check", "checkmark", "circle", ""]

    /// Every icon the step picker offers: the web builder's set as emoji, one
    /// each, in the web's order.
    static let pickerIcons: [(key: String, emoji: String)] = {
        let order = [
            "wake-up", "make-bed", "brush-teeth", "floss-teeth", "wash-face", "wash-hands", "brush-hair",
            "get-dressed", "put-on-shoes", "take-bath", "take-shower", "put-on-pajamas", "use-bathroom",
            "put-on-deodorant", "clip-nails", "eat-breakfast", "eat-lunch", "eat-dinner", "have-snack",
            "drink-water", "drink-milk", "eat-fruit", "eat-veggies", "set-table", "clear-dishes",
            "pack-backpack", "do-homework", "study", "practice-math", "read-book", "bedtime-story",
            "organize-desk", "school-supplies", "feed-pet", "walk-dog", "water-plants", "take-out-trash",
            "clean-room", "put-away-toys", "help-cook", "fold-laundry", "dust", "play-outside", "ride-bike",
            "play-game", "do-puzzle", "draw-paint", "listen-music", "dance", "build-blocks",
            "play-instrument", "exercise", "stretch", "sports", "yoga", "hugs-kisses", "set-alarm",
            "calm-music", "lights-out", "get-ready", "check", "timer", "star", "trophy", "rocket", "bell",
            "heart", "sparkles", "home",
        ]
        var seen = Set<String>()
        return order.compactMap { key in
            guard let emoji = RoutineUpgrades.emoji(forWebIcon: key), seen.insert(emoji).inserted else { return nil }
            return (key, emoji)
        }
    }()

    /// What the builder's step icon becomes when its title changes: a new
    /// suggestion, a fall back to the placeholder when a suggested icon no
    /// longer fits, or nil to leave a hand-picked icon alone.
    static func iconAfterTitleChange(title: String, currentIcon: String, wasSuggested: Bool) -> (icon: String, suggested: Bool)? {
        guard wasSuggested || placeholders.contains(currentIcon) else { return nil }
        if let emoji = emoji(for: title) { return (emoji, true) }
        return wasSuggested ? ("📝", false) : nil
    }
}
