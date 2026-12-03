'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'
import { ATTRIBUTION_COOKIE, getAttribution } from '@/lib/utils/attribution'

export type OAuthProvider = 'apple' | 'google'

/**
 * Starts a Supabase OAuth sign-in for the web login and signup forms. Supabase
 * sends the browser to the provider, the provider returns to Supabase, and
 * Supabase lands on /auth/callback, which makes the family on a first sign-in
 * (lib/auth/signup-profile.ts) and asks for a family name if it had to guess.
 *
 * The first-touch attribution in localStorage cannot survive that round trip,
 * so it rides a ten-minute cookie the callback reads and deletes.
 */
export function useOAuthStart(provider: OAuthProvider, providerName: string) {
  const [isLoading, setIsLoading] = useState(false)

  const start = async () => {
    setIsLoading(true)
    try {
      const attribution = getAttribution()
      if (attribution) {
        const secure = window.location.protocol === 'https:' ? '; Secure' : ''
        document.cookie = `${ATTRIBUTION_COOKIE}=${encodeURIComponent(JSON.stringify(attribution))}; Max-Age=600; Path=/; SameSite=Lax${secure}`
      }
      const { error } = await createClient().auth.signInWithOAuth({
        provider,
        options: { redirectTo: `${window.location.origin}/auth/callback?next=/dashboard` },
      })
      if (error) throw error
      // The browser is navigating to the provider; leave the spinner up.
    } catch (err) {
      console.error(`${providerName} sign-in failed to start:`, err)
      toast.error(`Could not reach ${providerName}. Please try again.`)
      setIsLoading(false)
    }
  }

  return { isLoading, start }
}
