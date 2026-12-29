'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import confetti from 'canvas-confetti'
import { Download, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { SiteNav } from '@/components/layout/site-nav'
import { PublicPageShell } from '@/components/layout/public-page-shell'
import { SiteFooter } from '@/components/layout/site-footer'
import { YEAR_REVIEW_HERO } from '@/lib/year-review/hero-style'
import { ChoreIcon } from '@/components/ui/chore-icon'
import { formatMoney } from '@/lib/constants/currencies'
import { ROUTINE_ICONS, type RoutineIconKey } from '@/lib/constants/routine-icons'
import { familyTitle, MONTHS, WEEKDAYS, type FamilyYear, type KidYear, type Ranked } from '@/lib/year-review/compute'
import { avatarHex } from '@/lib/utils/avatar-color'

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString()} ${n === 1 ? one : many}`

function RankedIcon({ item, tint }: { item: Ranked; tint?: string }) {
  const Routine = item.icon ? ROUTINE_ICONS[item.icon as RoutineIconKey]?.icon : undefined
  if (Routine) return <Routine className="w-5 h-5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden />
  return <ChoreIcon emoji={item.icon} className="w-6 h-6 shrink-0" tint={tint} />
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 px-3 py-2.5">
      <div className="text-xs font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</div>
      <div className="font-display text-xl font-bold text-gray-900 dark:text-white mt-0.5">{value}</div>
    </div>
  )
}

function KidCard({ kid, money }: { kid: KidYear; money: (c: number) => string }) {
  const tint = avatarHex(kid.avatarColor) ?? '#5e61e5'
  const stats: [string, string][] = []
  if (kid.earnedCents > 0) stats.push(['Earned', money(kid.earnedCents)])
  if (kid.bestStreak > 1) stats.push(['Best streak', plural(kid.bestStreak, 'day')])
  if (kid.perfectDays > 0) stats.push(['Perfect days', kid.perfectDays.toLocaleString()])
  if (kid.routinesDone > 0) stats.push(['Routines', kid.routinesDone.toLocaleString()])
  if (kid.activeDays > 0) stats.push(['Days with a check-off', kid.activeDays.toLocaleString()])

  return (
    <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5 sm:p-6 shadow-sm" aria-labelledby={`kid-${kid.id}`}>
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full flex items-center justify-center text-white font-bold text-lg shrink-0" style={{ backgroundColor: tint }} aria-hidden>
          {kid.name.charAt(0).toUpperCase()}
        </div>
        <h2 id={`kid-${kid.id}`} className="font-display text-2xl font-bold text-gray-900 dark:text-white">{kid.name}</h2>
      </div>

      <p className="mt-4 text-lg text-gray-700 dark:text-gray-200">
        {kid.choresDone > 0 ? (
          <>
            Checked off <strong className="text-gray-900 dark:text-white">{plural(kid.choresDone, 'chore')}</strong>
            {kid.routinesDone > 0 && <> and finished <strong className="text-gray-900 dark:text-white">{plural(kid.routinesDone, 'routine')}</strong></>}.
          </>
        ) : (
          <>Finished <strong className="text-gray-900 dark:text-white">{plural(kid.routinesDone, 'routine')}</strong>.</>
        )}
      </p>

      {stats.length > 0 && (
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-2">
          {stats.map(([label, value]) => <Stat key={label} label={label} value={value} />)}
        </div>
      )}

      {kid.topChores.length > 0 && (
        <div className="mt-5">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400">Most checked off</h3>
          <ol className="mt-2 space-y-2">
            {kid.topChores.map((c) => (
              <li key={c.name} className="flex items-center gap-3 text-gray-900 dark:text-white">
                <RankedIcon item={c} tint={tint} />
                <span className="flex-1 min-w-0 truncate">{c.name}</span>
                <span className="text-sm tabular-nums text-gray-500 dark:text-gray-400">{plural(c.count, 'time')}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {kid.topRoutine && (
        <p className="mt-4 flex items-center gap-2 text-gray-700 dark:text-gray-200">
          <RankedIcon item={kid.topRoutine} tint={tint} />
          <span>Favorite routine: <strong className="text-gray-900 dark:text-white">{kid.topRoutine.name}</strong>, {plural(kid.topRoutine.count, 'time')}</span>
        </p>
      )}

      {kid.badges.length > 0 && (
        <div className="mt-4">
          <h3 className="text-sm font-semibold text-gray-500 dark:text-gray-400">{plural(kid.badges.length, 'badge')} earned</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {kid.badges.map((b, i) => (
              <li key={`${b.name}-${i}`} className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-gray-700 px-3 py-1 text-sm text-gray-800 dark:text-gray-100">
                <span aria-hidden>{b.icon}</span>{b.name}
              </li>
            ))}
          </ul>
        </div>
      )}

      {kid.busiestWeekday != null && (
        <p className="mt-4 text-sm text-gray-500 dark:text-gray-400">Busiest day of the week: {WEEKDAYS[kid.busiestWeekday]}.</p>
      )}
    </section>
  )
}

export function YearReviewStory({ review, imageUrl }: { review: FamilyYear; imageUrl: string }) {
  const money = (c: number) => formatMoney(c, review.currencyCode)
  const title = familyTitle(review.familyName)
  const [canShareFiles, setCanShareFiles] = useState(false)

  useEffect(() => {
    if (!review.eligible) return
    setCanShareFiles(typeof navigator !== 'undefined' && 'canShare' in navigator)
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const t = setTimeout(() => confetti({ particleCount: 120, spread: 75, origin: { y: 0.25 }, colors: ['#6366f1', '#8b5cf6', '#fbbf24', '#34d399'] }), 400)
    return () => clearTimeout(t)
  }, [review.eligible])

  const share = async () => {
    try {
      const blob = await (await fetch(imageUrl)).blob()
      const file = new File([blob], `chorestar-${review.year}.png`, { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${title}'s ${review.year} on ChoreStar` })
      } else {
        window.open(imageUrl, '_blank')
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') toast.error('Could not share the image')
    }
  }

  const facts: string[] = []
  if (review.busiestMonth != null) facts.push(`${MONTHS[review.busiestMonth]} was your busiest month.`)
  if (review.totals.activeDays > 0) facts.push(`Something got checked off on ${plural(review.totals.activeDays, 'day')}.`)
  if (review.totals.badges > 0) facts.push(`${plural(review.totals.badges, 'badge')} earned.`)

  return (
    <PublicPageShell>
    <SiteNav />
    <main id="main-content" className="container mx-auto px-4 py-8 sm:py-12 max-w-5xl">
      <div className="space-y-5">

        {review.eligible ? (
          <>
            {/* The one bold surface: a celebration card, per docs/DESIGN.md. */}
            <section className="rounded-2xl p-6 sm:p-8 shadow-sm" style={YEAR_REVIEW_HERO} aria-labelledby="yr-title">
              <p className="text-sm font-semibold uppercase tracking-wider">{review.year} on ChoreStar</p>
              <h1 id="yr-title" className="font-display text-3xl sm:text-4xl font-bold mt-2">{title}</h1>
              <dl className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-4 max-w-3xl">
                <div>
                  <dt className="text-sm">Chores checked off</dt>
                  <dd className="font-display text-4xl font-bold tabular-nums">{review.totals.choresDone.toLocaleString()}</dd>
                </div>
                {review.totals.routinesDone > 0 && (
                  <div>
                    <dt className="text-sm">Routines finished</dt>
                    <dd className="font-display text-4xl font-bold tabular-nums">{review.totals.routinesDone.toLocaleString()}</dd>
                  </div>
                )}
                {review.totals.earnedCents > 0 && (
                  <div>
                    <dt className="text-sm">Earned together</dt>
                    <dd className="font-display text-4xl font-bold tabular-nums">{money(review.totals.earnedCents)}</dd>
                  </div>
                )}
              </dl>
            </section>

            {facts.length > 0 && (
              <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5 shadow-sm">
                <ul className="space-y-1.5 text-gray-700 dark:text-gray-200">
                  {facts.map((f) => <li key={f}>{f}</li>)}
                </ul>
              </section>
            )}

            {/* Kids side by side on wide screens, like the dashboard's child cards. */}
            <div className={`grid gap-5 ${review.kids.length > 1 ? 'lg:grid-cols-2' : ''}`}>
              {review.kids.map((k) => <KidCard key={k.id} kid={k} money={money} />)}
            </div>

          </>
        ) : (
          <section className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-6 shadow-sm">
            <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">{review.year} on ChoreStar</p>
            <h1 className="font-display text-3xl font-bold mt-2 text-gray-900 dark:text-white">{title}</h1>
            <p className="mt-3 text-gray-700 dark:text-gray-200">
              {review.totals.choresDone + review.totals.routinesDone > 0
                ? `${plural(review.totals.choresDone + review.totals.routinesDone, 'check-off')} this year. A recap needs ${10}, so this one's short.`
                : 'Nothing got checked off this year, which happens. The chart works best once a kid ticks things off themselves.'}
            </p>
          </section>
        )}

        <div className={`grid gap-5 ${review.eligible ? 'md:grid-cols-2' : ''}`}>
          {review.eligible && (
            <section className="h-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5 shadow-sm">
              <h2 className="font-display text-xl font-bold text-gray-900 dark:text-white">Keep it</h2>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                A picture of your year for the family group chat. It shows first names and totals, nothing else.
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <a
                  href={imageUrl}
                  download={`chorestar-${review.year}.png`}
                  className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] font-semibold accent-fill accent-fill-hover"
                >
                  <Download className="w-4 h-4" aria-hidden /> Save the image
                </a>
                {canShareFiles && (
                  <button
                    type="button"
                    onClick={() => void share()}
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 rounded-[10px] font-semibold border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800"
                  >
                    <Share2 className="w-4 h-4" aria-hidden /> Share
                  </button>
                )}
              </div>
            </section>
          )}
        <section className="h-full rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 p-5 shadow-sm">
          <h2 className="font-display text-xl font-bold text-gray-900 dark:text-white">{review.year + 1} starts on a clean slate</h2>
          <p className="mt-1 text-gray-600 dark:text-gray-300">
            New Year routines, a savings goal for each kid, and starter chores if the chart is empty.
          </p>
          <Link
            href="/dashboard?fresh-start=1"
            className="mt-4 inline-flex items-center min-h-[44px] px-4 rounded-[10px] font-semibold accent-fill accent-fill-hover"
          >
            Set up {review.year + 1}
          </Link>
        </section>
        </div>

        <p className="text-center text-xs text-gray-500 dark:text-gray-400 pb-4">
          Only people with this link can see this page.
        </p>
      </div>
    </main>
    <SiteFooter />
    </PublicPageShell>
  )
}
