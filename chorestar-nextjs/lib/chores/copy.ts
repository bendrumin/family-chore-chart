/**
 * Copying chores to other kids, and "every kid does it" when adding one
 * (December 2026 request: siblings with the same chore list). Pure planning so
 * copy.test.ts covers it; the parent apps insert the rows.
 *
 * A copy is an ordinary chore for that kid: they check it off and earn on
 * their own. A shared chore (take turns / first to finish) copies as an
 * ordinary chore, since the rotation belongs to its own group of kids.
 * A kid who already has an active chore with the same name is skipped, so
 * copying twice does not double anyone's list.
 */

export interface ChoreTemplate {
  name: string
  reward_cents: number
  icon?: string | null
  category?: string | null
  days_of_week?: number[] | null
  requires_photo?: boolean | null
  notes?: string | null
  color?: string | null
  reward_minutes?: number | null
}

export interface ExistingChore {
  child_id: string
  name: string
  is_active: boolean
}

export interface ChoreCopyRow {
  child_id: string
  name: string
  reward_cents: number
  is_active: true
  icon: string
  category: string
  days_of_week: number[] | undefined
  requires_photo: boolean
  notes?: string
  color?: string
  reward_minutes?: number
}

export interface ChoreCopyPlan {
  rows: ChoreCopyRow[]
  /** Kid id -> chore names skipped because that kid already has them. */
  skipped: { childId: string; name: string }[]
}

const norm = (s: string) => s.trim().toLowerCase()

export function planChoreCopies(chores: ChoreTemplate[], targetChildIds: string[], existing: ExistingChore[]): ChoreCopyPlan {
  const has = new Set(existing.filter((c) => c.is_active).map((c) => `${c.child_id}|${norm(c.name)}`))
  const rows: ChoreCopyRow[] = []
  const skipped: ChoreCopyPlan['skipped'] = []
  for (const childId of targetChildIds) {
    for (const c of chores) {
      const key = `${childId}|${norm(c.name)}`
      if (has.has(key)) {
        skipped.push({ childId, name: c.name })
        continue
      }
      has.add(key)
      const row: ChoreCopyRow = {
        child_id: childId,
        name: c.name.trim(),
        reward_cents: c.reward_cents,
        is_active: true,
        icon: c.icon || '📝',
        category: c.category || 'household_chores',
        days_of_week: c.days_of_week ?? undefined,
        requires_photo: !!c.requires_photo,
      }
      if (c.notes) row.notes = c.notes
      if (c.color) row.color = c.color
      if (c.reward_minutes) row.reward_minutes = c.reward_minutes
      rows.push(row)
    }
  }
  return { rows, skipped }
}

/** How many more active chores the free plan allows; Infinity on Premium. */
export function choreRoomLeft(activeCount: number, limit: number): number {
  return Number.isFinite(limit) ? Math.max(0, limit - activeCount) : Infinity
}

/**
 * One line for the toast after a copy. `kidsReached` is how many kids got at
 * least one new chore; `skipped` counts copies left out because a kid already
 * had that chore.
 */
export function copySummary(added: number, skipped: number, kidsReached: number, choreCount = 1): string {
  if (added === 0) {
    if (!skipped) return 'Nothing to copy.'
    return `Nothing new to copy: ${choreCount === 1 ? 'every kid you picked already has it' : 'every kid you picked already has them'}.`
  }
  const kids = `${kidsReached} ${kidsReached === 1 ? 'kid' : 'kids'}`
  const base = `Copied ${choreCount} ${choreCount === 1 ? 'chore' : 'chores'} to ${kids}.`
  if (!skipped) return base
  return `${base} ${skipped} ${skipped === 1 ? 'copy was' : 'copies were'} already there.`
}
