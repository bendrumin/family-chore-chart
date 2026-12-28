import { ImageResponse } from 'next/og'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { formatMoney } from '@/lib/constants/currencies'
import { verifyYearReviewToken } from '@/lib/year-review/token'
import { loadFamilyYear } from '@/lib/year-review/load'
import { familyTitle } from '@/lib/year-review/compute'
import { resolveActiveTheme, themeCssVars } from '@/lib/utils/resolve-theme'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * GET /year-review/<year>/<token>/image: the "Keep it" picture, 1080x1350
 * (a portrait post). First names and totals only, by design: it is made to
 * be sent around.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ year: string; token: string }> }) {
  const { year: yearParam, token } = await params
  const year = Number(yearParam)
  const familyId = Number.isInteger(year) ? verifyYearReviewToken(token, year) : null
  if (!familyId) return new Response('Not found', { status: 404 })

  const admin = createServiceRoleClient()
  const [review, { data: settings }] = await Promise.all([
    loadFamilyYear(admin, familyId, year),
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- custom_theme is json
    (admin as any).from('family_settings').select('custom_theme').eq('user_id', familyId).maybeSingle(),
  ])
  // The family's theme, like their dashboard hero: the AA-checked hero pair
  // under white text. Brand indigo to purple when no theme is set.
  const theme = resolveActiveTheme(settings?.custom_theme ?? null, new Date(Date.UTC(year, 11, 31)))
  const vars = theme ? themeCssVars(theme.colors, false) : null
  const from = vars?.['--hero-fill'] ?? '#4f46e5'
  const to = vars?.['--hero-secondary-fill'] ?? '#7c3aed'
  if (!review.eligible) return new Response('Not found', { status: 404 })
  const money = (c: number) => formatMoney(c, review.currencyCode)

  const big: [string, string][] = [['chores checked off', review.totals.choresDone.toLocaleString('en-US')]]
  if (review.totals.routinesDone > 0) big.push(['routines finished', review.totals.routinesDone.toLocaleString('en-US')])
  if (review.totals.earnedCents > 0) big.push(['earned together', money(review.totals.earnedCents)])
  const kids = review.kids.slice(0, 4)

  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', padding: '80px', background: `linear-gradient(160deg, ${from} 0%, ${to} 100%)`, color: 'white', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ display: 'flex', fontSize: 34, fontWeight: 700, letterSpacing: 4, textTransform: 'uppercase', opacity: 0.9 }}>{`${year} on ChoreStar`}</div>
        <div style={{ display: 'flex', fontSize: 84, fontWeight: 800, marginTop: 20, lineHeight: 1.05, letterSpacing: -2 }}>{familyTitle(review.familyName)}</div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 64, gap: 28 }}>
          {big.map(([label, value]) => (
            <div key={label} style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
              <div style={{ display: 'flex', fontSize: 104, fontWeight: 800, letterSpacing: -3 }}>{value}</div>
              <div style={{ display: 'flex', fontSize: 38, opacity: 0.9 }}>{label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', marginTop: 'auto', gap: 18 }}>
          {kids.map((k) => (
            <div key={k.id} style={{ display: 'flex', alignItems: 'center', gap: 22, background: 'rgba(255,255,255,0.14)', borderRadius: 28, padding: '22px 30px' }}>
              <div style={{ display: 'flex', width: 64, height: 64, borderRadius: 32, background: 'white', color: from, alignItems: 'center', justifyContent: 'center', fontSize: 34, fontWeight: 800 }}>
                {k.name.charAt(0).toUpperCase()}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <div style={{ display: 'flex', fontSize: 40, fontWeight: 700 }}>{`${k.name}: ${(k.choresDone + k.routinesDone).toLocaleString('en-US')} check-offs`}</div>
                {k.topChores[0] && (
                  <div style={{ display: 'flex', fontSize: 28, opacity: 0.9, marginTop: 4 }}>{`Most done: ${k.topChores[0].name}`}</div>
                )}
              </div>
            </div>
          ))}
          <div style={{ display: 'flex', justifyContent: 'flex-end', fontSize: 30, fontWeight: 700, opacity: 0.9, marginTop: 18 }}>chorestar.app</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1350, headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' } }
  )
}
