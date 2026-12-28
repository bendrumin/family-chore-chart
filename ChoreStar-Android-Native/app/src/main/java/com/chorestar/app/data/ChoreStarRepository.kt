package com.chorestar.app.data

import com.chorestar.app.BuildConfig
import com.chorestar.app.data.model.Child
import com.chorestar.app.data.model.ChildPinRef
import com.chorestar.app.data.model.ChildPinRow
import com.chorestar.app.data.model.Chore
import com.chorestar.app.data.model.ChoreCompletion
import com.chorestar.app.data.model.FamilyCodeRow
import com.chorestar.app.data.model.NewRoutineCompletion
import com.chorestar.app.data.model.NewRoutineRow
import com.chorestar.app.data.model.NewStepRow
import com.chorestar.app.data.model.Routine
import com.chorestar.app.data.model.RoutineCompletionRef
import com.chorestar.app.data.model.RoutineStep
import com.chorestar.app.data.model.FamilyMemberRow
import com.chorestar.app.data.model.FamilyMembership
import com.chorestar.app.data.model.NewRewardItem
import com.chorestar.app.data.model.RewardItem
import com.chorestar.app.data.model.RewardsUpsert
import kotlinx.serialization.json.JsonObject
import com.chorestar.app.data.model.FamilySettings
import com.chorestar.app.data.model.NewChildRow
import com.chorestar.app.data.model.NewChoreRow
import com.chorestar.app.data.model.NewCompletion
import com.chorestar.app.data.model.PendingApproval
import com.chorestar.app.data.model.PendingResponse
import com.chorestar.app.data.model.Profile
import com.chorestar.app.data.model.VacationPeriod
import io.ktor.client.request.get
import io.github.jan.supabase.SupabaseClient
import io.github.jan.supabase.auth.auth
import io.github.jan.supabase.auth.handleDeeplinks
import io.github.jan.supabase.auth.providers.builtin.Email
import io.github.jan.supabase.auth.status.SessionStatus
import io.github.jan.supabase.postgrest.exception.PostgrestRestException
import io.github.jan.supabase.postgrest.from
import io.github.jan.supabase.postgrest.postgrest
import io.github.jan.supabase.postgrest.rpc
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.put
import io.github.jan.supabase.postgrest.query.Order
import io.github.jan.supabase.postgrest.query.Columns
import io.github.jan.supabase.storage.storage
import io.ktor.client.HttpClient
import io.ktor.client.request.header
import io.ktor.client.request.post
import io.ktor.client.request.setBody
import io.ktor.client.statement.bodyAsText
import io.ktor.http.ContentType
import io.ktor.http.contentType
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import io.github.jan.supabase.auth.user.UserSession
import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable
import kotlinx.serialization.json.jsonObject
import kotlinx.serialization.json.jsonPrimitive
import java.security.MessageDigest
import java.security.SecureRandom
import java.time.Instant
import java.util.UUID
import kotlin.time.Duration.Companion.hours

/** Everything the parent side reads and writes. One instance per app. */
class ChoreStarRepository(
    private val supabase: SupabaseClient,
    private val web: HttpClient,
) {
    val sessionStatus: StateFlow<SessionStatus> get() = supabase.auth.sessionStatus

    val currentUserId: String? get() = supabase.auth.currentUserOrNull()?.id
    val currentEmail: String? get() = supabase.auth.currentUserOrNull()?.email
    private val accessToken: String? get() = supabase.auth.currentAccessTokenOrNull()
    fun accessTokenOrNull(): String? = accessToken
    val kid: KidApi by lazy { KidApi(web) }
    /** The web routes behind the 1.0.2 Premium features (money, challenges, routines, calendar). */
    val premium: PremiumApi by lazy { PremiumApi(web) { accessToken } }
    val planLimits: PlanLimitsApi by lazy { PlanLimitsApi(web) { accessToken } }
    val pets: PetApi by lazy { PetApi(web) { accessToken } }
    val yearReview: YearReviewApi by lazy { YearReviewApi(web) { accessToken } }

    // ── Auth ────────────────────────────────────────────────────────────────

    suspend fun signIn(email: String, password: String) {
        supabase.auth.signInWith(Email) {
            this.email = email.trim()
            this.password = password
        }
    }

    /** A first Google sign-in named the family from the Google profile; AppRoot asks for a real name. */
    private val _needsFamilyName = MutableStateFlow(false)
    val needsFamilyName: StateFlow<Boolean> = _needsFamilyName
    fun dismissFamilyNamePrompt() { _needsFamilyName.value = false }

    /**
     * Continue with Google. The ID token is traded for a session at Supabase
     * directly, then POST /api/auth/ensure-profile makes the family (kid login
     * code, signup_source android_app/google) on a first sign-in and leaves a
     * returning one alone. Only then is the session imported, so the app never
     * opens on a signed-in parent with no profiles row. [familyName] is what
     * the Create account tab had typed, if anything.
     */
    suspend fun signInWithGoogle(token: GoogleSignIn.Token, familyName: String?) {
        val tokenResponse = web.post("${BuildConfig.SUPABASE_URL}/auth/v1/token?grant_type=id_token") {
            contentType(ContentType.Application.Json)
            header("apikey", BuildConfig.SUPABASE_ANON_KEY)
            setBody(IdTokenBody(provider = "google", idToken = token.idToken, nonce = token.rawNonce))
        }
        val tokenText = tokenResponse.bodyAsText()
        if (tokenResponse.status.value !in 200..299) throw GoogleSignInError(authErrorMessage(tokenText))
        val session = SupabaseModule.json.decodeFromString(UserSession.serializer(), tokenText)

        val profileResponse = web.post("${BuildConfig.WEB_API_BASE}/api/auth/ensure-profile") {
            contentType(ContentType.Application.Json)
            header("Authorization", "Bearer ${session.accessToken}")
            setBody(EnsureProfileBody(familyName?.trim()?.ifBlank { null }))
        }
        val profileText = profileResponse.bodyAsText()
        if (profileResponse.status.value !in 200..299) throw GoogleSignInError(errorMessage(profileText))
        val profile = SupabaseModule.json.decodeFromString(EnsureProfileResponse.serializer(), profileText)

        supabase.auth.importSession(session)
        _needsFamilyName.value = profile.needsFamilyName
    }

    suspend fun saveFamilyName(name: String) {
        val trimmed = name.trim().take(100)
        val uid = currentUserId ?: return
        if (trimmed.isEmpty()) return
        supabase.from("profiles").update({ set("family_name", trimmed) }) { filter { eq("id", uid) } }
        _needsFamilyName.value = false
    }

    /**
     * Accounts are created through the web app, never with auth.signUp from a
     * client: the profiles row needs the service-role key and there is no
     * database trigger. Returns a message for the person if the server said no.
     */
    suspend fun signUp(email: String, password: String, familyName: String): Result<Unit> {
        val response = web.post("${BuildConfig.WEB_API_BASE}/api/auth/signup") {
            contentType(ContentType.Application.Json)
            setBody(SignupBody(email.trim(), password, familyName.trim()))
        }
        val text = response.bodyAsText()
        if (response.status.value in 200..299) return Result.success(Unit)
        return Result.failure(IllegalStateException(errorMessage(text) ?: "Could not create the account (${response.status.value})"))
    }

    /** The link lands on chorestar.app/reset-password, which App Links route back into this app. */
    suspend fun sendPasswordReset(email: String) =
        supabase.auth.resetPasswordForEmail(email.trim(), redirectUrl = "${BuildConfig.WEB_API_BASE}/reset-password")

    /** Imports the session carried in a reset or confirmation link's fragment (implicit flow). */
    fun handleAuthLink(intent: android.content.Intent, onSession: () -> Unit, onError: (Throwable) -> Unit) =
        supabase.handleDeeplinks(intent, onSessionSuccess = { onSession() }, onError = onError)

    suspend fun signOut() = supabase.auth.signOut()

    // ── Family scope ─────────────────────────────────────────────────────────

    /**
     * The user id the family's rows hang off. A co-parent who joined through a
     * family invite reads and writes the owner's rows, so their membership row
     * points at the owner; everyone else is their own family.
     */
    suspend fun effectiveUserId(): String {
        val uid = currentUserId ?: error("Not signed in")
        val membership = supabase.from("family_members")
            .select { filter { eq("user_id", uid) }; limit(1) }
            .decodeList<FamilyMembership>()
            .firstOrNull()
        return membership?.familyId ?: uid
    }

    // ── Reads ────────────────────────────────────────────────────────────────

    suspend fun profile(userId: String): Profile? =
        supabase.from("profiles").select { filter { eq("id", userId) } }.decodeSingleOrNull()

    suspend fun children(userId: String): List<Child> =
        supabase.from("children")
            .select { filter { eq("user_id", userId) }; order("created_at", Order.ASCENDING) }
            .decodeList()

    suspend fun chores(childIds: List<String>): List<Chore> {
        if (childIds.isEmpty()) return emptyList()
        return supabase.from("chores")
            .select {
                filter { isIn("child_id", childIds); eq("is_active", true) }
                order("sort_order", Order.ASCENDING, nullsFirst = false)
            }
            .decodeList()
    }

    suspend fun completions(choreIds: List<String>, weekStart: String): List<ChoreCompletion> {
        if (choreIds.isEmpty()) return emptyList()
        return supabase.from("chore_completions")
            .select { filter { isIn("chore_id", choreIds); eq("week_start", weekStart) } }
            .decodeList()
    }

    suspend fun familySettings(userId: String): FamilySettings? =
        supabase.from("family_settings").select { filter { eq("user_id", userId) } }.decodeSingleOrNull()

    /** Which children have a kid-login PIN. RLS only returns the family's rows. */
    suspend fun childIdsWithPin(childIds: List<String>): Set<String> {
        if (childIds.isEmpty()) return emptySet()
        return supabase.from("child_pins")
            .select(columns = io.github.jan.supabase.postgrest.query.Columns.list("child_id")) { filter { isIn("child_id", childIds) } }
            .decodeList<ChildPinRef>()
            .map { it.childId }
            .toSet()
    }

    // ── Completions ──────────────────────────────────────────────────────────

    suspend fun addCompletion(choreId: String, dayOfWeek: Int, weekStart: String): ChoreCompletion =
        supabase.from("chore_completions")
            .insert(NewCompletion(choreId, dayOfWeek, weekStart)) { select() }
            .decodeSingle()

    /** Kid mode on a parent's phone with approvals on: the tick waits for a parent. */
    suspend fun addPendingCompletion(choreId: String, dayOfWeek: Int, weekStart: String): ChoreCompletion =
        supabase.from("chore_completions")
            .insert(NewPendingCompletion(choreId, dayOfWeek, weekStart)) { select() }
            .decodeSingle()

    suspend fun removeCompletion(id: String) {
        supabase.from("chore_completions").delete { filter { eq("id", id) } }
    }

    /** Bulk catch-up: cells that already exist are left alone (unique on chore, day, week). */
    suspend fun addCompletions(rows: List<NewCompletion>): List<ChoreCompletion> {
        if (rows.isEmpty()) return emptyList()
        return supabase.from("chore_completions")
            .upsert(rows) { onConflict = "chore_id,day_of_week,week_start"; ignoreDuplicates = true; select() }
            .decodeList()
    }

    // ── Approvals (the web app owns the rule, so both go through it) ─────────

    suspend fun pendingApprovals(): PendingResponse {
        val token = accessToken ?: return PendingResponse()
        val response = web.get("${BuildConfig.WEB_API_BASE}/api/chores/pending") { header("Authorization", "Bearer $token") }
        if (response.status.value != 200) return PendingResponse()
        return SupabaseModule.json.decodeFromString(PendingResponse.serializer(), response.bodyAsText())
    }

    /** A kid asked for a store item: yes takes the price off their balance, no just clears it. */
    suspend fun reviewRedemption(redemptionId: String, approve: Boolean) {
        val token = accessToken ?: error("Not signed in")
        val response = web.post("${BuildConfig.WEB_API_BASE}/api/rewards/redemptions") {
            contentType(ContentType.Application.Json)
            header("Authorization", "Bearer $token")
            setBody(RedemptionBody(redemptionId.lowercase(), if (approve) "approve" else "reject"))
        }
        if (response.status.value !in 200..299) error(errorMessage(response.bodyAsText()) ?: "Could not update (${response.status.value})")
    }

    suspend fun reviewCompletionOrRedemption(redemptionId: String, approve: Boolean) = reviewRedemption(redemptionId, approve)

    /** Records a payout; with a goalId the goal is paid out and marked reached, otherwise amountCents (default: everything owed). */
    suspend fun payout(childId: String, amountCents: Int?, note: String?, goalId: String?): Result<Unit> {
        val token = accessToken ?: return Result.failure(IllegalStateException("Not signed in"))
        return runCatching {
            val body = buildMap<String, kotlinx.serialization.json.JsonElement> {
                put("childId", kotlinx.serialization.json.JsonPrimitive(childId.lowercase()))
                amountCents?.let { put("amountCents", kotlinx.serialization.json.JsonPrimitive(it)) }
                note?.takeIf { it.isNotBlank() }?.let { put("note", kotlinx.serialization.json.JsonPrimitive(it)) }
                goalId?.let { put("goalId", kotlinx.serialization.json.JsonPrimitive(it.lowercase())) }
            }
            val response = web.post("${BuildConfig.WEB_API_BASE}/api/allowance") {
                contentType(ContentType.Application.Json); header("Authorization", "Bearer $token"); setBody(kotlinx.serialization.json.JsonObject(body))
            }
            if (response.status.value !in 200..299) error(errorMessage(response.bodyAsText()) ?: "Could not record the payout")
        }
    }

    /** approve → status approved (and the server pings the all-done push); reject → the row and its proof are deleted. */
    suspend fun reviewCompletion(completionId: String, approve: Boolean) {
        val token = accessToken ?: error("Not signed in")
        val response = web.post("${BuildConfig.WEB_API_BASE}/api/chores/approve") {
            contentType(ContentType.Application.Json)
            header("Authorization", "Bearer $token")
            setBody(ReviewBody(completionId.lowercase(), if (approve) "approve" else "reject"))
        }
        if (response.status.value !in 200..299) error(errorMessage(response.bodyAsText()) ?: "Could not update (${response.status.value})")
    }

    // ── Invite links (family_invites, the web's emailed co-parent invites) ──

    data class InviteInfo(val familyName: String, val status: String, val expired: Boolean)

    suspend fun inviteInfo(code: String): InviteInfo? = runCatching {
        val response = web.get("${BuildConfig.WEB_API_BASE}/api/family/invite/${code}")
        if (response.status.value !in 200..299) return null
        val o = SupabaseModule.json.parseToJsonElement(response.bodyAsText()).jsonObject
        InviteInfo(
            familyName = o["familyName"]?.jsonPrimitive?.content ?: "",
            status = o["status"]?.jsonPrimitive?.content ?: "",
            expired = o["expired"]?.jsonPrimitive?.content == "true",
        )
    }.getOrNull()

    /** Accepts through the web so the invite row, email check and membership stay in one place. */
    suspend fun acceptInvite(code: String): Result<Unit> {
        val token = accessToken ?: return Result.failure(IllegalStateException("Not signed in"))
        val response = web.post("${BuildConfig.WEB_API_BASE}/api/family/accept") {
            contentType(ContentType.Application.Json)
            header("Authorization", "Bearer $token")
            setBody(InviteCodeBody(code))
        }
        if (response.status.value in 200..299) return Result.success(Unit)
        return Result.failure(IllegalStateException(errorMessage(response.bodyAsText()) ?: "Could not join (${response.status.value})"))
    }

    // ── Push ─────────────────────────────────────────────────────────────────

    /** Same table and conflict rule as iOS: a token re-registering after a reinstall or user switch MOVES, never duplicates. */
    suspend fun registerPushToken(token: String, environment: String) {
        val uid = currentUserId ?: return
        supabase.from("device_push_tokens").upsert(PushTokenRow(uid, token, "android", environment, Instant.now().toString())) { onConflict = "token" }
    }

    suspend fun removePushToken(token: String) {
        supabase.from("device_push_tokens").delete { filter { eq("token", token) } }
    }

    /**
     * Parent-mode ticks write straight to Supabase, so the server never sees
     * them; this ping lets it fire the same "all chores done" alert kid mode
     * gets. Silent on failure: the chore is already saved.
     */
    suspend fun notifyChoresDone(childId: String, weekStart: String, dayOfWeek: Int) {
        val token = accessToken ?: return
        runCatching {
            web.post("${BuildConfig.WEB_API_BASE}/api/push/chores-done") {
                contentType(ContentType.Application.Json)
                header("Authorization", "Bearer $token")
                setBody(ChoresDoneBody(childId, weekStart, dayOfWeek))
            }
        }
    }

    // ── Vacation ─────────────────────────────────────────────────────────────

    /** Upsert on user_id: an iOS- or Android-created family may have no settings row yet. */
    suspend fun setVacation(userId: String, startsOn: String, endsOn: String, previous: Pair<String, String>?) {
        supabase.from("family_settings").upsert(VacationUpsert(userId, startsOn, endsOn)) { onConflict = "user_id" }
        runCatching {
            if (previous != null) {
                supabase.from("vacation_periods").update({ set("starts_on", startsOn); set("ends_on", endsOn) }) {
                    filter { eq("user_id", userId); eq("starts_on", previous.first); eq("ends_on", previous.second) }
                }
            } else {
                supabase.from("vacation_periods").insert(VacationPeriodInsert(userId, startsOn, endsOn))
            }
        }
    }

    /** Clears the live window; history is deleted if it never started, trimmed to yesterday if it is mid-way. */
    suspend fun clearVacation(userId: String, window: Pair<String, String>?) {
        supabase.from("family_settings").update({
            set("vacation_starts_on", null as String?)
            set("vacation_ends_on", null as String?)
        }) { filter { eq("user_id", userId) } }
        val (start, end) = window ?: return
        val today = Dates.today()
        runCatching {
            val s = java.time.LocalDate.parse(start)
            val e = java.time.LocalDate.parse(end)
            when {
                s.isAfter(today) -> supabase.from("vacation_periods").delete { filter { eq("user_id", userId); eq("starts_on", start); eq("ends_on", end) } }
                !e.isBefore(today) -> supabase.from("vacation_periods").update({ set("ends_on", today.minusDays(1).toString()) }) {
                    filter { eq("user_id", userId); eq("starts_on", start); eq("ends_on", end) }
                }
                else -> Unit
            }
        }
    }

    /** Past and present windows; a missing table just means no history. */
    suspend fun vacationPeriods(userId: String): List<VacationPeriod> = runCatching {
        supabase.from("vacation_periods").select { filter { eq("user_id", userId) } }.decodeList<VacationPeriod>()
    }.getOrDefault(emptyList())

    // ── Children ─────────────────────────────────────────────────────────────

    suspend fun createChild(userId: String, name: String, age: Int, color: String, avatarUrl: String?, avatarFile: String?): Child =
        supabase.from("children")
            .insert(NewChildRow(name, age, color, avatarUrl, avatarFile, userId)) { select() }
            .decodeSingle()

    /**
     * Picking a DiceBear or emoji avatar retires an uploaded photo, as on iOS;
     * the photo object is deleted after the row no longer points at it.
     */
    suspend fun updateChild(child: Child, name: String, age: Int, color: String, avatarUrl: String?, avatarFile: String?, retirePhoto: Boolean) {
        supabase.from("children").update({
            set("name", name)
            set("age", age)
            set("avatar_color", color)
            set("avatar_url", avatarUrl)
            set("avatar_file", avatarFile)
            if (retirePhoto) set("avatar_photo_path", null as String?)
            set("updated_at", Instant.now().toString())
        }) { filter { eq("id", child.id) } }
        if (retirePhoto) child.avatarPhotoPath?.let { runCatching { avatars.delete(listOf(it)) } }
    }

    /** No client-side cascade: chores and completions go with the row through the FK. */
    suspend fun deleteChild(childId: String) {
        supabase.from("children").delete { filter { eq("id", childId) } }
    }

    // ── Kid-login PIN (direct table upsert, the same hash iOS writes) ───────

    suspend fun setChildPin(childId: String, pin: String) {
        require(pin.length in 4..6 && pin.all { it.isDigit() }) { "PIN must be 4-6 digits" }
        val salt = ByteArray(32).also { SecureRandom().nextBytes(it) }.toHex()
        val hash = MessageDigest.getInstance("SHA-256").digest((pin + salt).toByteArray(Charsets.UTF_8)).toHex()
        supabase.from("child_pins").upsert(ChildPinRow(childId, hash, salt)) { onConflict = "child_id" }
    }

    suspend fun removeChildPin(childId: String) {
        supabase.from("child_pins").delete { filter { eq("child_id", childId) } }
    }

    // ── Avatar photos (private bucket, signed URLs) ──────────────────────────

    private val avatars get() = supabase.storage.from("child-avatars")

    /** {owner}/{child}/{uuid}.jpg, lowercased: the owner id is children.user_id or RLS rejects the write. */
    suspend fun uploadChildAvatar(child: Child, jpeg: ByteArray): String {
        val path = "${child.userId}/${child.id}/${UUID.randomUUID()}.jpg".lowercase()
        avatars.upload(path, jpeg) { upsert = true; contentType = ContentType.Image.JPEG }
        supabase.from("children").update({
            set("avatar_photo_path", path)
            set("avatar_url", null as String?)
            set("updated_at", Instant.now().toString())
        }) { filter { eq("id", child.id) } }
        child.avatarPhotoPath?.let { runCatching { avatars.delete(listOf(it)) } }
        return path
    }

    suspend fun removeChildAvatarPhoto(child: Child) {
        val path = child.avatarPhotoPath ?: return
        supabase.from("children").update({
            set("avatar_photo_path", null as String?)
            set("avatar_url", null as String?)
            set("updated_at", Instant.now().toString())
        }) { filter { eq("id", child.id) } }
        runCatching { avatars.delete(listOf(path)) }
    }

    private val signedUrls = HashMap<String, Pair<String, Long>>()

    /** One-hour signed URL, cached and refreshed a minute early. */
    suspend fun signedAvatarUrl(path: String): String? {
        val now = System.currentTimeMillis()
        signedUrls[path]?.let { (url, expires) -> if (expires - 60_000 > now) return url }
        return runCatching { avatars.createSignedUrl(path, 1.hours) }.getOrNull()?.also {
            signedUrls[path] = it to now + 3_600_000
        }
    }

    // ── Chores ───────────────────────────────────────────────────────────────

    suspend fun createChore(row: NewChoreRow): Chore =
        supabase.from("chores").insert(row) { select() }.decodeSingle()

    /** One statement, so the free-plan trigger (migration 024) accepts all of them or none. */
    suspend fun createChores(rows: List<NewChoreRow>) {
        supabase.from("chores").insert(rows)
    }

    suspend fun updateChore(choreId: String, row: NewChoreRow) {
        supabase.from("chores").update({
            set("name", row.name)
            set("child_id", row.childId)
            set("reward_cents", row.rewardCents)
            set("category", row.category)
            set("icon", row.icon)
            set("color", row.color)
            set("notes", row.notes)
            set("days_of_week", row.daysOfWeek)
            set("requires_photo", row.requiresPhoto)
            set("updated_at", Instant.now().toString())
        }) { filter { eq("id", choreId) } }
    }

    suspend fun deleteChore(choreId: String) {
        supabase.from("chores").delete { filter { eq("id", choreId) } }
    }

    /** Claude-backed suggestions from the web app; null on any failure so the caller falls back to the local engine. */
    suspend fun aiSuggestions(childName: String, childAge: Int?, existing: List<String>, completionRate: Double): List<ChoreSuggestion>? {
        val token = accessToken ?: return null
        return runCatching {
            val response = web.post("${BuildConfig.WEB_API_BASE}/api/ai/suggest-chores") {
                contentType(ContentType.Application.Json)
                header("Authorization", "Bearer $token")
                setBody(SuggestBody(childName, childAge, existing, completionRate.coerceIn(0.0, 100.0)))
            }
            if (response.status.value != 200) return null
            SupabaseModule.json.decodeFromString(SuggestResponse.serializer(), response.bodyAsText())
                .suggestions.map { ChoreSuggestion(it.name, it.category, it.icon, it.rewardCents, it.reason) }
                .ifEmpty { null }
        }.getOrNull()
    }

    // ── Family settings ──────────────────────────────────────────────────────

    /** These three are plain updates on iOS and silently no-op without a row; upserting is safer for a fresh family. */
    suspend fun setRequireApproval(userId: String, on: Boolean) =
        supabase.from("family_settings").update({ set("require_approval", on) }) { filter { eq("user_id", userId) } }

    suspend fun setActivityPush(userId: String, on: Boolean) =
        supabase.from("family_settings").update({ set("activity_push_enabled", on) }) { filter { eq("user_id", userId) } }

    /** Read-merge-write: the web keeps other keys (whatsNewSeenVersion…) in the same JSON. */
    suspend fun setCustomTheme(userId: String, merged: JsonObject) =
        supabase.from("family_settings").update({ set("custom_theme", merged) }) { filter { eq("user_id", userId) } }

    suspend fun updateRewards(row: RewardsUpsert) =
        supabase.from("family_settings").upsert(row) { onConflict = "user_id" }

    // ── Family sharing (family_codes + family_members, no invites table, no expiry) ──

    suspend fun familyJoinCode(userId: String): String? =
        supabase.from("family_codes").select { filter { eq("user_id", userId) }; limit(1) }.decodeList<FamilyCodeRow>().firstOrNull()?.code

    suspend fun createJoinCode(userId: String): String {
        familyJoinCode(userId)?.let { return it }
        val alphabet = "abcdefghjkmnpqrstuvwxyz23456789"
        val code = (1..8).map { alphabet[SecureRandom().nextInt(alphabet.length)] }.joinToString("")
        supabase.from("family_codes").insert(FamilyCodeRow(userId, code))
        return code
    }

    /**
     * Joins through the join_family_with_code RPC: clients can no longer read
     * other families' codes or insert into family_members. Returns the owner's
     * user id. An unknown code comes back as null rather than an error, so the
     * server can count the attempt toward its rate limit.
     */
    suspend fun joinFamily(code: String): Result<String> {
        currentUserId ?: return Result.failure(IllegalStateException("Not signed in"))
        val normalized = normalizeJoinCode(code)
        if (normalized.isEmpty()) return Result.failure(JoinError.NotFound)
        return runCatching {
            val result = supabase.postgrest.rpc("join_family_with_code", buildJsonObject { put("p_code", normalized) })
            parseOwnerId(result.data) ?: throw JoinError.NotFound
        }.recoverCatching { e -> throw (e as? JoinError ?: joinErrorFor(e) ?: e) }
    }

    /**
     * One paywall_events row (migration 027) each time the paywall opens, with
     * what opened it. RLS lets a parent insert only rows for themselves, so the
     * signed-in user's id goes in, not the family owner's. Analytics only:
     * failures are swallowed.
     */
    suspend fun logPaywallOpen(source: String) {
        val uid = currentUserId ?: return
        runCatching {
            supabase.from("paywall_events").insert(PaywallEventInsert(uid, paywallSource(source), "android"))
        }
    }

    suspend fun familyMembers(ownerId: String): List<FamilyMemberRow> =
        supabase.from("family_members").select { filter { eq("family_id", ownerId) } }.decodeList()

    suspend fun removeFamilyMember(memberRowId: String) {
        supabase.from("family_members").delete { filter { eq("id", memberRowId) } }
    }

    suspend fun leaveFamily() {
        val uid = currentUserId ?: return
        supabase.from("family_members").delete { filter { eq("user_id", uid) } }
    }

    /** iOS fetches or mints it through the web app so the 8-hex format stays server-owned. */
    suspend fun materializeKidLoginCode(): String? {
        val token = accessToken ?: return null
        return runCatching {
            val response = web.get("${BuildConfig.WEB_API_BASE}/api/kid-login-code") { header("Authorization", "Bearer $token") }
            if (response.status.value != 200) null
            else SupabaseModule.json.parseToJsonElement(response.bodyAsText()).jsonObject["code"]?.jsonPrimitive?.content
        }.getOrNull()
    }

    // ── Account ──────────────────────────────────────────────────────────────

    /** Same as iOS: the current password is asked for but GoTrue only needs the new one. */
    suspend fun changePassword(newPassword: String) {
        supabase.auth.updateUser { password = newPassword }
    }

    /** POST /api/account/delete with {confirm:"DELETE"}; the server cascades everything. */
    suspend fun deleteAccount(): Result<Unit> {
        val token = accessToken ?: return Result.failure(IllegalStateException("Your session expired. Please sign in again and retry."))
        val response = web.post("${BuildConfig.WEB_API_BASE}/api/account/delete") {
            contentType(ContentType.Application.Json)
            header("Authorization", "Bearer $token")
            setBody(mapOf("confirm" to "DELETE"))
        }
        val text = response.bodyAsText()
        return if (response.status.value in 200..299) Result.success(Unit)
        else Result.failure(IllegalStateException(errorMessage(text) ?: if (response.status.value == 429) "Too many attempts. Please wait a few minutes and try again." else "We couldn't delete your account. Please try again."))
    }

    // ── Reward store ─────────────────────────────────────────────────────────

    suspend fun rewardItems(userId: String): List<RewardItem> =
        supabase.from("reward_items").select { filter { eq("user_id", userId); eq("is_active", true) }; order("sort_order", Order.ASCENDING) }.decodeList()

    suspend fun addRewardItem(row: NewRewardItem): RewardItem =
        supabase.from("reward_items").insert(row) { select() }.decodeSingle()

    suspend fun updateRewardItemPrice(id: String, cents: Int) =
        supabase.from("reward_items").update({ set("price_cents", cents); set("updated_at", Instant.now().toString()) }) { filter { eq("id", id) } }

    suspend fun removeRewardItem(id: String) =
        supabase.from("reward_items").update({ set("is_active", false) }) { filter { eq("id", id) } }

    // ── Routines (parent side, direct Postgres) ─────────────────────────────

    suspend fun routines(childIds: List<String>): List<Routine> {
        if (childIds.isEmpty()) return emptyList()
        val routines = supabase.from("routines")
            .select { filter { isIn("child_id", childIds); eq("is_active", true) }; order("created_at", Order.DESCENDING); limit(100) }
            .decodeList<Routine>()
        if (routines.isEmpty()) return emptyList()
        val steps = supabase.from("routine_steps")
            .select { filter { isIn("routine_id", routines.map { it.id }) }; order("order_index", Order.ASCENDING) }
            .decodeList<RoutineStep>()
            .groupBy { it.routineId }
        return routines.map { it.copy(steps = steps[it.id].orEmpty()) }
    }

    suspend fun routinesCompletedToday(routineIds: List<String>): Set<String> {
        if (routineIds.isEmpty()) return emptySet()
        return supabase.from("routine_completions")
            .select(columns = io.github.jan.supabase.postgrest.query.Columns.list("routine_id")) { filter { isIn("routine_id", routineIds); eq("date", Dates.today().toString()) } }
            .decodeList<RoutineCompletionRef>().map { it.routineId }.toSet()
    }

    /** Migration 032 extras for a save. `sendTarget` false leaves the finish-by timer as it is (a lapsed family keeps it). */
    data class RoutineExtrasInput(val autoReadAloud: Boolean = false, val targetSeconds: Int? = null, val sendTarget: Boolean = false, val hadAutoRead: Boolean = false)

    suspend fun createRoutine(childId: String, name: String, type: String, icon: String, color: String, rewardCents: Int, steps: List<NewStepRow>, extras: RoutineExtrasInput = RoutineExtrasInput()): String {
        val id = UUID.randomUUID().toString()
        // Keys for migration 032 go in only when set, so a database without it still saves plain routines.
        val row = buildJsonObject {
            put("id", id); put("child_id", childId); put("name", name); put("type", type); put("icon", icon); put("color", color)
            put("reward_cents", rewardCents); put("is_active", true)
            if (extras.autoReadAloud) put("auto_read_aloud", true)
            if (extras.sendTarget && extras.targetSeconds != null) put("target_duration_seconds", extras.targetSeconds)
        }
        supabase.from("routines").insert(row)
        if (steps.isNotEmpty()) supabase.from("routine_steps").insert(stepRows(id, steps))
        return id
    }

    /** Steps are deleted and re-inserted, as on iOS; their ids are not stable across edits. */
    suspend fun updateRoutine(id: String, childId: String, name: String, type: String, icon: String, color: String, rewardCents: Int, steps: List<NewStepRow>, extras: RoutineExtrasInput = RoutineExtrasInput()) {
        supabase.from("routines").update({
            set("name", name); set("child_id", childId); set("type", type); set("icon", icon); set("color", color)
            set("reward_cents", rewardCents); set("updated_at", Instant.now().toString())
            if (extras.autoReadAloud || extras.hadAutoRead) set("auto_read_aloud", extras.autoReadAloud)
            if (extras.sendTarget) set("target_duration_seconds", extras.targetSeconds)
        }) { filter { eq("id", id) } }
        supabase.from("routine_steps").delete { filter { eq("routine_id", id) } }
        if (steps.isNotEmpty()) supabase.from("routine_steps").insert(stepRows(id, steps))
    }

    private fun stepRows(routineId: String, steps: List<NewStepRow>): List<JsonObject> = steps.map { s ->
        buildJsonObject {
            put("routine_id", routineId); put("title", s.title); put("icon", s.icon); put("order_index", s.orderIndex)
            put("duration_seconds", s.durationSeconds)
            s.imagePath?.let { put("image_path", it) }
        }
    }

    /** One-hour signed URL for a step picture (the family can read its own folder in routine-step-photos). */
    suspend fun signedStepPhotoUrl(path: String): String? {
        val key = "step:$path"
        val now = System.currentTimeMillis()
        signedUrls[key]?.let { (url, expires) -> if (expires - 60_000 > now) return url }
        return runCatching { supabase.storage.from("routine-step-photos").createSignedUrl(path, 1.hours) }.getOrNull()?.also {
            signedUrls[key] = it to now + 3_600_000
        }
    }

    // ── Family challenges (migration 031; read and cancel through RLS) ───────

    /** Null when the table isn't there yet (031 not applied). */
    suspend fun familyChallenges(ownerId: String): List<ChallengeRow>? = runCatching {
        supabase.from("family_challenges").select {
            filter { eq("user_id", ownerId) }
            order("ends_on", Order.DESCENDING)
            limit(30)
        }.decodeList<ChallengeRow>()
    }.getOrNull()

    /** What progress is derived from, in four queries (lib/challenges/data.ts loadChallengeInputs). */
    suspend fun challengeInputs(list: List<ChallengeRow>, timeZone: String?): ChallengeInputs {
        val range = Challenges.fetchRange(list) ?: return ChallengeInputs(timeZone = timeZone)
        val choreKids = list.filter { it.metric == "chores" }.flatMap { it.childIds }.toSet().toList()
        val routineKids = list.filter { it.metric != "chores" }.flatMap { it.childIds }.toSet().toList()
        var chores = emptyList<ChallengeChore>()
        var ticks = emptyList<ChallengeTick>()
        var routines = emptyList<ChallengeRoutine>()
        var done = emptyList<ChallengeRoutineDone>()
        if (choreKids.isNotEmpty()) {
            // Archived chores too: a tick on a rotation copy that isn't this kid's turn any more still happened.
            chores = runCatching {
                supabase.from("chores").select(columns = Columns.list("id", "child_id", "rotation_mode")) { filter { isIn("child_id", choreKids) } }.decodeList<ChallengeChore>()
            }.getOrElse {
                supabase.from("chores").select(columns = Columns.list("id", "child_id")) { filter { isIn("child_id", choreKids) } }.decodeList()
            }
            if (chores.isNotEmpty()) ticks = supabase.from("chore_completions")
                .select(columns = Columns.list("chore_id", "week_start", "day_of_week", "status")) {
                    filter { isIn("chore_id", chores.map { it.id }); gte("week_start", range.weekFrom); lte("week_start", range.weekTo) }
                    limit(10000)
                }.decodeList()
        }
        if (routineKids.isNotEmpty()) {
            routines = supabase.from("routines").select(columns = Columns.list("id", "child_id", "type")) { filter { isIn("child_id", routineKids) } }.decodeList()
            done = supabase.from("routine_completions").select(columns = Columns.list("routine_id", "child_id", "date", "completed_at")) {
                filter { isIn("child_id", routineKids); gte("date", range.dateFrom); lte("date", range.dateTo) }
                limit(10000)
            }.decodeList()
        }
        return ChallengeInputs(chores, ticks, routines, done, timeZone)
    }

    /** "End early": a cancelled challenge quietly disappears from kid mode. */
    suspend fun cancelChallenge(id: String) {
        supabase.from("family_challenges").update({ set("status", "cancelled"); set("updated_at", Instant.now().toString()) }) { filter { eq("id", id) } }
    }

    suspend fun deleteRoutine(id: String) {
        supabase.from("routine_steps").delete { filter { eq("routine_id", id) } }
        supabase.from("routines").delete { filter { eq("id", id) } }
    }

    /** One completion per routine per child per day (unique index); a duplicate is "already done today". */
    suspend fun completeRoutine(routine: Routine, childId: String, stepsCompleted: Int, durationSeconds: Int) {
        val points = if (stepsCompleted == routine.steps.size) routine.rewardCents else 0
        runCatching {
            supabase.from("routine_completions").insert(NewRoutineCompletion(routine.id, childId, durationSeconds, stepsCompleted, routine.steps.size, points, Dates.today().toString()))
        }.onFailure { e -> if (e.message?.contains("23505") != true && e.message?.contains("duplicate", true) != true) throw e }
    }

    // ── Achievements ─────────────────────────────────────────────────────────

    suspend fun achievements(childIds: List<String>): List<AchievementBadge> {
        if (childIds.isEmpty()) return emptyList()
        return supabase.from("achievement_badges").select { filter { isIn("child_id", childIds) }; order("earned_at", Order.DESCENDING) }.decodeList()
    }

    suspend fun awardBadge(childId: String, def: BadgeDef) {
        supabase.from("achievement_badges").insert(AchievementBadge(childId = childId, badgeType = def.id, badgeName = def.englishName, badgeDescription = def.englishDescription, badgeIcon = def.icon))
    }

    /** Everything approved the family ever ticked, for streaks, badges and past weeks. */
    suspend fun allTimeCompletions(choreIds: List<String>): List<CompletionRef> {
        if (choreIds.isEmpty()) return emptyList()
        return supabase.from("chore_completions")
            .select(columns = io.github.jan.supabase.postgrest.query.Columns.list("chore_id", "week_start", "day_of_week", "status")) { filter { isIn("chore_id", choreIds) }; limit(10000) }
            .decodeList<CompletionRef>()
            .filter { it.status != "pending" }
    }

    // ── Google Play ──────────────────────────────────────────────────────────

    /** POST /api/google/verify with the parent token; returns the tier the server settled on. */
    suspend fun verifyPlayPurchase(purchaseToken: String, productId: String?): Result<String> {
        val token = accessToken ?: return Result.failure(IllegalStateException("Not signed in"))
        return runCatching {
            val body = buildMap<String, kotlinx.serialization.json.JsonElement> {
                put("purchaseToken", kotlinx.serialization.json.JsonPrimitive(purchaseToken))
                productId?.let { put("productId", kotlinx.serialization.json.JsonPrimitive(it)) }
            }
            val response = web.post("${BuildConfig.WEB_API_BASE}/api/google/verify") {
                contentType(ContentType.Application.Json); header("Authorization", "Bearer $token"); setBody(kotlinx.serialization.json.JsonObject(body))
            }
            val text = response.bodyAsText()
            if (response.status.value !in 200..299) error(errorMessage(text) ?: "Verification failed (${response.status.value})")
            SupabaseModule.json.parseToJsonElement(text).jsonObject["tier"]?.jsonPrimitive?.content ?: "unchanged"
        }
    }

    // ── helpers ──────────────────────────────────────────────────────────────

    private fun errorMessage(body: String): String? = runCatching {
        SupabaseModule.json.parseToJsonElement(body).jsonObject["error"]?.jsonPrimitive?.content
    }.getOrNull()

    private fun ByteArray.toHex() = joinToString("") { "%02x".format(it) }

    /** GoTrue errors come back as {msg} or {error_description}. */
    private fun authErrorMessage(body: String): String? = runCatching {
        val o = SupabaseModule.json.parseToJsonElement(body).jsonObject
        (o["msg"] ?: o["error_description"] ?: o["error"])?.jsonPrimitive?.content
    }.getOrNull()

    @Serializable
    private data class IdTokenBody(val provider: String, @SerialName("id_token") val idToken: String, val nonce: String)

    @Serializable
    private data class EnsureProfileBody(val familyName: String? = null)

    @Serializable
    private data class SignupBody(val email: String, val password: String, val familyName: String)

    @Serializable
    private data class ReviewBody(val completionId: String, val action: String)

    @Serializable
    private data class PushTokenRow(
        @SerialName("user_id") val userId: String,
        val token: String,
        val platform: String,
        val environment: String,
        @SerialName("updated_at") val updatedAt: String,
    )

    @Serializable
    private data class ChoresDoneBody(val childId: String, val weekStart: String, val dayOfWeek: Int)

    @Serializable
    private data class InviteCodeBody(val code: String)

    @Serializable
    private data class RedemptionBody(val redemptionId: String, val action: String)

    @Serializable
    private data class NewPendingCompletion(
        @SerialName("chore_id") val choreId: String,
        @SerialName("day_of_week") val dayOfWeek: Int,
        @SerialName("week_start") val weekStart: String,
        val status: String = "pending",
    )

    sealed class JoinError(message: String) : Exception(message) {
        data object NotFound : JoinError("not_found")
        data object OwnFamily : JoinError("own_family")
        data object Already : JoinError("already")
        data object NotPremium : JoinError("family_not_premium")
        data object TooManyAttempts : JoinError("too_many_attempts")
    }

    @Serializable
    private data class PaywallEventInsert(
        @SerialName("user_id") val userId: String,
        val source: String,
        val platform: String,
    )

    companion object {
        /** paywall_events.source is 1-40 characters. */
        fun paywallSource(source: String): String = source.trim().ifEmpty { "unknown" }.take(40)

        fun normalizeJoinCode(code: String): String = code.trim().lowercase()

        /** The RPC returns the owner's uuid as a JSON string, or null when the code matches no family. */
        fun parseOwnerId(body: String?): String? {
            val text = body?.trim().orEmpty()
            if (text.isEmpty() || text == "null") return null
            return text.removeSurrounding("\"").trim().takeIf { it.isNotEmpty() && it != "null" }
        }

        /** Maps the words join_family_with_code raises (in its message or hint) to what the UI shows. */
        fun joinErrorFor(e: Throwable): JoinError? {
            val text = buildString {
                append(e.message.orEmpty())
                (e as? PostgrestRestException)?.let { append(' ').append(it.hint.orEmpty()).append(' ').append(it.details?.toString().orEmpty()) }
            }
            return joinErrorForText(text)
        }

        fun joinErrorForText(text: String): JoinError? = when {
            "code_not_found" in text -> JoinError.NotFound
            "own_family" in text -> JoinError.OwnFamily
            "family_not_premium" in text -> JoinError.NotPremium
            "too_many_attempts" in text -> JoinError.TooManyAttempts
            "23505" in text || text.contains("duplicate", ignoreCase = true) -> JoinError.Already
            else -> null
        }
    }

    @Serializable
    private data class VacationUpsert(
        @SerialName("user_id") val userId: String,
        @SerialName("vacation_starts_on") val startsOn: String,
        @SerialName("vacation_ends_on") val endsOn: String,
    )

    @Serializable
    private data class VacationPeriodInsert(
        @SerialName("user_id") val userId: String,
        @SerialName("starts_on") val startsOn: String,
        @SerialName("ends_on") val endsOn: String,
    )

    @Serializable
    private data class SuggestBody(val childName: String, val childAge: Int?, val existingChoreNames: List<String>, val completionRate: Double)

    @Serializable
    private data class SuggestResponse(val suggestions: List<SuggestItem> = emptyList())

    @Serializable
    private data class SuggestItem(val name: String, val category: String = "", val icon: String = "📝", val rewardCents: Int = 0, val reason: String = "")
}

/** Google sign-in reached Supabase or our server and was refused; message is theirs when they gave one. */
class GoogleSignInError(message: String?) : Exception(message)
