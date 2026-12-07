import Link from 'next/link'
import { PublicPageShell } from '@/components/layout/public-page-shell'
import { SiteNav } from '@/components/layout/site-nav'
import { SiteFooter } from '@/components/layout/site-footer'
import { BlogPostExtras } from '@/components/blog/blog-post-extras'
import type { Metadata } from 'next'
import { X_HANDLE } from '@/lib/constants/social'

const URL = 'https://chorestar.app/blog/winter-break-chores-for-kids'
const PUBLISHED = '2026-11-26'

export const metadata: Metadata = {
  title: 'Winter Break Chores for Kids: A Daily Plan',
  description:
    'Two weeks home, guests coming, nobody on a schedule. Winter break chores for kids by age, holiday jobs they can own, and how to handle travel days.',
  keywords: [
    'winter break chores for kids',
    'holiday chores for kids',
    'winter break schedule for kids',
    'christmas break chores',
    'chores for kids during holidays',
    'winter chores for kids by age',
    'winter break routine for kids',
    'kids chores before guests arrive',
  ],
  openGraph: {
    type: 'article',
    publishedTime: PUBLISHED,
    images: ['/og-image.png'],
    title: 'Winter Break Chores for Kids: A Daily Plan',
    description: 'Chores by age, holiday jobs kids can own, and what to do on travel days.',
    url: URL,
  },
  twitter: {
    site: X_HANDLE,
    creator: X_HANDLE,
    card: 'summary_large_image',
    title: 'Winter Break Chores for Kids',
    description: 'Chores by age, holiday jobs kids can own, and what to do on travel days.',
  },
  alternates: { canonical: URL },
}

const articleJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'BlogPosting',
  headline: 'Winter Break Chores for Kids: A Simple Daily Plan for the Holidays',
  image: 'https://chorestar.app/og-image.png',
  description:
    'Winter break chores for kids by age, holiday jobs they can own, a loose daily rhythm, and how to handle travel days without losing the habit.',
  url: URL,
  datePublished: PUBLISHED,
  dateModified: PUBLISHED,
  author: { '@type': 'Organization', name: 'ChoreStar', url: 'https://chorestar.app' },
  publisher: { '@type': 'Organization', name: 'ChoreStar', url: 'https://chorestar.app' },
  mainEntityOfPage: { '@type': 'WebPage', '@id': URL },
}

const faqs = [
  {
    q: 'How many chores should kids do over winter break?',
    a: 'Two or three short daily chores is plenty, plus one bigger job a week if you want. Break is still supposed to feel like a break. A short list they actually finish does more than a long one everyone ignores by December 27.',
  },
  {
    q: 'Should kids get paid for holiday chores?',
    a: 'Many families keep everyday chores unpaid and pay only for the extra holiday work, like shoveling, wrapping or helping clean up after a big dinner. It is a good time to earn money too, with gift shopping coming up.',
  },
  {
    q: 'How do you keep a routine going while traveling for the holidays?',
    a: 'Mostly, you don\'t. Skip the chore chart on travel days and keep only the basics: get dressed, brush teeth, help carry bags. Pick it back up the day after you get home. In ChoreStar, Vacation Mode marks those days as off so nobody loses a streak.',
  },
  {
    q: 'When should we get back on a school schedule?',
    a: 'Two or three days before school starts. Move bedtime back a little each night and bring back the full morning routine, so the first school morning is not the first early morning.',
  },
]

const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
}

const byAge = [
  {
    ages: 'Ages 3 to 5',
    items: ['Put their shoes and coat away', 'Carry napkins to the table', 'Feed the pet with help', 'Pick up toys before dinner'],
  },
  {
    ages: 'Ages 6 to 8',
    items: ['Make their bed', 'Set and clear the table', 'Unload the silverware', 'Sort wrapping paper and boxes for recycling'],
  },
  {
    ages: 'Ages 9 to 12',
    items: ['Load the dishwasher', 'Vacuum one room', 'Take out trash and recycling', 'Help shovel the walk'],
  },
  {
    ages: 'Ages 13 and up',
    items: ['Make one simple meal', 'Do their own laundry start to finish', 'Clean a bathroom before guests come', 'Watch younger siblings for an hour'],
  },
]

const holidayJobs = [
  'Get the guest room or couch ready: clean sheets, a towel, clear a spot for their bag',
  'Set the table for the big dinner, place cards included if they want to make them',
  'Wrap gifts for cousins or grandparents',
  'Break down boxes after gifts are opened',
  'Bake with you, then do the cleanup (the cleanup is the chore)',
  'Write thank-you notes or draw pictures for anyone who sent a gift',
  'Shovel or salt the steps, if you get snow',
]

const linkClass = 'text-indigo-600 dark:text-indigo-400 themed-text hover:underline'

export default function WinterBreakChoresPage() {
  return (
    <PublicPageShell>
      <SiteNav />

      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }} />

      <main id="main-content" className="container mx-auto px-4 py-12 max-w-3xl">
        <Link href="/blog" className="text-sm text-indigo-600 dark:text-indigo-400 themed-text hover:underline mb-6 inline-block">
          ← Back to Blog
        </Link>

        <article>
          <header className="mb-10">
            <div className="flex items-center gap-3 mb-4 flex-wrap">
              <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400 themed-text">
                Chores
              </span>
              <span className="text-xs text-gray-500 dark:text-gray-400">November 26, 2026</span>
              <span className="text-xs text-gray-500 dark:text-gray-400">6 min read</span>
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-gray-900 dark:text-white mb-4">
              Winter break chores for kids: A simple daily plan for the holidays
            </h1>
            <p className="text-lg text-gray-600 dark:text-gray-300">
              Winter break is two weeks of everyone home, relatives in and out, and a kitchen that never quite gets
              clean. Kids can help with a lot of that. They just need a short list and someone to keep it short.
            </p>
          </header>

          <div className="prose prose-gray dark:prose-invert max-w-none space-y-6">
            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Keep the mornings, loosen the rest</h2>
            <p className="text-gray-700 dark:text-gray-300">
              You don&apos;t need a schedule for break. You need the first hour of the day to look roughly the same.
              Let kids sleep in a bit, but keep wake-up within an hour or so of a school day, and keep a short morning
              list before screens: get dressed, brush teeth, make the bed, eat breakfast.
            </p>
            <p className="text-gray-700 dark:text-gray-300">
              That one habit does most of the work. Days where kids go straight from bed to a tablet are the ones that
              end in a meltdown at 4pm. If you want a template, our{' '}
              <Link href="/blog/morning-routine-for-kids" className={linkClass}>
                morning routine guide
              </Link>{' '}
              walks through setting one up that kids run on their own.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Pick two or three daily chores</h2>
            <p className="text-gray-700 dark:text-gray-300">
              The mistake most of us make over break is writing a big list on day one because everyone is finally
              home. It lasts about three days. Pick two or three small things each kid does every day, and let the
              holiday jobs below be the extras.
            </p>
            <p className="text-gray-700 dark:text-gray-300">Some ideas by age:</p>

            <div className="grid sm:grid-cols-2 gap-4 my-8">
              {byAge.map(({ ages, items }) => (
                <div key={ages} className="bg-white dark:bg-gray-800 rounded-2xl border border-gray-200 dark:border-gray-700 p-5">
                  <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-3">{ages}</h3>
                  <ul className="space-y-2">
                    {items.map((item) => (
                      <li key={item} className="text-sm text-gray-700 dark:text-gray-300 flex items-start gap-2">
                        <span className="text-indigo-600 dark:text-indigo-400 themed-text mt-0.5" aria-hidden="true">→</span>
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <p className="text-gray-700 dark:text-gray-300">
              For a longer list, see{' '}
              <Link href="/blog/age-appropriate-chores-by-age" className={linkClass}>
                age-appropriate chores by age
              </Link>
              . If you have more than one kid and you&apos;re already bracing for &ldquo;why do I have to,&rdquo; read{' '}
              <Link href="/blog/split-chores-fairly-between-siblings" className={linkClass}>
                how to split chores fairly between siblings
              </Link>
              .
            </p>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Holiday jobs kids can own</h2>
            <p className="text-gray-700 dark:text-gray-300">
              These are the ones that actually help over break, and kids tend to like them more than the usual chores
              because they&apos;re part of something. Give each kid one or two to be in charge of:
            </p>
            <ul className="space-y-2 text-gray-700 dark:text-gray-300 list-disc list-inside">
              {holidayJobs.map((job) => (
                <li key={job}>{job}</li>
              ))}
            </ul>
            <p className="text-gray-700 dark:text-gray-300">
              &ldquo;In charge of&rdquo; matters. A kid who owns the table setting for Christmas dinner will do it more
              carefully than one who was asked to help.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Travel days: skip the chart</h2>
            <p className="text-gray-700 dark:text-gray-300">
              If you&apos;re driving to grandma&apos;s or spending three days in airports, don&apos;t try to keep the
              chore chart going. Keep the basics (dressed, teeth, carry your own bag) and pick everything else back up
              the day after you get home.
            </p>
            <p className="text-gray-700 dark:text-gray-300">
              The one thing to watch is how it feels when you get back. A chart full of missed days is discouraging,
              and that&apos;s usually when kids decide the whole thing is over. Cross off the travel days so the chart
              starts fresh.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Screens and &ldquo;I&apos;m bored&rdquo;</h2>
            <p className="text-gray-700 dark:text-gray-300">
              Break has a lot of empty time, and screens fill it fast. One rule that works for a lot of families:
              chores and the morning list first, then screens. It&apos;s easy to remember and it settles most
              arguments before they start.
            </p>
            <p className="text-gray-700 dark:text-gray-300">
              Boredom is fine, by the way. A bored kid on December 28 usually ends up building something out of the
              gift boxes.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Getting back to school</h2>
            <p className="text-gray-700 dark:text-gray-300">
              Two or three days before school starts, move bedtime back a little each night and bring back the full
              morning routine. The first school morning shouldn&apos;t also be the first early morning in two weeks.
            </p>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Print a chart, or use the app</h2>
            <p className="text-gray-700 dark:text-gray-300">
              If paper works for your family, our{' '}
              <Link href="/printable-chore-chart" className={linkClass}>
                free printable chore chart
              </Link>{' '}
              takes about a minute: pick an age, edit the chores, print. No account needed.
            </p>
            <p className="text-gray-700 dark:text-gray-300">
              If you&apos;d rather not be the one checking the chart, ChoreStar puts it on your kids&apos; phone or
              tablet. They log in with a family code and a 4-digit PIN (no email for them), check off their own
              chores and routines, and their Star Pet grows as they go. For travel, Vacation Mode in Settings lets you
              pick the days you&apos;re away: nothing is due, and nobody loses a streak. It&apos;s free for up to 3
              kids and 20 chores, on the web and the iPhone app.
            </p>

            <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-xl p-6 border border-indigo-100 dark:border-indigo-800 themed-surface my-8">
              <p className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 themed-text mb-2">Before break starts</p>
              <p className="text-gray-700 dark:text-gray-300 text-sm mb-4">
                Set up a morning routine and two or three chores per kid in a few minutes, and mark your travel days
                ahead of time.
              </p>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/signup"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold accent-fill accent-fill-hover transition-colors"
                  style={{ color: 'var(--primary-foreground)' }}
                >
                  Start free
                </Link>
                <Link
                  href="/printable-chore-chart"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-indigo-600 dark:text-indigo-400 themed-text border border-indigo-200 dark:border-indigo-700 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors themed-border themed-surface-hover"
                >
                  Printable chart
                </Link>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Common questions</h2>
            <div className="space-y-4">
              {faqs.map((f) => (
                <div key={f.q}>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-1">{f.q}</h3>
                  <p className="text-gray-700 dark:text-gray-300">{f.a}</p>
                </div>
              ))}
            </div>
          </div>
        </article>
        <BlogPostExtras slug="winter-break-chores-for-kids" />
      </main>

      <SiteFooter />
    </PublicPageShell>
  )
}
