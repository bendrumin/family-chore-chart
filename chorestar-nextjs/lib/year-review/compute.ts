import {
  childDatedEarnings,
  childWeekEarningsCents,
  isApprovedCompletion,
  type ChoreReward,
  type DatedCompletion,
  type EarningsSettings,
} from '@/lib/utils/earnings'
import { routineIncome, type RoutineCompletionRow } from '@/lib/utils/routine-earnings'
import { computeStreaks, type DayRef } from '@/lib/utils/streak'

/**
 * Year in Review: one family's year on ChoreStar, per kid and together.
 * Pure, so compute.test.ts covers it; lib/year-review/load.ts gathers rows.
 *
 * The numbers follow the app's own rules so the recap never disagrees with
 * the dashboard: only approved ticks count, money is childDatedEarnings (the
 * wallet's math) plus routine rewards, and the streak is computeStreaks.
 * A tick belongs to the day the work was for (week_start + day_of_week).
 */

/** Families need at least this many check-offs in the year to get a recap. */
export const MIN_CHECKOFFS = 10

export interface YearChore extends ChoreReward {
  name: string
  icon: string | null
  /** Counts toward money and streaks: active, or a shared (rotating) chore. Same rule as computeBalance. */
  countsForEarnings: boolean
}

export interface YearRoutineRow extends RoutineCompletionRow {
  name: string | null
  icon: string | null
}

export interface YearBadgeRow {
  badge_type: string
  earned_date: string | null
  name: string
  icon: string
}

export interface KidYearInput {
  id: string
  name: string
  avatarColor: string | null
  chores: YearChore[]
  completions: DatedCompletion[]
  routines: YearRoutineRow[]
  badges: YearBadgeRow[]
}

export interface Ranked {
  name: string
  icon: string | null
  count: number
}

export interface KidYear {
  id: string
  name: string
  avatarColor: string | null
  choresDone: number
  routinesDone: number
  /** Days with at least one approved tick or finished routine. */
  activeDays: number
  perfectDays: number
  bestStreak: number
  earnedCents: number
  topChores: Ranked[]
  topRoutine: Ranked | null
  badges: { name: string; icon: string }[]
  /** 0 = Sunday .. 6 = Saturday; null with no activity. */
  busiestWeekday: number | null
  /** Check-offs (chores + routines) per month, January first. */
  months: number[]
}

export interface FamilyYear {
  year: number
  familyName: string
  currencyCode: string | null
  kids: KidYear[]
  totals: {
    choresDone: number
    routinesDone: number
    earnedCents: number
    badges: number
    activeDays: number
  }
  /** 0 = January; null with no activity. */
  busiestMonth: number | null
  /** Enough happened for a recap worth showing. */
  eligible: boolean
}

const pad = (n: number) => String(n).padStart(2, '0')

/** The date a tick is for: its week's Sunday plus the weekday. */
export function workDate(weekStart: string, dayOfWeek: number): string {
  const d = new Date(`${weekStart}T12:00:00Z`)
  d.setUTCDate(d.getUTCDate() + dayOfWeek)
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`
}

const inYear = (date: string | null | undefined, year: number) => !!date && date.slice(0, 4) === String(year)

/** The Sunday-anchored DayRef for a calendar date. */
export function dayRefOf(date: string): DayRef {
  const d = new Date(`${date}T12:00:00Z`)
  const dow = d.getUTCDay()
  d.setUTCDate(d.getUTCDate() - dow)
  return { weekStart: d.toISOString().slice(0, 10), dayOfWeek: dow }
}

function rank(counts: Map<string, { name: string; icon: string | null; count: number }>, n: number): Ranked[] {
  return [...counts.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
    .slice(0, n)
}

/**
 * One kid's year. `today` (YYYY-MM-DD) caps the streak walk for the year in
 * progress; for a finished year pass anything on or after Dec 31.
 */
export function buildKidYear(kid: KidYearInput, year: number, settings: EarningsSettings | null, today: string): KidYear {
  const choreById = new Map(kid.chores.map((c) => [c.id, c]))

  // Approved ticks dated inside the year, on chores we still know about.
  const ticks = kid.completions.filter(
    (c) => isApprovedCompletion(c) && c.week_start != null && c.day_of_week != null && choreById.has(c.chore_id)
  )
  const yearTicks = ticks.filter((c) => inYear(workDate(c.week_start!, c.day_of_week!), year))

  const choreCounts = new Map<string, { name: string; icon: string | null; count: number }>()
  const months = Array<number>(12).fill(0)
  const weekdays = Array<number>(7).fill(0)
  const activeDates = new Set<string>()
  for (const c of yearTicks) {
    const chore = choreById.get(c.chore_id)!
    const key = chore.name.trim().toLowerCase()
    const entry = choreCounts.get(key) ?? { name: chore.name.trim(), icon: chore.icon, count: 0 }
    entry.count++
    choreCounts.set(key, entry)
    const date = workDate(c.week_start!, c.day_of_week!)
    months[Number(date.slice(5, 7)) - 1]++
    weekdays[c.day_of_week!]++
    activeDates.add(date)
  }

  // Routines: one per routine per day, like the money rule.
  const routineDays = new Map<string, YearRoutineRow & { day: string }>()
  for (const r of kid.routines) {
    const day = r.date ?? r.completed_at?.slice(0, 10) ?? null
    if (!inYear(day, year)) continue
    routineDays.set(`${r.routine_id}:${day}`, { ...r, day: day! })
  }
  const routineCounts = new Map<string, { name: string; icon: string | null; count: number }>()
  for (const r of routineDays.values()) {
    const name = (r.name ?? 'Routine').trim()
    const key = name.toLowerCase()
    const entry = routineCounts.get(key) ?? { name, icon: r.icon, count: 0 }
    entry.count++
    routineCounts.set(key, entry)
    months[Number(r.day.slice(5, 7)) - 1]++
    weekdays[new Date(`${r.day}T12:00:00Z`).getUTCDay()]++
    activeDates.add(r.day)
  }

  // Money and perfect days, by the wallet's rules, limited to the year.
  const earningChores = kid.chores.filter((c) => c.countsForEarnings)
  const earningTicks = kid.completions.filter((c) => earningChores.some((e) => e.id === c.chore_id))
  const choreCents = childDatedEarnings(earningChores, earningTicks, settings)
    .filter((e) => inYear(e.date, year))
    .reduce((s, e) => s + e.cents, 0)
  const routineCents = routineIncome(kid.routines)
    .filter((e) => inYear(e.date, year))
    .reduce((s, e) => s + e.cents, 0)

  let perfectDays = 0
  const byWeek = new Map<string, DatedCompletion[]>()
  for (const c of earningTicks) {
    if (!c.week_start) continue
    byWeek.set(c.week_start, [...(byWeek.get(c.week_start) ?? []), c])
  }
  if (earningChores.length > 0) {
    for (const [weekStart, list] of byWeek) {
      // Count each perfect day by its own date, so a week straddling New Year
      // only gives the year the days that fall in it.
      for (let dow = 0; dow < 7; dow++) {
        if (!inYear(workDate(weekStart, dow), year)) continue
        const day = list.filter((c) => c.day_of_week === dow)
        if (day.length === 0) continue
        if (childWeekEarningsCents(earningChores, day, settings).perfectDays > 0) perfectDays++
      }
    }
  }

  const yearEnd = `${year}-12-31`
  const streakToday = today < yearEnd ? today : yearEnd
  const yearEarningTicks = earningTicks.filter(
    (c) => c.week_start != null && c.day_of_week != null && inYear(workDate(c.week_start, c.day_of_week), year)
  )
  const bestStreak = earningChores.length > 0 && yearEarningTicks.length > 0
    ? computeStreaks(earningChores, yearEarningTicks, dayRefOf(streakToday)).best
    : 0

  const badges = kid.badges
    .filter((b) => inYear(b.earned_date, year))
    .map((b) => ({ name: b.name, icon: b.icon }))

  const maxWeekday = Math.max(...weekdays)
  return {
    id: kid.id,
    name: kid.name.trim().split(/\s+/)[0] || kid.name,
    avatarColor: kid.avatarColor,
    choresDone: yearTicks.length,
    routinesDone: routineDays.size,
    activeDays: activeDates.size,
    perfectDays,
    bestStreak,
    earnedCents: choreCents + routineCents,
    topChores: rank(choreCounts, 3),
    topRoutine: rank(routineCounts, 1)[0] ?? null,
    badges,
    busiestWeekday: maxWeekday > 0 ? weekdays.indexOf(maxWeekday) : null,
    months,
  }
}

export function buildFamilyYear(input: {
  year: number
  familyName: string | null
  currencyCode: string | null
  settings: EarningsSettings | null
  kids: KidYearInput[]
  today: string
}): FamilyYear {
  const kids = input.kids
    .map((k) => buildKidYear(k, input.year, input.settings, input.today))
    // Kids with nothing this year are left out of the story, busiest first.
    .filter((k) => k.choresDone + k.routinesDone > 0)
    .sort((a, b) => b.choresDone + b.routinesDone - (a.choresDone + a.routinesDone))

  const months = Array<number>(12).fill(0)
  for (const k of kids) k.months.forEach((n, i) => (months[i] += n))
  const maxMonth = Math.max(...months)

  const totals = {
    choresDone: kids.reduce((s, k) => s + k.choresDone, 0),
    routinesDone: kids.reduce((s, k) => s + k.routinesDone, 0),
    earnedCents: kids.reduce((s, k) => s + k.earnedCents, 0),
    badges: kids.reduce((s, k) => s + k.badges.length, 0),
    activeDays: Math.max(0, ...kids.map((k) => k.activeDays)),
  }
  return {
    year: input.year,
    familyName: (input.familyName ?? '').trim() || 'Your family',
    currencyCode: input.currencyCode,
    kids,
    totals,
    busiestMonth: maxMonth > 0 ? months.indexOf(maxMonth) : null,
    eligible: totals.choresDone + totals.routinesDone >= MIN_CHECKOFFS,
  }
}

export const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** "The Smiths" stays as is; "Smith" becomes "The Smith family". */
export function familyTitle(name: string): string {
  const n = name.trim()
  if (!n || n === 'Your family') return 'Your family'
  if (/^the\s/i.test(n) || /\bfamily$/i.test(n)) return n
  return `The ${n} family`
}

/**
 * Which year's recap is in season: from Dec 15 the year ending, through
 * January the year just ended. Null the rest of the year.
 */
export function reviewYearFor(now: Date): number | null {
  const month = now.getUTCMonth()
  if (month === 11 && now.getUTCDate() >= 15) return now.getUTCFullYear()
  if (month === 0) return now.getUTCFullYear() - 1
  return null
}
