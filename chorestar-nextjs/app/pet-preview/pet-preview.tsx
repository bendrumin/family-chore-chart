'use client'

import Link from 'next/link'
import Image from 'next/image'
import { useState } from 'react'
import { Check, PawPrint, Star } from 'lucide-react'
import { PetArt } from '@/components/pets/pet-art'
import { themeOptions } from '@/components/themes/theme-picker'
import soft from '@/components/pets/portraits/pup.png'
import storybook from './storybook.png'
import mascot from './mascot.png'

const styles = [
  { name: 'Soft 3D', image: soft, detail: 'Fluffy fur, soft shadows and bright eyes.' },
  { name: 'Storybook', image: storybook, detail: 'Warm watercolor and pencil strokes.' },
  { name: 'Modern mascot', image: mascot, detail: 'Bold shapes and a clean silhouette.' },
]

export function PetPreview() {
  const [scene, setScene] = useState('forest')
  const [choice, setChoice] = useState(styles[0])
  const [showOriginal, setShowOriginal] = useState(false)
  const backgroundImage = `url("/themes/${scene}.svg")`

  return (
    <main id="main-content" className="mx-auto max-w-6xl px-4 py-7 sm:px-7 sm:py-10">
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="flex items-center gap-2 text-sm font-bold text-indigo-700 dark:text-indigo-300">
            <PawPrint size={18} aria-hidden /> Star Pets · Design preview
          </p>
          <h1 className="mb-2 mt-2 text-4xl font-black tracking-tight sm:text-5xl">Meet Sunny</h1>
          <Link href="/premium-preview" className="font-bold text-indigo-700 underline dark:text-indigo-300">Try the family adventure →</Link>
          <p className="text-gray-600 dark:text-gray-300">Pick a style to try it in Kid Mode. This preview won’t change your pets.</p>
        </div>
        <label className="flex items-center gap-3 text-sm font-bold">
          Habitat
          <select value={scene} onChange={e => setScene(e.target.value)}
            className="min-h-11 rounded-xl border border-gray-200 bg-white px-3 text-base dark:border-gray-700 dark:bg-gray-800">
            {themeOptions.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
      </div>
      <div className="grid gap-4 sm:grid-cols-3" role="group" aria-label="Puppy style">
        {styles.map(style => (
          <button type="button" key={style.name} aria-label={style.name} aria-pressed={choice === style}
            onClick={() => { setChoice(style); setShowOriginal(false) }}
            className={`min-w-0 overflow-hidden rounded-3xl bg-white p-2 text-left shadow-sm transition-shadow hover:shadow-lg dark:bg-gray-800 ${choice === style ? 'ring-[3px] ring-indigo-500 dark:ring-indigo-400' : 'ring-1 ring-gray-200 dark:ring-gray-700'}`}>
            <span className="relative isolate block aspect-[5/4] overflow-hidden rounded-[1.1rem] bg-cover bg-center" style={{ backgroundImage }}>
              <span className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-slate-950/50 to-transparent" />
              <span className="absolute bottom-[5%] left-1/4 h-[8%] w-1/2 rounded-[100%] bg-slate-950/60 blur-md" />
              <Image alt="" src={style.image} priority sizes="(max-width: 639px) 85vw, 330px"
                className="absolute inset-x-0 bottom-[7%] mx-auto h-[85%] w-full object-contain drop-shadow-lg" />
              {choice === style && <span className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-white text-indigo-700 shadow"><Check size={19} strokeWidth={3} /></span>}
            </span>
            <span className="flex items-center gap-2 p-2 sm:block lg:flex">
              <Image src={style.image} alt="" width={56} height={56} className="shrink-0" />
              <span className="block">
                <span className="block text-lg font-extrabold">{style.name}</span>
                <span className="block text-sm text-gray-600 dark:text-gray-300">{style.detail}</span>
              </span>
            </span>
          </button>
        ))}
      </div>
      <section className="mt-8 grid items-center gap-5 rounded-3xl bg-white p-4 shadow-sm sm:p-6 md:grid-cols-[2fr_3fr] dark:bg-gray-800" aria-label="Kid Mode comparison">
        <div>
          <h2 className="mb-2 text-2xl font-bold">In Kid Mode</h2>
          <p className="mb-4 text-sm text-gray-600 dark:text-gray-300">Compare the current pup with your pick at the size kids see in the header.</p>
          <div className="inline-flex rounded-2xl bg-gray-100 p-1 dark:bg-gray-900">
            {['Current pup', choice.name].map((name, i) => {
              const selected = showOriginal === (i === 0)
              return <button type="button" key={name} aria-pressed={selected} onClick={() => setShowOriginal(i === 0)}
                className={`min-h-11 rounded-xl px-3 text-sm font-bold ${selected ? 'accent-fill' : ''}`}>{name}</button>
            })}
          </div>
        </div>
        <div className="relative isolate flex min-h-44 items-center overflow-hidden rounded-2xl bg-cover bg-center px-5 text-white" style={{ backgroundImage }}>
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/85 via-slate-950/55 to-transparent" />
          <div className="w-[56%]">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest"><Star aria-hidden fill="currentColor" size={16} /> Kid Mode</p>
            <p className="mt-2 text-2xl font-black sm:text-3xl">Hi, Maya!</p>
            <div className="my-3 h-2 rounded-full bg-white/30"><div className="h-full w-2/3 rounded-full bg-amber-200" /></div>
            <p className="text-sm font-bold">2 of 3 done</p>
          </div>
          {showOriginal
            ? <PetArt species="pup" stage="kid" mood="playful" title="Current pup" animated={false} showHabitat={false} className="absolute bottom-2 right-2 h-auto w-[38%] max-w-40" />
            : <Image src={choice.image} alt={choice.name + ' pup'} width={160} height={160} className="absolute bottom-2 right-2 h-auto w-[38%] max-w-40 drop-shadow-lg" />}
        </div>
      </section>
    </main>
  )
}
