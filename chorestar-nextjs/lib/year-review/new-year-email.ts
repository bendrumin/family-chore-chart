/**
 * The New Year's Day email, in two versions (sent by scripts/new-year-email.ts):
 *
 * - recap: families with a Year in Review (MIN_CHECKOFFS or more). Their
 *   numbers, one line per kid, and the signed link to their year.
 * - freshStart: everyone else. What Set up 2027 does, a link that opens it,
 *   and the kid login link, since most quiet families never got a kid signed in.
 *
 * From Ben, so a reply reaches him. Branded HTML in the billing alert's frame
 * (lib/billing/alert-email.ts: lavender page, logo, white card; tables and
 * inline styles so Gmail, Apple Mail and Outlook agree), with a plain-text
 * twin. The recap's hero uses the celebration gradient, with a solid
 * bgcolor for Outlook, which drops CSS gradients.
 */
import { formatMoney } from '@/lib/constants/currencies'
import { esc } from '@/lib/billing/alert-email'
import type { FamilyYear } from './compute'

export const NEW_YEAR_CAMPAIGN = (year: number) => `new-year-${year}`

export interface NewYearEmail { subject: string; text: string; html: string }

const plural = (n: number, one: string, many = `${one}s`) => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`

function list(parts: string[]): string {
  if (parts.length <= 1) return parts.join('')
  return `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`
}

const SITE = 'https://chorestar.app'
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
// Fraunces where the client has it (Apple Mail with it installed), Georgia elsewhere.
const SERIF = "Fraunces,Georgia,'Times New Roman',serif"
const INK = '#111827'
const BODY = '#374151'
const MUTED = '#6b7280'
// #4f46e5 rather than the #6366f1 the alerts use: white on it passes AA.
const ACCENT = '#4f46e5'

const p = (html: string, extra = '') => `<p style="margin:0 0 16px;font-size:16px;line-height:1.6;color:${BODY}${extra}">${html}</p>`
const button = (label: string, href: string) =>
  `<a href="${esc(href)}" style="display:inline-block;padding:13px 22px;border-radius:12px;background:${ACCENT};color:#ffffff;font-size:16px;font-weight:700;text-decoration:none">${esc(label)}</a>`

function shell(args: { title: string; preheader: string; hero?: string; body: string; footer: string }): string {
  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(args.title)}</title></head>
<body style="margin:0;padding:0;background:#f5f3ff">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:#f5f3ff">${esc(args.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3ff;font-family:${FONT}">
<tr><td align="center" style="padding:28px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
    <tr><td style="padding:0 4px 16px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="vertical-align:middle"><img src="${SITE}/icon-192.png" width="32" height="32" alt="" style="display:block;border-radius:8px"></td>
        <td style="vertical-align:middle;padding-left:10px;font-size:16px;font-weight:800;color:${INK}">ChoreStar</td>
      </tr></table>
    </td></tr>
    ${args.hero ?? ''}
    <tr><td style="background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;padding:28px 24px">
      ${args.body}
      <p style="margin:24px 0 0;font-size:16px;line-height:1.5;color:${INK}">Ben<br><span style="font-size:14px;color:${MUTED}">Founder, ChoreStar</span></p>
    </td></tr>
    <tr><td style="padding:16px 4px 0;font-size:12px;line-height:1.5;color:${MUTED}">${esc(args.footer)}</td></tr>
  </table>
</td></tr>
</table>
</body></html>`
}

export function recapEmail(review: FamilyYear, url: string): NewYearEmail {
  const { totals, year } = review
  const money = (c: number) => formatMoney(c, review.currencyCode)
  const did = list([
    totals.choresDone ? `checked off ${plural(totals.choresDone, 'chore')}` : '',
    totals.routinesDone ? `finished ${plural(totals.routinesDone, 'routine')}` : '',
    totals.earnedCents > 0 ? `earned ${money(totals.earnedCents)}` : '',
  ].filter(Boolean))
  const who = review.kids.length === 1 ? review.kids[0].name : 'Your kids'
  const kids = review.kids.slice(0, 6).map((k) => {
    const bits = [plural(k.choresDone + k.routinesDone, 'check-off')]
    if (k.bestStreak >= 2) bits.push(`best streak ${k.bestStreak} days`)
    if (k.topChores[0]) bits.push(`most done: ${k.topChores[0].name}`)
    return { name: k.name, bits }
  })
  const lead = `Happy New Year. ${who} ${did} on ChoreStar in ${year}.`
  const share = "You can save it as an image or send the link to the grandparents. Anyone with the link can see it, so share it with people you'd show the chart to."
  const next = `At the bottom there's a Set up ${year + 1} button: a New Year routine, a savings goal for each kid, and starter chores for any empty chart.`
  const bye = "Thanks for making ChoreStar part of your year. If you'd rather not get emails like this, reply and I'll stop."
  const footer = `You're getting this because your family uses ChoreStar. This link is only for your family.`

  const text = [
    'Hi there,',
    '',
    lead,
    '',
    ...(review.kids.length > 1 ? [...kids.map((k) => `${k.name}: ${k.bits.join(', ')}`), ''] : []),
    `Here's your family's ${year}, with each kid's busiest month, favorite routine and badges:`,
    url,
    '',
    share,
    '',
    next,
    '',
    bye,
    '',
    'Ben',
    'Founder, ChoreStar',
  ].join('\n')

  const stats = [
    totals.choresDone ? { n: totals.choresDone.toLocaleString('en-US'), label: totals.choresDone === 1 ? 'chore' : 'chores' } : null,
    totals.routinesDone ? { n: totals.routinesDone.toLocaleString('en-US'), label: totals.routinesDone === 1 ? 'routine' : 'routines' } : null,
    totals.earnedCents > 0 ? { n: money(totals.earnedCents), label: 'earned' } : null,
  ].filter((s): s is { n: string; label: string } => !!s)
  const hero = `<tr><td style="padding:0 0 16px">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" bgcolor="${ACCENT}" style="background:${ACCENT};background-image:linear-gradient(135deg,#4f46e5,#7c3aed);border-radius:16px">
      <tr><td style="padding:28px 24px 8px;color:#ffffff">
        <div style="font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#e0e7ff">Your year on ChoreStar</div>
        <div style="font-family:${SERIF};font-size:30px;line-height:1.2;font-weight:700;color:#ffffff;margin-top:6px">${esc(review.kids.length === 1 ? `${review.kids[0].name}'s ${year}` : `Your family's ${year}`)}</div>
      </td></tr>
      <tr><td style="padding:12px 16px 24px">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
          ${stats.map((s) => `<td align="center" valign="top" style="padding:0 8px;color:#ffffff;width:${Math.floor(100 / stats.length)}%">
            <div style="font-size:28px;line-height:1.2;font-weight:800;color:#ffffff">${esc(s.n)}</div>
            <div style="font-size:14px;color:#e0e7ff;margin-top:2px">${esc(s.label)}</div>
          </td>`).join('')}
        </tr></table>
      </td></tr>
    </table>
  </td></tr>`

  const kidRows = review.kids.length > 1
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border:1px solid #e5e7eb;border-radius:12px;border-collapse:separate">
        ${kids.map((k, i) => `<tr><td style="padding:12px 16px;${i ? 'border-top:1px solid #e5e7eb;' : ''}">
          <div style="font-size:16px;font-weight:700;color:${INK}">${esc(k.name)}</div>
          <div style="font-size:14px;line-height:1.5;color:${MUTED};margin-top:2px">${esc(k.bits.join(' · '))}</div>
        </td></tr>`).join('')}
      </table>`
    : ''

  const html = shell({
    title: `Your ${year} on ChoreStar`,
    preheader: lead.replace('Happy New Year. ', ''),
    hero,
    footer,
    body: [
      p('Hi there,'),
      p(esc(lead)),
      kidRows,
      p(esc(`Here's your family's ${year}, with each kid's busiest month, favorite routine and badges.`)),
      `<div style="margin:4px 0 24px">${button(`See your ${year}`, url)}</div>`,
      p(esc(share)),
      p(esc(next)),
      p(esc(bye), ';margin-bottom:0'),
    ].join('\n'),
  })
  return { subject: `Your ${year} on ChoreStar`, text, html }
}

export function freshStartEmail(args: { year: number; hasKids: boolean; kidLoginCode: string | null; origin?: string }): NewYearEmail {
  const origin = args.origin ?? SITE
  const next = args.year + 1
  const setupUrl = `${origin}/dashboard?fresh-start=1`
  const kidUrl = args.kidLoginCode ? `${origin}/kid-login/${args.kidLoginCode}` : null
  const lead = `Happy New Year. If you'd like to give the chore chart another go in ${next}, ChoreStar now has a short setup for it on your dashboard:`
  const items = [
    { icon: '🧹', title: 'A New Year routine', body: 'Room Reset, Sunday Reset or New Year Goals. Pick one and change any step.' },
    { icon: '🐷', title: 'A savings goal for each kid', body: 'Their chores fill a progress bar.' },
    { icon: '✅', title: 'Four starter chores', body: 'For any kid whose chart is empty.' },
  ]
  const go = args.hasKids ? 'It takes about five minutes.' : `Add your kids first, then tap Set up ${next} on the dashboard.`
  const signIn = 'Sign in with the same account you use in the app.'
  const kids = 'Kids can check off their own chores on a tablet or phone with a PIN you set, no email needed.'
  const bye = "If ChoreStar didn't fit your family, I'd like to know why, so just reply. And if you'd rather not get emails like this, reply and I'll stop."

  const text = [
    'Hi there,',
    '',
    lead,
    '',
    ...items.map((i) => `- ${i.title}: ${i.body}`),
    '',
    `${go} ${setupUrl}`,
    signIn,
    '',
    ...(kidUrl ? [`${kids} Your family's kid login is ${kidUrl}`, ''] : []),
    bye,
    '',
    'Ben',
    'Founder, ChoreStar',
  ].join('\n')

  const itemRows = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 24px">
    ${items.map((i) => `<tr><td valign="top" style="padding:0 12px 14px 0;width:36px">
        <div style="width:36px;height:36px;line-height:36px;text-align:center;border-radius:10px;background:#eef2ff;font-size:18px">${i.icon}</div>
      </td><td valign="top" style="padding:0 0 14px">
        <div style="font-size:16px;font-weight:700;color:${INK}">${esc(i.title)}</div>
        <div style="font-size:15px;line-height:1.5;color:${MUTED}">${esc(i.body)}</div>
      </td></tr>`).join('')}
  </table>`
  const kidBox = kidUrl
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;background:#f5f3ff;border:1px solid #e0e7ff;border-radius:12px">
        <tr><td style="padding:16px">
          <div style="font-size:15px;line-height:1.5;color:${BODY}">${esc(kids)}</div>
          <div style="margin-top:8px;font-size:15px;font-weight:700"><a href="${esc(kidUrl)}" style="color:${ACCENT};text-decoration:none">${esc(kidUrl.replace(/^https?:\/\//, ''))}</a></div>
        </td></tr>
      </table>`
    : ''

  const html = shell({
    title: `A clean slate for ${next}`,
    preheader: `A New Year routine, a savings goal for each kid, and starter chores. About five minutes.`,
    footer: "You're getting this because you have a ChoreStar account.",
    body: [
      `<div style="font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:${ACCENT}">New Year on ChoreStar</div>`,
      `<h1 style="margin:6px 0 20px;font-family:${SERIF};font-size:28px;line-height:1.2;font-weight:700;color:${INK}">A clean slate for ${next}</h1>`,
      p('Hi there,'),
      p(esc(lead)),
      itemRows,
      `<div style="margin:0 0 10px">${button(`Set up ${next}`, setupUrl)}</div>`,
      p(esc(`${go} ${signIn}`), `;font-size:14px;color:${MUTED}`),
      kidBox,
      p(esc(bye), ';margin-bottom:0'),
    ].join('\n'),
  })
  return { subject: `A clean slate for ${next}`, text, html }
}
