/**
 * Copying a routine to another kid (December 2026: "my kids all do the same
 * routine, I don't want to build it three times"). Pure planning here so
 * copy.test.ts covers it; /api/routines/[routineId]/copy does the writes.
 *
 * A copy is an independent routine: the kid completes and earns on their own,
 * and editing one leaves the others alone. Step pictures live in each kid's
 * own storage folder and are deleted with their routine, so a copy gets its
 * own duplicate of every picture rather than pointing at the original.
 */

import { isStepPhotoPathFor, stepPhotoObjectPath } from './step-photos'

export const MAX_COPY_TARGETS = 10

export interface SourceRoutine {
  name: string
  type: string
  icon: string
  color: string
  reward_cents: number
  is_active: boolean
  auto_read_aloud?: boolean | null
  target_duration_seconds?: number | null
  reward_minutes?: number | null
  routine_steps?: SourceStep[] | null
}

export interface SourceStep {
  title: string
  description?: string | null
  icon?: string | null
  order_index: number
  duration_seconds?: number | null
  image_path?: string | null
}

export interface PlannedStep {
  title: string
  description: string | null
  icon: string
  order_index: number
  duration_seconds: number | null
  /** The picture to duplicate into the target kid's folder, if any. */
  photo: { from: string; to: string } | null
}

export interface RoutineCopyPlan {
  routine: {
    child_id: string
    name: string
    type: string
    icon: string
    color: string
    reward_cents: number
    is_active: boolean
    auto_read_aloud?: boolean
    target_duration_seconds?: number
    reward_minutes?: number
  }
  steps: PlannedStep[]
  /** Pictures left off because the family is not on Premium. */
  photosDropped: number
}

export function planRoutineCopy(
  source: SourceRoutine,
  target: { childId: string; ownerId: string; premium: boolean },
  newId: () => string
): RoutineCopyPlan {
  let photosDropped = 0
  const steps = [...(source.routine_steps ?? [])]
    .sort((a, b) => a.order_index - b.order_index)
    .map((s, i): PlannedStep => {
      let photo: PlannedStep['photo'] = null
      if (s.image_path && isStepPhotoPathFor(s.image_path, target.ownerId)) {
        if (target.premium) photo = { from: s.image_path, to: stepPhotoObjectPath(target.ownerId, target.childId, newId()) }
        else photosDropped++
      }
      return {
        title: s.title,
        description: s.description ?? null,
        icon: s.icon || 'check',
        order_index: i,
        duration_seconds: s.duration_seconds ?? null,
        photo,
      }
    })

  const routine: RoutineCopyPlan['routine'] = {
    child_id: target.childId,
    name: source.name,
    type: source.type,
    icon: source.icon,
    color: source.color,
    reward_cents: source.reward_cents,
    is_active: source.is_active,
  }
  // Optional columns are only set when the source uses them, like the create route.
  if (source.auto_read_aloud) routine.auto_read_aloud = true
  if (target.premium && source.target_duration_seconds) routine.target_duration_seconds = source.target_duration_seconds
  if (source.reward_minutes) routine.reward_minutes = source.reward_minutes

  return { routine, steps, photosDropped }
}

/** Target kids that are valid to copy to: the family's own, not the source, no repeats. */
export function copyTargets(requested: string[], familyKidIds: string[], sourceChildId: string): string[] {
  const family = new Set(familyKidIds.map((id) => id.toLowerCase()))
  const out: string[] = []
  for (const id of requested) {
    const k = id.toLowerCase()
    if (k === sourceChildId.toLowerCase() || !family.has(k) || out.includes(k)) continue
    out.push(k)
  }
  return out
}
