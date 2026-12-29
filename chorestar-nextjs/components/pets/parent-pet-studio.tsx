'use client'

import { useState } from 'react'
import { LockKeyhole, PawPrint } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { petLabel } from '@/lib/i18n/kid'
import { PET_SLOTS, type PetSlot, type PetSpecies } from '@/lib/pets/catalog'
import { cleanPetName } from '@/lib/pets/unlocks'
import type { PetState } from '@/lib/pets/state'
import { useFamilyPets } from './use-family-pets'
import { PetPortrait } from './pet-portrait'

const field = 'min-h-11 w-full min-w-0 rounded-xl border border-gray-300 bg-white px-3 text-base dark:border-gray-600 dark:bg-gray-800'
const labels = { hat: 'Hat', accessory: 'Accessory', habitat: 'Habitat' }

export function ParentPetStudio({ initialChild, close, refresh, manage }: {
  initialChild: string
  close: () => void
  refresh: () => void
  manage: () => void
}) {
  const { data, unavailable, reload, setData } = useFamilyPets()
  const [selected, setSelected] = useState(initialChild)
  const [saving, setSaving] = useState(false)
  const kids = data?.kids.filter(k => k.pet?.enabled) ?? []
  const kid = kids.find(k => k.childId === selected) ?? kids[0]
  const dismiss = () => { if (!saving) close() }

  return (
    <Dialog open onOpenChange={dismiss}>
      <DialogContent onClose={dismiss} className="w-[min(32rem,92vw)] max-h-[88dvh] overflow-y-auto rounded-3xl text-gray-900 dark:text-gray-100">
        <DialogTitle className="mb-4 flex items-center gap-2 pr-10 text-xl font-black">
          <PawPrint className="text-[var(--primary)]" size={22} />Star Pets
        </DialogTitle>
        {unavailable ? (
          <p role="alert">Couldn’t load your pets. <button className="underline" onClick={reload}>Try again</button></p>
        ) : !data ? <p role="status">Loading pets…</p> : !kid?.pet ? (
          <div className="space-y-3">
            <p>Turn on Star Pets for a child in Family settings to get started.</p>
            <Button onClick={manage}>Family settings</Button>
          </div>
        ) : <>
          <label className="block text-sm font-bold">Child
            <select className={field} disabled={saving} value={kid.childId} onChange={e => setSelected(e.target.value)}>
              {kids.map(k => <option key={k.childId} value={k.childId}>{k.childName}</option>)}
            </select>
          </label>
          <PetEditor key={kid.childId} childId={kid.childId} pet={kid.pet} saving={saving} setSaving={setSaving}
            onSaved={pet => {
              setData({ ...data, kids: data.kids.map(k => k.childId === kid.childId ? { ...k, pet } : k) })
              refresh()
            }} />
        </>}
      </DialogContent>
    </Dialog>
  )
}

function PetEditor({ childId, pet, saving, setSaving, onSaved }: {
  childId: string
  pet: PetState
  saving: boolean
  setSaving: (value: boolean) => void
  onSaved: (pet: PetState) => void
}) {
  const [species, setSpecies] = useState<PetSpecies>(pet.species ?? 'pup')
  const [name, setName] = useState(pet.name ?? '')
  const [outfit, setOutfit] = useState(pet.equipped)
  const [error, setError] = useState('')
  const cleaned = cleanPetName(name)
  const changed = PET_SLOTS.filter(slot => outfit[slot] !== pet.equipped[slot])
  const swap = species !== pet.species
  const dirty = swap || cleaned !== pet.name || changed.length > 0

  async function save() {
    if (!cleaned || saving || !dirty) return
    setError('')
    setSaving(true)
    let saved = pet
    // The shared endpoint verifies the parent, family, plan and unlock for every change.
    async function post(action: { action: 'adopt'; species: PetSpecies; name: string }
      | { action: 'rename'; name: string }
      | { action: 'equip'; slot: PetSlot; itemId: string | null }) {
      const response = await fetch('/api/kid/pet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ childId, ...action }),
      })
      if (!response.ok) throw new Error('Save failed')
      const result = await response.json()
      if (result.childId !== childId || !result.pet) throw new Error('Missing pet')
      saved = result.pet
    }
    try {
      if (swap) await post({ action: 'adopt', species, name: cleaned })
      else if (cleaned !== pet.name) await post({ action: 'rename', name: cleaned })
      for (const slot of changed) await post({ action: 'equip', slot, itemId: outfit[slot] })
      setName(cleaned)
      toast.success('Star Pet saved')
    } catch {
      setError(saved === pet ? 'Couldn’t save your changes. Please try again.' : 'Some changes were saved. Save again to retry the remaining items.')
    } finally {
      // Keep successful changes if a later request failed. Retry only the differences.
      if (saved !== pet) onSaved(saved)
      setSaving(false)
    }
  }

  return (
    <form onSubmit={event => { event.preventDefault(); void save() }}>
      <fieldset disabled={saving} className="min-w-0 space-y-3 pt-3">
        <div className="flex flex-col items-center rounded-2xl bg-indigo-50 pb-3 pt-1 dark:bg-slate-900">
          <PetPortrait species={species} title="Pet preview" size={148} stage={pet.stage} equipped={outfit} star={pet.star} />
          <p className="text-xs font-semibold">{pet.adopted ? `Level ${pet.level} · ${pet.xp} XP · Progress stays with your pet` : 'Choose a pet and give it a name'}</p>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {pet.speciesOptions.map(({ id, locked }) => (
            <button key={id} type="button" disabled={locked} aria-pressed={species === id} onClick={() => setSpecies(id)}
              className="flex flex-col items-center rounded-xl border border-gray-200 py-1 text-xs font-bold aria-pressed:border-[var(--primary)] aria-pressed:ring-1 aria-pressed:ring-[var(--primary)] dark:border-gray-600">
              <PetPortrait species={id} title="" size={44} />
              <span className="flex items-center gap-1">{locked && <LockKeyhole size={12} aria-label="Premium" />}{petLabel(`pet.species.${id}`)}</span>
            </button>
          ))}
        </div>
        <label className="block text-sm font-bold">Pet name
          <input className={field} value={name} onChange={e => setName(e.target.value)} required placeholder="Up to 20 characters" />
        </label>
        {name && !cleaned && <p role="alert" className="text-sm">Choose a name with 1–20 characters.</p>}
        {pet.adopted && pet.premium && (
          <div className="grid gap-2 sm:grid-cols-3">
            {PET_SLOTS.map(slot => (
              <label key={slot} className="min-w-0 text-sm font-bold">{labels[slot]}
                <select className={field} value={outfit[slot] ?? ''} onChange={e => setOutfit({ ...outfit, [slot]: e.target.value || null })}>
                  <option value="">None</option>
                  {pet.wardrobe.filter(item => item.slot === slot).map(item => (
                    <option key={item.id} value={item.id} disabled={item.state !== 'unlocked'}>
                      {petLabel(`pet.item.${item.id}`)}{item.state === 'level' ? ` · Level ${item.level}` : ''}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
        )}
        {!pet.premium && <p className="text-sm">Premium unlocks all six pets, outfits and habitats.</p>}
        {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
        <Button type="submit" variant="gradient" disabled={saving || !dirty || !cleaned} className="w-full">
          {saving ? 'Saving…' : pet.adopted ? 'Save changes' : 'Adopt pet'}
        </Button>
      </fieldset>
    </form>
  )
}
