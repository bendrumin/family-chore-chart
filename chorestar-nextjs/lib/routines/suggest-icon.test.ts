/**
 * Unit tests for suggestStepIcon. Run with `npm run test:unit`.
 */
import assert from 'node:assert/strict'
import { suggestStepIcon } from './suggest-icon'
import { ROUTINE_ICONS } from '@/lib/constants/routine-icons'

let passed = 0
let failed = 0
function t(name: string, fn: () => void) {
  try { fn(); passed++; console.log(`  ok    ${name}`) } catch (err) { failed++; console.log(`  FAIL  ${name}\n        ${(err as Error).message}`) }
}

const cases: [string, string | null][] = [
  ['Brush teeth', 'brush-teeth'],
  ['brush your TEETH!', 'brush-teeth'],
  ['Floss', 'floss-teeth'],
  ['Brush hair', 'brush-hair'],
  ['Get dressed', 'get-dressed'],
  ['Put on PJs', 'put-on-pajamas'],
  ['Shoes and socks on', 'put-on-shoes'],
  ['Make your bed', 'make-bed'],
  ['Eat breakfast', 'eat-breakfast'],
  ['Water the plants', 'water-plants'],
  ['Drink a glass of water', 'drink-water'],
  ['Walk the dog', 'walk-dog'],
  ['Feed Biscuit', 'feed-pet'],
  ['Pack backpack', 'pack-backpack'],
  ['Homework', 'do-homework'],
  ['Read for 20 minutes', 'read-book'],
  ['Bedtime story', 'bedtime-story'],
  ['Piano practice', 'play-instrument'],
  ['Soccer practice', 'sports'],
  ['Tidy your room', 'clean-room'],
  ['Put toys away', 'put-away-toys'],
  ['Take out the trash', 'take-out-trash'],
  ['Wash hands', 'wash-hands'],
  ['Lights out', 'lights-out'],
  ['Vitamins', null],
  ['', null],
]

console.log('suggestStepIcon')
for (const [title, want] of cases) t(`"${title}" -> ${want}`, () => assert.equal(suggestStepIcon(title), want))
t('every suggestion is a real icon', () => {
  for (const [title] of cases) {
    const k = suggestStepIcon(title)
    if (k) assert.ok(k in ROUTINE_ICONS, k)
  }
})

console.log(`\n${passed} passed, ${failed} failed`)
if (failed) process.exit(1)
console.log('suggest-icon tests passed')
