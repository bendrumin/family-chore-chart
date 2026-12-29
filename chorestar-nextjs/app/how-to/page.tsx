import Link from 'next/link'
import { PublicPageShell } from '@/components/layout/public-page-shell'
import { SiteNav } from '@/components/layout/site-nav'
import { SiteFooter } from '@/components/layout/site-footer'
import { HelpHeader } from '@/components/help/help-header'
import {
  MonitorSmartphone, Bookmark, LogOut, UserPlus, Shuffle, Palette, Sun, ListChecks, PenLine,
  PlusCircle, Key, Link2, Smartphone, Play, CheckCircle2,
  PartyPopper, Settings, Copy, Edit3,
  Wallet, Banknote, HandCoins, Target, Gift, Camera, CalendarDays,
  Volume2, Timer, Wand2, Radio,
} from 'lucide-react'
import type { ReactNode } from 'react'

interface TutorialStep {
  text: string
  icon: ReactNode
}

interface Tutorial {
  title: string
  slug: string
  intro: string
  steps: TutorialStep[]
  tip: string
}

const tutorials: Tutorial[] = [
  {
    title: 'Set up a shared screen',
    slug: 'shared-screen',
    intro: 'Use a web browser on a family tablet, computer or compatible smart display. Kid login is free and each child gets their own view.',
    steps: [
      { text: 'On your own device, sign in as a parent. Open Settings → Family, set a PIN for each child in the editor and find the Kid Login Link.', icon: <Settings /> },
      { text: 'On the shared screen, sign out of any parent account. Open the web browser. On a Samsung Family Hub fridge, look for the Internet app.', icon: <MonitorSmartphone /> },
      { text: 'Go to chorestar.app/kid-login and enter the family code from the end of your Kid Login Link. If you open the full link, you can skip the code.', icon: <Link2 /> },
      { text: 'Bookmark the PIN page. Each child enters their PIN and taps Go if prompted. They can check off chores and start routines here.', icon: <Bookmark /> },
      { text: 'Tap Logout when finished so the next child can enter their own PIN. Use your phone to approve chores and manage rewards.', icon: <LogOut /> },
    ],
    tip: 'Some TV and fridge browsers cannot load the page or use the PIN pad. Try a tablet or computer, or connect a computer to a larger screen. Keep the parent dashboard on a device you supervise.',
  },
  {
    title: 'Adding your first child',
    slug: 'add-child',
    intro:
      'Adding a child to ChoreStar takes less than two minutes, and the fun part is picking their avatar.',
    steps: [
      { text: 'From your dashboard, tap Add Child.', icon: <UserPlus className="w-4 h-4" /> },
      { text: "Enter your child's name and age.", icon: <PenLine className="w-4 h-4" /> },
      { text: 'Hit Randomize to generate a random robot avatar. Keep hitting it until something clicks!', icon: <Shuffle className="w-4 h-4" /> },
      { text: 'Tap Add Child to save.', icon: <PlusCircle className="w-4 h-4" /> },
      { text: "Find your child's card and tap Edit to choose a background color or a specific robot style.", icon: <Palette className="w-4 h-4" /> },
    ],
    tip: 'Every child gets their own avatar, their own PIN, and their own little corner of the app.',
  },
  {
    title: 'Creating a morning routine',
    slug: 'create-routine',
    intro:
      "If mornings in your house feel like herding cats, ChoreStar's routines are about to become your new best friend.",
    steps: [
      { text: 'From your dashboard, tap the Routines tab, then Add Routine.', icon: <PlusCircle className="w-4 h-4" /> },
      { text: 'Select the Morning Routine template.', icon: <Sun className="w-4 h-4" /> },
      { text: 'Review the pre-loaded steps: Wake up, Brush teeth, Get dressed, Make bed, Eat breakfast, Pack backpack.', icon: <ListChecks className="w-4 h-4" /> },
      { text: "Add, remove, or rename steps to match your family's actual morning.", icon: <PenLine className="w-4 h-4" /> },
      { text: "Tap Create Routine. It's now ready to assign to your kids.", icon: <CheckCircle2 className="w-4 h-4" /> },
    ],
    tip: 'Bedtime works exactly the same way. Choose the Bedtime Routine template instead.',
  },
  {
    title: 'Kid login setup',
    slug: 'kid-login',
    intro:
      "ChoreStar's Kid Zone lets kids access their routines independently, no email or password needed.",
    steps: [
      { text: 'Tap the Settings gear icon, then go to the Family tab.', icon: <Settings className="w-4 h-4" /> },
      { text: 'Copy your Kid Login Link. This is the unique URL for your family.', icon: <Copy className="w-4 h-4" /> },
      { text: 'Open the editor and set a 4–6 digit PIN for each child.', icon: <Key className="w-4 h-4" /> },
      { text: 'Share the link with your kid: bookmark it on the family tablet, text it to their phone, or make it a home screen shortcut.', icon: <Smartphone className="w-4 h-4" /> },
      { text: 'When they visit the link and enter their PIN, they land directly in their ChoreStar.', icon: <CheckCircle2 className="w-4 h-4" /> },
    ],
    tip: "Each child sees their own chores, routines and rewards. Use Logout to switch children.",
  },
  {
    title: "Running a routine (the kid's view)",
    slug: 'run-routine',
    intro:
      "Curious what the experience looks like on your child's end? Here's the full flow from their perspective.",
    steps: [
      { text: 'Kid visits the Kid Login Link and enters their PIN.', icon: <Key className="w-4 h-4" /> },
      { text: 'They see their routine cards with a big, friendly Start button.', icon: <Play className="w-4 h-4" /> },
      { text: 'Tapping Start begins the routine, one step shown at a time.', icon: <ListChecks className="w-4 h-4" /> },
      { text: 'Each step shows clearly on screen; when done, they tap to move to the next.', icon: <CheckCircle2 className="w-4 h-4" /> },
      { text: 'After the last step, confetti! A celebration screen rewards the effort.', icon: <PartyPopper className="w-4 h-4" /> },
    ],
    tip: 'That little burst of positive reinforcement goes a long way toward building habits that actually stick.',
  },
  {
    title: 'Picture routines for pre-readers and ADHD-friendly routines',
    slug: 'picture-routines',
    intro:
      "Kids who can't read yet, or who lose the thread halfway through, do better with one clear picture, a voice, and a calm clock. Here is how to set a routine up that way.",
    steps: [
      { text: 'Open a routine in the builder and tap the camera on any step to use a photo instead of the icon, like their own toothbrush or the shoes by the door. (Premium)', icon: <Camera className="w-4 h-4" /> },
      { text: 'Under Kid-Friendly Helpers, turn on Read each step aloud. Every step is spoken as it appears, and kids can tap the big speaker to hear it again. (Free)', icon: <Volume2 className="w-4 h-4" /> },
      { text: 'Set a Finish-by timer, say 20 minutes. Kids see a calm bar shrink; there is no red and no fail state, and finishing early gets a cheer. (Premium)', icon: <Timer className="w-4 h-4" /> },
      { text: 'Starting from scratch? Tap Build with AI and describe it: "school mornings, 7 year old, needs reminders to brush teeth". Edit the draft, then save. (Premium)', icon: <Wand2 className="w-4 h-4" /> },
      { text: 'While they run it, your dashboard shows Happening now: which step they are on, so you can check in without hovering. (Premium)', icon: <Radio className="w-4 h-4" /> },
    ],
    tip: 'Keep steps to one action each ("Shoes on", not "Shoes and coat") and about six steps for little ones. Short wins build momentum.',
  },
  {
    title: 'Family settings and the share link',
    slug: 'family-settings',
    intro:
      'Find the family link or reset a forgotten PIN.',
    steps: [
      { text: 'Tap the Settings gear icon from anywhere in the app.', icon: <Settings className="w-4 h-4" /> },
      { text: 'Select the Family tab to find your Kid Login Link.', icon: <Link2 className="w-4 h-4" /> },
      { text: 'Tap Copy to grab the link anytime you need to re-share it.', icon: <Copy className="w-4 h-4" /> },
      { text: "Tap Open Editor to manage children's profiles and set or update their PINs.", icon: <Edit3 className="w-4 h-4" /> },
      { text: 'Update a PIN anytime if your child forgets it.', icon: <Key className="w-4 h-4" /> },
    ],
    tip: "Every child gets their own unique PIN. This is how ChoreStar tells kids apart at login.",
  },
  {
    title: 'Seeing and paying out allowance',
    slug: 'allowance-payout',
    intro:
      "ChoreStar keeps a running balance for every child: everything they have ever earned, minus everything you have already handed over. Here is where to find it and how to settle up.",
    steps: [
      { text: "Open your dashboard and scroll to a child's weekly stats.", icon: <Wallet className="w-4 h-4" /> },
      { text: 'The balance tile shows what they have earned, what you have paid, and what is still owed.', icon: <Banknote className="w-4 h-4" /> },
      { text: 'That number never resets with the week. Unpaid allowance stays visible until you pay it.', icon: <CheckCircle2 className="w-4 h-4" /> },
      { text: 'When you hand over real money, tap Pay out to clear the balance.', icon: <HandCoins className="w-4 h-4" /> },
      { text: 'If they are saving for a goal, Pay out the goal sends the money there instead.', icon: <Target className="w-4 h-4" /> },
    ],
    tip: 'On iOS the same balance shows on each child\'s card in the Family tab, under their chip on Home, and on their detail page next to the Pay out button.',
  },
  {
    title: "Kids' goals and the reward store",
    slug: 'goals-store',
    intro:
      'Kids can save toward a goal or spend their earnings on rewards you choose.',
    steps: [
      { text: 'Open Settings, then the Rewards tab, to stock your Reward Store.', icon: <Settings className="w-4 h-4" /> },
      { text: 'Add items like 30 minutes of screen time or picking the family movie, and set your own prices.', icon: <Gift className="w-4 h-4" /> },
      { text: 'In kid mode, your child picks a goal and watches the bar fill as unspent allowance grows.', icon: <Target className="w-4 h-4" /> },
      { text: 'When a kid taps Get it! on a store item, the request lands in Needs your OK on your dashboard.', icon: <ListChecks className="w-4 h-4" /> },
      { text: 'Approve it and the price comes off their balance automatically.', icon: <CheckCircle2 className="w-4 h-4" /> },
    ],
    tip: 'Starter store items are one tap to add, and every title and price stays editable. The free plan includes one goal per child and a small store.',
  },
  {
    title: 'Approve chores first',
    slug: 'approval-mode',
    intro:
      'Want a look before a tick counts? Approval mode holds kid check-offs for your OK. It is optional and off by default.',
    steps: [
      { text: 'Open Settings, then the Rewards tab, and turn on Approve Chores First.', icon: <Settings className="w-4 h-4" /> },
      { text: 'Kid check-offs now land as pending and wait for your OK.', icon: <ListChecks className="w-4 h-4" /> },
      { text: 'Pending ticks appear in Needs your OK at the top of your dashboard.', icon: <PlusCircle className="w-4 h-4" /> },
      { text: 'Approve to count it toward money, streaks, and badges, or send it back to try again.', icon: <CheckCircle2 className="w-4 h-4" /> },
      { text: 'Want proof? Mark any chore as Ask for a photo, and the picture arrives with the tick.', icon: <Camera className="w-4 h-4" /> },
    ],
    tip: 'Photo chores always go through review, even when the approval toggle is off, because a photo is meant to be looked at.',
  },
  {
    title: 'Chores on their own days',
    slug: 'chore-days',
    intro:
      'Trash goes out on Tuesday, piano is Monday and Wednesday. Every chore can live on its own schedule.',
    steps: [
      { text: 'Add a chore, or edit one, and find the Days section.', icon: <PenLine className="w-4 h-4" /> },
      { text: 'Pick the days it is due. Leave all seven selected for everyday chores.', icon: <CalendarDays className="w-4 h-4" /> },
      { text: "Kids only see what is due today, so today's list stays honest.", icon: <ListChecks className="w-4 h-4" /> },
      { text: 'The week grid and widgets follow the schedule too.', icon: <CheckCircle2 className="w-4 h-4" /> },
      { text: 'A day with nothing due never breaks a streak or a perfect week.', icon: <PartyPopper className="w-4 h-4" /> },
    ],
    tip: 'Existing chores keep working exactly as before: a chore with no schedule is simply due every day.',
  },
  {
    title: 'Vacation mode',
    slug: 'vacation-mode',
    intro:
      'Going away? Vacation mode pauses the whole chart for a date range: nothing is due, streaks and perfect weeks stay safe, and there is no wall of red to come home to.',
    steps: [
      { text: 'Open Settings and go to the Family tab.', icon: <Settings className="w-4 h-4" /> },
      { text: 'Turn on Vacation mode and pick your dates, or tap a preset like Rest of this week.', icon: <CalendarDays className="w-4 h-4" /> },
      { text: 'That is it. While you are away the dashboard says so, kids see that their streak is safe, and the reward store stays open.', icon: <CheckCircle2 className="w-4 h-4" /> },
      { text: 'Home early? Tap End vacation early on the dashboard and chores pick up the next day.', icon: <Play className="w-4 h-4" /> },
    ],
    tip: 'It ends on its own after the last date, so nobody has to remember to turn it off.',
  },
]

const howToJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'ItemList',
  name: 'ChoreStar How-To Guides',
  url: 'https://chorestar.app/how-to',
  numberOfItems: tutorials.length,
  itemListElement: tutorials.map((tutorial, index) => ({
    '@type': 'HowTo',
    position: index + 1,
    name: tutorial.title,
    description: tutorial.intro,
    url: `https://chorestar.app/how-to#${tutorial.slug}`,
    step: tutorial.steps.map(({ text }, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
  })),
}

function GuideLinks() {
  return (
    <nav aria-label="Jump to a guide" className="grid sm:grid-cols-2 lg:grid-cols-1">
      {tutorials.map(t => (
        <a key={t.slug} href={`#${t.slug}`} className="rounded-xl px-2 py-2.5 text-sm font-semibold text-indigo-700 hover:bg-indigo-50 dark:text-indigo-200 dark:hover:bg-gray-700">{t.title}</a>
      ))}
    </nav>
  )
}

export default function HowToPage() {
  return (
    <PublicPageShell>
      <SiteNav />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(howToJsonLd) }} />
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-8">
        <HelpHeader title="How-to guides" description="Start with the screen your family already uses. Then add chores, build routines and choose rewards together." />
        <div className="grid items-start gap-6 lg:grid-cols-[17rem_minmax(0,1fr)]">
          <details className="rounded-2xl bg-white p-4 shadow-sm lg:hidden dark:bg-gray-800">
            <summary className="cursor-pointer font-bold text-gray-900 dark:text-white">Jump to a guide</summary>
            <GuideLinks />
          </details>
          <aside className="sticky top-24 hidden max-h-[calc(100vh-7rem)] overflow-y-auto rounded-3xl border border-indigo-100 bg-white p-4 shadow-sm lg:block dark:border-gray-700 dark:bg-gray-800">
            <p className="mb-2 px-2 text-sm font-bold text-gray-500 dark:text-gray-300">Jump to a guide</p>
            <GuideLinks />
          </aside>
          <div className="min-w-0 space-y-6">
            {tutorials.map(tutorial => (
              <section key={tutorial.slug} id={tutorial.slug} className="scroll-mt-32 md:scroll-mt-24 rounded-3xl border border-indigo-100 bg-white p-5 text-gray-900 shadow-sm target:ring-2 target:ring-indigo-400 sm:p-8 dark:border-gray-700 dark:bg-gray-800 dark:text-white">
                <h2 className="mb-2 text-2xl font-extrabold tracking-tight">{tutorial.title}</h2>
                <p className="leading-relaxed text-gray-600 dark:text-gray-300">{tutorial.intro}</p>
                <ol className="my-5 space-y-4">
                  {tutorial.steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-3 leading-relaxed">
                      <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-200 [&>svg]:size-5">{step.icon}</span>
                      <div className="min-w-0 pt-1 [overflow-wrap:anywhere]">
                        <span className="me-2 font-extrabold">{i + 1}.</span>{step.text}
                      </div>
                    </li>
                  ))}
                </ol>
                <p className="rounded-2xl bg-emerald-50 p-4 text-sm leading-relaxed text-emerald-950 dark:bg-emerald-950 dark:text-emerald-100">{tutorial.tip}</p>
                {tutorial.slug === 'shared-screen' && (
                  <div className="mt-5 flex flex-wrap items-center gap-5">
                    <Link href="/kid-login" className="accent-fill accent-fill-hover rounded-xl px-5 py-3 font-bold">Open kid login</Link>
                    <Link href="/faq#shared-screens" className="font-semibold underline">Shared screen FAQ</Link>
                  </div>
                )}
              </section>
            ))}
          </div>
        </div>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-gray-900 dark:text-white">
          <Link href="/signup" className="accent-fill accent-fill-hover rounded-xl px-6 py-3 font-bold">Start free</Link>
          <Link href="/login" className="font-bold underline">Sign in</Link>
          <Link href="/support" className="font-bold underline">Contact support</Link>
        </div>
      </main>
      <SiteFooter />
    </PublicPageShell>
  )
}
