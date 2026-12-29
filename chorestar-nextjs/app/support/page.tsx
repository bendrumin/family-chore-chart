import { PublicPageShell } from '@/components/layout/public-page-shell'
import Link from 'next/link'
import { KID_LOGIN, REWARDS, SHARED_SCREEN } from '@/lib/constants/faq'
import { SharedScreenLink, HelpHeader } from '@/components/help/help-header'
import { SiteNav } from '@/components/layout/site-nav'
import { SiteFooter } from '@/components/layout/site-footer'
import { Mail, BookOpen, ShieldCheck, MessageCircle } from 'lucide-react'
import type { Metadata } from 'next'
import { X_HANDLE, X_URL } from '@/lib/constants/social'

export const metadata: Metadata = {
  title: 'Support & Help',
  description: 'Get help with ChoreStar. Contact support, browse how-to guides, and find answers to common questions about kid login, allowance, routines, and subscriptions.',
  openGraph: {
    title: 'Support & Help | ChoreStar',
    description: 'Get help with ChoreStar. Contact support, how-to guides, and answers to common questions.',
    url: 'https://chorestar.app/support',
    images: ['/og-image.png'],
  },
  twitter: {
    site: X_HANDLE,
    creator: X_HANDLE,
    card: 'summary_large_image',
    title: 'Support & Help | ChoreStar',
    description: 'Get help with ChoreStar. Contact support, how-to guides, and answers to common questions.',
    images: ['/og-image.png'],
  },
  alternates: { canonical: 'https://chorestar.app/support' },
}

const FAQS = [
  {
    q: 'How do kids sign in without an email?',
    a: KID_LOGIN,
  },
  {
    q: 'How do we use a shared tablet or smart fridge?',
    a: SHARED_SCREEN,
  },
  {
    q: 'How do I reset a child’s PIN?',
    a: 'Open Settings → Family on your parent dashboard, edit the child’s profile and save a new PIN. On the web, choose a PIN with four to six digits.',
  },
  {
    q: 'How does allowance tracking work?',
    a: REWARDS,
  },
  {
    q: 'What are routines?',
    a: 'Routines are step-by-step sequences (morning, bedtime, after-school, or custom) that kids run on their own, with optional per-step timers and a reward for finishing. On iPhone, the current step\'s timer even appears on the Lock Screen and Dynamic Island.',
  },
  {
    q: 'How do I manage or cancel my subscription?',
    a: 'Premium purchased in the iPhone app is managed in iOS Settings → your name → Subscriptions. Purchases made on chorestar.app are managed from the billing section of your account. Cancelling keeps Premium active until the end of the current period.',
  },
  {
    q: 'Is there a free trial?',
    a: 'Yes. The monthly and yearly plans both start with 7 days free for new subscribers. Cancel at least a day before the trial ends and you are not charged.',
  },
  {
    q: 'What happens when Premium ends?',
    a: 'If Premium or a free trial ends, your family goes back to the free plan: 3 kids and 20 chores stay on, anything beyond that is paused (never deleted), and it all comes back if you subscribe again. A parent can choose which kids and chores stay on from the banner on the dashboard. Paused kids cannot sign in to kid mode until Premium is back.',
  },
  {
    q: 'Is my family\'s data private?',
    a: 'Kids sign in with a family code and PIN. On a shared device, sign out of your parent account before opening Kid Mode. Read the privacy policy for details.',
  },
]

export default function SupportPage() {
  return (
    <PublicPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'FAQPage',
            mainEntity: FAQS.map((f) => ({
              '@type': 'Question',
              name: f.q,
              acceptedAnswer: { '@type': 'Answer', text: f.a },
            })),
          }),
        }}
      />
      <SiteNav />

      <main id="main-content" className="mx-auto max-w-4xl px-4 py-8">
        <HelpHeader title="Support & help" description="Find a setup guide or get in touch. For browser issues, tell us which screen and browser you use. Leave out family codes and PINs." />
        <SharedScreenLink />

        {/* Contact */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-indigo-100 dark:border-indigo-900 shadow-sm p-6 mb-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0 bg-indigo-50 dark:bg-indigo-900/30">
              <Mail className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            </div>
            <div className="flex-1">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Contact us</h2>
              <p className="text-gray-600 dark:text-gray-300 mb-4">
                Have a question, found a bug, or want to suggest a feature? Email us and we&apos;ll get back to you as soon as we can, usually within one business day.
              </p>
              <a
                href="mailto:hi@chorestar.app"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl font-semibold accent-fill accent-fill-hover"
              >
                <Mail className="w-5 h-5" />
                hi@chorestar.app
              </a>
            </div>
          </div>
        </div>

        {/* Quick links */}
        <div className="grid sm:grid-cols-2 gap-4 mb-12">
          <Link href="/how-to" className="group bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-lg transition-all">
            <BookOpen className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mb-3" />
            <h3 className="font-bold text-gray-900 dark:text-white mb-1">How-to guides</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">Step-by-step tutorials for setting up chores, routines, and kid login.</p>
          </Link>
          <Link href="/privacy" className="group bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5 hover:shadow-lg transition-all">
            <ShieldCheck className="w-6 h-6 text-indigo-600 dark:text-indigo-400 mb-3" />
            <h3 className="font-bold text-gray-900 dark:text-white mb-1">Privacy policy</h3>
            <p className="text-sm text-gray-500 dark:text-gray-400">How we protect your family&apos;s data. We never sell it or run ads.</p>
          </Link>
        </div>

        {/* FAQ */}
        <div className="flex items-center gap-2 mb-5">
          <MessageCircle className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-2xl font-black text-gray-900 dark:text-white">Frequently asked questions</h2>
        </div>
        <div className="space-y-3">
          {FAQS.map(({ q, a }) => (
            <details key={q} className="group bg-white dark:bg-gray-800 rounded-xl border border-indigo-100 dark:border-indigo-900 shadow-sm overflow-hidden">
              <summary className="flex items-center justify-between p-5 cursor-pointer font-semibold text-gray-900 dark:text-white list-none hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors">
                {q}
                <span className="ml-4 text-indigo-600 dark:text-indigo-400 text-xl flex-shrink-0 group-open:rotate-45 transition-transform">+</span>
              </summary>
              <div className="px-5 pb-5 text-sm text-gray-600 dark:text-gray-300 leading-relaxed border-t border-indigo-50 dark:border-indigo-900 pt-4">
                {a}
              </div>
            </details>
          ))}
        </div>

        <Link href="/faq" className="mt-5 inline-block font-bold text-indigo-700 underline dark:text-indigo-300">Search all frequently asked questions</Link>
        <p className="mt-10 text-center text-sm text-gray-500 dark:text-gray-400">
          Still stuck? Email{' '}
          <a href="mailto:hi@chorestar.app" className="underline hover:text-indigo-600 transition-colors">hi@chorestar.app</a>
          {' '}and a real person (a parent, like you) will help. News and tips are on X at{' '}
          <a href={X_URL} target="_blank" rel="noopener noreferrer" className="underline hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">{X_HANDLE}</a>.
        </p>
      </main>

      <SiteFooter />
    </PublicPageShell>
  )
}
