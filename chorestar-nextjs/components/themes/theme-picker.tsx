import { Check, Crown, Lock } from 'lucide-react'
import { ACCENT_THEMES, SEASONAL_THEMES_DATA } from '@/lib/constants/seasonal-themes'
import { isPremiumTheme } from '@/lib/utils/subscription'

export const themeOptions = [
  ...Object.values(SEASONAL_THEMES_DATA),
  ...Object.values(ACCENT_THEMES),
]

interface ThemePickerProps {
  selected: string | null
  onSelect: (id: string | null) => void
  locked?: boolean
  gallery?: boolean
  loading?: boolean
}

export function ThemePicker({ selected, onSelect, locked, gallery, loading }: ThemePickerProps) {
  return (
    <div role="group" aria-label="Family themes"
      className={`grid grid-cols-2 gap-3 sm:grid-cols-3 ${gallery ? 'xl:grid-cols-4' : 'max-h-80 overflow-y-auto p-1'}`}>
      {[null, ...themeOptions].map(theme => {
        const id = theme?.id ?? null
        const active = selected === id
        const premium = isPremiumTheme(id)
        const Badge = locked ? Lock : Crown
        return (
          <button key={id ?? 'default'} type="button" disabled={premium && loading} aria-pressed={active} onClick={() => onSelect(id)}
            className={`group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-white text-gray-900 shadow-sm transition-shadow hover:shadow-md dark:bg-gray-800 dark:text-gray-100 ${active ? 'border-transparent ring-2 ring-[var(--primary)]' : 'border-gray-200 dark:border-gray-700'}`}>
            <span aria-hidden className={`aspect-[16/7] w-full bg-cover bg-bottom ${id ? '' : 'theme-default-art'}`}
              style={{ backgroundImage: id ? `url(/themes/${id}.svg)` : undefined }} />
            <span className="flex w-full flex-1 items-center justify-center gap-1 px-1 py-2 text-xs font-bold sm:text-sm">
              {theme?.name ?? (gallery ? 'ChoreStar' : 'None')}
              {premium && (gallery || locked) && (
                <Badge size={15} aria-label="Premium theme" className="shrink-0 text-amber-700 dark:text-amber-300" />
              )}
            </span>
            {active && <span aria-hidden className="absolute end-2 top-2 grid size-6 place-items-center rounded-full bg-white text-gray-900 shadow"><Check size={16} strokeWidth={3} /></span>}
          </button>
        )
      })}
    </div>
  )
}
