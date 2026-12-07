import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import { SignupForm } from '@/components/auth/signup-form'
import { AuthShell } from '@/components/auth/auth-shell'
import { X_HANDLE } from '@/lib/constants/social'

export const metadata: Metadata = {
  title: 'Create Your Free Account',
  description: 'Sign up for ChoreStar, the free chore chart app that turns household tasks into a game kids love. No credit card required.',
  openGraph: {
    title: 'Create Your Free ChoreStar Account',
    description: 'Sign up for ChoreStar and start tracking chores, allowances, and rewards for your family today.',
    url: 'https://chorestar.app/signup',
    images: ['/og-image.png'],
  },
  twitter: {
    site: X_HANDLE,
    creator: X_HANDLE,
    card: 'summary_large_image',
    title: 'Create Your Free ChoreStar Account',
    description: 'Sign up for ChoreStar and start tracking chores, allowances, and rewards for your family today.',
    images: ['/og-image.png'],
  },
  alternates: { canonical: 'https://chorestar.app/signup' },
}

export default async function SignupPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  const { next } = await searchParams
  const redirectTo = next || '/dashboard'

  if (user) {
    redirect(redirectTo)
  }

  return (
    <AuthShell
      tag="Free to start"
      title="Create your family"
      subtitle="Start tracking chores today. It's free!"
      footer={<>Your data is encrypted and never sold.</>}
    >
      <SignupForm next={redirectTo} />
    </AuthShell>
  )
}
