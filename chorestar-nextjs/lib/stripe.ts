import Stripe from 'stripe'

/**
 * A Stripe env value with stray whitespace and any trailing newline removed,
 * real or written out as the text "\n". The price IDs were saved with a
 * trailing newline, so Stripe answered every checkout with "No such price" and
 * the route returned a 500.
 */
export function stripeEnv(name: string): string {
  return (process.env[name] ?? '').replace(/(\\n)+$/, '').trim()
}

function getStripeClient() {
  const key = stripeEnv('STRIPE_SECRET_KEY')
  if (!key) {
    throw new Error('STRIPE_SECRET_KEY is not set in environment variables')
  }
  return new Stripe(key, { typescript: true })
}

let _stripe: Stripe | null = null

export function getStripe(): Stripe {
  if (!_stripe) {
    _stripe = getStripeClient()
  }
  return _stripe
}

// Lazy accessor — only throws when actually used, not at import time
export const stripe = new Proxy({} as Stripe, {
  get(_, prop) {
    return (getStripe() as any)[prop]
  },
})

export const STRIPE_PRICE_IDS = {
  monthly: stripeEnv('STRIPE_PRICE_MONTHLY'),
  annual: stripeEnv('STRIPE_PRICE_ANNUAL'),
} as const
