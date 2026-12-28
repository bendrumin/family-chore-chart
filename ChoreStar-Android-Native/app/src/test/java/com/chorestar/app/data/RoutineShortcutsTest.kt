package com.chorestar.app.data

import com.chorestar.app.data.model.Routine
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

/** The routine shortcut link is the web's own player URL; iOS parses the same ids from chorestar://routine. */
class RoutineShortcutsTest {
    @Test
    fun parsesTheWebRoutineUrl() {
        assertEquals(RoutineShortcuts.Target("kid-1", "r-9"), RoutineShortcuts.parse("/kid/kid-1/routine/r-9"))
        assertEquals(RoutineShortcuts.Target("kid-1", "r-9"), RoutineShortcuts.parse("/kid/kid-1/routine/r-9/?from=shortcut"))
        assertEquals("/kid/kid-1/routine/r-9", RoutineShortcuts.path("kid-1", "r-9"))
    }

    @Test
    fun ignoresOtherKidLinks() {
        assertNull(RoutineShortcuts.parse("/kid/kid-1"))
        assertNull(RoutineShortcuts.parse("/kid-login/abc123"))
        assertNull(RoutineShortcuts.parse("/kid/kid-1/routines/r-9"))
        assertNull(RoutineShortcuts.parse("/dashboard"))
    }

    @Test
    fun picksActiveRoutinesOfKnownKidsInNameOrder() {
        val routines = listOf(
            Routine(id = "1", childId = "zoe", name = "Bedtime"),
            Routine(id = "2", childId = "amy", name = "Morning"),
            Routine(id = "3", childId = "amy", name = "Old", isActive = false),
            Routine(id = "4", childId = "nopin", name = "Hidden"),
            Routine(id = "5", childId = "amy", name = "After School"),
            Routine(id = "6", childId = "zoe", name = "Morning"),
        )
        val picked = RoutineShortcuts.pick(routines, mapOf("amy" to "Amy", "zoe" to "Zoe"))
        assertEquals(listOf("2", "5", "1"), picked.map { it.id })
    }
}
