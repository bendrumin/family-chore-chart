/**
 * Every audience number the site states lives here, and every one comes from
 * the production database, never an estimate. Rounded down so they stay true
 * as we grow. Re-count before raising them.
 *
 * Counted 2026-12-03: 445 logins, 6 of them co-parents (439 families,
 * including a few demo and test accounts), 631 kids.
 * Counted 2026-10-30: 92 parents signed in over the last 30 days.
 */
export const STATS = {
  families: '400+',
  kids: '600+',
  monthlyParents: 'about 90',
} as const

export const FAMILIES_LABEL = `${STATS.families} families`
