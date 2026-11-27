import { NextResponse } from 'next/server'
import { requireAdminApi } from '@/lib/admin/require-admin'
import { analyzePowerUsers } from '@/lib/admin/power-users'
import { adminCached } from '@/lib/admin/cached'

export const dynamic = 'force-dynamic'

/** Totals and the top families for the Power Users tab. The full per-family list stays server-side. */
export async function GET(request: Request) {
  const { error } = await requireAdminApi()
  if (error) return error

  try {
    const report = await adminCached('power-users', request, async (admin) => {
      const { generatedAt, totals, topByActivity } = await analyzePowerUsers(admin)
      return { generatedAt, totals, topByActivity }
    })
    return NextResponse.json(report)
  } catch (err) {
    console.error('Admin power-users error:', err)
    return NextResponse.json({ error: 'Failed to analyze users' }, { status: 500 })
  }
}
