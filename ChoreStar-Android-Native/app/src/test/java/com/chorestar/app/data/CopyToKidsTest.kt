package com.chorestar.app.data

import com.chorestar.app.data.model.NewChoreRow
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

/** Copy to other kids and step icons; same cases as the web and iOS tests. */
class CopyToKidsTest {
    private fun chore(name: String) = NewChoreRow(name, "src", 25, "household_chores", "🐟", "blue", null, listOf(0, 1, 2, 3, 4, 5, 6), false)

    @Test fun oneRowPerKidAndChore() {
        val plan = CopyToKids.planChores(listOf(chore("Feed the fish"), chore("Make bed")), listOf("ben", "cal"), emptyList())
        assertEquals(4, plan.rows.size)
        assertEquals(0, plan.skipped)
        assertEquals(2, plan.kidsReached)
        assertEquals(setOf("ben", "cal"), plan.rows.map { it.childId }.toSet())
    }

    @Test fun skipsKidsWhoAlreadyHaveItIgnoringCaseAndSpaces() {
        val plan = CopyToKids.planChores(listOf(chore("Feed the fish")), listOf("AVA", "ben"), listOf("ava" to " feed THE fish "))
        assertEquals(listOf("ben"), plan.rows.map { it.childId })
        assertEquals(1, plan.skipped)
    }

    @Test fun duplicatesCountOnce() {
        val plan = CopyToKids.planChores(listOf(chore("Dishes"), chore("dishes "), chore("  ")), listOf("ben", "BEN"), emptyList())
        assertEquals(1, plan.rows.size)
        assertEquals("Dishes", plan.rows[0].name)
    }

    @Test fun roomLeftAndNames() {
        assertEquals(1, CopyToKids.roomLeft(19, 20))
        assertEquals(0, CopyToKids.roomLeft(25, 20))
        assertNull(CopyToKids.roomLeft(50, Int.MAX_VALUE))
        val and = { a: String, b: String -> "$a and $b" }
        assertEquals("Ava, Ben and Cal", CopyToKids.nameList(listOf("Ava", "Ben", "Cal"), and))
        assertEquals("Ben", CopyToKids.nameList(listOf("Ben", ""), and))
    }

    @Test fun suggestsIconsFromTitles() {
        assertEquals("brush-teeth", StepIconSuggester.key("Brush teeth"))
        assertEquals("water-plants", StepIconSuggester.key("Water the plants"))
        assertEquals("walk-dog", StepIconSuggester.key("Walk the dog"))
        assertEquals("feed-pet", StepIconSuggester.key("Feed the dog"))
        assertEquals("put-on-pajamas", StepIconSuggester.key("Put on PJs!"))
        assertEquals("clean-room", StepIconSuggester.key("Tidy your room"))
        assertNull(StepIconSuggester.key("Vitamins"))
        assertNull(StepIconSuggester.key("   "))
        assertEquals("🪥", StepIconSuggester.emoji("Brush teeth"))
    }

    @Test fun suggestionNeverReplacesAHandPickedIcon() {
        assertEquals("🐶" to true, StepIconSuggester.iconAfterTitleChange("Feed the dog", "📝", false))
        assertEquals("🪥", StepIconSuggester.iconAfterTitleChange("Brush teeth", "🐶", true)?.first)
        assertEquals("📝" to false, StepIconSuggester.iconAfterTitleChange("Vitamins", "🐶", true))
        assertNull(StepIconSuggester.iconAfterTitleChange("Brush teeth", "⭐", false))
        assertNull(StepIconSuggester.iconAfterTitleChange("Vitamins", "📝", false))
    }

    @Test fun pickerIconsAreUnique() {
        val emoji = StepIconSuggester.pickerIcons.map { it.second }
        assertEquals(emoji.size, emoji.toSet().size)
        assertTrue(emoji.size > 50)
    }
}
