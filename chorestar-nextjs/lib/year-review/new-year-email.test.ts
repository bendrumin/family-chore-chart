/**
 * Unit tests for the New Year email. Run with `npm run test:unit`.
 */
import assert from 'node:assert/strict'
import { freshStartEmail, recapEmail } from './new-year-email'
import type { FamilyYear, KidYear } from './compute'

let passed = 0
let failed = 0
function t(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  ok    ${name}`) } catch (err) { failed++; console.log(`  FAIL  ${name}\n        ${(err as Error).message}`) }
}

const kid = (name: string, over: Partial<KidYear> = {}): KidYear => ({
  id: name, name, avatarColor: null, choresDone: 0, routinesDone: 0, activeDays: 0, perfectDays: 0,
  bestStreak: 0, earnedCents: 0, topChores: [], topRoutine: null, badges: [], busiestWeekday: null, months: Array(12).fill(0), ...over,
})
const review = (kids: KidYear[], over: Partial<FamilyYear['totals']> = {}, currencyCode = 'USD'): FamilyYear => ({
  year: 2026, familyName: 'Test', currencyCode, kids, busiestMonth: 0, eligible: true,
  totals: {
    choresDone: kids.reduce((s, k) => s + k.choresDone, 0),
    routinesDone: kids.reduce((s, k) => s + k.routinesDone, 0),
    earnedCents: kids.reduce((s, k) => s + k.earnedCents, 0),
    badges: 0, activeDays: 0, ...over,
  },
})
const banned = (text: string) => {
  assert.ok(!text.includes('\u2014'), 'no em dashes')
  assert.ok(!/!{2,}/.test(text), 'no stacked exclamation marks')
  assert.ok(!/\b(otherwise|instead of|rather than|not just|not only)\b/i.test(text.replace("you'd rather not", '')), 'voice rules')
}

t('recap: totals, each kid, the link, from Ben', () => {
  const r = review([
    kid('Ava', { choresDone: 155, routinesDone: 50, bestStreak: 56, earnedCents: 4035, topChores: [{ name: 'Make bed', icon: null, count: 90 }] }),
    kid('Ben', { choresDone: 118, earnedCents: 5900 }),
  ])
  const e = recapEmail(r, 'https://chorestar.app/year-review/2026/x.y')
  assert.equal(e.subject, 'Your 2026 on ChoreStar')
  assert.match(e.text, /Your kids checked off 273 chores, finished 50 routines and earned \$99\.35 on ChoreStar in 2026\./)
  assert.match(e.text, /Ava: 205 check-offs, best streak 56 days, most done: Make bed/)
  assert.match(e.text, /Ben: 118 check-offs\n/)
  assert.ok(e.text.includes('https://chorestar.app/year-review/2026/x.y'))
  assert.match(e.text, /Set up 2027/)
  assert.ok(e.text.trim().endsWith('Founder, ChoreStar'))
  banned(e.text)
  assert.ok(e.html.includes('href="https://chorestar.app/year-review/2026/x.y"'), 'button links to the recap')
  assert.ok(e.html.includes('$99.35') && e.html.includes('273') && e.html.includes('Make bed'))
  assert.ok(e.html.includes('bgcolor='), 'solid fallback for Outlook')
  banned(e.html)
})

t('html escapes names', () => {
  const e = recapEmail(review([kid('<b>Al</b>', { choresDone: 20 }), kid('Bo & Co', { choresDone: 5 })]), 'u')
  assert.ok(!e.html.includes('<b>Al</b>') && e.html.includes('&lt;b&gt;Al&lt;/b&gt;') && e.html.includes('Bo &amp; Co'))
})

t('recap: one kid by name, no kid lines, no money when nothing was earned', () => {
  const e = recapEmail(review([kid('Maya', { choresDone: 1, routinesDone: 12 })]), 'u')
  assert.match(e.text, /Maya checked off 1 chore and finished 12 routines on ChoreStar in 2026\./)
  assert.ok(!e.text.includes('Maya: '))
  assert.ok(!e.text.includes('earned'))
})

t('recap: money in the family currency', () => {
  const e = recapEmail(review([kid('A', { choresDone: 20, earnedCents: 1500 })], {}, 'EUR'), 'u')
  assert.match(e.text, /earned €15\.00/)
})

t('fresh start: dashboard link opens the setup, kid login when there is a code', () => {
  const e = freshStartEmail({ year: 2026, hasKids: true, kidLoginCode: 'ab12cd34' })
  assert.equal(e.subject, 'A clean slate for 2027')
  assert.ok(e.text.includes('https://chorestar.app/dashboard?fresh-start=1'))
  assert.ok(e.text.includes('https://chorestar.app/kid-login/ab12cd34'))
  assert.ok(e.text.includes('five minutes'))
  banned(e.text)
  assert.ok(e.html.includes('href="https://chorestar.app/dashboard?fresh-start=1"') && e.html.includes('Set up 2027'))
  assert.ok(e.html.includes('chorestar.app/kid-login/ab12cd34'))
  banned(e.html)
})

t('fresh start: no kids yet says add them first; no code, no kid login line', () => {
  const e = freshStartEmail({ year: 2026, hasKids: false, kidLoginCode: null })
  assert.match(e.text, /Add your kids first, then tap Set up 2027/)
  assert.ok(!e.text.includes('kid-login'))
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed) process.exit(1)
