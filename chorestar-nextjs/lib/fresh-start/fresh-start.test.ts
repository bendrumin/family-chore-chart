/**
 * Unit tests for 2027 Fresh Start. Run with `npm run test:unit`.
 */
import assert from 'node:assert/strict'
import { freshStartYear, isNewYearSeason, kidsWithEmptyCharts, nameList, newYearTemplates, starterChores } from './fresh-start'
import { templatesForNow } from '../constants/routine-icons'

let passed = 0
let failed = 0
function t(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  ok    ${name}`) } catch (err) { failed++; console.log(`  FAIL  ${name}\n        ${(err as Error).message}`) }
}

const at = (s: string) => new Date(`${s}T12:00:00`)

t('season runs Dec 15 to Jan 31', () => {
  assert.equal(isNewYearSeason(at('2026-12-14')), false)
  assert.equal(isNewYearSeason(at('2026-12-15')), true)
  assert.equal(isNewYearSeason(at('2027-01-31')), true)
  assert.equal(isNewYearSeason(at('2027-02-01')), false)
})

t('the year is the coming one in December', () => {
  assert.equal(freshStartYear(at('2026-12-27')), 2027)
  assert.equal(freshStartYear(at('2027-01-10')), 2027)
})

t('three free New Year templates', () => {
  const list = newYearTemplates()
  assert.equal(list.length, 3)
  assert.ok(list.every((x) => !x.premium && x.steps.length >= 5))
})

t('in season the New Year templates come first, keeping their index', () => {
  const now = templatesForNow(at('2026-12-27'))
  assert.equal(now[0].template.seasonal, 'new-year')
  assert.ok(now.every(({ template, index }) => template.name.length > 0 && index >= 0))
})

t('out of season they are hidden', () => {
  assert.ok(templatesForNow(at('2027-03-01')).every(({ template }) => !template.seasonal))
})

t('starter chores carry the reward', () => {
  const c = starterChores(25)
  assert.equal(c.length, 4)
  assert.ok(c.every((x) => x.reward_cents === 25 && !!x.icon && x.days_of_week?.length === 7))
})

t('kids with empty charts', () => {
  const kids = [{ id: 'a' }, { id: 'b' }, { id: 'c' }]
  assert.deepEqual(kidsWithEmptyCharts(kids, ['b', 'b']).map((k) => k.id), ['a', 'c'])
})

t('name list', () => {
  assert.equal(nameList(['Maya']), 'Maya')
  assert.equal(nameList(['Maya', 'Leo']), 'Maya and Leo')
  assert.equal(nameList(['Maya', 'Leo', 'Sam']), 'Maya, Leo and Sam')
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed > 0) process.exit(1)
