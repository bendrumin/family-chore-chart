import Link from 'next/link'
import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { SiteNav } from '@/components/layout/site-nav'
import { SiteFooter } from '@/components/layout/site-footer'
import { LoggedInHome } from '@/components/home/logged-in-home'
import { ChoreStarLogo } from '@/components/brand/logo'
import { HomeHero } from '@/components/home/home-hero'
import { Check, X } from 'lucide-react'
import { AppStoreBadge, AndroidBetaBadge, APP_STORE_URL, APP_STORE_REVIEW_URL } from '@/components/home/app-store-badge'
import { GRADIENT, GRADIENT_TEXT, ACCENT_SURFACE_STYLE, ACCENT_SURFACE } from '@/lib/constants/brand'
import { BLOG_POSTS } from '@/lib/constants/blog-posts'
import { AppStoreReviews } from '@/components/home/app-store-reviews'
import { appStoreLink } from '@/lib/utils/app-store-link'
import { FAMILIES_LABEL } from '@/lib/constants/stats'
import { X_URL } from '@/lib/constants/social'

/** Homepage guides: the two newest posts plus evergreen ones still waiting on Google. */
const HOME_GUIDE_SLUGS = [
  'keep-kids-motivated-chores-after-novelty',
  'spend-save-give-jars-allowance-for-kids',
  'split-chores-fairly-between-siblings',
  'age-appropriate-chores-by-age',
  'why-gamifying-chores-works',
  'spring-cleaning-chores-for-kids',
]
const HOME_GUIDES = HOME_GUIDE_SLUGS.map((slug) => BLOG_POSTS.find((p) => p.slug === slug)).filter(
  (p): p is (typeof BLOG_POSTS)[number] => !!p
)

const SITE_URL = 'https://chorestar.app'

// The homepage canonical lives here, not in the root layout, so that auth
// flows, kid mode, and the 404 don't inherit a canonical claiming to be `/`.
export const metadata: Metadata = {
  alternates: { canonical: SITE_URL },
}

// Premium on the pricing card, grouped so it scans. Every line is a shipped
// feature (docs/PREMIUM.md); nothing from the old flat list was dropped.
const PREMIUM_GROUPS = [
  { title: 'Money', items: ['Spend, Save & Give money jars', 'Automatic weekly allowance & interest on savings', 'Fines, paybacks & screen-time minutes', 'Unlimited savings goals & store rewards'] },
  { title: 'Siblings', items: ['Chores that rotate between kids', 'Bonus chores: first to finish earns it', 'Family challenges for a shared reward'] },
  { title: 'Routines', items: ['Picture steps for pre-readers', 'Build routines with AI', 'Gentle finish-by timer & live routine view', '10 more routine templates'] },
  { title: 'Star Pets', items: ['Pets that grow all the way up, with outfits & a new item every month'] },
  { title: 'Family', items: ['Family sharing with co-parents', 'Calendar feed for Apple, Google & Outlook', 'Premium themes, analytics & PDF/CSV export', 'Priority email support'] },
]

const FAQS = [
  {
    q: 'Does my child need their own account or email?',
    a: 'No. Kids log in using a special family link and a simple PIN you set for them. No email address or account is needed for kids. They just tap their name and enter their PIN.',
  },
  {
    q: 'What devices does ChoreStar work on?',
    a: 'ChoreStar works in any web browser on a phone, tablet, or computer. No app download is required. Bookmark the page and it works like an app on any device. There\'s also a native iPhone and iPad app on the App Store, and a native Android app you can join the beta for at chorestar.app/android-beta. All of them sync to the same family account.',
  },
  {
    q: 'Can I add chores that repeat daily or weekly?',
    a: 'Yes. You can create routines with daily or weekly chores for each child. Chores reset automatically so you never have to set them up again.',
  },
  {
    q: 'How does the allowance tracking work?',
    a: 'Choose your reward mode in Settings. "Flat Daily Rate" pays a set amount for each day with any completions. "Per Chore" tallies up each chore\'s individual reward as kids complete them, so a bigger chore can be worth more than a quick one. You can also set a Full Week Bonus Reward (like "ice cream" or "movie night") that pops up as a celebration when kids complete everything all 7 days.',
  },
  {
    q: 'Can two parents manage the same family?',
    a: 'Yes, with a Premium plan you can invite a co-parent or guardian via email. They\'ll get their own login that shows your family\'s chores and kids.',
  },
  {
    q: 'Can I try Premium before paying?',
    a: 'Yes. Both plans start with 7 days free on the web and iPhone, and you are not charged if you cancel before it ends. One free trial per family on the web; on iPhone, Apple gives each Apple ID one trial. The free plan is also free forever, with 3 kids and 20 chores. Premium is $4.99 a month or $49.99 a year, starts from Settings > Billing, and cancels any time.',
  },
  {
    q: 'What happens if I stop paying for Premium?',
    a: 'You keep Premium until the end of the period you paid for. If Premium or a free trial ends, your family goes back to the free plan: 3 kids and 20 chores stay on, anything beyond that is paused (never deleted), and it all comes back if you subscribe again. A parent can choose which kids and chores stay on.',
  },
]

const organizationLd = {
  '@type': 'Organization',
  '@id': `${SITE_URL}/#organization`,
  name: 'ChoreStar',
  url: SITE_URL,
  logo: `${SITE_URL}/icon-512.png`,
  sameAs: [X_URL, APP_STORE_URL],
  contactPoint: {
    '@type': 'ContactPoint',
    email: 'hi@chorestar.app',
    contactType: 'customer support',
  },
}

const websiteLd = {
  '@type': 'WebSite',
  '@id': `${SITE_URL}/#website`,
  url: SITE_URL,
  name: 'ChoreStar',
  publisher: { '@id': `${SITE_URL}/#organization` },
}

const softwareApplicationLd = {
  '@type': 'SoftwareApplication',
  name: 'ChoreStar',
  applicationCategory: 'LifestyleApplication',
  operatingSystem: 'Web, iOS, Android',
  installUrl: APP_STORE_URL,
  url: SITE_URL,
  description: 'Free chore chart app that turns household chores into a game kids love. Track chores, manage allowances, and reward responsibility.',
  offers: [
    {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
      name: 'Free Plan',
      description: 'Up to 3 children, 20 chores, kid login with PIN, achievement badges, a starter Star Pet',
    },
    {
      '@type': 'Offer',
      price: '4.99',
      priceCurrency: 'USD',
      name: 'Premium',
      description: 'Unlimited children and chores, Spend/Save/Give money jars, automatic weekly allowance with interest on savings, fines and paybacks, screen-time minutes as a reward, chores that rotate between kids, bonus chores, family challenges where siblings team up for a shared reward, Star Pets that grow from chores and routines with all six pets, every stage, outfits and a new item to collect every month, a routine template library, picture routine steps for pre-readers, a gentle finish-by timer, routines built with AI, a live view of the step your kid is on, family calendar feed for Apple, Google and Outlook calendars, unlimited savings goals and store rewards, family sharing, premium themes, analytics and export reports. Starts with a 7-day free trial for new subscribers',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: '4.99',
        priceCurrency: 'USD',
        billingDuration: 'P1M',
      },
    },
    {
      '@type': 'Offer',
      price: '49.99',
      priceCurrency: 'USD',
      name: 'Premium Yearly',
      description: 'Everything in Premium, billed yearly (about 2 months free), with a 7-day free trial for new subscribers. A full year of Star Pets: all 12 monthly pet drops to collect as your kid\'s pet grows up',
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: '49.99',
        priceCurrency: 'USD',
        billingDuration: 'P1Y',
      },
    },
  ],
  publisher: { '@id': `${SITE_URL}/#organization` },
}

const faqLd = {
  '@type': 'FAQPage',
  mainEntity: FAQS.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
}

const structuredData = {
  '@context': 'https://schema.org',
  '@graph': [organizationLd, websiteLd, softwareApplicationLd, faqLd],
}

export default async function HomePage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (user) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('family_name, subscription_type')
      .eq('id', user.id)
      .single() as { data: { family_name: string; subscription_type: string } | null }

    const { count } = await supabase
      .from('children')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)

    return (
      <LoggedInHome
        familyName={profile?.family_name || 'Family'}
        subscriptionTier={profile?.subscription_type || 'free'}
        childCount={count || 0}
      />
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-purple-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-800">

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
      />

      <SiteNav />

      <main id="main-content">
      <div className="container mx-auto px-4 py-16">

        <HomeHero />

        {/* How it works */}
        <div className="max-w-4xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-3">
            How it works
          </h2>
          <div className="mb-10" />
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                step: '1',
                title: 'Add your family',
                desc: 'Create your account and add each child with their name and avatar. Takes less than 2 minutes.',
              },
              {
                step: '2',
                title: 'Assign chores',
                desc: 'Build daily and weekly routines for each child. Set a reward amount so kids always know what they\'re earning.',
              },
              {
                step: '3',
                title: 'Kids earn and celebrate',
                desc: 'Kids log in with their PIN, check off chores, and watch their earnings grow. Parents track everything at a glance.',
              },
            ].map(({ step, title, desc }) => (
              <div
                key={step}
                className="relative bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg text-center border border-indigo-100 dark:border-indigo-900"
              >
                <div
                  className="absolute -top-4 left-1/2 -translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center text-white text-sm font-black shadow-md"
                  style={ACCENT_SURFACE_STYLE}
                >
                  {step}
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 mt-2">{title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-300">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Problem/Solution */}
        <div className="max-w-4xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-8">
            Before and after ChoreStar
          </h2>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-red-50 dark:bg-gray-800 rounded-xl p-6 border-2 border-red-200 dark:border-red-900">
              <h3 className="text-xl font-bold text-red-700 dark:text-red-400 mb-3">Before ChoreStar</h3>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li className="flex items-start gap-2"><X className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500 dark:text-red-400" aria-hidden="true" />Constant nagging about chores</li>
                <li className="flex items-start gap-2"><X className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500 dark:text-red-400" aria-hidden="true" />Arguments over allowance</li>
                <li className="flex items-start gap-2"><X className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500 dark:text-red-400" aria-hidden="true" />Kids "forget" their responsibilities</li>
                <li className="flex items-start gap-2"><X className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500 dark:text-red-400" aria-hidden="true" />Paper charts that get lost</li>
                <li className="flex items-start gap-2"><X className="mt-0.5 h-5 w-5 flex-shrink-0 text-red-500 dark:text-red-400" aria-hidden="true" />Unclear expectations</li>
              </ul>
            </div>
            <div className="bg-green-50 dark:bg-gray-800 rounded-xl p-6 border-2 border-green-200 dark:border-green-900">
              <h3 className="text-xl font-bold text-green-700 dark:text-green-400 mb-3">After ChoreStar</h3>
              <ul className="space-y-2 text-gray-700 dark:text-gray-300">
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />Kids check off chores without reminders</li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />Fair, automatic allowance tracking</li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />Visual progress motivates completion</li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />Always accessible on any device</li>
                <li className="flex items-start gap-2"><Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />Clear expectations = less conflict</li>
              </ul>
            </div>
          </div>
        </div>

        {/* Benefits */}
        <div className="max-w-6xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-4">
            Why parents like ChoreStar
          </h2>
          <p className="text-center text-gray-600 dark:text-gray-300 mb-12">
            Built by a parent.
          </p>
          <div className="grid md:grid-cols-3 gap-8">
            {[
              { title: 'Set up in minutes', desc: 'Add your kids, pick their chores, and you\'re done.' },
              { title: 'Kids actually use it', desc: 'Big buttons, confetti, a pet that grows. Kids check off their own chores.' },
              { title: 'Fair allowance', desc: 'Flat daily rate or per-chore rewards, you choose. Bigger chores can earn more. ChoreStar tallies it all automatically.' },
              { title: 'Works everywhere', desc: 'Any browser, plus the iPhone and iPad app. Everyone sees the same chart.' },
              { title: 'Built for real families', desc: 'Different chores and rewards for each kid.' },
              { title: 'Private', desc: 'No ads. We never share or sell your family\'s data.' },
            ].map(({ title, desc }) => (
              <div
                key={title}
                className="bg-white dark:bg-gray-800 rounded-xl p-8 shadow-lg border border-gray-100 dark:border-gray-700"
              >
                <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-3">{title}</h3>
                <p className="text-gray-600 dark:text-gray-300">{desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Comparison vs. typical App Store chore apps */}
        <div id="compare" className="max-w-4xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-3">
            How ChoreStar compares
          </h2>
          <p className="text-center text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Search &ldquo;chore app&rdquo; on the App Store and you&apos;ll find pages of them.
            Most are a phone-only checklist with a surprise paywall. ChoreStar was built
            differently.
          </p>
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-indigo-100 dark:border-indigo-900 overflow-x-auto">
            <table className="w-full min-w-[36rem] text-sm">
              <thead>
                <tr className="border-b border-gray-200 dark:border-gray-700">
                  <th className="text-left p-4 text-gray-500 dark:text-gray-400 font-semibold"><span className="sr-only">Feature</span></th>
                  <th className="text-left p-4 text-indigo-600 dark:text-indigo-400 font-bold">ChoreStar</th>
                  <th className="text-left p-4 text-gray-500 dark:text-gray-400 font-semibold">Typical chore app</th>
                </tr>
              </thead>
              <tbody className="text-gray-700 dark:text-gray-300">
                <tr className="border-b border-gray-100 dark:border-gray-700/60">
                  <td className="p-4 font-semibold text-gray-900 dark:text-white">Where it works</td>
                  <td className="p-4 bg-indigo-50/60 dark:bg-indigo-900/20"><span className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /><span>Web app plus iPhone &amp; iPad apps (Android in testing), one family account, synced instantly</span></span></td>
                  <td className="p-4">Phone-only. No web version for the family computer.</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-700/60">
                  <td className="p-4 font-semibold text-gray-900 dark:text-white">How kids log in</td>
                  <td className="p-4 bg-indigo-50/60 dark:bg-indigo-900/20"><span className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /><span>Family code + secret PIN. No email, no account, works on any device</span></span></td>
                  <td className="p-4">A profile inside the parent&apos;s app, on the parent&apos;s phone.</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-700/60">
                  <td className="p-4 font-semibold text-gray-900 dark:text-white">Routines</td>
                  <td className="p-4 bg-indigo-50/60 dark:bg-indigo-900/20"><span className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /><span>Step-by-step morning &amp; bedtime routines with timers and confetti</span></span></td>
                  <td className="p-4">A repeating to-do list, at best.</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-700/60">
                  <td className="p-4 font-semibold text-gray-900 dark:text-white">Allowance</td>
                  <td className="p-4 bg-indigo-50/60 dark:bg-indigo-900/20"><span className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /><span>Transparent earnings you pay out your way. No bank linking, no kid debit card</span></span></td>
                  <td className="p-4">Points with no money meaning, or a full fintech signup.</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-700/60">
                  <td className="p-4 font-semibold text-gray-900 dark:text-white">Privacy</td>
                  <td className="p-4 bg-indigo-50/60 dark:bg-indigo-900/20"><span className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /><span>No ads, no third-party trackers. Kids never enter personal info</span></span></td>
                  <td className="p-4">&ldquo;Free&rdquo; apps supported by ads and data.</td>
                </tr>
                <tr className="border-b border-gray-100 dark:border-gray-700/60">
                  <td className="p-4 font-semibold text-gray-900 dark:text-white">Hardware or bank card</td>
                  <td className="p-4 bg-indigo-50/60 dark:bg-indigo-900/20"><span className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /><span>Neither. Runs on the phones, tablets and computers you already have</span></span></td>
                  <td className="p-4">Smart displays mean buying a screen; debit-card apps need a bank card and a monthly fee.</td>
                </tr>
                <tr>
                  <td className="p-4 font-semibold text-gray-900 dark:text-white">Pricing</td>
                  <td className="p-4 bg-indigo-50/60 dark:bg-indigo-900/20"><span className="flex items-start gap-2"><Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" /><span>A free plan that stays free: 3 kids, 20 chores, routines &amp; badges included</span></span></td>
                  <td className="p-4">Free to download, paywall by day two.</td>
                </tr>
              </tbody>
            </table>
          </div>
          <div className="text-center mt-6">
            <Link
              href="/compare"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl font-semibold border-2 border-indigo-500 dark:border-indigo-400 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors"
            >
              See the full comparison
            </Link>
          </div>
        </div>

        {/* Seasonal guides: swap these when the season changes */}
        <div className="max-w-6xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-4">
            Winter break guides
          </h2>
          <p className="text-center text-gray-600 dark:text-gray-300 mb-10">
            Free reads from the ChoreStar blog, no signup required
          </p>
          <div className="grid md:grid-cols-2 gap-6">
            <Link
              href="/blog/winter-break-chores-for-kids"
              className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-indigo-100 dark:border-indigo-900 hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors group"
            >
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                Winter break chores for kids
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                Chores by age, holiday jobs kids can own, and what to do on travel days.
              </p>
              <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Read guide</span>
            </Link>
            <Link
              href="/printable-chore-chart"
              className="bg-white dark:bg-gray-800 rounded-xl p-6 shadow-lg border border-indigo-100 dark:border-indigo-900 hover:border-indigo-300 dark:hover:border-indigo-600 transition-colors group"
            >
              <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors">
                Free printable chore chart
              </h3>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-3">
                Pick an age, edit the chores, print a weekly chart. No account needed.
              </p>
              <span className="text-sm font-semibold text-indigo-600 dark:text-indigo-400">Make a chart</span>
            </Link>
          </div>
        </div>

        {/* Reviews: real App Store reviews only (lib/constants/reviews.ts) */}
        <div className="max-w-6xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-4">
            What parents say
          </h2>
          <p className="text-center text-gray-600 dark:text-gray-300 mb-10">
            From App Store reviews
          </p>
          <AppStoreReviews />
        </div>

        {/* Pricing (chorestar.app/pricing redirects here) */}
        <div id="pricing" className="max-w-6xl mx-auto mb-16 scroll-mt-24">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-4">
            Plans
          </h2>
          <p className="text-center text-gray-600 dark:text-gray-300 mb-12">
            Start free. Upgrade when you want more.
          </p>

          <div className="grid md:grid-cols-2 gap-8">
            {/* Free Plan */}
            <div className="bg-white dark:bg-gray-800 rounded-2xl p-8 shadow-lg border-2 border-gray-200 dark:border-gray-700">
              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Free</h3>
                <div className="text-4xl font-black text-gray-900 dark:text-white mb-2">$0</div>
                <p className="text-sm text-gray-500 dark:text-gray-400">Forever free</p>
              </div>

              <ul className="space-y-3 mb-8">
                {[
                  'Up to 3 children',
                  'Up to 20 total chores',
                  'Kid login with PIN',
                  'Step-by-step routines with timers',
                  'Routine steps read aloud',
                  'Earnings, a savings goal & 3 store rewards',
                  'Achievement badges',
                  'A starter Star Pet that grows to the kid stage',
                  'Seasonal themes',
                ].map((item, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <Check className="mt-0.5 h-5 w-5 flex-shrink-0 text-green-600 dark:text-green-400" aria-hidden="true" />
                    <span className="text-gray-700 dark:text-gray-300">{item}</span>
                  </li>
                ))}
              </ul>

              <Link
                href="/signup"
                className="accent-fill accent-fill-hover block w-full px-6 py-3 rounded-xl font-semibold text-center transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300 dark:focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
              >
                Start Free
              </Link>
            </div>

            {/* Premium Plan */}
            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 rounded-2xl p-8 shadow-2xl border-2 border-indigo-400 relative">

              <div className="text-center mb-6">
                <h3 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Premium</h3>
                <div className="text-4xl font-black mb-2" style={GRADIENT_TEXT}>$4.99</div>
                <p className="text-sm text-gray-600 dark:text-gray-400">per month</p>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">or $49.99/year (save 17%)</p>
                <p className="text-sm font-bold text-green-700 dark:text-green-400 mt-2">Monthly and yearly both start with 7 days free</p>
              </div>

              <p className="mb-5 flex items-center gap-2 font-semibold text-gray-900 dark:text-white">
                <Check className="h-5 w-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                Everything in Free, with unlimited kids &amp; chores
              </p>
              <div className="space-y-5 mb-8">
                {PREMIUM_GROUPS.map(({ title, items }) => (
                  <div key={title}>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 mb-2">{title}</h4>
                    <ul className="space-y-1.5">
                      {items.map((item) => (
                        <li key={item} className="flex items-start gap-2.5 text-sm text-gray-700 dark:text-gray-300">
                          <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              <Link
                href="/signup"
                className="accent-fill accent-fill-hover block w-full px-6 py-3 rounded-xl font-bold text-center transition-all shadow-lg hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-300 dark:focus-visible:ring-indigo-500 focus-visible:ring-offset-2 dark:focus-visible:ring-offset-gray-900"
              >
                Start free
              </Link>
              <p className="text-center text-xs text-gray-600 dark:text-gray-400 mt-3">
                Upgrade to Premium anytime from your dashboard
              </p>
            </div>
          </div>

        </div>

        {/* FAQ */}
        <div className="max-w-3xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-4">
            Questions
          </h2>
          <div className="mb-8" />
          <div className="space-y-3">
            {FAQS.map(({ q, a }) => (
              <details
                key={q}
                className="group bg-white dark:bg-gray-800 rounded-xl border border-indigo-100 dark:border-indigo-900 shadow-sm overflow-hidden"
              >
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
          <p className="text-center mt-6 text-sm text-gray-500 dark:text-gray-400">
            More questions?{' '}
            <Link href="/how-to" className="underline hover:text-indigo-600 transition-colors">
              Check out our How-to guides
            </Link>
          </p>
        </div>

        {/* iOS App — live on the App Store */}
        <div id="ios-app" className="max-w-3xl mx-auto mb-16">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-indigo-100 dark:border-indigo-900 overflow-hidden">
            <div className="p-8 text-center">
              <div className="mb-4 flex justify-center"><ChoreStarLogo size={56} /></div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">
                ChoreStar on your phone
              </h2>
              <p className="text-gray-600 dark:text-gray-300 mb-6 max-w-lg mx-auto">
                Widgets, routine timers in the Dynamic Island and kid mode with a PIN. Same family
                account as the website.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <AppStoreBadge campaign="home" />
                <AndroidBetaBadge />
              </div>
              <p className="mt-5 text-sm text-gray-500 dark:text-gray-400">
                Already using the app? A quick rating helps other families find it.{' '}
                <a
                  href={APP_STORE_REVIEW_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  Rate ChoreStar on the App Store ★
                </a>
              </p>
            </div>
          </div>
        </div>

        {/* Guides: links the evergreen articles from the homepage, the
            page Google crawls most, so new and older posts get found. */}
        <div id="guides" className="max-w-5xl mx-auto mb-16">
          <h2 className="text-3xl font-bold text-center text-gray-900 dark:text-white mb-3">
            Guides for parents
          </h2>
          <p className="text-center text-gray-600 dark:text-gray-300 mb-8 max-w-2xl mx-auto">
            Practical help for chores, routines and allowance, from a parent who builds ChoreStar.
          </p>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {HOME_GUIDES.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group block rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 transition-colors hover:border-indigo-300 dark:hover:border-indigo-600"
              >
                <div className="font-semibold leading-snug text-gray-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                  {post.title}
                </div>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{post.description}</p>
              </Link>
            ))}
          </div>
          <p className="text-center mt-6 text-sm text-gray-600 dark:text-gray-400">
            <Link href="/blog" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
              All articles
            </Link>
            <span className="mx-2" aria-hidden="true">·</span>
            <Link href="/blog/best-free-chore-apps-for-kids" className="font-semibold text-indigo-600 dark:text-indigo-400 hover:underline">
              The best free chore apps for kids
            </Link>
          </p>
        </div>

        {/* Final CTA */}
        <div
          className="max-w-4xl mx-auto rounded-2xl shadow-2xl p-12 text-center text-white mb-16"
          style={ACCENT_SURFACE_STYLE}
        >
          <h2 className="text-3xl font-bold mb-4">
            Start your family on ChoreStar
          </h2>
          <p className="text-xl mb-8">
            Join {FAMILIES_LABEL} already using ChoreStar
          </p>
          <Link
            href="/signup"
            className="inline-block px-12 py-5 bg-white dark:bg-gray-800 rounded-xl font-bold text-xl hover:scale-105 transition-all shadow-lg hover:shadow-xl text-indigo-600 dark:text-indigo-400"
          >
            Start free
          </Link>
        </div>

        <SiteFooter />

      </div>
      </main>
    </div>
  )
}
