import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/admin/require-admin'
import { collectChoreStarMetrics, type HubReport } from '@/lib/admin/hub'
import { adminCached } from '@/lib/admin/cached'

export const dynamic = 'force-dynamic'

/** ChoreStar growth numbers for the admin dashboard. */
export async function GET(request: Request) {
  const { error } = await requireAdminApi()
  if (error) return error

  try {
    const report: HubReport = await adminCached('hub', request, async (admin) => ({
      generatedAt: new Date().toISOString(),
      chorestar: await collectChoreStarMetrics(admin),
    }))
    return NextResponse.json(report)
  } catch (err) {
    console.error('Admin hub error:', err)
    return NextResponse.json({ error: 'Failed to load hub metrics' }, { status: 500 })
  }
}
