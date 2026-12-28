import { NextResponse } from 'next/server'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { getParentUserId } from '@/lib/utils/parent-auth'
import { getEffectiveFamilyId } from '@/lib/utils/family'
import { reviewYearFor } from '@/lib/year-review/compute'
import { loadFamilyYear } from '@/lib/year-review/load'
import { yearReviewUrl } from '@/lib/year-review/token'

export const dynamic = 'force-dynamic'

/**
 * GET /api/year-review/link (parent: cookie or Bearer, like the iOS app)
 *
 * The signed-in family's Year in Review link, while one is in season
 * (Dec 15 to Jan 31). The dashboard card and the native apps show their
 * "Your year" card from this. `?year=` asks for a specific year.
 */
export async function GET(request: Request) {
  const userId = await getParentUserId(request)
  if (!userId) return NextResponse.json({ error: 'Not signed in' }, { status: 401 })

  const asked = Number(new URL(request.url).searchParams.get('year'))
  const year = Number.isInteger(asked) && asked >= 2025 ? asked : reviewYearFor(new Date())
  if (!year) return NextResponse.json({ inSeason: false })

  const admin = createServiceRoleClient()
  const { effectiveUserId } = await getEffectiveFamilyId(admin, userId)
  const review = await loadFamilyYear(admin, effectiveUserId, year)
  const origin = new URL(request.url).origin.startsWith('http://localhost') ? new URL(request.url).origin : 'https://chorestar.app'
  return NextResponse.json({
    inSeason: true,
    year,
    eligible: review.eligible,
    url: yearReviewUrl(effectiveUserId, year, origin),
    totals: review.totals,
    // The whole recap for the native apps' own screen (iOS YearReviewView).
    ...(new URL(request.url).searchParams.get('full') === '1' ? { review } : {}),
  })
}
