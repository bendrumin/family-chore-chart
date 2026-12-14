/**
 * Unit tests for checkBillingHealth: the daily check that web checkout would
 * work. Run with `npm run test:unit`.
 */
import assert from 'node:assert/strict'
import { checkBillingHealth, type BillingHealthInput } from './checkout-alert'

type FakePrice = { active: boolean; recurring: object | null; livemode: boolean; product: { name: string } }
const good: FakePrice = { active: true, recurring: { interval: 'month' }, livemode: true, product: { name: 'ChoreStar Premium Monthly' } }

function fakeStripe(prices: Record<string, FakePrice>): BillingHealthInput['stripe'] {
  return {
    prices: {
      retrieve: async (id: string) => {
        if (!prices[id]) throw Object.assign(new Error(`No such price: '${id}'`), { type: 'StripeInvalidRequestError', code: 'resource_missing' })
        return prices[id]
      },
    },
  } as unknown as BillingHealthInput['stripe']
}

const base = (over: Partial<BillingHealthInput> = {}): BillingHealthInput => ({
  stripe: fakeStripe({ price_m: good, price_y: { ...good, product: { name: 'ChoreStar Premium Annual' } } }),
  prices: { monthly: 'price_m', annual: 'price_y' },
  webhookSecret: 'whsec_x',
  expectLive: true,
  ...over,
})

let passed = 0
let failed = 0
async function t(name: string, fn: () => Promise<void>) {
  try {
    await fn()
    passed++
    console.log(`  ok    ${name}`)
  } catch (err) {
    failed++
    console.log(`  FAIL  ${name}\n        ${(err as Error).message}`)
  }
}

;(async () => {
  console.log('checkBillingHealth')
  await t('healthy setup has no problems', async () => {
    assert.deepEqual(await checkBillingHealth(base()), [])
  })
  await t('missing key is the only problem reported', async () => {
    assert.deepEqual(await checkBillingHealth(base({ stripe: null })), ['STRIPE_SECRET_KEY is not set'])
  })
  await t('a price Stripe does not know (the Feb-Dec 2026 outage) is reported', async () => {
    const p = await checkBillingHealth(base({ prices: { monthly: 'price_m\n', annual: 'price_y' } }))
    assert.equal(p.length, 1)
    assert.match(p[0], /monthly: Stripe rejected price/)
  })
  await t('empty price ID is reported', async () => {
    const p = await checkBillingHealth(base({ prices: { monthly: '', annual: 'price_y' } }))
    assert.deepEqual(p, ['monthly: no price ID is set'])
  })
  await t('archived, one-time, test-mode and KidCanvas prices are each reported', async () => {
    const p = await checkBillingHealth(base({
      stripe: fakeStripe({ price_m: { active: false, recurring: null, livemode: false, product: { name: 'KidCanvas Family' } }, price_y: good }),
    }))
    assert.equal(p.length, 4)
    assert.ok(p.some((x) => /archived/.test(x)))
    assert.ok(p.some((x) => /not a subscription/.test(x)))
    assert.ok(p.some((x) => /test-mode/.test(x)))
    assert.ok(p.some((x) => /KidCanvas/.test(x)))
  })
  await t('test-mode prices are fine outside production', async () => {
    const p = await checkBillingHealth(base({ expectLive: false, stripe: fakeStripe({ price_m: { ...good, livemode: false }, price_y: { ...good, livemode: false } }) }))
    assert.deepEqual(p, [])
  })
  await t('missing webhook secret is reported', async () => {
    const p = await checkBillingHealth(base({ webhookSecret: '' }))
    assert.equal(p.length, 1)
    assert.match(p[0], /STRIPE_WEBHOOK_SECRET/)
  })
  console.log(`\n${passed} passed, ${failed} failed`)
  if (failed) process.exit(1)
  console.log('checkout-alert tests passed')
  // The rate limiter this module imports keeps a cleanup timer alive.
  process.exit(0)
})()
