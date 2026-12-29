import { Star } from 'lucide-react'
import { constellationStars } from '@/lib/challenges/progress'

const heights = [30, 12, 26, 14, 32, 12]

/** Decorative milestones. Keep the exact count and accessible progress bar alongside. */
export function Constellation({ current, goal }: { current: number; goal: number }) {
  const lit = constellationStars(current, goal)
  const points = heights.map((y, i) => `${i * 20},${y}`)

  return (
    <div aria-hidden className="relative mx-3 h-11 text-amber-600 dark:text-amber-400">
      <svg className="absolute h-full w-full" viewBox="0 0 100 44" preserveAspectRatio="none" fill="none" stroke="currentColor">
        <polyline points={points.join(' ')} opacity="0.45" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        {lit > 1 && <polyline points={points.slice(0, lit).join(' ')} strokeWidth="2" vectorEffect="non-scaling-stroke" />}
      </svg>
      {heights.map((y, i) => (
        <Star
          key={i}
          className={`absolute size-5 -translate-x-1/2 -translate-y-1/2 motion-safe:transition-colors ${
            i < lit ? 'fill-amber-300' : 'fill-white text-slate-400 dark:fill-slate-800'
          }`}
          style={{ left: `${i * 20}%`, top: y }}
        />
      ))}
    </div>
  )
}
