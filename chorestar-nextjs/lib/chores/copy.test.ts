/**
 * Unit tests for chore copying and "every kid does it". Run with `npm run test:unit`.
 */
import assert from 'node:assert/strict'
import { planChoreCopies, choreRoomLeft, copySummary } from './copy'

let passed = 0
let failed = 0
function t(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  ok    ${name}`) } catch (err) { failed++; console.log(`  FAIL  ${name}\n        ${(err as Error).message}`) }
}

const dishes = { name: 'Dishes', reward_cents: 25, icon: '🍽️', category: 'kitchen', days_of_week: [1, 3, 5], requires_photo: true }
const bed = { name: 'Make bed', reward_cents: 10 }

console.log('planChoreCopies')
t('one row per kid per chore, fields carried over', () => {
  const p = planChoreCopies([dishes, bed], ['a', 'b'], [])
  assert.equal(p.rows.length, 4)
  const r = p.rows.find((x) => x.child_id === 'b' && x.name === 'Dishes')!
  assert.deepEqual([r.reward_cents, r.icon, r.category, r.days_of_week, r.requires_photo, r.is_active], [25, '🍽️', 'kitchen', [1, 3, 5], true, true])
})
t('defaults for a bare chore', () => {
  const r = planChoreCopies([bed], ['a'], []).rows[0]
  assert.deepEqual([r.icon, r.category, r.requires_photo, r.days_of_week], ['📝', 'household_chores', false, undefined])
})
t('skips a kid who already has an active chore with that name, ignoring case and spaces', () => {
  const p = planChoreCopies([dishes], ['a', 'b'], [{ child_id: 'a', name: ' dishes ', is_active: true }])
  assert.deepEqual(p.rows.map((r) => r.child_id), ['b'])
  assert.deepEqual(p.skipped, [{ childId: 'a', name: 'Dishes' }])
})
t('an archived chore with the same name does not block the copy', () => {
  assert.equal(planChoreCopies([dishes], ['a'], [{ child_id: 'a', name: 'Dishes', is_active: false }]).rows.length, 1)
})
t('two chores with the same name copy once per kid', () => {
  assert.equal(planChoreCopies([dishes, { ...dishes }], ['a'], []).rows.length, 1)
})
t('rotation fields never come along', () => {
  const r = planChoreCopies([{ ...dishes, rotation_group_id: 'g', rotation_mode: 'rotate' } as any], ['a'], []).rows[0] as any
  assert.equal(r.rotation_group_id, undefined)
  assert.equal(r.rotation_mode, undefined)
})

console.log('choreRoomLeft / copySummary')
t('room left on free and Premium', () => {
  assert.equal(choreRoomLeft(18, 20), 2)
  assert.equal(choreRoomLeft(25, 20), 0)
  assert.equal(choreRoomLeft(500, Infinity), Infinity)
})
t('summary wording', () => {
  assert.equal(copySummary(4, 0, 2, 2), 'Copied 2 chores to 2 kids.')
  assert.equal(copySummary(2, 0, 2), 'Copied 1 chore to 2 kids.')
  assert.equal(copySummary(1, 1, 1), 'Copied 1 chore to 1 kid. 1 copy was already there.')
  assert.equal(copySummary(0, 2, 0), 'Nothing new to copy: every kid you picked already has it.')
  assert.equal(copySummary(0, 6, 0, 2), 'Nothing new to copy: every kid you picked already has them.')
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed) process.exit(1)
console.log('chore copy tests passed')
