/**
 * Unit tests for Year in Review. Run with `npm run test:unit`.
 */
import assert from 'node:assert/strict'
import { buildFamilyYear, buildKidYear, dayRefOf, familyTitle, workDate, type KidYearInput, type YearChore } from './compute'

let passed = 0
let failed = 0
function t(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  ok    ${name}`) } catch (err) { failed++; console.log(`  FAIL  ${name}\n        ${(err as Error).message}`) }
}

const perChore = { reward_mode: 'per_chore', daily_reward_cents: 0, weekly_bonus_cents: 0 } as const
const chore = (id: string, name: string, cents = 25, extra: Partial<YearChore> = {}): YearChore => ({
  id, name, icon: null, reward_cents: cents, days_of_week: null, countsForEarnings: true, ...extra,
})
// Week of Sunday 2026-03-01.
const tick = (chore_id: string, week_start: string, day_of_week: number, status: string | null = 'approved') => ({ chore_id, week_start, day_of_week, status })

const base = (over: Partial<KidYearInput> = {}): KidYearInput => ({
  id: 'k1', name: 'Ava Rose', avatarColor: null, chores: [], completions: [], routines: [], badges: [], ...over,
})

t('workDate adds the weekday to the Sunday, across a month end', () => {
  assert.equal(workDate('2026-02-22', 6), '2026-02-28')
  assert.equal(workDate('2026-12-27', 5), '2027-01-01')
})

t('dayRefOf finds the Sunday', () => {
  assert.deepEqual(dayRefOf('2026-12-31'), { weekStart: '2026-12-27', dayOfWeek: 4 })
})

t('counts only approved ticks dated in the year', () => {
  const k = buildKidYear(base({
    chores: [chore('a', 'Make bed')],
    completions: [
      tick('a', '2026-03-01', 1),
      tick('a', '2026-03-01', 2, 'pending'),
      tick('a', '2025-12-28', 2), // Tue 2025-12-30
      tick('a', '2026-12-27', 5), // Fri 2027-01-01
      tick('a', '2025-12-28', 4), // Thu 2026-01-01: counts
    ],
  }), 2026, perChore, '2026-12-31')
  assert.equal(k.choresDone, 2)
  assert.equal(k.months[0], 1)
  assert.equal(k.months[2], 1)
})

t('first name only', () => {
  assert.equal(buildKidYear(base(), 2026, perChore, '2026-12-31').name, 'Ava')
})

t('top chores merge names case-insensitively and rank by count', () => {
  const k = buildKidYear(base({
    chores: [chore('a', 'Feed the dog'), chore('b', 'feed the dog '), chore('c', 'Dishes')],
    completions: [tick('a', '2026-03-01', 1), tick('b', '2026-03-01', 2), tick('c', '2026-03-01', 3)],
  }), 2026, perChore, '2026-12-31')
  assert.deepEqual(k.topChores.map((r) => [r.name, r.count]), [['Feed the dog', 2], ['Dishes', 1]])
})

t('per-chore money for the year; old chores still count as done but not as money', () => {
  const k = buildKidYear(base({
    chores: [chore('a', 'Trash', 50), chore('old', 'Old chore', 100, { countsForEarnings: false })],
    completions: [tick('a', '2026-03-01', 1), tick('a', '2026-03-01', 2), tick('old', '2026-03-01', 3), tick('a', '2025-12-28', 1)],
  }), 2026, perChore, '2026-12-31')
  assert.equal(k.earnedCents, 100)
  assert.equal(k.choresDone, 3)
})

t('routine rewards count from when routine money started, once per routine per day', () => {
  const k = buildKidYear(base({
    routines: [
      { routine_id: 'r', name: 'Morning', icon: 'sun', date: '2026-11-02', completed_at: '2026-11-02T08:00:00Z', points_earned: 30 },
      { routine_id: 'r', name: 'Morning', icon: 'sun', date: '2026-11-02', completed_at: '2026-11-02T09:00:00Z', points_earned: 30 },
      { routine_id: 'r', name: 'Morning', icon: 'sun', date: '2026-11-03', completed_at: '2026-11-03T08:00:00Z', points_earned: 30 },
      { routine_id: 'r', name: 'Morning', icon: 'sun', date: '2026-05-01', completed_at: '2026-05-01T08:00:00Z', points_earned: 30 },
    ],
  }), 2026, perChore, '2026-12-31')
  assert.equal(k.routinesDone, 3)
  assert.equal(k.earnedCents, 60)
  assert.deepEqual(k.topRoutine, { name: 'Morning', icon: 'sun', count: 3 })
})

t('best streak of perfect days inside the year', () => {
  // One daily chore, done Mon-Wed of one week and Fri of the next.
  const k = buildKidYear(base({
    chores: [chore('a', 'Brush teeth')],
    completions: [tick('a', '2026-03-01', 1), tick('a', '2026-03-01', 2), tick('a', '2026-03-01', 3), tick('a', '2026-03-08', 5)],
  }), 2026, perChore, '2026-12-31')
  assert.equal(k.bestStreak, 3)
  assert.equal(k.perfectDays, 4)
  assert.equal(k.activeDays, 4)
})

t('busiest weekday', () => {
  const k = buildKidYear(base({
    chores: [chore('a', 'A'), chore('b', 'B')],
    completions: [tick('a', '2026-03-01', 6), tick('b', '2026-03-01', 6), tick('a', '2026-03-08', 2)],
  }), 2026, perChore, '2026-12-31')
  assert.equal(k.busiestWeekday, 6)
})

t('badges earned in the year', () => {
  const k = buildKidYear(base({
    badges: [
      { badge_type: 'first_steps', earned_date: '2026-02-01', name: 'First Steps', icon: '👶' },
      { badge_type: 'week_warrior', earned_date: '2025-11-01', name: 'Week Warrior', icon: '⚔️' },
    ],
  }), 2026, perChore, '2026-12-31')
  assert.deepEqual(k.badges, [{ name: 'First Steps', icon: '👶' }])
})

t('family: quiet kids left out, busiest first, eligibility at 10 check-offs', () => {
  const ticks = (n: number) => Array.from({ length: n }, (_, i) => tick('a', '2026-03-01', i % 7))
  const fam = buildFamilyYear({
    year: 2026, familyName: 'Smith', currencyCode: 'USD', settings: perChore, today: '2026-12-31',
    kids: [
      base({ id: 'q', name: 'Quiet', chores: [chore('a', 'A')] }),
      base({ id: 's', name: 'Sam', chores: [chore('a', 'A')], completions: ticks(3) }),
      base({ id: 'm', name: 'Mia', chores: [chore('a', 'A')], completions: ticks(6) }),
    ],
  })
  assert.deepEqual(fam.kids.map((k) => k.name), ['Mia', 'Sam'])
  assert.equal(fam.totals.choresDone, 9)
  assert.equal(fam.eligible, false)
  assert.equal(fam.busiestMonth, 2)
})

t('family title', () => {
  assert.equal(familyTitle('Smith'), 'The Smith family')
  assert.equal(familyTitle('The Smiths'), 'The Smiths')
  assert.equal(familyTitle('Garcia Family'), 'Garcia Family')
  assert.equal(familyTitle(''), 'Your family')
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
