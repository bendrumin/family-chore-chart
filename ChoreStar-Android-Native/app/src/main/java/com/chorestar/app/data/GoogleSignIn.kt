package com.chorestar.app.data

import android.content.Context
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import androidx.credentials.exceptions.GetCredentialException
import androidx.credentials.exceptions.NoCredentialException
import com.chorestar.app.BuildConfig
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import kotlinx.serialization.Serializable
import java.security.MessageDigest
import java.security.SecureRandom

/**
 * Continue with Google (docs/SIGN-IN-WITH-GOOGLE.md). Credential Manager shows
 * Google's account sheet and returns an ID token addressed to the Web client;
 * ChoreStarRepository.signInWithGoogle trades it for a Supabase session.
 *
 * The nonce: Google puts SHA-256(raw) in the token, Supabase is sent the raw
 * value and checks the pair, so a token lifted from elsewhere can't be replayed.
 */
object GoogleSignIn {
    val isConfigured: Boolean get() = BuildConfig.GOOGLE_WEB_CLIENT_ID.isNotBlank()

    data class Token(val idToken: String, val rawNonce: String)

    sealed class Outcome {
        data class Success(val token: Token) : Outcome()
        /** The parent closed the sheet: say nothing. */
        data object Cancelled : Outcome()
        /** No Google account on the phone (or Play services missing). */
        data object NoAccount : Outcome()
        data class Failed(val message: String?) : Outcome()
    }

    fun newRawNonce(random: SecureRandom = SecureRandom()): String =
        ByteArray(32).also(random::nextBytes).joinToString("") { "%02x".format(it) }

    fun sha256Hex(value: String): String =
        MessageDigest.getInstance("SHA-256").digest(value.toByteArray()).joinToString("") { "%02x".format(it) }

    /** Needs an Activity context: the sheet is shown over it. */
    suspend fun requestToken(activityContext: Context): Outcome {
        val raw = newRawNonce()
        val option = GetSignInWithGoogleOption.Builder(BuildConfig.GOOGLE_WEB_CLIENT_ID)
            .setNonce(sha256Hex(raw))
            .build()
        val request = GetCredentialRequest.Builder().addCredentialOption(option).build()
        return try {
            val credential = CredentialManager.create(activityContext).getCredential(activityContext, request).credential
            if (credential is CustomCredential && credential.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL) {
                Outcome.Success(Token(GoogleIdTokenCredential.createFrom(credential.data).idToken, raw))
            } else Outcome.Failed(null)
        } catch (_: GetCredentialCancellationException) {
            Outcome.Cancelled
        } catch (_: NoCredentialException) {
            Outcome.NoAccount
        } catch (e: GetCredentialException) {
            Outcome.Failed(e.message)
        }
    }
}

/** POST /api/auth/ensure-profile's answer (the same route iOS calls after Sign in with Apple). */
@Serializable
data class EnsureProfileResponse(val created: Boolean = false, val needsFamilyName: Boolean = false)
