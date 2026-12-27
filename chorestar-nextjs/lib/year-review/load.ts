import type { SupabaseClient } from '@supabase/supabase-js'
import { ACHIEVEMENTS } from '@/lib/constants/achievements'
import type { DatedCompletion } from '@/lib/utils/earnings'
import { buildFamilyYear, type FamilyYear, type KidYearInput, type YearChore, type YearRoutineRow } from './compute'

/* eslint-disable @typescript-eslint/no-explicit-any -- newer columns (rotation_group_id, badge extras) aren't in the generated types */

const PAGE = 1000

/** Every row of a query, a page at a time (PostgREST caps a response at 1000). */
async function allRows<T>(make: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await make(from, from + PAGE - 1)
    if (error) throw new Error(error.message)
    out.push(...(data ?? []))
    if (!data || data.length < PAGE) return out
  }
}

const chunks = <T>(list: T[], n: number) => Array.from({ length: Math.ceil(list.length / n) }, (_, i) => list.slice(i * n, i * n + n))

/** One family's year, read with the service-role client. */
export async function loadFamilyYear(admin: SupabaseClient, familyId: string, year: number, today = new Date().toISOString().slice(0, 10)): Promise<FamilyYear> {
  const db = admin as any
  const [{ data: profile }, { data: settings }, { data: kids }] = await Promise.all([
    db.from('profiles').select('family_name').eq('id', familyId).maybeSingle(),
    db.from('family_settings').select('currency_code, reward_mode, daily_reward_cents, weekly_bonus_cents').eq('user_id', familyId).maybeSingle(),
    db.from('children').select('id, name, avatar_color').eq('user_id', familyId).order('created_at'),
  ])
  const kidList = (kids ?? []) as { id: string; name: string; avatar_color: string | null }[]
  const kidIds = kidList.map((k) => k.id)
  if (kidIds.length === 0) {
    return buildFamilyYear({ year, familyName: profile?.family_name ?? null, currencyCode: settings?.currency_code ?? null, settings, kids: [], today })
  }

  // rotation_group_id is migration 025; without it only active chores earn.
  let chores = await db.from('chores').select('id, child_id, name, icon, reward_cents, days_of_week, is_active, rotation_group_id').in('child_id', kidIds)
  if (chores.error) chores = await db.from('chores').select('id, child_id, name, icon, reward_cents, days_of_week, is_active').in('child_id', kidIds)
  const choreRows = (chores.data ?? []) as Array<Record<string, any>>

  // Weeks that can hold a day of the year: from the Sunday before Jan 1.
  const fromWeek = `${year - 1}-12-25`
  const toWeek = `${year}-12-31`
  const completions: Array<DatedCompletion & { chore_id: string }> = []
  for (const ids of chunks(choreRows.map((c) => c.id as string), 150)) {
    completions.push(...(await allRows<any>((a, b) =>
      db.from('chore_completions').select('chore_id, week_start, day_of_week, status').in('chore_id', ids)
        .gte('week_start', fromWeek).lte('week_start', toWeek).order('id').range(a, b))))
  }

  const routines = await allRows<any>((a, b) =>
    db.from('routine_completions').select('child_id, routine_id, date, completed_at, points_earned, routines(name, icon)')
      .in('child_id', kidIds).gte('completed_at', `${year - 1}-12-31`).lt('completed_at', `${year + 1}-01-02`).order('id').range(a, b))

  const badgeRows = await allRows<any>((a, b) => db.from('achievement_badges').select('*').in('child_id', kidIds).order('id').range(a, b))

  const choreToKid = new Map(choreRows.map((c) => [c.id as string, c.child_id as string]))
  const input: KidYearInput[] = kidList.map((k) => ({
    id: k.id,
    name: k.name,
    avatarColor: k.avatar_color,
    chores: choreRows.filter((c) => c.child_id === k.id).map((c): YearChore => ({
      id: c.id,
      name: c.name ?? 'Chore',
      icon: c.icon ?? null,
      reward_cents: c.reward_cents ?? 0,
      days_of_week: c.days_of_week ?? null,
      countsForEarnings: c.is_active === true || c.rotation_group_id != null,
    })),
    completions: completions.filter((c) => choreToKid.get(c.chore_id) === k.id),
    routines: routines.filter((r) => r.child_id === k.id).map((r): YearRoutineRow => ({
      routine_id: r.routine_id,
      date: r.date ?? null,
      completed_at: r.completed_at ?? null,
      points_earned: r.points_earned ?? 0,
      name: r.routines?.name ?? null,
      icon: r.routines?.icon ?? null,
    })),
    badges: badgeRows.filter((b) => b.child_id === k.id).map((b) => {
      const def = ACHIEVEMENTS.find((a) => a.id === b.badge_type)
      return {
        badge_type: String(b.badge_type ?? ''),
        earned_date: String(b.earned_date ?? b.earned_at ?? b.created_at ?? '').slice(0, 10) || null,
        name: String(b.badge_name ?? def?.name ?? b.badge_type ?? 'Badge'),
        icon: String(b.badge_icon ?? def?.icon ?? '🏅'),
      }
    }),
  }))

  return buildFamilyYear({ year, familyName: profile?.family_name ?? null, currencyCode: settings?.currency_code ?? null, settings, kids: input, today })
}
