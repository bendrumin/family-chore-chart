package com.chorestar.app.data

import java.time.LocalDate
import org.junit.Assert.assertEquals
import org.junit.Test

/**
 * The seasonal calendar must match the web day for day. Expected transitions
 * are generated from the web's getCurrentSeasonalTheme over 2028 (a leap year).
 */
class SeasonalCalendarTest {
    private val webTransitions = "01-01=newYear 01-06=winter 02-10=valentine 02-15=winter 03-15=stPatricks 03-18=winter 03-20=spring 04-01=easter 05-01=spring 06-01=summer 09-01=fall 10-01=halloween 11-01=fall 11-20=thanksgiving 12-01=christmas 12-28=newYear"

    @Test
    fun everyDayMatchesTheWeb() {
        val segments = webTransitions.split(" ").map { part ->
            val (md, id) = part.split("=")
            md.replace("-", "").toInt() to id
        }
        var date = LocalDate.of(2028, 1, 1)
        var checked = 0
        while (date.year == 2028) {
            val md = date.monthValue * 100 + date.dayOfMonth
            val expected = segments.last { it.first <= md }.second
            assertEquals("day $md", expected, SeasonalThemes.current(date)?.id)
            date = date.plusDays(1)
            checked++
        }
        assertEquals(366, checked)
    }

    @Test
    fun lateDecemberIsNewYear() {
        assertEquals("newYear", SeasonalThemes.current(LocalDate.of(2026, 12, 28))?.id)
    }
}
