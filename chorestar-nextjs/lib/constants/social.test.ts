import assert from 'node:assert/strict'
import { X_HANDLE, X_URL } from './social'

assert.equal(X_HANDLE, '@ChoreStarApp')
assert.equal(X_URL, 'https://x.com/ChoreStarApp')
assert.ok(X_URL.endsWith(X_HANDLE.slice(1)), 'URL and handle name the same account')
console.log('social: ok')
