'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { Award, Check, Circle, Crown, Flame, Monitor, Moon, PawPrint, RotateCcw, SlidersHorizontal, Star, Tent, Trophy } from 'lucide-react'
import { PetArt } from '@/components/pets/pet-art'
import { themeOptions } from '@/components/themes/theme-picker'
import { dropForMonth, PET_ITEMS, PET_SPECIES_IDS, STAR_STREAK_DAYS, STAGE_START_LEVEL, type PetSpecies } from '@/lib/pets/catalog'
import { cleanPetName, type PetEquipped } from '@/lib/pets/unlocks'
import { PET_XP, petGrowth, xpForLevel } from '@/lib/pets/progress'
import type { PetMood } from '@/lib/pets/mood'
import { PetPortrait, portraits } from '@/components/pets/pet-portrait'

const friends = {
  pup: ['Sunny', 'Playful', 'Chases every tennis ball, even in dreams.'],
  kitty: ['Pip', 'Curious', 'Investigates every rustle in the leaves.'],
  bunny: ['Clover', 'Shy', 'Picks a wildflower for every new friend.'],
  dino: ['Fern', 'Adventurous', 'Maps secret trails with giant footprints.'],
  panda: ['Bao', 'Sleepy', 'Knows the best napping spot in every forest.'],
  owl: ['Nova', 'Thoughtful', 'Names the stars after friends.'],
}
const chores = [
  ['Maya', 'Water the plants'], ['Leo', 'Set the table'],
  ['Maya', 'Pack school bag'], ['Leo', 'Put books away'],
]
const skies = {
  Sunrise: 'from-orange-300/50 to-rose-400/10',
  Day: 'from-transparent to-transparent',
  Sunset: 'from-purple-900/60 via-orange-500/30 to-rose-900/30',
  Night: 'from-indigo-950/95 to-blue-950/50',
}
type Sky = keyof typeof skies
const card = 'rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-900'
const button = 'inline-flex min-h-11 items-center justify-center gap-2 rounded-2xl px-4 text-sm font-bold bg-indigo-50 text-indigo-900 hover:bg-indigo-100 dark:bg-indigo-950 dark:text-indigo-100 dark:hover:bg-indigo-900 aria-pressed:bg-[var(--primary-fill)] aria-pressed:text-[var(--primary-foreground)]'
const field = 'mt-1 block w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 py-2 text-base dark:bg-slate-800 dark:border-slate-600'
const label = 'text-xs font-extrabold uppercase tracking-widest text-indigo-700 dark:text-indigo-300'
const stages = ['Baby', 'Junior', 'Teen', 'Adult', 'Legendary']
const levels = [...Object.values(STAGE_START_LEVEL), STAGE_START_LEVEL.adult]
const pretty = (id: string) => id.replaceAll('_', ' ').replace(/^./, c => c.toUpperCase())

function localTime() {
  const date = new Date()
  const hour = date.getHours()
  const sky: Sky = hour < 6 || hour >= 20 ? 'Night' : hour < 9 ? 'Sunrise' : hour >= 17 ? 'Sunset' : 'Day'
  return { sky, month: date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') }
}

export function PremiumPreview() {
  const [revision, reset] = useState(0)
  return <Adventure key={revision} reset={() => reset(revision + 1)} />
}

function Adventure({ reset }: { reset: () => void }) {
  const [view, setView] = useState('Today')
  const [theme, setTheme] = useState('forest')
  const [family, setFamily] = useState('Willow')
  const [time, setTime] = useState('Day')
  const [clock, setClock] = useState<{ sky: Sky, month: string } | null>(null)
  useEffect(() => {
    const update = () => setClock(localTime())
    update()
    const timer = setInterval(update, 60000)
    return () => clearInterval(timer)
  }, [])
  const [done, setDone] = useState<number[]>([])
  const [goal, setGoal] = useState(100)
  const [recap, setRecap] = useState(true)
  const [large, setLarge] = useState(false)
  const [filter, setFilter] = useState('Everyone')
  const [species, setSpecies] = useState<PetSpecies>('pup')
  const [name, setName] = useState('Sunny')
  const [candidate, setCandidate] = useState(species)
  const [draft, setDraft] = useState(name)
  const [outfit, setOutfit] = useState<Partial<PetEquipped>>({})
  const [stage, setStage] = useState(1)
  const [reaction, setReaction] = useState<PetMood | null>(null)
  const [portrait, setPortrait] = useState(true)
  const shared = view === 'Display'
  const studio = view === 'Star Pets'
  const sky = time === 'Auto' ? clock?.sky ?? 'Day' : time as Sky
  const total = goal - 2 + done.length
  const won = total >= goal
  const streak = done.length === chores.length ? 7 : 6
  const xp = xpForLevel(levels[stage]) + done.length * PET_XP.chore
  const growth = petGrowth(xp, { premium: true, bestStreak: stage === 4 ? STAR_STREAK_DAYS : streak })
  const mood = reaction ?? (sky === 'Night' ? 'sleepy' : 'relaxed')
  const drop = clock && dropForMonth(clock.month)
  const backdrop = { backgroundImage: 'url(/themes/' + theme + '.svg)' }
  const familyName = (family.trim() || 'Our') + ' family'
  const week = [3, 5, 4, 2, 6, 4, done.length]

  const prize = goal === 100 ? 'Living room campout' : 'Stargazing picnic'

  function toggle(i: number) {
    const checked = done.includes(i)
    setDone(checked ? done.filter(id => id !== i) : [...done, i])
    setReaction(checked ? null : 'happy')
  }

  return (
    <main id="main-content" className="mx-auto max-w-6xl px-3 pb-12 sm:px-7">
      <header className="flex flex-wrap items-center justify-between gap-3 py-5">
        <div className="flex items-center gap-2">
          <Star className="size-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 p-1.5 text-amber-300" fill="currentColor" />
          <span className="text-xl font-black tracking-tight">ChoreStar</span>
          <span className="text-xs font-semibold opacity-70">Local demo</span>
        </div>
        <nav aria-label="Preview" className="flex flex-wrap gap-1">
          {shared ? <button className={button} onClick={() => setView('Today')}>Exit display</button> :
            ['Today', 'Star Pets', 'Customize', 'Display'].map((item, i) => {
              const Icon = [Star, PawPrint, SlidersHorizontal, Monitor][i]
              return <button key={item} className={button + ' max-sm:px-2'} aria-pressed={view === item}
                onClick={() => setView(item)}><Icon className="hidden size-4 sm:block" />{item}</button>
            })}
        </nav>
      </header>
      {view === 'Customize' && <section className={card + ' mb-5'}>
        <h2 className="text-xl font-black">Make it yours</h2>
        <div className="mt-3 grid gap-4 text-sm font-bold sm:grid-cols-2 lg:grid-cols-5">
          <label>Family name<input className={field} maxLength={24} value={family} onChange={e => setFamily(e.target.value)} /></label>
          <label>Family theme<select className={field} value={theme} onChange={e => setTheme(e.target.value)}>
            {themeOptions.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select></label>
          <label>Time of day<select className={field} value={time} onChange={e => { setTime(e.target.value); setReaction(null) }}>
            {['Auto', ...Object.keys(skies)].map(t => <option key={t}>{t}</option>)}
          </select></label>
          <label>Pet style<select className={field} value={portrait ? 'Soft 3D' : 'Animated'} onChange={e => setPortrait(e.target.value === 'Soft 3D')}>
            <option>Soft 3D</option><option>Animated</option>
          </select></label>
          <label>Sample milestone<select className={field} value={goal} onChange={e => setGoal(Number(e.target.value))}>
            <option value={100}>100 chores</option><option value={1000}>1,000 chores</option>
          </select></label>
          <label>Display chores<select className={field} value={filter} onChange={e => setFilter(e.target.value)}>
            {['Everyone', 'Maya', 'Leo'].map(t => <option key={t}>{t}</option>)}
          </select></label>
          <label><input type="checkbox" checked={recap} onChange={() => setRecap(!recap)} /> Weekly recap</label>
          <label><input type="checkbox" checked={large} onChange={() => setLarge(!large)} /> Large display text</label>
        </div>
      </section>}
      <section className="relative isolate grid overflow-hidden rounded-[2rem] bg-slate-900 bg-cover bg-center text-white shadow-lg sm:grid-cols-[3fr_2fr]" style={backdrop}>
        <div className={'absolute inset-0 -z-10 bg-gradient-to-b ' + skies[sky]} />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-slate-950/95 via-slate-950/55 to-transparent sm:bg-gradient-to-r" />
        <div className="min-w-0 self-center p-6 sm:p-10">
          <p className="flex items-center gap-2 [overflow-wrap:anywhere] text-xs font-black uppercase tracking-widest text-amber-200">
            {sky === 'Night' ? <Moon size={18} /> : <Tent size={18} />} {studio ? 'Star Pets' : familyName} · {sky}
          </p>
          <h1 className="my-3 break-words text-4xl font-black tracking-tight sm:text-5xl">
            {studio ? name : won ? 'Adventure unlocked!' : 'Camp under the stars'}
          </h1>
          {studio ? <>
            <p>{friends[species][1]} · {friends[species][2]}</p>
            <p className="my-3 font-bold">{stages[stage]} · Level {growth.level} · {xp} XP</p>
            <div className="flex flex-wrap gap-2">
              <button className={button} aria-pressed={portrait} onClick={() => { setPortrait(true); setReaction(null) }}>Soft 3D</button>
              {([['Play', 'playful'], ['Cuddle', 'happy'], ['Nap', 'sleepy']] as const).map(([action, state]) =>
                <button key={action} className={button} aria-pressed={!portrait && mood === state} onClick={() => { setReaction(state); setPortrait(false) }}>{action}</button>)}
            </div>
            <p className="mt-2 text-sm">Try outfits in Soft 3D. Play, Cuddle and Nap show animated art.</p>
          </> : <div aria-live="polite">
            <p className="text-lg">{won ? prize + ' is yours. Pick a night together!' : 'Finish ' + (goal - total) + ' more ' + (total === goal - 1 ? 'chore' : 'chores') + ' together for a ' + prize.toLowerCase() + '.'}</p>
            <div className="mb-2 mt-6 flex items-center justify-between gap-2 text-sm font-bold">
              <span>{Math.min(total, goal)} / {goal} family chores</span><span className="flex items-center gap-1"><Flame size={17} /> {streak} days</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-white/25"><div className="h-full rounded-full bg-amber-300 motion-safe:transition-all" style={{ width: Math.min(100, total / goal * 100) + '%' }} /></div>
          </div>}
        </div>
        <div className="flex min-w-0 flex-col items-center justify-end pb-5 sm:pt-4">
          {portrait ? <PetPortrait species={species} title={name} size={236} stage={growth.stage} star={growth.star} equipped={outfit} /> :
            <PetArt species={species} title={name} stage={growth.stage} mood={mood} equipped={outfit} showHabitat={!!outfit.habitat} star={growth.star} size={236} />}
          <span className="max-w-[90%] break-words rounded-2xl bg-slate-950/80 px-4 py-2 text-sm font-bold">
            {name} {mood === 'sleepy' ? 'is dreaming' : mood === 'happy' ? 'sends you a heart!' : mood === 'playful' ? 'is ready to play!' : 'is exploring'} · {done.length * PET_XP.chore} XP today
          </span>
        </div>
      </section>
      {studio ? <div className="mt-5 grid gap-5 md:grid-cols-2">
        <section className={card}>
          <h2 className="text-xl font-black">Meet the crew</h2>
          <p className="mt-1 text-sm opacity-75">Choose a friend and give them a name.</p>
          <div className="my-3 grid grid-cols-3 gap-2">
            {PET_SPECIES_IDS.map(id => <button key={id} aria-pressed={candidate === id} className={button + ' flex-col gap-0 px-0 pb-2'}
              onClick={() => { setCandidate(id); setDraft(friends[id][0]) }}>
              <Image src={portraits[id]} alt="" width={96} height={96} className="mt-2 h-auto w-full max-w-24 object-contain" />
              {pretty(id)}
            </button>)}
          </div>
          <p><strong>{friends[candidate][1]}</strong> · {friends[candidate][2]}</p>
          <form className="mt-4 flex items-end gap-2" onSubmit={e => {
            e.preventDefault()
            const next = cleanPetName(draft)
            if (!next) return
            setName(next)
            setSpecies(candidate)
            setPortrait(true)
            setOutfit({})
            setReaction('happy')
            setStage(0)
          }}>
            <label className="min-w-0 flex-1 font-bold">Pet name<input className={field} value={draft} maxLength={20} onChange={e => setDraft(e.target.value)} /></label>
            <button className={button + ' disabled:opacity-50'} disabled={!cleanPetName(draft)}>Adopt</button>
          </form>
        </section>
        <section className={card}>
          <h2 className="text-xl font-black">Try a growth stage</h2>
          <div className="my-3 flex flex-wrap gap-1">
            {stages.map((s, i) => <button key={s} className={button} aria-pressed={stage === i} onClick={() => { setStage(i) }}>{s}</button>)}
          </div>
          <p className="text-sm">Legendary shows the adult star form after a {STAR_STREAK_DAYS}-day streak.</p>
          <h2 className="mb-3 mt-6 text-xl font-black">Dress rehearsal</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {(['hat', 'accessory', 'habitat'] as const).map(slot =>
              <label key={slot} className="min-w-0 text-sm font-bold">{pretty(slot)}
                <select className={field} value={outfit[slot] || ''} onChange={e => { setOutfit({ ...outfit, [slot]: e.target.value || null }); setPortrait(true) }}>
                  <option value="">None</option>
                  {PET_ITEMS.filter(item => item.slot === slot).map(item => <option key={item.id} value={item.id}>{pretty(item.id)}</option>)}
                </select>
              </label>)}
          </div>
          {drop && <button className={button + ' mt-4'} aria-pressed={outfit[drop.slot] === drop.id}
            onClick={() => { setOutfit({ ...outfit, [drop.slot]: drop.id }); setPortrait(true) }}>Try this month’s {pretty(drop.id)}</button>}
          <p className="mt-3 text-sm opacity-75">All outfits are open for try-on here. Your collection stays the same.</p>
        </section>
      </div> : <div className={'mt-5 grid items-start gap-5 ' + (shared ? '' : 'lg:grid-cols-[3fr_2fr]')}>
        <div className="grid min-w-0 gap-5">
          <section className={card}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-xl font-black">Today’s team</h2>
              <span className={label}>{done.length} of 4 done</span>
            </div>
            <div className={'grid gap-2 ' + (shared ? 'sm:grid-cols-2' : '')}>
              {chores.map(([child, task], i) => {
                if (shared && filter !== 'Everyone' && filter !== child) return null
                const checked = done.includes(i)
                const Icon = checked ? Check : Circle
                return <button key={task} aria-pressed={checked} onClick={() => toggle(i)}
                  className={'flex items-center gap-3 rounded-2xl bg-slate-50 p-3 text-left font-bold hover:bg-indigo-50 aria-pressed:bg-emerald-50 dark:bg-slate-800 dark:hover:bg-indigo-950 dark:aria-pressed:bg-emerald-950 ' + (large && shared ? 'min-h-24 text-2xl' : 'min-h-16')}>
                  <span className={'grid size-10 shrink-0 place-items-center rounded-full ' + (child === 'Maya' ? 'bg-violet-100 text-violet-800' : 'bg-teal-100 text-teal-800')}>{child[0]}</span>
                  <span className="flex-1"><span className="block text-xs opacity-75">{child}</span>{task}</span>
                  <Icon className={checked ? 'text-emerald-600' : 'text-slate-400'} />
                </button>
              })}
            </div>
          </section>
          {!shared && recap && <section className={card}>
            <p className={label}>Last seven days</p>
            <h2 className="my-2 text-2xl font-black">{week.reduce((a, b) => a + b)} chores together</h2>
            <div className="flex h-28 items-end gap-2" aria-label="Daily chores">
              {week.map((count, index) => <div key={index} className="flex flex-1 flex-col items-center text-xs font-bold">
                {count}<div className={'my-1 w-full rounded-lg ' + (index === 6 ? 'bg-indigo-500' : 'bg-indigo-200 dark:bg-indigo-800')} style={{ height: 3 + count * 10 }} />
                {index === 6 ? 'Today' : '−' + (6 - index) + 'd'}
              </div>)}
            </div>
            <p className="mt-4">Maya helped with {13 + done.filter(i => chores[i][0] === 'Maya').length} chores and Leo helped with {11 + done.filter(i => chores[i][0] === 'Leo').length}. {won ? 'You earned a night under the stars!' : 'You teamed up for six chores just two days ago.'}</p>
          </section>}
        </div>
        {!shared && <aside className="grid min-w-0 gap-5">
          <section className={card}>
            <h2 className="text-xl font-black">Family trophy shelf</h2>
            <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm font-bold">
              {([
                ['7 days', streak === 7, Flame, 'bg-orange-100 text-orange-800'],
                ['100 chores', total >= 100, Award, 'bg-slate-200 text-slate-700'],
                ['1,000 chores', total >= 1000, Trophy, 'bg-amber-200 text-amber-900'],
              ] as const).map(([title, earned, Icon, style]) => <div key={title}>
                <Icon className={'mx-auto mb-2 size-14 rounded-full p-3 shadow-inner ' + (earned ? style : 'border-2 border-dashed text-slate-400')} />
                {title}<span className="block text-xs opacity-75">{earned ? 'Earned' : 'In progress'}</span>
              </div>)}
            </div>
            {won && <div className="mt-4 rounded-2xl bg-cover bg-center p-4 pt-16" style={backdrop}>
              <span className="rounded-lg bg-slate-950/85 p-2 text-sm font-bold text-white">{prize}</span>
            </div>}
          </section>
          <section className="relative isolate overflow-hidden rounded-3xl bg-slate-950 bg-cover bg-center p-6 text-white" style={backdrop}>
            <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950 via-slate-950/80 to-purple-900/30" />
            <p className="flex items-center gap-2 font-bold"><Crown className="text-amber-300" /> ChoreStar Premium</p>
            <h2 className="mb-1 mt-8 break-words text-2xl font-black">{familyName}</h2>
            <p className="text-sm">Member since May 2025 · Anniversary May 12</p>
          </section>
          <Link className={button} href="/pet-preview">Compare Sunny’s art styles →</Link>
        </aside>}
      </div>}
      <footer className="mt-6 flex flex-wrap items-center justify-between gap-3 text-sm">
        <span>Sample family · Changes reset on refresh.</span>
        {!shared && <button className={button} onClick={reset}><RotateCcw size={15} /> Reset demo</button>}
      </footer>
    </main>
  )
}
