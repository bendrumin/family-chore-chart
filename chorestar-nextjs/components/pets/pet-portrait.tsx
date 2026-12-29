import { Heart, Moon, Sparkles, Apple } from 'lucide-react'
import type { PetMood } from '@/lib/pets/mood'
import Image from 'next/image'
import { useId } from 'react'
import type { PetSpecies, PetStage } from '@/lib/pets/catalog'
import type { PetEquipped } from '@/lib/pets/unlocks'
import { PortraitBackdrop, PortraitWardrobe, portraitScale } from './portrait-wardrobe'
import pup from './portraits/pup.png'
import kitty from './portraits/kitty.png'
import bunny from './portraits/bunny.png'
import dino from './portraits/dino.png'
import panda from './portraits/panda.png'
import owl from './portraits/owl.png'

export const portraits = { pup, kitty, bunny, dino, panda, owl }

interface PortraitProps {
  species: PetSpecies
  title: string
  mood?: PetMood
  equipped?: Partial<PetEquipped>
  stage?: PetStage
  star?: boolean
  size: number
}

export function PetPortrait({ species, title, mood, equipped = {}, stage = 'adult', star, size }: PortraitProps) {
  const Reaction = mood && { happy: Heart, sleepy: Moon, playful: Sparkles, hungry: Apple, relaxed: null }[mood]
  const uid = 'portrait' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const width = portraitScale(equipped.hat, stage)

  return (
    <div className="relative isolate flex shrink-0 items-end justify-center" style={{ width: size, height: size }}>
      {(equipped.habitat || star) && <svg aria-hidden viewBox="0 0 200 200" className="absolute inset-0 size-full">
        <PortraitBackdrop uid={uid} habitat={equipped.habitat} star={star}/>
      </svg>}
      <div className="relative aspect-square drop-shadow-md" style={{ width: width * 100 + '%' }}>
        <Image src={portraits[species]} alt={title} width={size} className="size-full object-contain" />
        <svg aria-hidden viewBox="0 0 1254 1254" className="pointer-events-none absolute inset-0 size-full overflow-visible drop-shadow-sm">
          <PortraitWardrobe species={species} equipped={equipped} uid={uid}/>
        </svg>
      </div>
      {Reaction && size >= 100 && <span key={mood} aria-hidden className="absolute end-1 top-3 rounded-full bg-white/95 p-2 text-indigo-700 shadow-sm motion-safe:animate-in motion-safe:zoom-in dark:bg-gray-900 dark:text-indigo-200">
        <Reaction size={20} fill={mood === 'happy' ? 'currentColor' : 'none'} />
      </span>}
    </div>
  )
}
