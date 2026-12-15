import Image from 'next/image'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { GRADIENT_TEXT } from '@/lib/constants/brand'
import { FAMILIES_LABEL } from '@/lib/constants/stats'
import { AppStoreBadge, AndroidBetaBadge } from '@/components/home/app-store-badge'

/**
 * The homepage's first screen: one headline, one sentence, the two buttons and
 * the app itself (the parent's Home and a kid's Star Pet, from the App Store
 * captures of The Star Family, a demo family).
 */
export function HomeHero() {
  return (
    <section className="max-w-6xl mx-auto grid lg:grid-cols-[1.05fr_1fr] gap-12 lg:gap-8 items-center mb-20 lg:mb-24 pt-4">
      <div className="text-center lg:text-left">
        <p className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-800 bg-white/70 dark:bg-gray-800/70 px-3 py-1 text-sm font-semibold text-indigo-700 dark:text-indigo-300 mb-6">
          Used by {FAMILIES_LABEL}
        </p>
        <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black leading-[1.05] tracking-tight text-gray-900 dark:text-white mb-6">
          The chore chart app{' '}
          <span style={GRADIENT_TEXT}>kids actually want to use</span>
        </h1>
        <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 mb-8 max-w-xl mx-auto lg:mx-0">
          Kids check off their own chores, run their morning routine and earn their allowance.
          You see it from your phone.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center lg:justify-start mb-5">
          <Link
            href="/signup"
            className="accent-fill accent-fill-hover px-8 py-4 rounded-xl font-bold text-lg text-center shadow-lg hover:shadow-xl transition-all focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300 dark:focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
          >
            Start free
          </Link>
          <Link
            href="/login"
            className="px-8 py-4 rounded-xl font-semibold text-lg text-center border-2 transition-colors border-indigo-600 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300 dark:focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
          >
            Sign in
          </Link>
        </div>
        <p className="text-sm text-gray-600 dark:text-gray-400 mb-4 text-center lg:text-left">
          A kid signing in?{' '}
          <Link href="/kid-login" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
            Kid login
          </Link>
        </p>
        <ul className="flex flex-wrap justify-center lg:justify-start gap-x-5 gap-y-2 text-sm text-gray-600 dark:text-gray-400 mb-8">
          {['Free plan: 3 kids, 20 chores', 'No credit card', 'Kids need no email'].map((t) => (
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

      <div className="relative mx-auto h-[480px] sm:h-[560px] w-full max-w-[460px]" aria-hidden="true">
        <div className="absolute inset-x-6 top-10 bottom-6 rounded-[3rem] bg-gradient-to-br from-indigo-200/70 to-purple-200/70 dark:from-indigo-900/40 dark:to-purple-900/40 blur-2xl" />
        <PhoneFrame
          src="/home/app-parent-home.png"
          className="absolute left-0 top-0 w-[58%] -rotate-3"
          priority
        />
        <PhoneFrame
          src="/home/app-kid-pet.png"
          className="absolute right-0 top-14 w-[58%] rotate-3"
        />
      </div>
    </section>
  )
}

function PhoneFrame({ src, className, priority }: { src: string; className: string; priority?: boolean }) {
  return (
    <div className={`${className} rounded-[2.2rem] bg-gray-900 p-2 shadow-2xl ring-1 ring-black/10 dark:ring-white/10`}>
      <Image
        src={src}
        alt=""
        width={598}
        height={1300}
        priority={priority}
        sizes="(min-width: 1024px) 270px, 58vw"
        className="rounded-[1.8rem] w-full h-auto"
      />
    </div>
  )
}
