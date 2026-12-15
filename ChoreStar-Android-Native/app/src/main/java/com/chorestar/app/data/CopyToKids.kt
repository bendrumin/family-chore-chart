package com.chorestar.app.data

import com.chorestar.app.data.model.NewChoreRow
import com.chorestar.app.data.model.RoutineIcons

/**
 * Copying chores and routines from one kid to others (December 2026 request).
 * Same rules as the web (chorestar-nextjs/lib/chores/copy.ts) and iOS
 * (Logic/CopyToKids.swift): a kid who already has an active chore with the
 * same name is skipped, and rotation/bonus settings never copy.
 */
object CopyToKids {
    data class ChorePlan(val rows: List<NewChoreRow>, val skipped: Int, val kidsReached: Int)

    fun nameKey(name: String): String = name.trim().lowercase()

    /** One row per (chore, kid). [template]'s childId is replaced per kid. */
    fun planChores(templates: List<NewChoreRow>, targets: List<String>, existing: List<Pair<String, String>>): ChorePlan {
        val have = existing.map { (kid, name) -> "${kid.lowercase()}|${nameKey(name)}" }.toMutableSet()
        val unique = templates.filter { nameKey(it.name).isNotEmpty() }.distinctBy { nameKey(it.name) }
        val rows = mutableListOf<NewChoreRow>()
        val reached = mutableSetOf<String>()
        var skipped = 0
        for (kid in targets.map { it.lowercase() }.distinct()) {
            for (t in unique) {
                val key = "$kid|${nameKey(t.name)}"
                if (!have.add(key)) { skipped++; continue }
                rows += t.copy(name = t.name.trim(), childId = kid)
                reached += kid
            }
        }
        return ChorePlan(rows, skipped, reached.size)
    }

    /** How many more active chores a free family may add; null = no limit. */
    fun roomLeft(activeChores: Int, limit: Int): Int? = if (limit == Int.MAX_VALUE) null else maxOf(0, limit - activeChores)

    /** "Ben", "Ben and Cal", "Ava, Ben and Cal"; [and] is the localised "%1$s and %2$s". */
    fun nameList(names: List<String>, and: (String, String) -> String): String {
        val n = names.filter { it.isNotBlank() }
        return when (n.size) {
            0 -> ""
            1 -> n[0]
            else -> and(n.dropLast(1).joinToString(", "), n.last())
        }
    }
}

/**
 * A routine step's icon from what the parent typed ("Brush teeth" -> 🪥).
 * Same ordered rules as chorestar-nextjs/lib/routines/suggest-icon.ts; the
 * first match wins, so compound phrases come before the words they contain.
 */
object StepIconSuggester {
    private val rules: List<Pair<Regex, String>> = listOf(
        """\bwater(ing)? (the )?(plants?|garden|flowers?)\b|\bplants?\b""" to "water-plants",
        """\bwalk (the )?dog\b|\bdog walk""" to "walk-dog",
        """\b(feed|fed)\b|\bpets?\b|\bfish\b|\bcat\b|\bhamster\b""" to "feed-pet",
        """\bfloss""" to "floss-teeth",
        """\bteeth\b|\btooth|\btoothbrush""" to "brush-teeth",
        """\bhair\b|\bcomb\b""" to "brush-hair",
        """\b(wash|clean) (your |my )?face\b|\bface\b""" to "wash-face",
        """\bhands?\b""" to "wash-hands",
        """\b(pajamas?|pyjamas?|pjs?|jammies)\b""" to "put-on-pajamas",
        """\b(shoes?|socks?|boots?|sneakers?)\b""" to "put-on-shoes",
        """\bmake (the |your |my )?bed\b|\bbed made\b""" to "make-bed",
        """\b(dress(ed)?|clothes|uniform|outfit)\b""" to "get-dressed",
        """\bbreakfast\b""" to "eat-breakfast",
        """\blunch\b""" to "eat-lunch",
        """\b(dinner|supper)\b""" to "eat-dinner",
        """\bsnack\b""" to "have-snack",
        """\bmilk\b""" to "drink-milk",
        """\b(fruit|apple|banana)\b""" to "eat-fruit",
        """\b(veggies|vegetables?|greens)\b""" to "eat-veggies",
        """\b(water|drink)\b""" to "drink-water",
        """\b(set|setting) (the )?table\b""" to "set-table",
        """\b(dishes|plates?|dishwasher)\b""" to "clear-dishes",
        """\b(backpack|book ?bag|school ?bag)\b""" to "pack-backpack",
        """\bhomework\b""" to "do-homework",
        """\bmath\b""" to "practice-math",
        """\bstory\b""" to "bedtime-story",
        """\b(read|reading|book)\b""" to "read-book",
        """\bstudy|\bspelling\b""" to "study",
        """\bdesk\b""" to "organize-desk",
        """\bshower\b""" to "take-shower",
        """\bbath\b""" to "take-bath",
        """\b(potty|toilet|bathroom|pee)\b""" to "use-bathroom",
        """\bdeodorant\b""" to "put-on-deodorant",
        """\bnails?\b""" to "clip-nails",
        """\b(trash|garbage|recycling|bins?)\b""" to "take-out-trash",
        """\btoys?\b|\blegos?\b""" to "put-away-toys",
        """\blaundry\b|\bfold\b""" to "fold-laundry",
        """\bvacuum""" to "vacuum",
        """\bdust""" to "dust",
        """\b(clean|tidy|pick up)\b.*\broom\b|\broom\b""" to "clean-room",
        """\b(cook|bake|baking)\b""" to "help-cook",
        """\b(piano|guitar|violin|drums?|instrument|cello|flute)\b""" to "play-instrument",
        """\bmusic\b|\bsong\b""" to "calm-music",
        """\bdance|\bdancing\b""" to "dance",
        """\byoga\b""" to "yoga",
        """\bstretch""" to "stretch",
        """\b(exercise|workout|push ?ups?|jumping jacks)\b""" to "exercise",
        """\b(soccer|basketball|baseball|football|hockey|sports?|practice)\b""" to "sports",
        """\b(bike|scooter)\b""" to "ride-bike",
        """\boutside\b|\bplay outdoors\b""" to "play-outside",
        """\bpuzzle""" to "do-puzzle",
        """\b(draw|paint|color|colour)""" to "draw-paint",
        """\b(blocks?|build)\b""" to "build-blocks",
        """\bgames?\b""" to "play-game",
        """\balarm\b""" to "set-alarm",
        """\b(hugs?|kiss(es)?|cuddle)\b""" to "hugs-kisses",
        """\b(lights? out|sleep|bedtime|go to bed)\b""" to "lights-out",
        """\b(wake|get up|rise)\b""" to "wake-up",
    ).map { (p, k) -> Regex(p) to k }

    fun key(title: String): String? {
        val cleaned = title.lowercase().replace(Regex("[^a-z0-9' ]+"), " ")
        if (cleaned.isBlank()) return null
        val t = " $cleaned "
        return rules.firstOrNull { (re, _) -> re.containsMatchIn(t) }?.second
    }

    fun emoji(title: String): String? = key(title)?.let { RoutineIcons.webKeys[it] }

    /** Icons a step starts with, which a suggestion may replace. Anything else was picked on purpose. */
    val placeholders = setOf("📝", "✅", "check", "checkmark", "circle", "")

    /** Every step icon to pick from: the web builder's set as emoji, one each. */
    val pickerIcons: List<Pair<String, String>> = listOf(
        "wake-up", "make-bed", "brush-teeth", "floss-teeth", "wash-face", "wash-hands", "brush-hair",
        "get-dressed", "put-on-shoes", "take-bath", "take-shower", "put-on-pajamas", "use-bathroom",
        "put-on-deodorant", "clip-nails", "eat-breakfast", "eat-lunch", "eat-dinner", "have-snack",
        "drink-water", "eat-fruit", "eat-veggies", "set-table", "pack-backpack", "do-homework", "study",
        "practice-math", "read-book", "bedtime-story", "organize-desk", "school-supplies", "feed-pet", "walk-dog",
        "water-plants", "take-out-trash", "clean-room", "put-away-toys", "help-cook", "fold-laundry",
        "play-outside", "ride-bike", "play-game", "do-puzzle", "draw-paint", "listen-music", "dance",
        "build-blocks", "play-instrument", "exercise", "stretch", "sports", "yoga", "hugs-kisses", "set-alarm",
        "calm-music", "lights-out", "get-ready", "check", "timer", "star", "trophy", "rocket", "bell", "heart", "home",
    ).mapNotNull { k -> RoutineIcons.webKeys[k]?.let { k to it } }.distinctBy { it.second }

    /**
     * The step icon after its title changes: a new suggestion, the placeholder
     * when a suggested icon no longer fits, or null to leave a hand-picked icon.
     */
    fun iconAfterTitleChange(title: String, currentIcon: String, wasSuggested: Boolean): Pair<String, Boolean>? {
        if (!wasSuggested && currentIcon !in placeholders) return null
        emoji(title)?.let { return it to true }
        return if (wasSuggested) "📝" to false else null
    }
}
