import Link from 'next/link'
import { FAQBrowser } from '@/components/help/faq-browser'
import { HelpHeader, SharedScreenLink } from '@/components/help/help-header'
import { PublicPageShell } from '@/components/layout/public-page-shell'
import { SiteNav } from '@/components/layout/site-nav'
import { SiteFooter } from '@/components/layout/site-footer'
import { FAQ_DATA } from '@/lib/constants/faq'
import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'FAQ: Setup, Kid Login, Rewards & Billing',
  description:
    'Plain answers about ChoreStar: adding kids, chore rewards, PIN-based kid login with no email, family sharing, vacation mode, and what the free plan includes.',
  keywords: [
    'chore app faq',
    'chorestar help',
    'kid login without email',
    'chore app free plan',
    'allowance tracker questions',
  ],
  alternates: { canonical: 'https://chorestar.app/faq' },
}

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQ_DATA.map((item) => ({
    '@type': 'Question',
    name: item.question,
    acceptedAnswer: { '@type': 'Answer', text: item.answer },
  })),
}

export default function FaqPage() {
  return (
    <PublicPageShell>
      <SiteNav />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <main id="main-content" className="mx-auto max-w-4xl px-4 py-8">
        <HelpHeader title="Frequently asked questions" description="Find your family code, set up a shared screen or see how rewards work." />
        <SharedScreenLink />
        <FAQBrowser />
        <p className="rounded-2xl bg-white p-5 text-gray-700 dark:bg-gray-800 dark:text-gray-200">
          Still looking? Browse the <Link href="/how-to" className="font-semibold underline">how-to guides</Link>,{' '}
          <Link href="/compare" className="font-semibold underline">compare apps</Link> or{' '}
          <Link href="/support" className="font-semibold underline">contact support</Link>.
        </p>
      </main>
      <SiteFooter />
    </PublicPageShell>
  )
}
