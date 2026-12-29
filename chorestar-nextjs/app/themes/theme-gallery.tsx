'use client'

import Link from 'next/link'
import { useState, type CSSProperties } from 'react'
import { Crown } from 'lucide-react'
import { ThemePicker, themeOptions } from '@/components/themes/theme-picker'
import { ChoreDemo } from '@/components/home/chore-demo'
import { themeCssVars } from '@/lib/utils/resolve-theme'

export function ThemeGallery() {
  const [id, setId] = useState<string | null>('ocean')
  const choice = themeOptions.find(theme => theme.id === id)
  const palette = choice && themeCssVars(choice.colors, false)
  return (
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[2fr_3fr] lg:gap-9">
      <div className="theme-gallery-preview sticky top-28 z-10 mx-auto w-full max-w-lg lg:top-24">
        <div className="flex items-center justify-between gap-2 rounded-t-2xl bg-white px-4 py-3 dark:bg-gray-800">
          <h2 aria-live="polite" className="text-lg font-extrabold text-gray-900 dark:text-white">{choice?.name ?? 'ChoreStar'}</h2>
          <Link className="text-sm font-bold text-indigo-700 hover:underline dark:text-indigo-300" href="/dashboard?settings=appearance">
            Open Appearance →
          </Link>
        </div>
        <div data-preview={id ?? 'default'} className="theme-sample rounded-b-3xl bg-white shadow-lg dark:bg-gray-800"
          style={palette as CSSProperties}>
          <ChoreDemo />
        </div>
      </div>
      <div>
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-gray-700 dark:text-gray-300">
          <Crown size={17} className="text-amber-700 dark:text-amber-300" aria-hidden /> Crowns mark Premium themes.
        </p>
        <ThemePicker gallery selected={id} onSelect={setId} />
      </div>
    </div>
  )
}
