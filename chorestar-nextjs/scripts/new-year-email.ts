/**
 * The New Year's Day email (lib/year-review/new-year-email.ts). Run locally,
 * since reading every family's year takes a few minutes and a cron has 60s.
 *
 *   npx tsx scripts/new-year-email.ts plan                  counts only, sends nothing
 *   npx tsx scripts/new-year-email.ts plan --as-of 2027-01-01T15:00:00Z   the same, skips as of then
 *   npx tsx scripts/new-year-email.ts test <to>             both versions to <to>; the recap
 *                                                           is <to>'s own family when it has one
 *   npx tsx scripts/new-year-email.ts send --confirm [--limit N] [--only recap|fresh] [--report <to>]
 *
 * send only runs in January of the following year. --report emails the counts when done.
 *
 * send logs each email to outreach_sent_log as new-year-<year> and skips
 * anyone already logged, so a stopped run can be started again. Before any
 * send, one signed link is fetched from production: a 404 means the local key
 * doesn't sign links the way the site checks them, and nothing goes out.
 */
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { Resend } from 'resend'
config({ path: '.env.local', quiet: true })
// The anon and service keys in .env.local can end in a literal "\n".
for (const k of ['SUPABASE_SERVICE_KEY', 'SUPABASE_SERVICE_ROLE_KEY']) {
  if (process.env[k]) process.env[k] = process.env[k]!.trim().replace(/\\n$/, '')
}

import { loadFamilyYear } from '../lib/year-review/load'
import { yearReviewUrl } from '../lib/year-review/token-core'
import { freshStartEmail, recapEmail, NEW_YEAR_CAMPAIGN } from '../lib/year-review/new-year-email'
import { resendIdOrThrow } from '../lib/reports/weekly-report'
import { FROM, REPLY_TO } from '../lib/admin/outreach-send'
import { loadOptOuts } from '../lib/admin/email-opt-outs'
import { fetchAll } from '../lib/engagement/usage'
import { SEND_BEFORE_END_DAYS } from '../lib/engagement/renewal-off'

/* eslint-disable @typescript-eslint/no-explicit-any */
const YEAR = 2026
const ORIGIN = 'https://chorestar.app'
const key = process.env.SUPABASE_SERVICE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''
const admin: any = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(), key, { auth: { persistSession: false } })
const arg = (name: string) => { const i = process.argv.indexOf(name); return i > 0 ? process.argv[i + 1] : undefined }

/** Test, demo and founder accounts, and addresses that can't receive mail. */
function excluded(email: string): string | null {
  const e = email.toLowerCase()
  if (/^bsiegel13(\+[^@]*)?@gmail\.com$/.test(e)) return 'founder or test'
  if (e.endsWith('@chorestar.app')) return 'founder or test'
  if (/@(example\.(com|org)|test\.com|privaterelay\.invalid)$/.test(e)) return 'not deliverable'
  return null
}

interface Family { id: string; email: string; familyName: string | null; kidLoginCode: string | null }

/**
 * Families whose held-back "before you go" email (api/cron/renewal-off, daily
 * at 15:00 UTC, the hour this runs) goes out today: they get that one, not two
 * founder emails an hour apart. Today = Premium ends within
 * SEND_BEFORE_END_DAYS (plus an hour of slack for a long run) but did not
 * already a day ago, and renewal was not switched back on since.
 */
/** --as-of <ISO> lets plan preview a later day's skips (e.g. the Jan 1 run). */
function asOf(): Date { const v = arg('--as-of'); return v ? new Date(v) : new Date() }

async function renewalOffToday(now = new Date()): Promise<Set<string>> {
  const DAY = 86_400_000
  const { data, error } = await admin.from('apple_notifications')
    .select('user_id, created_at, expires_at')
    .eq('environment', 'Production').eq('action', 'renewal-off-email:deferred')
    .gte('created_at', new Date(now.getTime() - 60 * DAY).toISOString())
  if (error) throw error
  const latest = new Map<string, { created_at: string; expires_at: string | null }>()
  for (const r of data ?? []) {
    if (!r.user_id) continue
    const prev = latest.get(r.user_id)
    if (!prev || r.created_at > prev.created_at) latest.set(r.user_id, r)
  }
  const out = new Set<string>()
  for (const [userId, r] of latest) {
    if (!r.expires_at) continue
    const left = new Date(r.expires_at).getTime() - now.getTime()
    if (left <= (SEND_BEFORE_END_DAYS - 1) * DAY || left > SEND_BEFORE_END_DAYS * DAY + 3_600_000) continue
    const { data: later } = await admin.from('apple_notifications').select('notification_type, subtype')
      .eq('user_id', userId).gt('created_at', r.created_at)
    const cameBack = (later ?? []).some((n: any) => n.subtype === 'AUTO_RENEW_ENABLED' || n.notification_type === 'DID_RENEW')
    if (!cameBack) out.add(userId)
  }
  return out
}

async function families(): Promise<{ list: Family[]; skipped: Record<string, number> }> {
  const profiles: any[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin.from('profiles').select('id, email, family_name, kid_login_code').range(from, from + 999)
    if (error) throw error
    profiles.push(...data)
    if (data.length < 1000) break
  }
  const { data: members } = await admin.from('family_members').select('user_id, family_id')
  const coParents = new Set((members ?? []).filter((m: any) => m.user_id !== m.family_id).map((m: any) => m.user_id))
  const skipped: Record<string, number> = {}
  const skip = (why: string) => { skipped[why] = (skipped[why] ?? 0) + 1 }
  const renewalOff = await renewalOffToday(asOf())
  const optedOut = await loadOptOuts(admin)
  const list: Family[] = []
  for (const p of profiles) {
    if (!p.email) { skip('no email'); continue }
    if (optedOut.has(p.email.trim().toLowerCase())) { skip('opted out'); continue }
    if (renewalOff.has(p.id)) { skip('renewal-off email today'); continue }
    if (coParents.has(p.id)) { skip('co-parent (the owner gets it)'); continue }
    const why = excluded(p.email)
    if (why) { skip(why); continue }
    list.push({ id: p.id, email: p.email, familyName: p.family_name, kidLoginCode: p.kid_login_code })
  }
  return { list, skipped }
}

async function build(f: Family) {
  const review = await loadFamilyYear(admin, f.id, YEAR)
  if (review.eligible) return { kind: 'recap' as const, ...recapEmail(review, yearReviewUrl(f.id, YEAR, ORIGIN)), url: yearReviewUrl(f.id, YEAR, ORIGIN) }
  const { count } = await admin.from('children').select('id', { count: 'exact', head: true }).eq('user_id', f.id)
  return { kind: 'fresh' as const, ...freshStartEmail({ year: YEAR, hasKids: (count ?? 0) > 0, kidLoginCode: f.kidLoginCode, origin: ORIGIN }), url: null }
}

async function linkWorks(url: string) {
  const res = await fetch(url, { redirect: 'manual' })
  if (res.status !== 200) throw new Error(`A signed recap link returned ${res.status} on production. Nothing sent.`)
}

async function send(to: string, subject: string, text: string, html: string): Promise<string> {
  const result = await new Resend(process.env.RESEND_API_KEY!.trim()).emails.send({ from: FROM, to, replyTo: REPLY_TO, subject, text, html })
  return resendIdOrThrow(result as any)
}

async function main() {
  const mode = process.argv[2] ?? 'plan'
  const campaign = NEW_YEAR_CAMPAIGN(YEAR)

  if (mode === 'test') {
    const to = process.argv[3]
    if (!to) throw new Error('test needs an address')
    const { data: own } = await admin.from('profiles').select('id, email, family_name, kid_login_code').ilike('email', to).maybeSingle()
    const fam: Family | null = own ? { id: own.id, email: own.email, familyName: own.family_name, kidLoginCode: own.kid_login_code } : null
    const recap = fam ? await build(fam) : null
    if (recap?.kind === 'recap') {
      await linkWorks(recap.url!)
      console.log('recap link opens on production')
      console.log('sent recap', await send(to, `[Test] ${recap.subject}`, recap.text, recap.html))
    } else {
      console.log(`${to} has no family with a recap, so only the fresh start version was sent`)
    }
    const fresh = freshStartEmail({ year: YEAR, hasKids: true, kidLoginCode: fam?.kidLoginCode ?? null, origin: ORIGIN })
    console.log('sent fresh start', await send(to, `[Test] ${fresh.subject}`, fresh.text, fresh.html))
    return
  }

  const started = Date.now()
  const { list, skipped } = await families()
  // Throws on failure: without the whole list, people would be emailed again.
  const logged = await fetchAll<{ email: string }>((from, to) =>
    admin.from('outreach_sent_log').select('email').eq('campaign', campaign).order('sent_at').order('id').range(from, to))
  const already = new Set(logged.map((r) => r.email.toLowerCase()))
  const only = arg('--only')
  const limit = Number(arg('--limit') ?? Infinity)

  if (mode === 'plan') {
    const counts = { recap: 0, fresh: 0, alreadySent: 0 }
    for (const f of list) {
      if (already.has(f.email.toLowerCase())) { counts.alreadySent++; continue }
      counts[(await build(f)).kind]++
    }
    console.log({ families: list.length, ...counts, skipped, seconds: Math.round((Date.now() - started) / 1000) })
    return
  }

  if (mode !== 'send' || !process.argv.includes('--confirm')) throw new Error('send needs --confirm')
  // Scheduled for New Year's Day; never a stale recap from a leftover job.
  const now = new Date()
  if (now.getFullYear() !== YEAR + 1 || now.getMonth() !== 0) throw new Error(`send only runs in January ${YEAR + 1}`)
  let sent = 0, checked = false
  const result = { recap: 0, fresh: 0, failed: 0 }
  for (const f of list) {
    if (sent >= limit) break
    if (already.has(f.email.toLowerCase())) continue
    const email = await build(f)
    if (only && only !== email.kind) continue
    if (!checked && email.url) { await linkWorks(email.url); checked = true }
    try {
      const id = await send(f.email, email.subject, email.text, email.html)
      const { error: logError } = await admin.from('outreach_sent_log').insert({ campaign, email: f.email, family_name: f.familyName, resend_id: id })
      if (logError) console.error('sent but not logged, fix before any re-run:', f.id, id, logError.message)
      result[email.kind]++
      sent++
    } catch (err) {
      result.failed++
      console.error('failed', f.id, (err as Error).message)
    }
    await new Promise((r) => setTimeout(r, 600)) // Resend allows 2 requests a second
  }
  const summary = { ...result, seconds: Math.round((Date.now() - started) / 1000) }
  console.log(summary)
  const reportTo = arg('--report')
  if (reportTo) {
    const lines = [`Recaps sent: ${result.recap}`, `Fresh start sent: ${result.fresh}`, `Failed: ${result.failed}`, `Took ${Math.round(summary.seconds / 60)} min`, '', 'Log: ~/Library/Logs/chorestar-new-year-email.log']
    await send(reportTo, `New Year email sent: ${result.recap + result.fresh} families`, lines.join('\n'), `<pre style="font:15px/1.5 -apple-system,sans-serif">${lines.join('\n')}</pre>`)
  }
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1) })
