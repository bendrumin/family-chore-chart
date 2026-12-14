import { NextResponse } from 'next/server'
import { isCronAuthorized } from '@/lib/utils/cron-auth'
import { getStripe, STRIPE_PRICE_IDS, stripeEnv } from '@/lib/stripe'
import { checkBillingHealth, emailBillingHealth } from '@/lib/billing/checkout-alert'

export const dynamic = 'force-dynamic'

/**
 * GET /api/cron/billing-health (Vercel Cron, daily; vercel.json)
 *
 * Asks Stripe whether web checkout would work right now: the key is accepted,
 * both prices exist, are active subscription prices, are live in production,
 * and belong to ChoreStar (the Stripe account also holds KidCanvas). Emails
 * the founder when anything is wrong.
 *
 * ?dry=1 returns the result without emailing.
 */
export async function GET(request: Request) {
  if (!isCronAuthorized(request.headers.get('authorization'))) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 })
  }
  const dry = new URL(request.url).searchParams.get('dry') === '1'

  const problems = await checkBillingHealth({
    stripe: stripeEnv('STRIPE_SECRET_KEY') ? getStripe() : null,
    prices: { monthly: STRIPE_PRICE_IDS.monthly, annual: STRIPE_PRICE_IDS.annual },
    webhookSecret: stripeEnv('STRIPE_WEBHOOK_SECRET'),
    expectLive: process.env.VERCEL_ENV === 'production',
  })

  const emailed = problems.length > 0 && !dry ? await emailBillingHealth(problems) : false
  return NextResponse.json({ ok: problems.length === 0, problems, emailed })
}
