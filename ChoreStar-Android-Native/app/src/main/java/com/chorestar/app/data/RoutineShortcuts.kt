package com.chorestar.app.data

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.pm.ShortcutInfoCompat
import androidx.core.content.pm.ShortcutManagerCompat
import androidx.core.graphics.drawable.IconCompat
import com.chorestar.app.MainActivity
import com.chorestar.app.R
import com.chorestar.app.data.model.Routine

/**
 * Android's side of the iOS "Start a routine" Siri shortcut: each active routine
 * becomes a launcher shortcut (long-press the icon, or pin it to the Home Screen)
 * that opens the web's own routine URL, /kid/<childId>/routine/<routineId>.
 * The app already claims /kid/ as an App Link, so the same link works from a
 * shared message too.
 */
object RoutineShortcuts {
    /** Launchers show about four; the two static ones (kid mode, today) take the rest. */
    private const val MAX = 3
    private const val PREFIX = "routine-"

    data class Target(val childId: String, val routineId: String)

    fun path(childId: String, routineId: String) = "/kid/$childId/routine/$routineId"

    /** "/kid/<child>/routine/<routine>" (query ignored) → its ids, else null. */
    fun parse(path: String): Target? {
        val parts = path.substringBefore('?').trim('/').split('/')
        if (parts.size != 4 || parts[0] != "kid" || parts[2] != "routine") return null
        if (parts[1].isBlank() || parts[3].isBlank()) return null
        return Target(parts[1], parts[3])
    }

    /** Which routines get a shortcut: active ones, kids in name order, then routine order as given. */
    fun pick(routines: List<Routine>, childNames: Map<String, String>): List<Routine> =
        routines.filter { it.isActive && it.childId in childNames }
            .sortedBy { childNames[it.childId]?.lowercase() }
            .take(MAX)

    fun publish(context: Context, routines: List<Routine>, childNames: Map<String, String>) {
        runCatching {
            val shortcuts = pick(routines, childNames).mapIndexed { rank, r ->
                val kid = childNames[r.childId].orEmpty()
                // Launchers cut labels at ~25 characters; a long name keeps the routine's own.
                val long = context.getString(R.string.routine_shortcut_long, kid, r.name).takeIf { it.length <= 25 } ?: r.name
                ShortcutInfoCompat.Builder(context, PREFIX + r.id)
                    .setShortLabel(r.name.take(25))
                    .setLongLabel(long.take(25))
                    .setIcon(IconCompat.createWithResource(context, R.drawable.ic_shortcut_kid))
                    .setIntent(Intent(Intent.ACTION_VIEW, Uri.parse("https://chorestar.app" + path(r.childId, r.id)))
                        .setClass(context, MainActivity::class.java))
                    .setRank(rank)
                    .build()
            }
            ShortcutManagerCompat.setDynamicShortcuts(context, shortcuts)
        }
    }

    /** On sign-out: the next person on this phone should not see last family's routines. */
    fun clear(context: Context) { runCatching { ShortcutManagerCompat.removeAllDynamicShortcuts(context) } }
}
