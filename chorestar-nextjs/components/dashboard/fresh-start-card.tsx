'use client'

import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { freshStartYear, isNewYearSeason } from '@/lib/fresh-start/fresh-start'

const dismissKey = (year: number) => `freshStartDismissed:${year}`

/** "Start 2027" while the New Year season runs (Dec 15 to Jan 31); dismissed per year on this device. */
export function FreshStartCard({ onOpen }: { onOpen: () => void }) {
  const [show, setShow] = useState(false)
  const year = freshStartYear()

  useEffect(() => {
    if (!isNewYearSeason()) return
    try {
      if (localStorage.getItem(dismissKey(year))) return
    } catch {
      // Storage blocked: show it.
    }
    setShow(true)
  }, [year])

  if (!show) return null
  const dismiss = () => {
    try {
      localStorage.setItem(dismissKey(year), '1')
    } catch {
      // Hidden for this visit anyway.
    }
    setShow(false)
  }

  return (
    <section
      className="relative rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 shadow-sm"
      aria-labelledby="fresh-start-card-title"
      data-testid="fresh-start-card"
    >
      <div className="p-5 pr-12">
        <h2 id="fresh-start-card-title" className="font-display text-xl font-bold text-gray-900 dark:text-white">
          Start {year} on a clean slate
        </h2>
        <p className="mt-1 text-gray-600 dark:text-gray-300">
          New Year routines, a savings goal for each kid, and starter chores for any empty chart.
        </p>
        <button
          type="button"
          onClick={onOpen}
          className="mt-3 inline-flex items-center min-h-[44px] px-4 rounded-[10px] font-semibold accent-fill accent-fill-hover"
        >
          Set up {year}
        </button>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label={`Hide Start ${year}`}
        className="absolute top-2 right-2 w-11 h-11 inline-flex items-center justify-center rounded-lg text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800"
      >
        <X className="w-5 h-5" aria-hidden />
      </button>
    </section>
  )
}
