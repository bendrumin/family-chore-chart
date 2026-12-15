import assert from 'node:assert/strict'
import {
  rememberFamilyCode, rememberedFamilyCode, forgetFamilyCode, forgetFamilyCodeIf,
  isInvalidFamilyCodeError, kidLoginPath,
} from './remembered-family'

// Node has no localStorage: a Map stands in for the browser's. The module
// only reaches for it when called, so installing it after the import is fine.
const store = new Map<string, string>()
let broken = false
;(globalThis as { localStorage?: unknown }).localStorage = {
  getItem: (k: string) => { if (broken) throw new Error('denied'); return store.get(k) ?? null },
  setItem: (k: string, v: string) => { if (broken) throw new Error('denied'); store.set(k, v) },
  removeItem: (k: string) => { if (broken) throw new Error('denied'); store.delete(k) },
}


// Remember, read back, forget.
assert.equal(rememberedFamilyCode(), null)
rememberFamilyCode('abc12345')
assert.equal(rememberedFamilyCode(), 'abc12345')
forgetFamilyCode()
assert.equal(rememberedFamilyCode(), null)

// A stale code is forgotten; a different, newer one is kept.
rememberFamilyCode('abc12345')
forgetFamilyCodeIf('ABC12345')
assert.equal(rememberedFamilyCode(), null, 'the dead code is dropped, whatever its case')
rememberFamilyCode('def67890')
forgetFamilyCodeIf('abc12345')
assert.equal(rememberedFamilyCode(), 'def67890', 'another tab’s good code survives')
forgetFamilyCodeIf('')
assert.equal(rememberedFamilyCode(), 'def67890')

// Only the server's wrong-code answer counts, not a network or PIN error.
assert.equal(isInvalidFamilyCodeError('Invalid family code'), true)
assert.equal(isInvalidFamilyCodeError('Invalid PIN'), false)
assert.equal(isInvalidFamilyCodeError('Could not check the family code'), false)
assert.equal(isInvalidFamilyCodeError(undefined), false)

// Paths: the PIN pad for a remembered code, else the code form.
assert.equal(kidLoginPath('def67890'), '/kid-login/def67890')
assert.equal(kidLoginPath('a b/c'), '/kid-login/a%20b%2Fc')
assert.equal(kidLoginPath(null), '/kid-login')
assert.equal(kidLoginPath(''), '/kid-login')

// Private mode: storage throws, nothing else does.
broken = true
assert.doesNotThrow(() => rememberFamilyCode('abc12345'))
assert.equal(rememberedFamilyCode(), null)
assert.doesNotThrow(() => forgetFamilyCode())
assert.doesNotThrow(() => forgetFamilyCodeIf('abc12345'))

console.log('remembered-family: ok')
