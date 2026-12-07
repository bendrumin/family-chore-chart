import assert from 'node:assert/strict'
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { X_HANDLE, X_URL } from './social'

assert.equal(X_HANDLE, '@ChoreStarApp')
assert.equal(X_URL, 'https://x.com/ChoreStarApp')
assert.ok(X_URL.endsWith(X_HANDLE.slice(1)), 'URL and handle name the same account')

// A page's own `twitter: {…}` metadata replaces the root one whole (Next merges
// metadata shallowly), so each must carry the handle or its X card loses the credit.
function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) return pages(p)
    return /\.(tsx|ts)$/.test(name) ? [p] : []
  })
}
const missing = pages(join(__dirname, '../../app')).filter((f) => {
  const s = readFileSync(f, 'utf8')
  return s.includes('twitter: {') && !s.includes('site: X_HANDLE')
})
assert.deepEqual(missing, [], 'pages whose twitter metadata lacks site: X_HANDLE')
console.log('social: ok')
