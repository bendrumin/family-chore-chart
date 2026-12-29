import { notFound } from 'next/navigation'
import { PremiumPreview } from './premium-preview'

export const metadata = { title: 'Family adventure preview', robots: { index: false, follow: false } }

export default function PremiumPreviewPage() {
  if (process.env.NODE_ENV !== 'development') notFound()
  return (
    <div className="min-h-screen bg-indigo-50/50 text-gray-900 dark:bg-gray-950 dark:text-white">
      <PremiumPreview />
    </div>
  )
}
