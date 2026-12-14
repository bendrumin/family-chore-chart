import { Resend } from 'resend'
import type Stripe from 'stripe'
import { FROM } from '@/lib/admin/outreach-send'
import { getAdminEmails } from '@/lib/admin/is-admin'
import { checkRateLimit, recordAttempt } from '@/lib/utils/rate-limit'

/**
 * Web checkout failed on every attempt from February to December 2026 (the
 * price IDs carried a trailing newline) and nobody knew until a family
 * emailed. These tell the founder the same day instead: an email when a
 * checkout or portal request errors, and a daily check that Stripe still
 * accepts the key and both prices.
 */

/** What families see when checkout can't open. No error details. */
export const CHECKOUT_ERROR_MESSAGE =
  "We couldn't open checkout just now. We've been notified and are looking into it. Please try again in a few minutes, or email hi@chorestar.app."

export const PORTAL_ERROR_MESSAGE =
  "We couldn't open billing just now. We've been notified and are looking into it. Please try again in a few minutes, or email hi@chorestar.app."

const ALERT_LIMIT = { interval: 60 * 60 * 1000, maxAttempts: 1 }

function describe(err: unknown): string {
  if (err && typeof err === 'object') {
    const e = err as { type?: string; code?: string; message?: string }
    return [e.type, e.code, e.message].filter(Boolean).join(' | ') || String(err)
  }
  return String(err)
}

async function emailFounder(subject: string, text: string): Promise<boolean> {
  const to = getAdminEmails()[0]
  if (!process.env.RESEND_API_KEY || !to) return false
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({ from: FROM, to, subject, text })
  if (error) console.error('[billing-alert] email failed:', error)
  return !error
}

/**
 * Emails the founder that a billing route failed, at most once an hour per
 * route so an outage sends one email, not one per family. Never throws: the
 * family's response must not depend on the alert.
 */
export async function alertBillingFailure(
  route: 'checkout' | 'portal',
  detail: { planType?: string; userId?: string; error: unknown }
): Promise<void> {
  try {
    const key = `billing-alert:${route}`
    const { allowed } = await checkRateLimit(key, ALERT_LIMIT)
    if (!allowed) return
    await recordAttempt(key, ALERT_LIMIT)
    await emailFounder(
      `ChoreStar: Stripe ${route} is failing`,
      [
        `A family just got an error from /api/stripe/${route}.`,
        '',
        `Error: ${describe(detail.error)}`,
        detail.planType ? `Plan: ${detail.planType}` : '',
        detail.userId ? `Family: ${detail.userId}` : '',
        `Time: ${new Date().toISOString()}`,
        '',
        'Further failures in the next hour will not send another email. Check Vercel logs for every occurrence.',
      ].filter((l) => l !== '').join('\n')
    )
  } catch (err) {
    console.error('[billing-alert] could not send alert:', err)
  }
}

export interface BillingHealthInput {
  stripe: Pick<Stripe, 'prices'> | null
  prices: Record<string, string>
  webhookSecret: string
  /** Production must be on live keys and live prices. */
  expectLive: boolean
}

/** Every reason web checkout would fail right now; empty when healthy. */
export async function checkBillingHealth(input: BillingHealthInput): Promise<string[]> {
  const problems: string[] = []
  if (!input.stripe) return ['STRIPE_SECRET_KEY is not set']
  if (!input.webhookSecret) problems.push('STRIPE_WEBHOOK_SECRET is not set, so paid families never turn Premium')
  for (const [plan, id] of Object.entries(input.prices)) {
    if (!id) {
      problems.push(`${plan}: no price ID is set`)
      continue
    }
    try {
      const price = await input.stripe.prices.retrieve(id, { expand: ['product'] })
      const product = price.product as Stripe.Product | string
      const name = typeof product === 'string' ? '' : product.name
      if (!price.active) problems.push(`${plan}: price ${id} is archived in Stripe`)
      if (!price.recurring) problems.push(`${plan}: price ${id} is not a subscription price`)
      if (input.expectLive && !price.livemode) problems.push(`${plan}: price ${id} is a test-mode price`)
      if (name && !/chorestar/i.test(name)) problems.push(`${plan}: price ${id} belongs to "${name}", not ChoreStar`)
    } catch (err) {
      problems.push(`${plan}: Stripe rejected price ${id}: ${describe(err)}`)
    }
  }
  return problems
}

export async function emailBillingHealth(problems: string[]): Promise<boolean> {
  return emailFounder(
    'ChoreStar: web checkout is broken',
    [
      'The daily billing check found problems. Families on the web cannot start a trial or subscribe until these are fixed:',
      '',
      ...problems.map((p) => `- ${p}`),
      '',
      'Re-run: GET /api/cron/billing-health?dry=1 with the cron secret.',
    ].join('\n')
  )
}
