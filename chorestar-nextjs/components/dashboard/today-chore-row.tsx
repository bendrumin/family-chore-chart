'use client'

import { useState, memo } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatMoney } from '@/lib/constants/currencies'
import { ChoreCheck } from '@/components/ui/chore-check'
import { ListChecks } from 'lucide-react'
import { ChoreIcon } from '@/components/ui/chore-icon'
import { playSound } from '@/lib/utils/sound'
import { toast } from 'sonner'
import { reviewCompletion } from '@/components/dashboard/approval-tray'
import type { Database } from '@/lib/supabase/database.types'

type Chore = Database['public']['Tables']['chores']['Row']
type ChoreCompletion = Database['public']['Tables']['chore_completions']['Row']

interface TodayChoreRowProps {
  chore: Chore
  todayRow?: ChoreCompletion
  currencyCode?: string | null
  weekStart: string
  /** Today's day_of_week (0=Sun … 6=Sat). */
  dayOfWeek: number
  rewardMode?: 'flat' | 'per_chore'
  onRefresh: () => Promise<void>
  iconTint?: string | null
  childName: string
}

/**
 * iOS Home chore row — one tap toggles *today* only.
 * Week grid lives on the per-child drill-in.
 */
export const TodayChoreRow = memo(function TodayChoreRow({
  chore,
  todayRow,
  currencyCode,
  weekStart,
  dayOfWeek,
  rewardMode = 'flat',
  onRefresh,
  iconTint,
  childName,
}: TodayChoreRowProps) {
  // A kid's tick waiting for the parent's OK (migration 016).
  const awaiting = todayRow?.status === 'pending'
  const serverDone = !!todayRow && (!todayRow.status || todayRow.status === 'approved')
  const [optimistic, setOptimistic] = useState<boolean | null>(null)
  const [pending, setPending] = useState(false)
  const done = optimistic ?? serverDone

  const toggle = async () => {
    if (pending) return

    // Tapping a waiting row approves it: the parent's tick is the review.
    if (awaiting && todayRow) {
      setPending(true)
      const ok = await reviewCompletion(todayRow.id, 'approve')
      if (ok) {
        playSound('success')
        toast.success(`Approved ${chore.name}`)
        await onRefresh()
      } else {
        toast.error('Could not approve that one')
      }
      setPending(false)
      return
    }

    const wasDone = done
    setOptimistic(!wasDone)
    setPending(true)

    try {
      const supabase = createClient()
      if (wasDone) {
        if (todayRow) {
          const { error } = await supabase.from('chore_completions').delete().eq('id', todayRow.id)
          if (error) throw error
        }
      } else {
        const { error } = await supabase.from('chore_completions').insert({
          chore_id: chore.id,
          day_of_week: dayOfWeek,
          week_start: weekStart,
        })
        if (error) throw error

        void fetch('/api/push/chores-done', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            childId: chore.child_id,
            weekStart,
            dayOfWeek,
          }),
        }).catch(() => {})
      }
      playSound(wasDone ? 'notification' : 'success')
      await onRefresh()
    } catch (error: unknown) {
      console.error('Error toggling today completion:', error)
      toast.error('Failed to update completion')
      playSound('error')
    } finally {
      setOptimistic(null)
      setPending(false)
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={done}
      aria-busy={pending}
      aria-label={`${chore.name} for ${childName}, ${
        awaiting ? 'waiting for your OK, tap to approve' : done ? 'done, tap to undo' : 'not done, tap to complete'
      }`}
      aria-disabled={pending}
      data-waiting={awaiting}
      className="chore-row"
    >
      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-600 dark:bg-gray-700 dark:text-gray-200">
        {chore.icon ? <ChoreIcon emoji={chore.icon} className="size-6" tint={iconTint || undefined} />
          : <ListChecks size={20} />}
      </span>

      <span className="min-w-0 flex-1">
        <span
          className={`block text-[0.95rem] font-semibold leading-snug break-words ${done ? 'line-through' : ''}`}
          style={{ color: done ? 'var(--text-secondary)' : 'var(--text-primary)' }}
        >
          {chore.name}
        </span>
        {awaiting ? (
          <span className="block text-xs font-semibold mt-0.5 text-amber-700 dark:text-amber-300">
            Waiting for your OK{todayRow?.proof_path ? ' · photo in the tray' : ''}
          </span>
        ) : null}
        {rewardMode === 'per_chore' && (
          <span className="mt-0.5 block text-xs font-bold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {formatMoney(chore.reward_cents || 0, currencyCode)}
          </span>
        )}
      </span>
      <ChoreCheck done={done} saving={pending} waiting={awaiting} />
    </button>
  )
})
