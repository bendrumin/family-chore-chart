/**
 * Who asked not to get emails from Ben (email_opt_outs, migration 042).
 * Add someone with `npx tsx scripts/email-opt-out.ts add <email>`.
 *
 * Skipped for them: outreach campaigns, Compose notes, the New Year email, the
 * "before you go" note and the day-3 trial email. Still sent: messages about
 * their own account (a trial about to charge, kids or chores paused, invites,
 * password resets) and the weekly report, which has its own switch.
 *
 * Every read throws on failure, so a sender that can't see the list doesn't send.
 */
/* eslint-disable @typescript-eslint/no-explicit-any -- not in the generated types */

const PAGE = 1000

export const normalizeEmail = (email: string) => email.trim().toLowerCase()

export async function loadOptOuts(admin: any): Promise<Set<string>> {
  const out = new Set<string>()
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin.from('email_opt_outs').select('email').order('email').range(from, from + PAGE - 1)
    if (error) throw new Error(`email_opt_outs: ${error.message}`)
    for (const r of data ?? []) out.add(normalizeEmail(r.email))
    if ((data ?? []).length < PAGE) return out
  }
}

export async function hasOptedOut(admin: any, email: string): Promise<boolean> {
  const { data, error } = await admin.from('email_opt_outs').select('email').eq('email', normalizeEmail(email)).limit(1)
  if (error) throw new Error(`email_opt_outs: ${error.message}`)
  return (data ?? []).length > 0
}
