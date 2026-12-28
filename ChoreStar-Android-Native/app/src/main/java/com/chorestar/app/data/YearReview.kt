package com.chorestar.app.data

import com.chorestar.app.BuildConfig
import io.ktor.client.HttpClient
import io.ktor.client.request.get
import io.ktor.client.request.header
import kotlinx.serialization.Serializable

/**
 * The family's Year in Review link (web GET /api/year-review/link; iOS
 * YearReviewCard). The server decides the season (Dec 15 to Jan 31), whether
 * the family did enough for a recap, and signs the link. The recap is a web
 * page, opened in the browser so saving the image and sharing work there.
 */
object YearReview {
    @Serializable data class Totals(val choresDone: Int = 0, val routinesDone: Int = 0)

    @Serializable
    data class Link(
        val inSeason: Boolean = false,
        val year: Int = 0,
        val eligible: Boolean = false,
        val url: String? = null,
        val totals: Totals = Totals(),
    )

    /** The card to show, or null: out of season, too quiet a year, or hidden for this year. */
    fun show(link: Link?, dismissedYear: Int): Link? =
        link?.takeIf { it.inSeason && it.eligible && !it.url.isNullOrBlank() && it.year != dismissedYear }
}

class YearReviewApi(private val web: HttpClient, private val token: () -> String?) {
    private val base = BuildConfig.WEB_API_BASE

    suspend fun link(): YearReview.Link? {
        val bearer = token() ?: return null
        val text = PremiumApi.ok(web.get("$base/api/year-review/link") { header("Authorization", "Bearer $bearer") })
        return SupabaseModule.json.decodeFromString(YearReview.Link.serializer(), text)
    }
}
