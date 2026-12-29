'use client'

import { ACHIEVEMENTS } from '@/lib/constants/achievements'
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Award, Trophy } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { addDays, choreCompletionDate, todayIn, weekWindow } from '@/lib/challenges/progress'
import type { Child } from '@/lib/types'

async function loadRecap(ids: string[], today: string) {
  const db = createClient()
  const first = weekWindow(addDays(today, -29)).starts_on
  const approved = () => db.from('chore_completions')
    .select('id,week_start,day_of_week,chore_id,chores!inner(child_id)', { count: 'exact' })
    .in('chores.child_id', ids)
    .or('status.is.null,status.eq.approved')
  const days = new Map<string, Map<string, number>>()
  let offset = 0
  do {
    const { data, error, count } = await approved().gte('week_start', first)
      .lte('week_start', today).order('id').range(offset, offset + 499)
    if (error) throw error
    for (const row of data) {
      const date = choreCompletionDate(row)
      if (!date || date > today) continue
      const child = row.chores.child_id
      const bucket = days.get(date) ?? new Map<string, number>()
      bucket.set(child, (bucket.get(child) ?? 0) + 1)
      days.set(date, bucket)
    }
    offset += data.length
    if (!data.length || offset >= (count ?? offset)) break
  } while (true)
  return days
}

export function FamilyRecap({ kids, zone, done }: { kids: Child[], zone?: string | null, done: number }) {
  const [period, setPeriod] = useState(7)
  const ids = kids.map(k => k.id).sort()
  const today = todayIn(zone || Intl.DateTimeFormat().resolvedOptions().timeZone)
  const { data, isError } = useQuery({
    queryKey: ['dashboard-recap', ids, today, done],
    queryFn: () => loadRecap(ids, today),
    enabled: ids.length > 0,
    staleTime: 0,
    retry: 1,
    refetchInterval: 300000,
  })
  if (!data || isError) return null
  const dates = Array.from({ length: period }, (_, i) => addDays(today, i + 1 - period))
  const bars = dates.map(d => [...(data.get(d)?.values() ?? [])].reduce((a, b) => a + b, 0))
  const total = bars.reduce((a, b) => a + b, 0)
  const best = Math.max(...bars)
  const active = bars.filter(Boolean).length
  const bestDay = new Date(dates[bars.indexOf(best)] + 'T12:00:00Z').toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC',
  })
  return (
    <section id="family-recap" className="rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm dark:border-gray-700 dark:bg-gray-800" aria-label="Family recap">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">Family recap</h2>
        <div className="flex gap-1">{[7, 30].map(n => (
          <button key={n} aria-pressed={period === n} onClick={() => setPeriod(n)}
            className="min-h-11 rounded-xl px-2 text-sm font-bold aria-pressed:bg-indigo-100 aria-pressed:text-indigo-900 dark:aria-pressed:bg-indigo-950 dark:aria-pressed:text-indigo-100">{n} days</button>
        ))}</div>
      </div>
      <p className="mt-3 text-2xl font-black">{total} {total === 1 ? 'chore' : 'chores'} together</p>
      {total ? <>
        <div className="my-4 flex h-20 items-end gap-1" aria-hidden>
          {bars.map((n, i) => <div key={i} className={`min-w-0 flex-1 rounded-lg ${n === best ? 'bg-indigo-500' : 'bg-indigo-200 dark:bg-indigo-700'}`}
            title={dates[i] + ' · ' + n} style={{ height: Math.max(4, n / best * 100) + '%' }} />)}
        </div>
        <p className="text-sm">You helped on {active} of the last {period} days. Your busiest day was {bestDay} with {best} {best === 1 ? 'chore' : 'chores'}.</p>
        <details className="mt-3 text-sm">
          <summary className="cursor-pointer py-2 font-bold">See everyone’s contributions</summary>
          {kids.map(k => {
            const n = dates.reduce((sum, d) => sum + (data.get(d)?.get(k.id) ?? 0), 0)
            return <p key={k.id} className="break-words py-1">{k.name} · {n} approved</p>
          })}
        </details>
        <div className="mt-2 flex flex-wrap gap-2">
          {[10, 50, 100, 500, 1000].filter(n => total >= n).map(n => (
            <span key={n} className="flex items-center gap-1 rounded-xl bg-amber-100 p-2 text-xs font-bold text-amber-900 dark:bg-amber-950 dark:text-amber-100">
              <Award size={16}/>{n} chores
            </span>
          ))}
          {active === period && <span className="flex items-center gap-1 text-sm font-bold"><Trophy size={16}/>Every day!</span>}
        </div>
      </> : <p className="mt-2 text-sm">Your first approved chore will start the chart.</p>}
      <TrophyShelf kids={kids}/>
    </section>
  )
}

function TrophyShelf({ kids }: { kids: Child[] }) {
  const [open, setOpen] = useState(false)
  const ids = kids.map(k => k.id).sort()
  const badges = useQuery({
    queryKey: ['family-trophies', ids],
    enabled: open,
    retry: 1,
    queryFn: async () => {
      const { data, error } = await createClient().from('achievement_badges')
        .select('*').in('child_id', ids).order('id').limit(1000)
      if (error) throw error
      return data.map(row => {
        const extra = row as typeof row & { badge_name?: string, earned_at?: string }
        const def = ACHIEVEMENTS.find(a => a.id === row.badge_type)
        return {
          id: row.id, child: row.child_id, name: extra.badge_name || def?.name || row.badge_type.replaceAll('_', ' '),
          date: (row.earned_date || extra.earned_at || row.created_at || '').slice(0, 10),
        }
      }).sort((a, b) => b.date.localeCompare(a.date))
    },
  })
  return (
    <details id="family-trophies" className="mt-3 border-t border-gray-200 pt-2 dark:border-gray-700" onToggle={e => setOpen(e.currentTarget.open)}>
      <summary className="cursor-pointer py-2 font-bold"><Trophy size={17} className="mr-2 inline text-amber-600 dark:text-amber-300"/>Family trophy shelf</summary>
      {badges.isError ? <button className="py-2 text-sm underline" onClick={() => void badges.refetch()}>Try loading badges again</button>
        : !badges.data ? <p role="status">Loading badges…</p>
        : !badges.data.length ? <p className="text-sm">Badges earned by your kids will appear here.</p>
        : <ul className="max-h-72 space-y-2 overflow-auto">
          {badges.data.map(b => <li key={b.id} className="flex items-center gap-3 rounded-xl bg-amber-50 p-3 text-amber-950 dark:bg-amber-950 dark:text-amber-50">
            <Award className="shrink-0" size={24}/>
            <div className="min-w-0 break-words text-sm"><strong>{b.name}</strong>
              <p>{kids.find(k => k.id === b.child)?.name} · {b.date}</p>
            </div>
          </li>)}
        </ul>}
    </details>
  )
}
