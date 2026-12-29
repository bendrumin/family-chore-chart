import type { ReactNode } from 'react'
import { Sparkles } from 'lucide-react'
import Image from 'next/image'
import pup from '@/components/pets/portraits/pup.png'

interface FamilyBannerProps {
  label: string
  title: ReactNode
  description?: string
  compact?: boolean
  familyLayout?: boolean
}

/** The same landscape as the dashboard, with brand colors before sign-in. */
export function FamilyBanner({ label, title, description, compact = false, familyLayout = false }: FamilyBannerProps) {
  return (
    <header
      className={`relative isolate overflow-hidden ${familyLayout ? 'family-hero shadow-lg' : compact ? 'rounded-[1.5rem] p-4 sm:p-6' : 'mb-7 rounded-[2rem] px-6 py-8 shadow-lg sm:p-10'}`}
      style={{
        background: 'linear-gradient(120deg, var(--hero-fill, var(--primary-fill)), var(--hero-secondary-fill, var(--primary-fill)))',
        color: 'var(--hero-foreground, var(--primary-foreground))',
      }}
    >
      <div aria-hidden className="family-landscape -z-10" />
      <div className={compact ? 'pe-16 sm:pe-24' : 'sm:pe-36'}>
        <p className={`flex items-center gap-2 font-bold ${compact ? 'mb-1 text-xs' : 'mb-3 text-sm'}`}>
          <Sparkles size={16} aria-hidden /> {label}
        </p>
        <h1 className={`break-words font-black tracking-tight ${compact ? 'text-2xl sm:text-3xl' : 'text-3xl sm:text-4xl'}`}>{title}</h1>
        {description && <p className={compact ? 'mt-1 text-sm' : 'mt-3 max-w-xl leading-relaxed'}>{description}</p>}
      </div>
      <Image src={pup} alt="" width={140}
        className={compact ? 'absolute bottom-2 end-1 h-auto w-[26%] max-w-28' : 'absolute bottom-3 end-4 hidden max-h-[85%] w-auto sm:block'} />
    </header>
  )
}
