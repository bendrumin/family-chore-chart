export type PlanType = 'monthly' | 'annual'

export const PLAN_PRICES = {
  monthly: { amount: 4.99, label: 'Monthly' },
  annual: { amount: 49.99, label: 'Annual' },
} as const

const CHECKOUT_FALLBACK =
  "We couldn't open checkout just now. Please try again in a few minutes, or email hi@chorestar.app."
const PORTAL_FALLBACK =
  "We couldn't open billing just now. Please try again in a few minutes, or email hi@chorestar.app."

/**
 * POSTs to a billing route and returns the Stripe URL it hands back. The
 * route's own message (already written for families) is shown when there is
 * one; a network failure, an HTML error page, or a response with no URL gets
 * the fallback rather than a raw error.
 */
async function postForUrl(path: string, body: unknown, fallback: string): Promise<string> {
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
    })
  } catch {
    throw new Error(fallback)
  }
  const data = (await response.json().catch(() => null)) as { url?: string; error?: string } | null
  if (!response.ok || !data?.url) throw new Error(data?.error || fallback)
  return data.url
}

export async function createCheckoutSession(planType: PlanType): Promise<string> {
  return postForUrl('/api/stripe/checkout', { planType }, CHECKOUT_FALLBACK)
}

export async function createPortalSession(): Promise<string> {
  return postForUrl('/api/stripe/portal', undefined, PORTAL_FALLBACK)
}

export function formatPlanPrice(planType: PlanType): string {
  const plan = PLAN_PRICES[planType]
  if (planType === 'monthly') {
    return `$${plan.amount.toFixed(2)}/mo`
  } else if (planType === 'annual') {
    return `$${plan.amount.toFixed(2)}/yr`
  }
  return `$${plan.amount.toFixed(2)}`
}

export function getPlanSavings(planType: PlanType): string | null {
  if (planType === 'annual') {
    const monthlyCost = PLAN_PRICES.monthly.amount * 12
    const savings = monthlyCost - PLAN_PRICES.annual.amount
    return `Save $${savings.toFixed(2)}/year`
  }
  return null
}
