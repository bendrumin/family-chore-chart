package com.chorestar.app.data

import io.github.jan.supabase.auth.user.UserSession
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** Continue with Google: the nonce pair Supabase checks, and the answers the sign-in decodes. */
class GoogleSignInTest {
    @Test fun sha256IsLowercaseHexOfTheRawNonce() {
        // The FIPS 180-2 test vector: Google must carry exactly this form for Supabase to match.
        assertEquals("ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad", GoogleSignIn.sha256Hex("abc"))
    }

    @Test fun rawNoncesAreLongAndFresh() {
        val a = GoogleSignIn.newRawNonce()
        val b = GoogleSignIn.newRawNonce()
        assertEquals(64, a.length)
        assertTrue(a.all { it in "0123456789abcdef" })
        assertNotEquals(a, b)
        assertNotEquals(a, GoogleSignIn.sha256Hex(a))
    }

    @Test fun decodesTheIdTokenGrantIntoASession() {
        // Shape of GoTrue's POST /auth/v1/token?grant_type=id_token answer (values made up).
        val body = """
            {"access_token":"at","token_type":"bearer","expires_in":3600,"expires_at":1796300000,
             "refresh_token":"rt","user":{"id":"7c9f7999-7d6f-487a-a444-516543def0b6","aud":"authenticated",
             "role":"authenticated","email":"parent@example.com","app_metadata":{"provider":"google","providers":["google"]},
             "user_metadata":{"full_name":"Pat Lee","email_verified":true},"identities":[],
             "created_at":"2026-12-03T10:00:00Z","updated_at":"2026-12-03T10:00:00Z","is_anonymous":false},
             "weak_password":null}
        """.trimIndent()
        val session = SupabaseModule.json.decodeFromString(UserSession.serializer(), body)
        assertEquals("at", session.accessToken)
        assertEquals("rt", session.refreshToken)
        assertEquals(3600L, session.expiresIn)
        assertEquals("parent@example.com", session.user?.email)
    }

    @Test fun ensureProfileAnswer() {
        val fresh = SupabaseModule.json.decodeFromString(EnsureProfileResponse.serializer(), """{"created":true,"needsFamilyName":true}""")
        assertTrue(fresh.created && fresh.needsFamilyName)
        val returning = SupabaseModule.json.decodeFromString(EnsureProfileResponse.serializer(), """{"created":false,"needsFamilyName":false}""")
        assertFalse(returning.needsFamilyName)
    }
}
