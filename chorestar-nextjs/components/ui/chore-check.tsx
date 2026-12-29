import { Camera, Check, Clock, LoaderCircle } from 'lucide-react'

interface ChoreCheckProps {
  done: boolean
  saving?: boolean
  waiting?: boolean
  photo?: boolean
  large?: boolean
}

/** Decorative state for the enclosing toggle button, which supplies its name and state. */
export function ChoreCheck({ done, saving, waiting, photo, large }: ChoreCheckProps) {
  const size = large ? 'size-11 rounded-2xl' : 'size-8 rounded-xl'
  const idle = large
    ? 'border-slate-400 bg-white text-slate-600'
    : 'border-slate-400 bg-white text-slate-600 dark:border-slate-500 dark:bg-slate-900 dark:text-slate-300'
  const state = saving ? 'chore-saving' : waiting ? 'chore-waiting' : done ? 'chore-checked' : 'chore-open'
  return (
    <span aria-hidden className={`chore-check ${size} ${state} ${waiting
      ? 'border-amber-400 bg-amber-100 text-amber-800'
      : done ? 'accent-fill border-transparent' : idle}`}>
      {saving ? <LoaderCircle className="size-2/3 motion-safe:animate-spin" />
        : waiting ? <Clock className="size-2/3" />
        : done ? <Check strokeWidth={3.2} className="chore-tick size-[70%]" />
        : photo ? <Camera className="size-3/5" /> : null}
    </span>
  )
}
