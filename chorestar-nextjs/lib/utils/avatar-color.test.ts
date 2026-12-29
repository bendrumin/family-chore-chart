import assert from 'node:assert/strict'
import { avatarHex } from './avatar-color'

let passed = 0
const t = (name: string, fn: () => void) => { fn(); passed++ }

t('app swatch names that are not CSS colours get the apps\' hex', () => {
  assert.equal(avatarHex('rose'), '#ff0080')
  assert.equal(avatarHex('mint'), '#34d399')
  assert.equal(avatarHex('emerald'), '#4fc778')
})
t('names match the apps, not the browser\'s own CSS values', () => {
  assert.equal(avatarHex('blue'), '#3b82f6')
  assert.equal(avatarHex(' Cyan '), '#06b6d4')
})
t('hex passes through as six digits', () => {
  assert.equal(avatarHex('#6366F1'), '#6366f1')
  assert.equal(avatarHex('#abc'), '#aabbcc')
  assert.equal(avatarHex('#11223344'), '#112233')
})
t('nothing usable means null, so callers keep their fallback', () => {
  assert.equal(avatarHex(null), null)
  assert.equal(avatarHex(''), null)
  assert.equal(avatarHex('transparent'), null)
  assert.equal(avatarHex('#zzzzzz'), null)
})
console.log(`avatar-color tests passed\n${passed} passed, 0 failed`)
