'use client'

import { useState } from 'react'
import { Backpack, BedDouble, Check, Dog, Star } from 'lucide-react'
import { PetPortrait } from '@/components/pets/pet-portrait'

const chores = [
  { name: 'Make your bed', Icon: BedDouble, tint: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-200' },
  { name: 'Feed the dog', Icon: Dog, tint: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200' },
  { name: 'Pack your bag', Icon: Backpack, tint: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-200' },
]

/** A local, reversible example. No account or chore data is loaded. */
export function ChoreDemo() {
  const [done, setDone] = useState([true, false, false])
  const count = done.filter(Boolean).length
  const complete = count === chores.length
  return (
    <section aria-label="Try a sample chore chart" className="lg:col-start-2 lg:row-span-2 lg:row-start-1 mx-auto min-w-0 w-full max-w-lg rounded-[2rem] bg-white p-3 shadow-xl shadow-indigo-950/10 ring-1 ring-black/5 dark:bg-gray-800 dark:ring-white/10">
      <div
        className="sample-heading relative isolate overflow-hidden rounded-[1.5rem] p-5 sm:p-7"
        style={{
          background: 'linear-gradient(115deg, var(--hero-fill, var(--primary-fill)), var(--hero-secondary-fill, var(--primary-fill)))',
          color: 'var(--hero-foreground, var(--primary-foreground))',
        }}
      >
        <div aria-hidden className="family-landscape -z-10" />
        <div className="w-2/3">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest"><Star size={16} fill="currentColor" aria-hidden /> Kid Mode</div>
          <p className="mb-4 mt-2 text-2xl font-black tracking-tight sm:text-3xl">Hi, Maya!</p>
          <div className="h-2 overflow-hidden rounded-full bg-white/25" aria-hidden>
            <div className="h-full rounded-full bg-amber-200 motion-safe:transition-[width]" style={{ width: `${count / chores.length * 100}%` }} />
          </div>
          <p className="mt-2 text-sm font-bold" role="status">{complete ? 'All done for today!' : `${count} of ${chores.length} done`}</p>
        </div>
        <div className="absolute bottom-2 end-1 flex w-[32%] justify-center [&>div]:max-w-full [&>div]:!h-auto [&>div]:aspect-square">
          <PetPortrait title="" species="pup" stage="kid" size={144} equipped={complete ? { accessory: 'bowtie' } : {}}/>
        </div>
      </div>
      <div className="sample-chores px-3 pb-1 sm:px-5">
        <h2 className="mb-1 mt-5 text-sm font-bold text-indigo-700 dark:text-indigo-200">Try checking off a chore</h2>
        {chores.map(({ name, Icon, tint }, index) => (
          <button
            key={name}
            type="button"
            aria-pressed={done[index]}
            onClick={() => setDone(prev => prev.map((value, i) => index === i ? !value : value))}
            className="flex w-full items-center gap-3 border-b border-gray-100 py-3 text-start font-bold text-gray-900 last:border-0 dark:border-gray-700 dark:text-white"
          >
            <span className={`grid size-11 shrink-0 place-items-center rounded-2xl ${tint}`}><Icon size={23} aria-hidden /></span>
            <span className={done[index] ? 'text-gray-500 line-through dark:text-gray-300' : ''}>{name}</span>
            <span className={`ms-auto grid size-7 shrink-0 place-items-center rounded-full ${done[index] ? 'bg-emerald-700 text-white' : 'border-2 border-gray-300 dark:border-gray-500'}`}>
              {done[index] && <Check size={18} strokeWidth={3} aria-hidden />}
            </span>
          </button>
        ))}
      </div>
    </section>
  )
}
