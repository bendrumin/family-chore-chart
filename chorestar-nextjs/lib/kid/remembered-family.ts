/**
 * The family code this device last signed a kid in with. A shared tablet
 * serves several siblings: when one logs out, the next one should land on the
 * PIN pad, not on a blank "enter your family code" form. Saved only after a
 * PIN is accepted, so a mistyped code is never remembered.
 *
 * /kid-login?change=1 forgets it (the "Different family?" link).
 */
const KEY = 'kidFamilyCode'

export function rememberFamilyCode(code: string): void {
  try {
    localStorage.setItem(KEY, code)
  } catch {
    // Private mode or storage full: the kid just types the code next time.
  }
}

export function rememberedFamilyCode(): string | null {
  try {
    return localStorage.getItem(KEY)
  } catch {
    return null
  }
}

export function forgetFamilyCode(): void {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Nothing to forget.
  }
}

export function kidLoginPath(code?: string | null): string {
  return code ? `/kid-login/${encodeURIComponent(code)}` : '/kid-login'
}
