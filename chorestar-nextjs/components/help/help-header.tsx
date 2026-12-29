import Link from 'next/link'
import { ArrowRight, MonitorSmartphone } from 'lucide-react'
import { FamilyBanner } from '@/components/brand/family-banner'

export function HelpHeader({ title, description }: { title: string; description: string }) {
  return <FamilyBanner label="ChoreStar help" title={title} description={description} />
}

export function SharedScreenLink() {
  return (
    <Link
      href="/how-to#shared-screen"
      className="group mb-8 flex items-center gap-4 rounded-3xl border border-indigo-100 bg-white p-5 shadow-sm transition-shadow hover:shadow-md dark:border-indigo-900 dark:bg-gray-800"
    >
      <MonitorSmartphone className="size-12 shrink-0 rounded-2xl bg-indigo-50 p-2.5 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200" aria-hidden />
      <span className="flex-1">
        <strong className="block text-lg text-gray-900 dark:text-white">Set up a shared screen</strong>
        <span className="text-sm text-gray-600 dark:text-gray-300">Open Kid Mode in a browser on a tablet, computer or compatible smart fridge.</span>
      </span>
      <ArrowRight className="shrink-0 text-indigo-600 dark:text-indigo-300" aria-hidden />
    </Link>
  )
}
