import assert from 'node:assert/strict'
import { OUTREACH_CAMPAIGNS } from './outreach-campaigns'
import { getRecipientSubject } from './outreach-subject'
import type { PowerUserReport, PowerUserStat } from './types'

const DAY = 86400000
function user(over: Partial<PowerUserStat>): PowerUserStat {
  return {
    userId: 'u', email: 'parent@example.com', familyName: 'The Lees', subscription: 'free',
    signedUpAt: new Date(Date.now() - 5 * DAY).toISOString(), lastSignInAt: null, childCount: 0,
    activeChoreCount: 0, routineCount: 0, choreCompletions: 0, routineCompletions: 0, badgesEarned: 0,
    kidPinsSet: 0, kidLogins: 0, lastChoreActivity: null, lastRoutineActivity: null, lastKidLogin: null,
    activityScore: 0, tenureDays: 5, daysSinceLastSignIn: null, lastActivityAt: null,
    daysSinceLastActivity: null, engagementTier: 'dormant', usesKidLogin: false, usesRoutines: false,
    onIOS: true, ...over,
  }
}
const ago = (d: number) => new Date(Date.now() - d * DAY).toISOString()

// No child yet: families 3 to 30 days in with no kid, never the founder.
const noChild = OUTREACH_CAMPAIGNS['no-child']
const picked = noChild
  .selectRecipients({ allUsers: [
    user({ email: 'a@example.com', signedUpAt: ago(1) }),
    user({ email: 'b@example.com', signedUpAt: ago(3) }),
    user({ email: 'c@example.com', signedUpAt: ago(10), childCount: 1 }),
    user({ email: 'd@example.com', signedUpAt: ago(31) }),
    user({ email: 'bsiegel13@gmail.com', signedUpAt: ago(5) }),
  ] } as unknown as PowerUserReport)
  .map((u) => u.email)
assert.deepEqual(picked, ['b@example.com'])

const subject = getRecipientSubject('no-child', noChild, user({}))
assert.equal(subject, 'Your first chore chart takes two minutes')
const body = noChild.text(user({}))
assert.match(body, /^Hi there,/)
assert.match(body, /tap Add child/)
assert.match(body, /4-digit PIN/)
// Works for app and web signups alike: no web-only dashboard link, no em dashes.
assert.ok(!body.includes('/dashboard'))
assert.ok(!`${subject}${body}`.includes('—'))
// Sorry, checkout was broken: only the listed families, only while still free.
const broken = OUTREACH_CAMPAIGNS['checkout-broken']
const listed = '1c27bc04-b30d-4402-9be5-e3cc9612a873'
const pickedBroken = broken
  .selectRecipients({ allUsers: [
    user({ userId: listed, email: 'listed@example.com' }),
    user({ userId: '4ee93965-719f-442b-bd8a-caad73e63fff', email: 'upgraded@example.com', subscription: 'premium' }),
    user({ userId: 'not-listed', email: 'other@example.com' }),
  ] } as unknown as PowerUserReport)
  .map((u) => u.email)
assert.deepEqual(pickedBroken, ['listed@example.com'])
assert.equal(getRecipientSubject('checkout-broken', broken, user({})), 'Sorry, our upgrade button was broken')
const sorry = broken.text(user({}))
assert.match(sorry, /Nobody was charged/)
assert.match(sorry, /7 days free/)
assert.match(sorry, /add an extra week/)
assert.ok(!sorry.includes('—'))

// Greetings use a first name from first.last@, never a surname or an initial.
const hello = (email: string) => broken.text(user({ email })).split('\n')[0]
assert.equal(hello('kate.sipple@example.com'), 'Hi Kate,')
assert.equal(hello('k.pankratz00@example.com'), 'Hi there,')
assert.equal(hello('jo.smithson@example.com'), 'Hi there,')
assert.equal(hello('maria.garcia2@example.com'), 'Hi Maria,')
assert.equal(hello('dadof3@example.com'), 'Hi there,')

console.log('outreach-campaigns: ok')
