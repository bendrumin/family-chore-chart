/**
 * The New Year's Day email, in two versions (sent by scripts/new-year-email.ts):
 *
 * - recap: families with a Year in Review (MIN_CHECKOFFS or more). Their
 *   numbers, one line per kid, and the signed link to their year.
 * - freshStart: everyone else. What Set up 2027 does, a link that opens it,
 *   and the kid login link, since most quiet families never got a kid signed in.
 *
 * Plain text from Ben like the other outreach, so a reply reaches him.
 */
import { formatMoney } from '@/lib/constants/currencies'
import type { FamilyYear } from './compute'

export const NEW_YEAR_CAMPAIGN = (year: number) => `new-year-${year}`

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

function list(parts: string[]): string {
  if (parts.length <= 1) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

export function recapEmail(review: FamilyYear, url: string): { subject: string; text: string } {
  const { totals, year } = review
  const money = (c: number) => formatMoney(c, review.currencyCode)
  const did = list([
    totals.choresDone ? `checked off ${plural(totals.choresDone, 'chore')}` : '',
    totals.routinesDone ? `finished ${plural(totals.routinesDone, 'routine')}` : '',
    totals.earnedCents > 0 ? `earned ${money(totals.earnedCents)}` : '',
  ].filter(Boolean))
  const who = review.kids.length === 1 ? review.kids[0].name : 'Your kids'

  const kidLines = review.kids.slice(0, 6).map((k) => {
    const bits = [plural(k.choresDone + k.routinesDone, 'check-off')]
    if (k.bestStreak >= 2) bits.push(`best streak ${k.bestStreak} days`)
    if (k.topChores[0]) bits.push(`most done: ${k.topChores[0].name}`)
    return `${k.name}: ${bits.join(', ')}`
  })

  const lines = [
    'Hi there,',
    '',
    `Happy New Year. ${who} ${did} on ChoreStar in ${year}.`,
    '',
    ...(review.kids.length > 1 ? [...kidLines, ''] : []),
    `Here's your family's ${year}, with each kid's busiest month, favorite routine and badges:`,
    url,
    '',
    "You can save it as an image or send the link to the grandparents. Anyone with the link can see it, so share it with people you'd show the chart to.",
    '',
    `At the bottom there's a Set up ${year + 1} button: a New Year routine, a savings goal for each kid, and starter chores for any empty chart.`,
    '',
    "Thanks for making ChoreStar part of your year. If you'd rather not get emails like this, reply and I'll stop.",
    '',
    'Ben',
    'Founder, ChoreStar',
  ]
  return { subject: `Your ${year} on ChoreStar`, text: lines.join('\n') }
}

export function freshStartEmail(args: { year: number; hasKids: boolean; kidLoginCode: string | null; origin?: string }): { subject: string; text: string } {
  const origin = args.origin ?? 'https://chorestar.app'
  const next = args.year + 1
  const lines = [
    'Hi there,',
    '',
    `Happy New Year. If you'd like to give the chore chart another go in ${next}, ChoreStar now has a short setup for it on your dashboard:`,
    '',
    '- A New Year routine: Room Reset, Sunday Reset or New Year Goals. Pick one and change any step.',
    '- A savings goal for each kid, so their chores fill a progress bar.',
    '- Four starter chores for any kid whose chart is empty.',
    '',
    args.hasKids
      ? `It takes about five minutes: ${origin}/dashboard?fresh-start=1`
      : `Add your kids first, then tap Set up ${next} on the dashboard: ${origin}/dashboard?fresh-start=1`,
    'Sign in with the same account you use in the app.',
    '',
    ...(args.kidLoginCode
      ? [
          `Kids can check off their own chores on a tablet or phone with a PIN you set, no email needed. Your family's kid login is ${origin}/kid-login/${args.kidLoginCode}`,
          '',
        ]
      : []),
    "If ChoreStar didn't fit your family, I'd like to know why, so just reply. And if you'd rather not get emails like this, reply and I'll stop.",
    '',
    'Ben',
    'Founder, ChoreStar',
  ]
  return { subject: `A clean slate for ${next}`, text: lines.join('\n') }
}
