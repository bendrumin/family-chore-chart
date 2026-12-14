import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { stripe } from '@/lib/stripe'
import { alertBillingFailure, PORTAL_ERROR_MESSAGE } from '@/lib/billing/checkout-alert'

export async function POST(request: Request) {
  let userId: string | undefined
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    userId = user.id
    const origin = new URL(request.url).origin

    // Find the Stripe customer by email
    const customers = await stripe.customers.list({
      email: user.email,
      limit: 1,
    })

    if (customers.data.length === 0) {
      return NextResponse.json(
        { error: 'No billing history found. You may not have an active subscription.' },
        { status: 404 }
      )
    }

    const session = await stripe.billingPortal.sessions.create({
      customer: customers.data[0].id,
      return_url: `${origin}/dashboard`,
    })

    return NextResponse.json({ url: session.url })
  } catch (error) {
    console.error('Stripe portal error:', error)
    await alertBillingFailure('portal', { userId, error })
    return NextResponse.json({ error: PORTAL_ERROR_MESSAGE }, { status: 500 })
  }
}
