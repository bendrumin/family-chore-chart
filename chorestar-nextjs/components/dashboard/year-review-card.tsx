'use client'

import { useEffect, useState } from 'react'
import { YEAR_REVIEW_HERO, YEAR_REVIEW_HERO_INK } from '@/lib/year-review/hero-style'
import { X } from 'lucide-react'
import { reviewYearFor } from '@/lib/year-review/compute'

interface LinkResponse {
  inSeason: boolean
  year?: number
  eligible?: boolean
  url?: string
  totals?: { choresDone: number; routinesDone: number }
}

const dismissKey = (year: number) => `yearReviewDismissed:${year}`

/**
 * "Your 2026 on ChoreStar" while a recap is in season (Dec 15 to Jan 31),
 * for families with enough to show. Dismissed per year on this device.
 */
export function YearReviewCard({ className = '' }: { className?: string }) {
  const [link, setLink] = useState<LinkResponse | null>(null)

  useEffect(() => {
    const year = reviewYearFor(new Date())
    if (!year) return
    try {
      if (localStorage.getItem(dismissKey(year))) return
    } catch {
      // Storage blocked: show it, dismissing just won't stick.
    }
    let active = true
    fetch('/api/year-review/link', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: LinkResponse | null) => active && data?.inSeason && data.eligible && setLink(data))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  if (!link?.url || !link.year || !link.totals) return null
  const checkoffs = link.totals.choresDone + link.totals.routinesDone

  const dismiss = () => {
    try {
      localStorage.setItem(dismissKey(link.year!), '1')
    } catch {
      // Not stored; hidden for this visit anyway.
    }
    setLink(null)
  }

  return (
    <section
      className={`relative rounded-xl overflow-hidden shadow-sm ${className}`}
      style={YEAR_REVIEW_HERO}
      aria-labelledby="year-review-card-title"
      data-testid="year-review-card"
    >
      <div className="p-5 pr-12">
        <p className="text-xs font-semibold uppercase tracking-wider">Year in Review</p>
        <h2 id="year-review-card-title" className="font-display text-xl font-bold mt-1">
          Your {link.year} on ChoreStar
        </h2>
        <p className="mt-1">
          {checkoffs.toLocaleString()} check-offs, each kid&apos;s most-done chore, best streaks and badges.
        </p>
        <a
          href={link.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center min-h-[44px] px-4 rounded-[10px] font-semibold bg-white hover:bg-white/90"
          style={YEAR_REVIEW_HERO_INK}
        >
          See your year
        </a>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Hide Year in Review"
        className="absolute top-2 right-2 w-11 h-11 inline-flex items-center justify-center rounded-lg hover:bg-white/15"
      >
        <X className="w-5 h-5" aria-hidden />
      </button>
    </section>
  )
}

/**
 * Settings > Insights' way back to the recap, so dismissing the dashboard
 * card never loses it. Shown while a recap is in season, dismissed or not.
 */
export function YearReviewSettingsLink() {
  const [link, setLink] = useState<LinkResponse | null>(null)
  const [hidden, setHidden] = useState(false)

  useEffect(() => {
    const year = reviewYearFor(new Date())
    if (!year) return
    try {
      setHidden(!!localStorage.getItem(dismissKey(year)))
    } catch {
      // Storage blocked: nothing to bring back.
    }
    let active = true
    fetch('/api/year-review/link', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : null))
      .then((data: LinkResponse | null) => active && data?.inSeason && data.eligible && setLink(data))
      .catch(() => {})
    return () => {
      active = false
    }
  }, [])

  if (!link?.url || !link.year) return null

  const showAgain = () => {
    try {
      localStorage.removeItem(dismissKey(link.year!))
    } catch {
      // Nothing stored.
    }
    setHidden(false)
  }

  return (
    <section
      className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-4 flex flex-wrap items-center gap-3"
      aria-labelledby="year-review-settings-title"
      data-testid="year-review-settings-link"
    >
      <div className="flex-1 min-w-[12rem]">
        <h4 id="year-review-settings-title" className="font-semibold text-gray-900 dark:text-white">
          Your {link.year} on ChoreStar
        </h4>
        <p className="text-sm text-gray-600 dark:text-gray-300">Each kid&apos;s highlights, ready to save or share.</p>
      </div>
      {hidden && (
        <button
          type="button"
          onClick={showAgain}
          className="min-h-[44px] px-3 rounded-[10px] text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800"
        >
          Show the card on the dashboard again
        </button>
      )}
      <a
        href={link.url}
        className="inline-flex items-center min-h-[44px] px-4 rounded-[10px] font-semibold accent-fill accent-fill-hover"
      >
        See your year
      </a>
    </section>
  )
}
