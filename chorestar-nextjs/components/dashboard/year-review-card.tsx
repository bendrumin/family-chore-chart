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
