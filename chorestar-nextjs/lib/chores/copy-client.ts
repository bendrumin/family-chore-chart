'use client'

import { createClient } from '@/lib/supabase/client'
import { planChoreCopies, type ChoreTemplate } from './copy'

export type ChoreCopyResult =
  | { ok: true; added: number; skipped: number; kidsReached: number }
  | { ok: false; limit: true; message: string }
  | { ok: false; limit: false; message: string }

/**
 * Inserts copies of `chores` for each kid in `childIds` in one statement.
 * The free 20-chore cap is enforced by the database trigger
 * (migration 024); a copy that would cross it fails whole, nothing half-added,
 * and comes back as `limit: true` so the caller can offer Premium.
 */
export async function copyChoresToKids(chores: ChoreTemplate[], childIds: string[]): Promise<ChoreCopyResult> {
  if (chores.length === 0 || childIds.length === 0) return { ok: true, added: 0, skipped: 0, kidsReached: 0 }
  const supabase = createClient()
  const { data: existing, error: readError } = await supabase
    .from('chores')
    .select('child_id, name, is_active')
    .in('child_id', childIds)
    .eq('is_active', true)
  if (readError) return { ok: false, limit: false, message: 'Could not read the other kids’ chores. Please try again.' }

  const plan = planChoreCopies(chores, childIds, existing ?? [])
  if (plan.rows.length === 0) return { ok: true, added: 0, skipped: plan.skipped.length, kidsReached: 0 }

  const { error } = await supabase.from('chores').insert(plan.rows as never)
  if (error) {
    const isLimit = (error as { hint?: string }).hint === 'free_limit_chores' || /free plan includes/i.test(error.message)
    return isLimit
      ? { ok: false, limit: true, message: `That would add ${plan.rows.length} ${plan.rows.length === 1 ? 'chore' : 'chores'}, past the free plan's 20.` }
      : { ok: false, limit: false, message: error.message || 'Could not copy the chores.' }
  }
  return { ok: true, added: plan.rows.length, skipped: plan.skipped.length, kidsReached: new Set(plan.rows.map((r) => r.child_id)).size }
}

/** Opens Settings > Billing, like the other Premium prompts. */
export function openPremium(source: string) {
  window.dispatchEvent(new CustomEvent('chorestar:open-settings', { detail: { tab: 'billing', source } }))
}
