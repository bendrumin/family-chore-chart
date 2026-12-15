/**
 * Unit tests for copying a routine to another kid. Run with `npm run test:unit`.
 */
import assert from 'node:assert/strict'
import { planRoutineCopy, copyTargets } from './copy'

let passed = 0
let failed = 0
function t(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  ok    ${name}`) } catch (err) { failed++; console.log(`  FAIL  ${name}\n        ${(err as Error).message}`) }
}

const owner = '11111111-1111-4111-8111-111111111111'
const kidA = '22222222-2222-4222-8222-222222222222'
const kidB = '33333333-3333-4333-8333-333333333333'
const photo = `${owner}/${kidA}/44444444-4444-4444-8444-444444444444.jpg`
const src = {
  name: 'Morning', type: 'morning', icon: 'sun', color: '#fbbf24', reward_cents: 50, is_active: true,
  auto_read_aloud: true, target_duration_seconds: 1200, reward_minutes: 15,
  routine_steps: [
    { title: 'Get dressed', icon: 'shirt', order_index: 2, duration_seconds: 300 },
    { title: 'Brush teeth', icon: 'tooth', order_index: 0, image_path: photo },
    { title: 'Breakfast', icon: null, order_index: 1 },
  ],
}
const ids = () => '55555555-5555-4555-8555-555555555555'

console.log('planRoutineCopy')
t('copies the routine onto the target kid with steps in order', () => {
  const p = planRoutineCopy(src, { childId: kidB, ownerId: owner, premium: true }, ids)
  assert.equal(p.routine.child_id, kidB)
  assert.deepEqual(p.steps.map((s) => s.title), ['Brush teeth', 'Breakfast', 'Get dressed'])
  assert.deepEqual(p.steps.map((s) => s.order_index), [0, 1, 2])
  assert.equal(p.steps[1].icon, 'check')
  assert.equal(p.steps[2].duration_seconds, 300)
})
t('on Premium, a picture is duplicated into the target kid folder', () => {
  const p = planRoutineCopy(src, { childId: kidB, ownerId: owner, premium: true }, ids)
  assert.deepEqual(p.steps[0].photo, { from: photo, to: `${owner}/${kidB}/55555555-5555-4555-8555-555555555555.jpg` })
  assert.equal(p.photosDropped, 0)
  assert.equal(p.routine.target_duration_seconds, 1200)
})
t('off Premium, pictures and the finish-by timer are left off and counted', () => {
  const p = planRoutineCopy(src, { childId: kidB, ownerId: owner, premium: false }, ids)
  assert.equal(p.steps[0].photo, null)
  assert.equal(p.photosDropped, 1)
  assert.equal(p.routine.target_duration_seconds, undefined)
  assert.equal(p.routine.auto_read_aloud, true)
  assert.equal(p.routine.reward_minutes, 15)
})
t('a picture outside this family folder is never copied', () => {
  const other = { ...src, routine_steps: [{ title: 'x', order_index: 0, image_path: `99999999-9999-4999-8999-999999999999/${kidA}/44444444-4444-4444-8444-444444444444.jpg` }] }
  const p = planRoutineCopy(other, { childId: kidB, ownerId: owner, premium: true }, ids)
  assert.equal(p.steps[0].photo, null)
})

console.log('copyTargets')
t('keeps family kids only, drops the source kid and repeats', () => {
  assert.deepEqual(copyTargets([kidB, kidA, kidB.toUpperCase(), 'stranger'], [kidA, kidB], kidA), [kidB])
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed) process.exit(1)
console.log('routine copy tests passed')
