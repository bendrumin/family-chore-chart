'use client'

import { useDaylight } from '@/lib/hooks/use-daylight'
import { Users, Plus, Pencil, Check, Star } from 'lucide-react'
import { ChoreIcon } from '@/components/ui/chore-icon'
import { ChildAvatarContent } from '@/components/children/child-avatar-content'
import { formatMoney } from '@/lib/constants/currencies'
import { parseLocalDate } from '@/lib/utils/date-helpers'
import type { Database } from '@/lib/supabase/database.types'
import { avatarHex } from '@/lib/utils/avatar-color'

type Child = Database['public']['Tables']['children']['Row']

interface DashboardHeroProps {
  familyName: string
  done: number
  total: number
  earnedCents: number
  isSharedMember?: boolean
  children?: Child[]
  perChild?: Record<string, { done: number; total: number }>
  selectedChildId?: string | null
  onSelectChild?: (id: string | null) => void
  onAddChild?: () => void
  onEditChild?: (child: Child) => void
  currencyCode?: string | null
  /** Set when a vacation window covers today: the hero goes quiet. */
  vacation?: { endsOn: string } | null
  /** Clears the vacation window ("End vacation early"). */
  onEndVacation?: () => void
}

/**
 * Time-of-day greeting. The icons run sunrise → sun → sunset → moon so each
 * slot is distinguishable at a glance; the old evening icon was 🌆 (cityscape
 * at dusk), which renders as a dark skyline and read as night.
 */
function greeting(h: number): { text: string; icon: string } {

  if (h < 12) return { text: 'Good morning', icon: '🌅' }
  if (h < 17) return { text: 'Good afternoon', icon: '☀️' }
  if (h < 21) return { text: 'Good evening', icon: '🌇' }
  return { text: 'Good night', icon: '🌙' }
}

/**
 * Activity ring in the hero's own ink (white on the seasonal fill). On
 * vacation the ring and its progress disappear and the avatar rests, dimmed:
 * there is no list to fill, so there is nothing to measure.
 */
function HeroRing({ done, total, child, resting }: { done: number; total: number; child: Child; resting?: boolean }) {
  const R = 31
  const C = 2 * Math.PI * R
  const p = total > 0 ? done / total : 0
  const color = avatarHex(child.avatar_color) || 'var(--primary-fill)'
  return (
    <div className={`relative h-[64px] w-[64px] sm:h-[72px] sm:w-[72px] ${resting ? 'opacity-[0.85]' : ''}`}>
      {!resting && (
        <svg width="100%" height="100%" viewBox="0 0 70 70" style={{ transform: 'rotate(-90deg)' }}>
          <circle
            cx="35" cy="35" r={R} fill="none" strokeWidth="4"
            stroke="color-mix(in srgb, currentColor 28%, transparent)"
          />
          <circle
            cx="35" cy="35" r={R} fill="none" strokeWidth="4"
            stroke="currentColor" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - p)}
            style={{ transition: 'stroke-dashoffset 0.7s cubic-bezier(0.22,1,0.36,1)' }}
          />
        </svg>
      )}
      <div
        className="absolute inset-[7px] grid place-items-center overflow-hidden rounded-full text-lg font-bold"
        style={{ background: color }}
      >
        <ChildAvatarContent child={child} name={child.name} />
      </div>
      {!resting && total > 0 && done === total && (
        <span aria-hidden className="absolute bottom-0 end-0 grid size-6 place-items-center rounded-full bg-[var(--hero-foreground)] text-[var(--hero-fill)] ring-2 ring-current">
          <Check size={15} strokeWidth={3} />
        </span>
      )}
    </div>
  )
}

/** "through Sunday, June 14" from a YYYY-MM-DD end date, in local time. */
function formatThrough(endsOn: string): string {
  return parseLocalDate(endsOn).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  })
}

/**
 * Family-first hero: the family name leads, each kid carries their own
 * progress as an activity ring around their avatar, and the family total
 * sits to the right over the family’s chosen landscape.
 */
export function DashboardHero({
  familyName,
  done,
  total,
  earnedCents,
  isSharedMember,
  children = [],
  perChild = {},
  selectedChildId = null,
  onSelectChild,
  onAddChild,
  onEditChild,
  currencyCode,
  vacation = null,
  onEndVacation,
}: DashboardHeroProps) {
  // On vacation the greeting slot states the mode instead of the time of day.
  const { hour, sky } = useDaylight()
  const { text: greetingText, icon: greetingIcon } = vacation
    ? { text: 'On vacation', icon: '🏖️' }
    : greeting(hour)
  const hasKids = children.length > 0

  return (
    <div
      className="family-hero relative overflow-hidden"
      style={{
        // iOS ThemeManager.gradient + white type. Fills are nudged just enough
        // for white ink to clear WCAG AA (summer teal darkens slightly rather
        // than switching to black text).
        background:
          'linear-gradient(135deg, var(--hero-fill, var(--primary-fill)) 0%, var(--hero-secondary-fill, var(--hero-fill, var(--primary-fill))) 100%)',
        color: 'var(--hero-foreground, var(--primary-foreground))',
        boxShadow: '0 12px 28px -16px color-mix(in srgb, var(--hero-fill, var(--primary-fill)) 55%, transparent)',
      }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120px 120px at 82% 18%, color-mix(in srgb, currentColor 12%, transparent), transparent 70%)',
        }}
      />

      <div aria-hidden data-sky={sky} className="family-landscape dashboard-scene" />

      <div className="dashboard-content relative">
        {/* Greeting left, date right */}
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
          <div className="flex items-center gap-1.5 text-sm font-medium opacity-90">
            <ChoreIcon emoji={greetingIcon} className="w-4 h-4" />
            <span>{greetingText}</span>
          </div>
          <div className="text-xs font-semibold opacity-75">
            {vacation
              ? `through ${formatThrough(vacation.endsOn)}`
              : new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
          </div>
        </div>

        {/* The family leads; the family total sits opposite it, so the ring
            row below gets the full width. */}
        <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h2 className="min-w-0 break-words text-3xl sm:text-4xl font-black tracking-tight">
            {familyName}
            {isSharedMember && (
              <span
                className="ml-2 align-middle rounded-md px-1.5 py-0.5 text-[0.65rem] font-bold"
                style={{ background: 'color-mix(in srgb, currentColor 16%, transparent)' }}
              >
                Shared
              </span>
            )}
          </h2>
          {hasKids && (vacation ? (
            <div className="flex max-w-full flex-col sm:items-end sm:text-right">
              <div className="text-sm font-bold leading-tight">
                Nothing due. Streaks are safe.
              </div>
              {onEndVacation && (
                <button
                  type="button"
                  onClick={onEndVacation}
                  className="mt-0.5 cursor-pointer text-xs font-bold underline underline-offset-2 opacity-85 hover:opacity-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-current rounded"
                >
                  End vacation early
                </button>
              )}
            </div>
          ) : (
            <div className="flex max-w-full flex-col sm:items-end sm:text-right">
              <div className="flex items-center gap-2 font-display text-lg sm:text-2xl font-extrabold tracking-tight tabular-nums leading-tight">
                <Star aria-hidden size={21} className="text-amber-200" fill="currentColor" />
                {done} of {total} done
              </div>
              <div className="text-xs font-semibold opacity-85 tabular-nums whitespace-nowrap">
                {total > 0
                  ? `${formatMoney(earnedCents, currencyCode)} earned today`
                  : 'No chores due today'}
              </div>
            </div>
          ))}
        </div>

        {hasKids && !vacation && total > 0 && (
          <div
            role="progressbar"
            aria-label="Family chores completed today"
            aria-valuenow={done}
            aria-valuemin={0}
            aria-valuemax={total}
            className="mt-3 h-2.5 overflow-hidden rounded-full"
            style={{ background: 'color-mix(in srgb, currentColor 25%, transparent)' }}
          >
            <div
              className="h-full rounded-full bg-current motion-safe:transition-[width] motion-safe:duration-500"
              style={{ width: `${Math.min(100, Math.max(0, done / total * 100))}%` }}
            />
          </div>
        )}

        {hasKids ? (
          <div className="mt-4">
            {/* The ring row IS the child switcher: All, each kid (with their
                own progress), Add. Tapping a selected kid returns to All. */}
            <div className="flex items-start gap-3 overflow-x-auto pb-1 sm:gap-5">
              {onSelectChild && (
                <button
                  type="button"
                  onClick={() => onSelectChild(null)}
                  aria-pressed={selectedChildId === null}
                  aria-label="Show everyone"
                  className={`flex shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-current ${
                    selectedChildId !== null ? 'opacity-60' : ''
                  }`}
                >
                  <div
                    className="grid h-[64px] w-[64px] place-items-center rounded-full sm:h-[72px] sm:w-[72px]"
                    style={{ background: 'color-mix(in srgb, currentColor 18%, transparent)' }}
                  >
                    <Users className="h-6 w-6" />
                  </div>
                  <div
                    className="rounded-full px-2 py-0.5 text-xs font-bold"
                    style={selectedChildId === null ? { background: 'color-mix(in srgb, currentColor 18%, transparent)' } : undefined}
                  >
                    All
                  </div>
                </button>
              )}

              {children.map((child) => {
                const prog = perChild[child.id] || { done: 0, total: 0 }
                const isSelected = selectedChildId === child.id
                const dimmed = selectedChildId !== null && !isSelected
                const ring = (
                  <>
                    <HeroRing done={prog.done} total={prog.total} child={child} resting={Boolean(vacation || child.paused_by_plan)} />
                    <div
                      className="rounded-full px-2 py-0.5 text-xs font-bold whitespace-nowrap"
                      style={isSelected ? { background: 'color-mix(in srgb, currentColor 18%, transparent)' } : undefined}
                    >
                      {child.name}
                      {child.paused_by_plan ? (
                        <span className="font-semibold opacity-75"> paused</span>
                      ) : !vacation && (
                        <>
                          {' '}
                          <span className="font-semibold opacity-75 tabular-nums">
                            {prog.total > 0 ? `${prog.done}/${prog.total}` : 'none today'}
                          </span>
                        </>
                      )}
                    </div>
                  </>
                )
                return onSelectChild ? (
                  <div key={child.id} className="relative shrink-0">
                    <button
                      type="button"
                      onClick={() => onSelectChild(isSelected ? null : child.id)}
                      aria-pressed={isSelected}
                      aria-label={`Show ${child.name}'s chores`}
                      className={`flex cursor-pointer flex-col items-center gap-1.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-current ${
                        child.paused_by_plan ? 'opacity-40' : dimmed ? 'opacity-60' : ''
                      }`}
                    >
                      {ring}
                    </button>
                    {isSelected && onEditChild && (
                      <button
                        type="button"
                        onClick={() => onEditChild(child)}
                        aria-label={`Edit ${child.name}`}
                        title={`Edit ${child.name}`}
                        className="absolute -right-1 -top-1 z-10 grid h-6 w-6 place-items-center rounded-full"
                        style={{ background: 'color-mix(in srgb, currentColor 22%, transparent)' }}
                      >
                        <Pencil className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                ) : (
                  <div key={child.id} className="flex shrink-0 flex-col items-center gap-1.5">
                    {ring}
                  </div>
                )
              })}

              {onAddChild && (
                <button
                  type="button"
                  onClick={onAddChild}
                  aria-label="Add child"
                  className="flex shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-current"
                >
                  <div
                    className="grid h-[64px] w-[64px] place-items-center rounded-full border-2 border-dashed sm:h-[72px] sm:w-[72px]"
                    style={{ borderColor: 'color-mix(in srgb, currentColor 45%, transparent)' }}
                  >
                    <Plus className="h-6 w-6 opacity-80" />
                  </div>
                  <div className="text-xs font-bold opacity-80">Add</div>
                </button>
              )}
            </div>
          </div>
        ) : onAddChild ? (
          <button
            type="button"
            onClick={onAddChild}
            className="mt-3 flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed px-4 py-2.5 text-sm font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-current"
            style={{ borderColor: 'color-mix(in srgb, currentColor 45%, transparent)' }}
          >
            <Plus className="h-4 w-4" />
            Add your first child
          </button>
        ) : (
          <p className="mt-2 text-sm font-semibold opacity-85">
            Add a child to start tracking chores.
          </p>
        )}
      </div>
    </div>
  )
}
