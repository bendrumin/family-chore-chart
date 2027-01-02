/**
 * Accounts that are ours rather than a family's: the App Review demo and other
 * @chorestar.app logins, and bsiegel13+anything throwaways. The admin numbers
 * leave them out. Ben's own family (no +) is a real one and counts.
 *
 * New test accounts should use one of these, so they never look like growth.
 */
export function isTestAccount(email: string | null | undefined): boolean {
  const e = (email ?? '').trim().toLowerCase()
  return e.endsWith('@chorestar.app') || /^bsiegel13\+[^@]*@gmail\.com$/.test(e)
}
