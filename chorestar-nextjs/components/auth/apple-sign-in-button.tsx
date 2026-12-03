'use client'

import { useOAuthStart } from '@/components/auth/use-oauth-start'

/**
 * "Continue with Apple" for the web login and signup forms (the round trip is
 * in use-oauth-start.ts).
 *
 * Styled per Apple's guidelines: black on light surfaces, white on dark, the
 * Apple logo, no other colors.
 */
export function AppleSignInButton({ label = 'Continue with Apple' }: { label?: string }) {
  const { isLoading, start } = useOAuthStart('apple', 'Apple')

  return (
    <button
      type="button"
      onClick={start}
      disabled={isLoading}
      className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-black px-6 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gray-400 focus-visible:ring-offset-2 disabled:opacity-60 dark:bg-white dark:text-black"
    >
      <svg aria-hidden="true" viewBox="0 0 17 20" className="h-[18px] w-[18px] fill-current">
        <path d="M14.04 10.63c-.02-2.3 1.88-3.4 1.96-3.46-1.07-1.56-2.73-1.78-3.32-1.8-1.41-.14-2.76.83-3.48.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.15.76 1.1 1.67 2.34 2.86 2.3 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.23-.02 2.01-1.12 2.76-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.42-3.66ZM11.77 3.88c.63-.77 1.06-1.83.94-2.89-.91.04-2.01.61-2.66 1.37-.58.67-1.1 1.76-.96 2.8 1.01.08 2.05-.52 2.68-1.28Z" />
      </svg>
      {isLoading ? 'Opening Apple…' : label}
    </button>
  )
}

/** The "or" rule between the provider button and the email form. */
export function AuthDivider() {
  return (
    <div className="flex items-center gap-3 text-xs uppercase tracking-wide text-gray-500 dark:text-gray-400">
      <span className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
      or use email
      <span className="h-px flex-1 bg-gray-200 dark:bg-gray-700" />
    </div>
  )
}
