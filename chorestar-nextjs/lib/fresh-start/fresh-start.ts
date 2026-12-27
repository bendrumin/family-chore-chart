import type { ChoreTemplate } from '@/lib/chores/copy'
import { isNewYearSeason, ROUTINE_TEMPLATES } from '@/lib/constants/routine-icons'

/**
 * 2027 Fresh Start (New Year): seasonal routine templates, a nudge to set a
 * savings goal, and a starter chore pack for kids whose chart is empty.
 * Pure, so fresh-start.test.ts covers it.
 */

export { isNewYearSeason }

/** The year a Fresh Start is for: the coming one in December, this one in January. */
export function freshStartYear(now: Date = new Date()): number {
  return now.getMonth() === 11 ? now.getFullYear() + 1 : now.getFullYear()
}

/** The New Year routine templates, in builder order. */
export function newYearTemplates() {
  return ROUTINE_TEMPLATES.filter((t) => t.seasonal === 'new-year')
}

/** Four chores any age can do; every kid gets their own copy. */
export function starterChores(rewardCents: number): ChoreTemplate[] {
  // days_of_week is NOT NULL on chores: every day, like a new chore's default.
  const days = [0, 1, 2, 3, 4, 5, 6]
  return [
    { name: 'Make your bed', icon: '🛏️', category: 'household_chores', reward_cents: rewardCents, days_of_week: days },
    { name: 'Dirty clothes in the hamper', icon: '🧺', category: 'household_chores', reward_cents: rewardCents, days_of_week: days },
    { name: 'Clear your plate', icon: '🍽️', category: 'household_chores', reward_cents: rewardCents, days_of_week: days },
    { name: 'Tidy your room', icon: '🧹', category: 'household_chores', reward_cents: rewardCents, days_of_week: days },
  ]
}

/** Kids with no active chores, in the order given. */
export function kidsWithEmptyCharts<K extends { id: string }>(kids: K[], activeChoreKidIds: string[]): K[] {
  const has = new Set(activeChoreKidIds)
  return kids.filter((k) => !has.has(k.id))
}

/** "Maya", "Maya and Leo", "Maya, Leo and Sam". */
export function nameList(names: string[]): string {
  if (names.length <= 1) return names[0] ?? ''
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`
}
