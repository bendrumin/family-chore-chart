import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { verifyYearReviewToken } from '@/lib/year-review/token'
import { loadFamilyYear } from '@/lib/year-review/load'
import { YearReviewStory } from '@/components/year-review/year-review-story'

export const dynamic = 'force-dynamic'

// A family's recap behind an unguessable link: never indexed, never followed.
export const metadata: Metadata = {
  title: 'Your year on ChoreStar',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
}

export default async function YearReviewPage({ params }: { params: Promise<{ year: string; token: string }> }) {
  const { year: yearParam, token } = await params
  const year = Number(yearParam)
  if (!Number.isInteger(year) || year < 2025 || year > 2100) notFound()
  const familyId = verifyYearReviewToken(token, year)
  if (!familyId) notFound()

  const review = await loadFamilyYear(createServiceRoleClient(), familyId, year)
  return <YearReviewStory review={review} imageUrl={`/year-review/${year}/${encodeURIComponent(token)}/image`} />
}
