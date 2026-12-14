import { Resend } from 'resend'
import type Stripe from 'stripe'
import { FROM } from '@/lib/admin/outreach-send'
import { getAdminEmails } from '@/lib/admin/is-admin'
import { checkRateLimit, recordAttempt } from '@/lib/utils/rate-limit'
import { renderAlertEmail, renderAlertText, type AlertEmail } from '@/lib/billing/alert-email'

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

const STRIPE_LOGS = 'https://dashboard.stripe.com/logs'
const STRIPE_PRICES = 'https://dashboard.stripe.com/prices'
const VERCEL_LOGS = 'https://vercel.com/ben-siegels-projects-81682bcc/family-chore-chart/logs'

/** The founder is in Central time; alerts read in local time with the zone shown. */
function when(d = new Date()): string {
  return d.toLocaleString('en-US', { timeZone: 'America/Chicago', dateStyle: 'medium', timeStyle: 'short' }) + ' CT'
}

/** The failure alert's content, separate from sending so it can be previewed. */
export function failureAlert(
  route: 'checkout' | 'portal',
  detail: { planType?: string; userId?: string; error: unknown },
  at = new Date()
): AlertEmail {
  const what = route === 'checkout' ? 'checkout' : 'the billing portal'
  return {
    badge: route === 'checkout' ? 'Checkout failing' : 'Billing portal failing',
    tone: 'red',
    title: route === 'checkout' ? 'A family could not start checkout' : 'A family could not open billing',
    lead: `Stripe returned an error when a family tried to open ${what}. They saw the "try again or email us" message, so nobody was charged.`,
    rows: [
      { label: 'Error', value: describe(detail.error), code: true },
      ...(detail.planType ? [{ label: 'Plan', value: detail.planType === 'annual' ? 'Yearly' : detail.planType === 'monthly' ? 'Monthly' : detail.planType }] : []),
      ...(detail.userId ? [{ label: 'Family ID', value: detail.userId, code: true }] : []),
      { label: 'When', value: when(at) },
    ],
    buttons: [
      { label: 'Open Stripe logs', href: STRIPE_LOGS },
      { label: 'Vercel logs', href: VERCEL_LOGS },
    ],
    footer: `You get at most one of these an hour for /api/stripe/${route}. Later failures in the same hour are only in the Vercel logs.`,
  }
}

/** The daily health check's email content. */
export function healthAlert(problems: string[], at = new Date()): AlertEmail {
  return {
    badge: 'Daily billing check',
    tone: 'amber',
    title: 'Web checkout is broken',
    lead: `This morning's check found ${problems.length === 1 ? 'a problem' : `${problems.length} problems`} with Stripe. Families on the web can't start a trial or subscribe until ${problems.length === 1 ? "it's" : "they're"} fixed. The iPhone and Android apps aren't affected.`,
    bullets: problems,
    rows: [{ label: 'Checked', value: when(at) }],
    buttons: [
      { label: 'Open Stripe prices', href: STRIPE_PRICES },
      { label: 'Vercel logs', href: VERCEL_LOGS },
    ],
    footer: 'This check runs every morning and emails only when something is wrong. To re-run it, call /api/cron/billing-health?dry=1 with the cron secret.',
  }
}

async function emailFounder(subject: string, alert: AlertEmail): Promise<boolean> {
  const to = getAdminEmails()[0]
  if (!process.env.RESEND_API_KEY || !to) return false
  const { error } = await new Resend(process.env.RESEND_API_KEY).emails.send({
    from: FROM,
    to,
    subject,
    html: renderAlertEmail(alert),
    text: renderAlertText(alert),
  })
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
    await emailFounder(`ChoreStar: Stripe ${route} is failing`, failureAlert(route, detail))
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
  return emailFounder('ChoreStar: web checkout is broken', healthAlert(problems))
}
