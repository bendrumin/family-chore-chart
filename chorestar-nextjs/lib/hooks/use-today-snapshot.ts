'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { formatLocalDate, getWeekStart } from '@/lib/utils/date-helpers'
import { childDayEarningsCents, type EarningsSettings } from '@/lib/utils/earnings'
import {
  dueToday,
  vacationWindowFromSettings,
  type VacationSettings,
  type VacationWindow,
} from '@/lib/utils/schedule'
import type { Child, Chore, ChoreCompletion } from '@/lib/types'

export interface TodaySnapshot {
  familyDone: number
  familyTotal: number
  earnedTodayCents: number
  /** childId -> today's { done, total } */
  perChild: Record<string, { done: number; total: number }>
  loading: boolean
  failed: boolean
  chores: Chore[]
  completions: Map<string, ChoreCompletion>
  approved: Set<string>
}

const EMPTY: TodaySnapshot = {
  familyDone: 0, familyTotal: 0, earnedTodayCents: 0, perChild: {},
  loading: true, failed: false, chores: [], completions: new Map(), approved: new Set(),
}

// One read for the hero, rings, badge and chore list. Pending checks remain
// visible in the list but only approved completions count toward progress.
export function useTodaySnapshot(
  children: Child[],
  settings?: (EarningsSettings & VacationSettings) | null
) {
  const generation = useRef(0)
  // A dashboard can stay open overnight on a kitchen display.
  const [date, setDate] = useState(() => formatLocalDate(new Date()))
  useEffect(() => {
    const now = new Date()
    const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1)
    const checkDate = () => setDate(formatLocalDate(new Date()))
    const timer = window.setTimeout(checkDate, midnight.getTime() - now.getTime() + 100)
    document.addEventListener('visibilitychange', checkDate)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', checkDate)
    }
  }, [date])
  const [snapshot, setSnapshot] = useState<TodaySnapshot>(EMPTY)
  const childIds = children.map(c => c.id).sort().join(',')
  // Only the reward rules and the vacation window matter here; depend on them
  // rather than the whole settings object so unrelated edits don't refetch.
  const rewardMode = settings?.reward_mode ?? null
  const dailyReward = settings?.daily_reward_cents ?? null
  const weeklyBonus = settings?.weekly_bonus_cents ?? null
  // Vacation mode (migration 019): the columns are read loosely so a
  // pre-migration settings row simply yields no window.
  const vacationWindow = vacationWindowFromSettings(settings)
  const vacationStartsOn = vacationWindow?.starts_on ?? null
  const vacationEndsOn = vacationWindow?.ends_on ?? null

  const load = useCallback(async () => {
    const request = ++generation.current
    const ids = childIds ? childIds.split(',') : []
    if (ids.length === 0) {
      setSnapshot({ ...EMPTY, loading: false })
      return
    }
    try {
      const supabase = createClient()
      const now = new Date()
      const weekStart = getWeekStart(now)
      const today = now.getDay() // 0=Sun … matches schema day_of_week

      const { data: chores, error: choreError } = await supabase
        .from('chores')
        .select('*')
        .in('child_id', ids)
        .eq('is_active', true)
        .order('sort_order', { ascending: true, nullsFirst: false })
        .order('name')
      if (request !== generation.current) return
      if (choreError) throw choreError

      // Today's list is the chores DUE today. A Tuesday-only chore is not a
      // hole in Wednesday's ring, and on vacation nothing at all is due, so
      // the hero and rings read 0 of 0 and the empty branch below applies.
      const vacations: VacationWindow[] =
        vacationStartsOn && vacationEndsOn
          ? [{ starts_on: vacationStartsOn, ends_on: vacationEndsOn }]
          : []
      const choreList = dueToday(chores ?? [], now, vacations)
      if (choreList.length === 0) {
        const perChild: TodaySnapshot['perChild'] = {}
        ids.forEach(id => { perChild[id] = { done: 0, total: 0 } })
        setSnapshot({ ...EMPTY, perChild, loading: false })
        return
      }

      const choreIds = choreList.map(c => c.id)
      const { data: completions, error: completionError } = await supabase
        .from('chore_completions')
        .select('*')
        .in('chore_id', choreIds)
        .eq('week_start', weekStart)
        .eq('day_of_week', today)
      if (request !== generation.current) return
      if (completionError) throw completionError

      // A tick waiting for a parent's OK is not done yet (migration 016).
      const doneChoreIds = new Set(
        (completions ?? []).filter(c => !c.status || c.status === 'approved').map(c => c.chore_id)
      )

      const perChild: TodaySnapshot['perChild'] = {}
      ids.forEach(id => { perChild[id] = { done: 0, total: 0 } })
      const choresByChild = new Map<string, typeof choreList>()
      for (const chore of choreList) {
        const bucket = perChild[chore.child_id] ?? (perChild[chore.child_id] = { done: 0, total: 0 })
        bucket.total += 1
        if (doneChoreIds.has(chore.id)) bucket.done += 1
        const list = choresByChild.get(chore.child_id)
        if (list) list.push(chore)
        else choresByChild.set(chore.child_id, [chore])
      }

      // Money follows the family's reward mode, per child — in flat mode the
      // daily rate is earned only by a child who finished their whole list, so
      // this is NOT a sum of per-chore rewards. See lib/utils/earnings.ts.
      const rewardSettings: EarningsSettings = {
        reward_mode: rewardMode,
        daily_reward_cents: dailyReward,
        weekly_bonus_cents: weeklyBonus,
      }
      let earnedTodayCents = 0
      for (const [, childChores] of choresByChild) {
        earnedTodayCents += childDayEarningsCents(childChores, doneChoreIds, rewardSettings)
      }

      const familyTotal = choreList.length
      const familyDone = doneChoreIds.size

      setSnapshot({
        familyDone, familyTotal, earnedTodayCents, perChild, loading: false, failed: false,
        chores: choreList, approved: doneChoreIds,
        completions: new Map((completions ?? []).map(row => [row.chore_id, row])),
      })
    } catch {
      if (request === generation.current) setSnapshot({ ...EMPTY, loading: false, failed: true })
    }
  }, [childIds, rewardMode, dailyReward, weeklyBonus, vacationStartsOn, vacationEndsOn])

  useEffect(() => {
    setSnapshot(EMPTY)
    void load()
  }, [date, load])

  // Keep the hero/rings live as chores get checked off elsewhere on the page.
  useEffect(() => {
    if (!childIds) return
    const supabase = createClient()
    const channel = supabase
      .channel('today-snapshot')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'chore_completions' }, () => load())
      .subscribe()
    return () => { supabase.removeChannel(channel) }
  }, [childIds, load])

  return { ...snapshot, refresh: load }
}
