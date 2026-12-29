import type { ReactNode } from 'react'
import { FamilyBanner } from '@/components/brand/family-banner'
import { SiteNav } from '@/components/layout/site-nav'
import { SiteFooter } from '@/components/layout/site-footer'

interface AuthShellProps {
  title: string
  subtitle?: string
  /** Label above the title (e.g. "Free to start"). */
  tag?: string
  children: ReactNode
  /** Optional content rendered below the card (e.g. a trust note). */
  footer?: ReactNode
  /** Tailwind max-width class for the card column. */
  maxWidth?: string
}

export function AuthShell({ title, subtitle, tag, children, footer, maxWidth = 'max-w-md' }: AuthShellProps) {
  return (
    <div className="min-h-screen bg-indigo-50/50 dark:bg-gray-950">
      <SiteNav />
      <main id="main-content" className={`mx-auto w-full px-3 pt-4 sm:pt-8 ${maxWidth}`}>
        <div className="rounded-[2rem] bg-white p-2 shadow-xl shadow-indigo-950/10 ring-1 ring-black/5 sm:p-3 dark:bg-gray-800 dark:ring-white/10">
          <FamilyBanner compact label={tag ?? 'ChoreStar'} title={title} description={subtitle} />
          <div className="px-2 pb-4 pt-5 sm:px-5">{children}</div>
        </div>
        {footer && <div className="mt-5 text-center text-sm text-gray-600 dark:text-gray-300">{footer}</div>}
      </main>
      <SiteFooter />
    </div>
  )
}
