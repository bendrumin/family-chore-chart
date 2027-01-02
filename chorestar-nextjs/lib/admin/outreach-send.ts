import { Resend } from 'resend'
import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'
import { analyzePowerUsers, type PowerUserReport, type PowerUserStat } from '@/lib/admin/power-users'
import {
  OUTREACH_CAMPAIGNS,
  OUTREACH_PRESETS,
  resolveCampaignRecipients,
} from '@/lib/admin/outreach-campaigns'
import { getRecipientSubject } from '@/lib/admin/outreach-subject'
import { loadOptOuts } from '@/lib/admin/email-opt-outs'
import { getManualSendLogBatch } from '@/lib/admin/manual-send-logs'

export const FROM = 'Ben Siegel <hi@chorestar.app>'
export const REPLY_TO = 'hi@chorestar.app'

export interface OutreachPreviewItem {
  campaign: string
  email: string
  familyName: string
  subject: string
  text: string
}

export interface OutreachSendResult {
  campaign: string
  email: string
  familyName: string
  success: boolean
  resendId?: string
  error?: string
}

/** Campaign sends skip anyone we emailed, by any campaign or cron, within this many days. */
export const CAMPAIGN_COOLDOWN_DAYS = 14

const LOG_PAGE = 1000

export async function loadSentEmailKeys(admin: SupabaseClient<Database>): Promise<Set<string>> {
  return (await loadSendLog(admin)).keys
}

/** `campaign:email` keys for every send, plus the addresses emailed within the cooldown. */
async function loadSendLog(admin: SupabaseClient<Database>): Promise<{ keys: Set<string>; recent: Set<string> }> {
  // A response stops at 1000 rows without saying so, and a send missing from
  // here is a family emailed twice. Oldest first, so a new send lands at the end.
  const rows: unknown[] = []
  for (let from = 0; ; from += LOG_PAGE) {
    const { data, error } = await (admin as SupabaseClient)
      .from('outreach_sent_log' as 'profiles')
      .select('campaign, email, sent_at')
      .order('sent_at')
      .order('id')
      .range(from, from + LOG_PAGE - 1)

    if (error) {
      if (error.message.includes('does not exist') || error.code === '42P01') {
        throw new Error('OUTREACH_TABLE_MISSING')
      }
      throw error
    }
    rows.push(...(data ?? []))
    if ((data ?? []).length < LOG_PAGE) break
  }

  const keys = new Set<string>()
  const recent = new Set<string>()
  const cutoff = Date.now() - CAMPAIGN_COOLDOWN_DAYS * 86_400_000
  for (const row of rows) {
    const r = row as { campaign: string; email: string; sent_at: string | null }
    keys.add(`${r.campaign}:${r.email.toLowerCase()}`)
    if (r.sent_at && new Date(r.sent_at).getTime() > cutoff) recent.add(r.email.toLowerCase())
  }
  return { keys, recent }
}

export async function logOutreachSend(
  admin: SupabaseClient<Database>,
  entry: { campaign: string; email: string; familyName: string; resendId: string }
) {
  const { error } = await (admin as SupabaseClient)
    .from('outreach_sent_log' as 'profiles')
    .insert({
      campaign: entry.campaign,
      email: entry.email,
      family_name: entry.familyName,
      resend_id: entry.resendId,
    } as never)

  if (error) throw error
}

export async function logManualSendBatch(
  admin: SupabaseClient<Database>,
  batchId: string
): Promise<{ added: number; skipped: number; total: number; empty?: boolean; hint?: string }> {
  const batch = getManualSendLogBatch(batchId)
  if (!batch) throw new Error(`Unknown batch: ${batchId}`)

  if (!batch.entries.length) {
    return {
      added: 0,
      skipped: 0,
      total: 0,
      empty: true,
      hint: batch.hint,
    }
  }

  let sentKeys: Set<string>
  try {
    sentKeys = await loadSentEmailKeys(admin)
  } catch (err) {
    if (err instanceof Error && err.message === 'OUTREACH_TABLE_MISSING') throw err
    sentKeys = new Set()
  }

  let added = 0
  let skipped = 0

  for (const entry of batch.entries) {
    const key = `${entry.campaign}:${entry.email.toLowerCase()}`
    if (sentKeys.has(key)) {
      skipped++
      continue
    }
    await logOutreachSend(admin, {
      campaign: entry.campaign,
      email: entry.email,
      familyName: entry.familyName,
      resendId: 'manual',
    })
    sentKeys.add(key)
    added++
  }

  return { added, skipped, total: batch.entries.length }
}

export async function getOutreachSentHistory(admin: SupabaseClient<Database>) {
  const { data, error } = await (admin as SupabaseClient)
    .from('outreach_sent_log' as 'profiles')
    .select('id, campaign, email, family_name, resend_id, sent_at')
    .order('sent_at', { ascending: false })
    .limit(100)

  if (error) {
    if (error.message.includes('does not exist') || error.code === '42P01') {
      return { rows: [], tableMissing: true }
    }
    throw error
  }

  return { rows: data || [], tableMissing: false }
}

function buildPreviews(
  report: PowerUserReport,
  campaignId: string,
  sentKeys: Set<string>,
  optedOut: Set<string>,
  stepEmails?: string[],
  force?: boolean,
  recentlyEmailed?: Set<string>
): OutreachPreviewItem[] {
  const campaign = OUTREACH_CAMPAIGNS[campaignId]
  if (!campaign) return []

  return resolveCampaignRecipients(report, campaignId, sentKeys, { stepEmails, force, recentlyEmailed, optedOut }).map((user) => ({
    campaign: campaignId,
    email: user.email,
    familyName: user.familyName,
    subject: getRecipientSubject(campaignId, campaign, user),
    text: campaign.text(user),
  }))
}

export async function previewOutreach(
  admin: SupabaseClient<Database>,
  options: { campaign?: string; preset?: string; force?: boolean }
): Promise<{ report: PowerUserReport; previews: OutreachPreviewItem[]; tableMissing?: boolean }> {
  const report = await analyzePowerUsers(admin)
  let sentKeys = new Set<string>()
  let recent = new Set<string>()
  let tableMissing = false
  try {
    ;({ keys: sentKeys, recent } = await loadSendLog(admin))
  } catch (e) {
    if (e instanceof Error && e.message === 'OUTREACH_TABLE_MISSING') {
      tableMissing = true
    } else {
      throw e
    }
  }

  const optedOut = await loadOptOuts(admin)
  const previews: OutreachPreviewItem[] = []

  if (options.preset) {
    const preset = OUTREACH_PRESETS[options.preset]
    if (!preset) throw new Error(`Unknown preset: ${options.preset}`)
    for (const step of preset.steps) {
      const stepPreviews = buildPreviews(report, step.campaign, sentKeys, optedOut, step.emails, options.force, recent)
      // One email per family per run: a family two steps both match gets only the first.
      const taken = new Set(previews.map((p) => p.email.toLowerCase()))
      previews.push(...stepPreviews.filter((p) => !taken.has(p.email.toLowerCase())))
    }
  } else if (options.campaign) {
    previews.push(...buildPreviews(report, options.campaign, sentKeys, optedOut, undefined, options.force, recent))
  }

  return { report, previews, tableMissing }
}

async function sendOne(resend: Resend, user: PowerUserStat, campaignId: string) {
  const campaign = OUTREACH_CAMPAIGNS[campaignId]
  const result = await resend.emails.send({
    from: FROM,
    to: user.email,
    replyTo: REPLY_TO,
    subject: getRecipientSubject(campaignId, campaign, user),
    text: campaign.text(user),
  })
  // Resend v6 resolves { data: null, error } on failure instead of throwing.
  if (result.error) throw new Error(`Resend send failed: ${result.error.name}: ${result.error.message}`)
  return result.data?.id || 'ok'
}

export async function sendOutreach(
  admin: SupabaseClient<Database>,
  options: { campaign?: string; preset?: string; force?: boolean }
): Promise<{
  results: OutreachSendResult[]
  tableMissing?: boolean
}> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) throw new Error('RESEND_API_KEY is not configured')

  const { report, previews, tableMissing } = await previewOutreach(admin, options)
  if (tableMissing) {
    return { results: [], tableMissing: true }
  }

  if (!previews.length) {
    return { results: [] }
  }

  const resend = new Resend(apiKey)
  const results: OutreachSendResult[] = []

  for (const preview of previews) {
    const user = report.allUsers.find((u) => u.email === preview.email)
    if (!user) continue

    try {
      const resendId = await sendOne(resend, user, preview.campaign)
      await logOutreachSend(admin, {
        campaign: preview.campaign,
        email: preview.email,
        familyName: preview.familyName,
        resendId,
      })
      results.push({
        campaign: preview.campaign,
        email: preview.email,
        familyName: preview.familyName,
        success: true,
        resendId,
      })
      await new Promise((r) => setTimeout(r, 500))
    } catch (err) {
      results.push({
        campaign: preview.campaign,
        email: preview.email,
        familyName: preview.familyName,
        success: false,
        error: err instanceof Error ? err.message : 'Send failed',
      })
    }
  }

  return { results }
}
