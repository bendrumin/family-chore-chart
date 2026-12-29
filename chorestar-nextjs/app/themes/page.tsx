import type { Metadata } from 'next'
import { SiteNav } from '@/components/layout/site-nav'
import { SiteFooter } from '@/components/layout/site-footer'
import { ThemeGallery } from './theme-gallery'

export const metadata: Metadata = {
  title: 'Family Chore Chart Themes for Kids',
  alternates: { canonical: 'https://chorestar.app/themes' },
  openGraph: {
    title: 'Choose a family chore chart theme | ChoreStar',
    description: 'Try forest, ocean and seasonal scenes on a working sample chore chart.',
    url: 'https://chorestar.app/themes',
    images: ['/og-image.png'],
  },
  description: 'Preview ChoreStar’s illustrated family themes before choosing one for your dashboard.',
}

export default function ThemesPage() {
  return (
    <div className="min-h-screen bg-indigo-50/40 dark:bg-gray-950">
      <SiteNav />
      <main id="main-content" className="mx-auto max-w-6xl px-4 pt-7 sm:pt-12">
        <h1 className="text-3xl font-black tracking-tight text-gray-900 sm:text-5xl dark:text-white">Find your family’s theme</h1>
        <p className="mt-2 text-gray-600 dark:text-gray-300">Try a scene on a sample chore chart. Your family’s settings stay the same.</p>
        <ThemeGallery />
      </main>
      <SiteFooter />
    </div>
  )
}
