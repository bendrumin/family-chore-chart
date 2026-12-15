import { NextResponse } from 'next/server'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import { createServiceRoleClient } from '@/lib/supabase/server'
import { getParentUserId } from '@/lib/utils/parent-auth'
import { isFamilyPremium } from '@/lib/routines/server'
import { ROUTINE_STEP_PHOTO_BUCKET } from '@/lib/routines/step-photos'
import { copyTargets, MAX_COPY_TARGETS, planRoutineCopy, type SourceRoutine } from '@/lib/routines/copy'

const bodySchema = z.object({
  childIds: z.array(z.string().uuid()).min(1, 'Pick at least one kid').max(MAX_COPY_TARGETS),
})

/**
 * POST /api/routines/[routineId]/copy  { childIds }
 *
 * Copies a routine, its steps and (on Premium) its step pictures to other
 * kids in the same family. Each copy is independent. See lib/routines/copy.ts.
 * Web sends the session cookie, the native apps a Bearer token, so every
 * query runs on the service role with the owner check written out.
 */
export async function POST(request: Request, { params }: { params: Promise<{ routineId: string }> }) {
  try {
    const { routineId } = await params
    const userId = await getParentUserId(request)
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const parsed = bodySchema.safeParse(await request.json().catch(() => null))
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || 'Invalid input' }, { status: 400 })

    const supabase = createServiceRoleClient()
    const admin = supabase
    const user = { id: userId }

    // The source must be one of this parent's own kids' routines.
    const { data: source } = await supabase
      .from('routines')
      .select('*, routine_steps (*), children!inner (id, user_id)')
      .eq('id', routineId)
      .eq('children.user_id', user.id)
      .maybeSingle()
    if (!source) return NextResponse.json({ error: 'Routine not found' }, { status: 404 })

    const { data: kids } = await supabase.from('children').select('id, name').eq('user_id', user.id)
    const targets = copyTargets(parsed.data.childIds, (kids ?? []).map((k) => k.id), source.child_id)
    if (targets.length === 0) return NextResponse.json({ error: 'Pick another kid to copy to' }, { status: 400 })

    // A kid who already has an active routine with this name is skipped, the
    // same as chores, so copying twice doesn't double anyone's routines.
    const { data: same } = await supabase
      .from('routines')
      .select('child_id')
      .in('child_id', targets)
      .eq('is_active', true)
      .ilike('name', source.name.trim().replace(/[\\%_]/g, (c: string) => `\\${c}`))
    const already = new Set((same ?? []).map((r) => r.child_id.toLowerCase()))
    const toCopy = targets.filter((id) => !already.has(id))
    const names = new Map((kids ?? []).map((k) => [k.id.toLowerCase(), k.name]))
    const skippedNames = targets.filter((id) => already.has(id)).map((id) => names.get(id) ?? '')

    const premium = await isFamilyPremium(user.id)
    const copied: { childId: string; routineId: string }[] = []
    let photosDropped = 0

    for (const childId of toCopy) {
      const plan = planRoutineCopy(source as unknown as SourceRoutine, { childId, ownerId: user.id, premium }, randomUUID)
      photosDropped += plan.photosDropped

      const { data: created, error: routineError } = await supabase
        .from('routines')
        .insert(plan.routine as never)
        .select('id')
        .single()
      if (routineError || !created) {
        console.error('Copy routine insert failed:', routineError)
        return NextResponse.json({ error: 'Could not copy the routine', copied }, { status: 500 })
      }

      // Duplicate each picture into the target kid's folder; a picture that
      // fails to copy just leaves that step showing its icon.
      const steps = await Promise.all(
        plan.steps.map(async ({ photo, ...step }) => {
          let image_path: string | null = null
          if (photo) {
            const { error } = await admin.storage.from(ROUTINE_STEP_PHOTO_BUCKET).copy(photo.from, photo.to)
            if (!error) image_path = photo.to
            else console.error('Copy step photo failed:', error.message)
          }
          return { ...step, routine_id: created.id, ...(image_path ? { image_path } : {}) }
        })
      )

      if (steps.length > 0) {
        const { error: stepsError } = await supabase.from('routine_steps').insert(steps as never)
        if (stepsError) {
          console.error('Copy routine steps failed:', stepsError)
          await supabase.from('routines').delete().eq('id', created.id)
          const orphans = steps.map((s) => (s as { image_path?: string }).image_path).filter((p): p is string => !!p)
          if (orphans.length) await admin.storage.from(ROUTINE_STEP_PHOTO_BUCKET).remove(orphans)
          return NextResponse.json({ error: 'Could not copy the routine steps', copied }, { status: 500 })
        }
      }
      copied.push({ childId, routineId: created.id })
    }

    return NextResponse.json({ copied, kidNames: copied.map((c) => names.get(c.childId) ?? ''), skippedNames, photosDropped }, { status: 201 })
  } catch (error) {
    console.error('Copy routine error:', error)
    return NextResponse.json({ error: 'Could not copy the routine' }, { status: 500 })
  }
}
