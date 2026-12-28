package com.chorestar.app.data

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class YearReviewTest {
    private fun decode(s: String) = SupabaseModule.json.decodeFromString(YearReview.Link.serializer(), s)

    @Test fun outOfSeasonDecodesAndHides() {
        val link = decode("""{"inSeason":false}""")
        assertNull(YearReview.show(link, 0))
    }

    @Test fun eligibleShowsUntilDismissedForThatYear() {
        val link = decode("""{"inSeason":true,"year":2026,"eligible":true,"url":"https://chorestar.app/year-review/2026/x.y","totals":{"choresDone":273,"routinesDone":50,"earnedCents":9935,"badges":3,"activeDays":200}}""")
        assertEquals(273, YearReview.show(link, 0)?.totals?.choresDone)
        assertEquals(50, YearReview.show(link, 2025)?.totals?.routinesDone)
        assertNull(YearReview.show(link, 2026))
    }

    @Test fun quietYearOrMissingUrlHides() {
        assertNull(YearReview.show(decode("""{"inSeason":true,"year":2026,"eligible":false,"url":"https://x"}"""), 0))
        assertNull(YearReview.show(decode("""{"inSeason":true,"year":2026,"eligible":true}"""), 0))
    }
}
