import { notFound } from 'next/navigation'
import { SiteNav } from '@/components/layout/site-nav'
import { PetPreview } from './pet-preview'

export const metadata = { title: 'Star Pets preview', robots: { index: false, follow: false } }

export default function PetPreviewPage() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return (
    <div className="min-h-screen bg-indigo-50/50 text-gray-900 dark:bg-gray-950 dark:text-white">
      <SiteNav />
      <PetPreview />
    </div>
  )
}
