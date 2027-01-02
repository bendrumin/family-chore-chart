/**
 * Unit tests for the email opt-out list.
 * Run with `npm run test:unit`.
 */
import assert from 'node:assert/strict'
import { hasOptedOut, loadOptOuts } from './email-opt-outs'
import { OUTREACH_CAMPAIGNS, resolveCampaignRecipients } from './outreach-campaigns'
import { loadSentEmailKeys } from './outreach-send'
import { sendRenewalOffEmail } from '../engagement/renewal-off'

/** Just enough of the Supabase client: rows per table, with eq and range. */
function fake(tables: Record<string, any[]>, failing: string[] = []): any { // eslint-disable-line @typescript-eslint/no-explicit-any
  return {
    from(table: string) {
      let rows = tables[table] ?? []
      const result = () => failing.includes(table) ? { data: null, error: { message: 'down' } } : { data: rows, error: null }
      const q: any = { // eslint-disable-line @typescript-eslint/no-explicit-any
        select: () => q,
        order: () => q,
        eq: (c: string, v: unknown) => { rows = rows.filter((r) => r[c] === v); return q },
        range: async (a: number, b: number) => { rows = rows.slice(a, b + 1); return result() },
        limit: async () => result(),
        maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
      }
      return q
    },
  }
}

async function main() {
  // Reading the list
  const many = Array.from({ length: 1001 }, (_, i) => ({ email: `p${i}@x.com` }))
  assert.equal((await loadOptOuts(fake({ email_opt_outs: many }))).size, 1001, 'reads past the 1000-row page')
  const db = fake({ email_opt_outs: [{ email: 'stop@x.com' }] })
  assert.equal(await hasOptedOut(db, ' Stop@X.com '), true, 'case and spaces do not matter')
  assert.equal(await hasOptedOut(db, 'other@x.com'), false)
  const down = fake({}, ['email_opt_outs'])
  await assert.rejects(loadOptOuts(down), /email_opt_outs/)
  await assert.rejects(hasOptedOut(down, 'a@x.com'), /email_opt_outs/)

  // The sent log has the same 1000-row page; a missed row is a second email
  const sends = many.map((r) => ({ campaign: 'c', email: r.email, sent_at: '2026-01-01T00:00:00Z' }))
  const keys = await loadSentEmailKeys(fake({ outreach_sent_log: sends }))
  assert.equal(keys.size, 1001)
  assert.ok(keys.has('c:p1000@x.com'))
  await assert.rejects(loadSentEmailKeys(fake({}, ['outreach_sent_log'])))

  // Campaigns: not even force or a hand-picked list gets past it
  const user = { email: 'Stop@x.com' }
  const report = { allUsers: [user] } as never
  const id = Object.keys(OUTREACH_CAMPAIGNS)[0]
  const original = OUTREACH_CAMPAIGNS[id].selectRecipients
  OUTREACH_CAMPAIGNS[id].selectRecipients = () => [user] as never
  const pick = (optedOut: Set<string>) =>
    resolveCampaignRecipients(report, id, new Set(), { force: true, stepEmails: ['stop@x.com'], optedOut }).length
  assert.equal(pick(new Set()), 1)
  assert.equal(pick(new Set(['stop@x.com'])), 0)
  OUTREACH_CAMPAIGNS[id].selectRecipients = original

  // "Before you go": stops before building or sending anything
  process.env.RESEND_API_KEY = 'test-not-a-key'
  const profiles = [{ id: 'u1', email: 'Stop@x.com' }]
  assert.equal(await sendRenewalOffEmail(fake({ profiles, email_opt_outs: [{ email: 'stop@x.com' }] }), 'u1', null), 'opted-out')
  const log = console.error
  console.error = () => {}
  assert.equal(await sendRenewalOffEmail(fake({ profiles }, ['email_opt_outs']), 'u1', null), 'failed', 'an unreadable list means no email')
  console.error = log

  console.log('email opt-outs: all ok')
}

main().catch((err) => { console.error(err); process.exit(1) })
