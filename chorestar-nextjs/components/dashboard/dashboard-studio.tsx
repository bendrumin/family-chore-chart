'use client'

import { useEffect, useState } from 'react'
import { SlidersHorizontal } from 'lucide-react'

const options = {
  petsFirst: 'Show pets before challenges',
  pets: 'Star Pets',
  challenges: 'Family adventures and challenges',
  recap: 'Family recap',
  stacked: 'Full-width cards',
}
const defaults = { petsFirst: false, pets: true, challenges: true, recap: true, stacked: false }

export function useDashboardStudio(id: string, premium: boolean) {
  const key = 'chorestar:studio:v1:' + id
  const [prefs, setPrefs] = useState(defaults)
  useEffect(() => {
    const next = { ...defaults }
    try {
      const stored = JSON.parse(localStorage.getItem(key) || '{}')
      for (const k of Object.keys(defaults) as (keyof typeof defaults)[]) {
        if (typeof stored[k] === 'boolean') next[k] = stored[k]
      }
    } catch { /* Storage can be disabled on shared screens. */ }
    setPrefs(next)
  }, [key])
  const save = (next: typeof defaults) => {
    setPrefs(next)
    try { localStorage.setItem(key, JSON.stringify(next)) } catch { /* Session only. */ }
  }
  const controls = premium && (
    <details id="dashboard-studio" className="rounded-2xl border border-gray-200 bg-white px-4 dark:border-gray-700 dark:bg-gray-800">
      <summary className="cursor-pointer py-3 text-sm font-bold">
        <SlidersHorizontal className="mx-2 inline" size={16}/>Dashboard Studio
      </summary>
      <p className="text-sm">Customize this browser’s family view.</p>
      <div className="my-2 flex flex-wrap gap-x-6">
        {(Object.keys(options) as (keyof typeof options)[]).map(k =>
          <label key={k} className="flex min-h-11 items-center gap-2 text-sm">
            <input type="checkbox" checked={prefs[k]} onChange={() => save({ ...prefs, [k]: !prefs[k] })} />{options[k]}
          </label>)}
        <button className="min-h-11 text-sm font-bold underline" onClick={() => save(defaults)}>Reset layout</button>
      </div>
    </details>
  )
  return { ...(premium ? prefs : defaults), recap: premium && prefs.recap, controls }
}
