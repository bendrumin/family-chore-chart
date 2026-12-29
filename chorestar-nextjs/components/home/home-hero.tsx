import { ChoreDemo } from './chore-demo'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { GRADIENT_TEXT } from '@/lib/constants/brand'
import { FAMILIES_LABEL } from '@/lib/constants/stats'
import { AppStoreBadge, AndroidBetaBadge } from '@/components/home/app-store-badge'

export function HomeHero() {
  return (
    <section className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-5 lg:gap-x-8 items-center mb-10 sm:pt-4">
      <div className="min-w-0 text-center lg:text-left">
        <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-800 bg-white/70 dark:bg-gray-800/70 px-3 py-1 text-sm font-semibold text-indigo-700 dark:text-indigo-300 mb-4">
          Used by {FAMILIES_LABEL}
        </p>
        <h1 className="text-[clamp(1.875rem,9vw,2.25rem)] sm:text-5xl lg:text-6xl font-black leading-[1.05] tracking-tight text-gray-900 dark:text-white mb-4 transition-none">
          Little chores.{' '}
          <span className="block" style={GRADIENT_TEXT}>Big adventures.</span>
        </h1>
        <p className="text-base sm:text-xl text-gray-600 dark:text-gray-300 mb-5 max-w-xl mx-auto lg:mx-0">
          Kids check off chores, follow routines and grow a Star Pet. See the whole family’s chore chart from your phone.
        </p>
        <div className="flex flex-wrap gap-3 justify-center lg:justify-start mb-4">
          <Link
            href="/signup"
            className="accent-fill accent-fill-hover px-5 sm:px-8 py-3 sm:py-4 rounded-xl font-bold text-lg text-center shadow-lg hover:shadow-xl transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300 dark:focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
          >
            Start free
          </Link>
          <Link
            href="/login"
            className="px-5 sm:px-8 py-3 sm:py-4 rounded-xl font-semibold text-lg text-center border-2 transition-colors border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300 dark:focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
          >
            Sign in
          </Link>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 text-center lg:text-left">
          A kid signing in?{' '}
          <Link href="/kid-login" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
            Kid login
          </Link>
        </p>
      </div>

      <ChoreDemo />

      <div className="lg:col-start-1 lg:row-start-2">
        <ul className="flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-2 text-sm text-gray-600 dark:text-gray-400 mb-5">
          {['Free for 3 kids and 20 chores', 'No credit card', 'Kids need no email'].map((t) => (
            <li key={t} className="inline-flex items-center gap-1.5">
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              {t}
            </li>
          ))}
        </ul>
        <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3">
          <AppStoreBadge campaign="home" label="Download the iOS app" />
          <AndroidBetaBadge label="Test the Android app" />
        </div>
      </div>
    </section>
  )
}
