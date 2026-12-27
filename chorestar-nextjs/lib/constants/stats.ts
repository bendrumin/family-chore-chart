/**
 * Every audience number the site states lives here, and every one comes from
 * the production database, never an estimate. Rounded down so they stay true
 * as we grow. Re-count before raising them.
 *
 * Counted 2026-12-27: 518 logins, 516 family profiles (including a few demo
 * and test accounts), 720 kids, 84 parents signed in over the last 30 days.
 */
export const STATS = {
  families: '500+',
  kids: '700+',
  monthlyParents: 'about 80',
} as const

export const FAMILIES_LABEL = `${STATS.families} families`
