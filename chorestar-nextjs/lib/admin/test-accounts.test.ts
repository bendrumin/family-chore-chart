/**
 * Unit tests for which accounts the admin numbers leave out.
 * Run with `npm run test:unit`.
 */
import assert from 'node:assert/strict'
import { isTestAccount } from './test-accounts'

for (const e of ['appreview@chorestar.app', ' TestReview@ChoreStar.app', 'bsiegel13+uitest-preview@gmail.com', 'bsiegel13+e2e-1@gmail.com']) {
  assert.equal(isTestAccount(e), true, e)
}
for (const e of ['bsiegel13@gmail.com', 'someone+kids@gmail.com', 'notbsiegel13+x@gmail.com', 'a@notchorestar.app', 'chorestar.app@gmail.com', '', null, undefined]) {
  assert.equal(isTestAccount(e), false, String(e))
}
console.log('test accounts: all ok')
