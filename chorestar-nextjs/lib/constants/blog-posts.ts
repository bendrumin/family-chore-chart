export interface BlogPost {
  slug: string
  title: string
  description: string
  date: string
  isoDate: string
  /** Set when a post is meaningfully revised; the sitemap's lastmod uses it. */
  updatedIsoDate?: string
  readTime: string
  emoji: string
  category: string
}

/** Newest first — also drives sitemap lastmod order */
export const BLOG_POSTS: BlogPost[] = [
  {
    slug: 'winter-break-chores-for-kids',
    title: 'Winter Break Chores for Kids: A Simple Daily Plan for the Holidays',
    description:
      'Two weeks home, guests coming, nobody on a schedule. Winter break chores for kids by age, holiday jobs they can own, and what to do on travel days.',
    date: 'November 26, 2026',
    isoDate: '2026-11-26',
    readTime: '6 min read',
    emoji: '❄️',
    category: 'Chores',
  },
  {
    slug: 'keep-kids-motivated-chores-after-novelty',
    title: 'Why Kids Quit Their Chore Chart After a Month, and How to Keep Them Going',
    description:
      'Most chore charts work for four to eight weeks, then quietly die. Here is why the novelty wears off, five things that keep kids going past it, and the growing pet ChoreStar added for exactly that.',
    date: 'October 19, 2026',
    isoDate: '2026-10-19',
    readTime: '5 min read',
    emoji: '🐾',
    category: 'Parenting',
  },
  {
    slug: 'spend-save-give-jars-allowance-for-kids',
    title: 'Spend, Save, Give: Teaching Kids Money with Jars and a Weekly Allowance',
    description:
      'Three jars, a fixed payday, a little interest on savings, and a fair way to handle fines. A short guide to teaching kids money with spend, save and give jars, and how ChoreStar now runs it for you.',
    date: 'October 19, 2026',
    isoDate: '2026-10-19',
    readTime: '5 min read',
    emoji: '🫙',
    category: 'Parenting',
  },
  {
    slug: 'split-chores-fairly-between-siblings',
    title: 'How to Split Chores Fairly Between Siblings',
    description:
      'Rotate the jobs nobody wants, post bonus jobs for whoever is fastest, and let each kid save for their own thing. A practical guide to sibling chore fairness, and how ChoreStar now does it for you.',
    date: 'October 10, 2026',
    isoDate: '2026-10-10',
    readTime: '6 min read',
    emoji: '🔄',
    category: 'Parenting',
  },
  {
    slug: 'best-free-chore-apps-for-kids',
    title: 'Best Free Chore Apps for Kids in 2026: We Checked the Pricing Pages',
    description:
      'Twelve chore apps, every pricing page checked on September 15, 2026. Three are genuinely free, two rank for "free" with no free plan at all, and one looks parked. We make ChoreStar, and we say so up front.',
    date: 'September 15, 2026',
    isoDate: '2026-09-15',
    readTime: '10 min read',
    emoji: '🧹',
    category: 'Comparisons',
  },
  {
    slug: 'chorestar-ios-27',
    title: 'ChoreStar Is Ready for iOS 27 and the New iPhones',
    description:
      'iOS 27 shipped today with the iPhone 18 Pro, Pro Max, and iPhone Duo. ChoreStar already runs on all of it, and the holiday update will use what iOS 27 makes possible.',
    date: 'September 14, 2026',
    isoDate: '2026-09-14',
    readTime: '3 min read',
    emoji: '📲',
    category: 'Announcements',
  },
  {
    slug: 'chorestar-iphone-ipad-app',
    title: 'ChoreStar for iPhone & iPad Is Here: The Chore App Your Kid Can Run Themselves',
    description:
      'The native ChoreStar app is live on the App Store: PIN-based kid login, step-by-step routines with timers, home screen widgets, and instant sync with the web app.',
    date: 'August 17, 2026',
    isoDate: '2026-08-17',
    readTime: '6 min read',
    emoji: '📱',
    category: 'Announcements',
  },
  {
    slug: 'schools-out-summer-plan',
    title: "School's Out: Now What? A Simple Summer Plan for the First Two Weeks",
    description:
      'Survive the first two weeks of summer break. Sleep, screens, daily rhythm, and when to add chores without overscheduling.',
    date: 'June 8, 2026',
    isoDate: '2026-06-08',
    readTime: '6 min read',
    emoji: '🏫',
    category: 'Parenting',
  },
  {
    slug: 'summer-chores-for-kids',
    title: 'Summer Chores for Kids: Outdoor Jobs, Pool Prep & Screen-Time Swaps',
    description:
      'A practical summer chore list for kids. Watering plants, washing the car, BBQ prep, and daily jobs that keep structure without killing summer fun.',
    date: 'June 7, 2026',
    isoDate: '2026-06-07',
    readTime: '7 min read',
    emoji: '☀️',
    category: 'Chores',
  },
  {
    slug: 'spring-cleaning-chores-for-kids',
    title: 'Spring Cleaning Chores for Kids: Yard Work, Earth Day Ideas & Cleanup Tasks',
    description:
      'A practical spring cleaning chore list for kids, including age-appropriate yard work, dog poop cleanup, litter pickup, gardening, and Earth Day cleanup ideas.',
    date: 'May 2, 2026',
    isoDate: '2026-05-02',
    readTime: '7 min read',
    emoji: '🌎',
    category: 'Chores',
  },
  {
    slug: 'morning-routine-for-kids',
    title: 'How to Build a Morning Routine for Kids That Actually Sticks',
    description:
      'A step-by-step guide to creating morning routines kids follow independently, with timers, progress tracking, and celebrations built in.',
    date: 'March 28, 2026',
    isoDate: '2026-03-28',
    readTime: '6 min read',
    emoji: '☀️',
    category: 'Routines',
  },
  {
    slug: 'kids-chore-app-no-email',
    title: 'How to Give Kids Their Own Chore App: No Email Required',
    description:
      "Most apps require an email to sign up. Here's how ChoreStar lets kids log in with just a family code and a 4-digit PIN.",
    date: 'March 28, 2026',
    isoDate: '2026-03-28',
    readTime: '5 min read',
    emoji: '🔑',
    category: 'Features',
  },
  {
    slug: 'why-gamifying-chores-works',
    title: 'Why Gamifying Chores Actually Works (And How ChoreStar Does It)',
    description:
      "Achievements, streaks, confetti, and progress bars tap into the same psychology that makes kids want to level up.",
    date: 'March 28, 2026',
    isoDate: '2026-03-28',
    updatedIsoDate: '2026-10-30',
    readTime: '9 min read',
    emoji: '🎮',
    category: 'Parenting',
  },
  {
    slug: 'chore-reward-system-kids-money',
    title: 'Teaching Kids About Money With a Chore Reward System',
    description:
      'How to set up allowance tracking that teaches financial responsibility, from flat daily rates to per-chore rewards and weekly bonuses.',
    date: 'March 28, 2026',
    isoDate: '2026-03-28',
    readTime: '6 min read',
    emoji: '💰',
    category: 'Allowance',
  },
  {
    slug: 'age-appropriate-chores-by-age',
    title: 'Age-Appropriate Chores: What Kids Can Handle at Every Age',
    description:
      "A practical guide to matching chores with your child's age, from simple self-care at 3 to full household responsibilities at 15.",
    date: 'March 28, 2026',
    isoDate: '2026-03-28',
    readTime: '8 min read',
    emoji: '📋',
    category: 'Chores',
  },
]
