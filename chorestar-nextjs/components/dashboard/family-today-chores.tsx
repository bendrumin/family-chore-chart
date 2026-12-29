'use client'

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { TodayChoreRow } from '@/components/dashboard/today-chore-row'
import { ChildAvatarContent } from '@/components/children/child-avatar-content'
import { getWeekStart, parseLocalDate } from '@/lib/utils/date-helpers'
import { formatMoney } from '@/lib/constants/currencies'
import { isOnVacation, vacationWindowFromSettings } from '@/lib/utils/schedule'
import { useSettings } from '@/lib/contexts/settings-context'
import { ChevronRight, Columns2, Columns3, Rows3, Star } from 'lucide-react'
import type { TodaySnapshot } from '@/lib/hooks/use-today-snapshot'
import type { Child, Chore } from '@/lib/types'
import { avatarHex } from '@/lib/utils/avatar-color'

/** How many columns each child's chore grid uses (md+). Mobile stays 1. */
type ColumnLayout = '1' | '2' | '3'

const COLUMNS_STORAGE_KEY = 'chorestar_today_columns'

const COLUMN_OPTIONS: Array<{
  id: ColumnLayout
  label: string
  icon: typeof Rows3
  className: string
}> = [
  { id: '1', label: '1 column', icon: Rows3, className: 'grid-cols-1' },
  {
    id: '2',
    label: '2 columns',
    icon: Columns2,
    className: 'grid-cols-1 md:grid-cols-2',
  },
  {
    id: '3',
    label: '3 columns',
    icon: Columns3,
    className: 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3',
  },
]

function readStoredColumns(): ColumnLayout {
  if (typeof window === 'undefined') return '2'
  try {
    const raw = localStorage.getItem(COLUMNS_STORAGE_KEY)
    if (raw === '1' || raw === '2' || raw === '3') return raw
  } catch {
    // A private browser may disable storage entirely.
  }
  return '2'
}

/**
 * Family day view — chores grouped by child (so siblings never interleave
 * in a multi-column grid), matching how parents think about the day.
 */
export function FamilyTodayChores({ children, today, onOpenWeek }: {
  children: Child[]
  today: TodaySnapshot & { refresh: () => Promise<void> }
  onOpenWeek: (id: string) => void
}) {
  const { settings } = useSettings()
  const rewardMode = (settings?.reward_mode as 'flat' | 'per_chore') || 'flat'
  const dailyRewardCents = settings?.daily_reward_cents ?? 0
  const weekStart = getWeekStart()
  const dayOfWeek = new Date().getDay()
  // Vacation mode: a live window turns due days off for this week's grid.
  const vacationWindow = vacationWindowFromSettings(settings)
  const onVacationToday = isOnVacation(new Date(), vacationWindow ? [vacationWindow] : [])
  const [remainingOnly, setRemainingOnly] = useState(false)
  const [columns, setColumns] = useState<ColumnLayout>('2')

  useEffect(() => {
    setColumns(readStoredColumns())
  }, [])

  const setColumnLayout = useCallback((next: ColumnLayout) => {
    setColumns(next)
    try {
      localStorage.setItem(COLUMNS_STORAGE_KEY, next)
    } catch {
      // private mode / quota — preference is session-only
    }
  }, [])

  const { chores, approved, completions, familyTotal, familyDone } = today
  const groups = useMemo(() => {
    const byChild = new Map<string, Chore[]>()
    for (const chore of chores) {
      if (remainingOnly && approved.has(chore.id)) continue
      const list = byChild.get(chore.child_id)
      if (list) list.push(chore)
      else byChild.set(chore.child_id, [chore])
    }
    return children.map(child => ({ child, chores: byChild.get(child.id) ?? [] }))
      .filter(group => group.chores.length > 0)
  }, [children, chores, approved, remainingOnly])

  const gridClass =
    COLUMN_OPTIONS.find(o => o.id === columns)?.className ?? COLUMN_OPTIONS[1].className

  if (today.failed) {
    return (
      <div className="rounded-2xl bg-white p-5 dark:bg-gray-800" role="alert">
        Couldn’t load today’s chores.{' '}
        <button type="button" className="font-bold underline" onClick={today.refresh}>Try again</button>
      </div>
    )
  }

  if (today.loading) {
    return (
      <section className="space-y-3">
        <SectionHeader title="Today's Chores" trailing="…" />
        <p className="px-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Loading family chores…
        </p>
      </section>
    )
  }

  if (!familyTotal) {
    const through =
      onVacationToday && vacationWindow
        ? parseLocalDate(vacationWindow.ends_on).toLocaleDateString(undefined, {
            weekday: 'long',
            month: 'long',
            day: 'numeric',
          })
        : null
    return (
      <section className="space-y-3">
        <SectionHeader title="Today's Chores" />
        <div
          className="rounded-2xl px-4 py-8 text-center text-sm"
          style={{ background: 'var(--card-bg)', color: 'var(--text-secondary)' }}
        >
          {through
            ? `On vacation through ${through}. No chores due today.`
            : 'Nothing due today. Choose a child above to see their week.'}
        </div>
      </section>
    )
  }

  return (
    <section aria-label="Today's chores" className="min-w-0 space-y-4">
      <SectionHeader
        title="Today's Chores"
        trailing={`${familyDone}/${familyTotal}`}
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-pressed={remainingOnly}
              onClick={() => setRemainingOnly(value => !value)}
              className={`rounded-full border px-3 py-2 text-sm font-bold ${remainingOnly ? 'accent-fill border-transparent' : 'border-gray-200 bg-white text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200'}`}
            >
              Left to do <span className="ms-1 tabular-nums">{familyTotal - familyDone}</span>
            </button>
            <ColumnToggle value={columns} onChange={setColumnLayout} />
          </div>
        }
      />
      {rewardMode === 'flat' && dailyRewardCents > 0 && (
        <p className="px-1 text-sm" style={{ color: 'var(--text-secondary)' }}>
          Each child earns {formatMoney(dailyRewardCents, settings?.currency_code)} for finishing all of their chores today.
        </p>
      )}
      {familyDone === familyTotal && (
        <p role="status" className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-4 font-bold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
          <Star size={20} fill="currentColor" aria-hidden /> Everyone’s finished for today!
        </p>
      )}
      {groups.map(({ child, chores: childChores }) => {
        const { done, total } = today.perChild[child.id]
        return (
          <article key={child.id} className="rounded-3xl border p-3 shadow-sm sm:p-4"
            style={{ background: 'var(--card-bg)', borderColor: 'hsl(var(--border))' }}>
            <h3>
              <button type="button" onClick={() => onOpenWeek(child.id)}
                aria-label={`View ${child.name}’s week, ${done} of ${total} done`}
                className="mb-3 flex w-full items-center gap-3 rounded-xl text-start">
                <span aria-hidden className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-full font-bold text-white"
                  style={{ background: avatarHex(child.avatar_color) || 'var(--primary-fill)' }}>
                  <ChildAvatarContent child={child} name={child.name} />
                </span>
                <span className="min-w-0 flex-1 break-words text-lg font-extrabold">{child.name}</span>
                <span className="flex shrink-0 items-center gap-2 text-sm font-bold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
                  <span aria-hidden className="h-2 w-14 overflow-hidden rounded-full bg-gray-100 sm:w-24 dark:bg-gray-700">
                    <span className="block h-full rounded-full bg-[var(--primary-fill)] motion-safe:transition-[width] motion-safe:duration-300"
                      style={{ width: (total ? 100 * done / total : 0) + '%' }} />
                  </span>
                  {done}/{total}
                </span>
                <ChevronRight size={18} aria-hidden />
              </button>
            </h3>
            <div className={`grid gap-2 ${gridClass}`}>
              {childChores.map(chore => (
                <TodayChoreRow
                  key={chore.id}
                  chore={chore}
                  todayRow={completions.get(chore.id)}
                  weekStart={weekStart}
                  dayOfWeek={dayOfWeek}
                  rewardMode={rewardMode}
                  currencyCode={settings?.currency_code}
                  onRefresh={today.refresh}
                  childName={child.name}
                  iconTint={avatarHex(child.avatar_color) ?? undefined}
                />
              ))}
            </div>
          </article>
        )
      })}
    </section>
  )
}

function ColumnToggle({
  value,
  onChange,
}: {
  value: ColumnLayout
  onChange: (next: ColumnLayout) => void
}) {
  return (
    <div
      role="group"
      aria-label="Chore columns"
      className="hidden sm:inline-flex items-center gap-0.5 rounded-lg p-0.5 border border-black/[0.06] dark:border-white/[0.1]"
      style={{ background: 'var(--card-bg)' }}
    >
      {COLUMN_OPTIONS.map(({ id, label, icon: Icon }) => {
        const active = value === id
        return (
          <button
            key={id}
            type="button"
            title={label}
            aria-label={label}
            aria-pressed={active}
            onClick={() => onChange(id)}
            className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
              active
                ? 'accent-fill'
                : 'text-gray-500 dark:text-gray-400 hover:bg-black/[0.04] dark:hover:bg-white/[0.06]'
            }`}
          >
            <Icon className="w-4 h-4" aria-hidden />
          </button>
        )
      })}
    </div>
  )
}

function SectionHeader({
  title,
  trailing,
  actions,
}: {
  title: string
  trailing?: string
  actions?: ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-3 px-1 flex-wrap">
      <div className="flex items-baseline gap-3 min-w-0">
        <h2 className="text-lg font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>
          {title}
        </h2>
        {trailing && (
          <span className="text-sm font-semibold tabular-nums" style={{ color: 'var(--text-secondary)' }}>
            {trailing}
          </span>
        )}
      </div>
      {actions}
    </div>
  )
}
