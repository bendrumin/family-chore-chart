/** FAQ content shared by the in-app help modal and the public /faq page. */

export interface FAQItem {
  category: string
  question: string
  answer: string
  guide?: string
}

export const KID_LOGIN = 'Kids use a family code and their own PIN. They do not need an email address. In Settings → Family, find the Kid Login Link and set a PIN for each child in the child editor. Open the link on the shared screen to go straight to the PIN pad.'
export const SHARED_SCREEN = 'Open chorestar.app/kid-login in the screen’s browser. Enter your family code, then the child’s PIN. On Samsung Family Hub, try the Internet app and bookmark the login page. Browser support varies by model. If a TV or fridge cannot load the page or accept a PIN, use a tablet or computer instead.'
export const REWARDS = 'With a flat daily rate, a child earns the day’s amount when all chores due that day are approved. With per-chore rewards, each approved chore earns its own amount. A chore waiting for a grown-up does not count yet.'

export const FAQ_DATA: FAQItem[] = [
  {
    category: 'Getting Started',
    question: 'How do I add my first child?',
    answer: 'Click the "Add Child" button on the main dashboard. You can customize their name, age, and avatar. Each child can have their own unique avatar and color.'
  },
  {
    category: 'Getting Started',
    question: 'How do I create chores?',
    answer: 'Choose a child on the dashboard, then click "Add Chore" in their chore list. You can set the chore name, category, and reward amount.'
  },
  {
    category: 'Shared Screens',
    question: 'Can we use ChoreStar on a smart fridge, TV or family tablet?',
    answer: SHARED_SCREEN,
    guide: 'shared-screen',
  },
  {
    category: 'Shared Screens',
    question: 'Where do I find our family code?',
    answer: 'In the parent dashboard, open Settings → Family. The last part of the Kid Login Link, after /kid-login/, is your family code. You can also open the full link to skip typing the code.',
    guide: 'kid-login',
  },
  {
    category: 'Shared Screens',
    question: 'How do siblings switch on the same device?',
    answer: 'Tap Logout in Kid Mode. The next child enters their own PIN. If the browser asks for a family code again, open your saved Kid Login Link. Sign out of the parent account before handing over a shared device.',
    guide: 'shared-screen',
  },
  {
    category: 'Shared Screens',
    question: 'Do we need Premium or a separate display app?',
    answer: 'Kid login works on the free plan through a compatible browser. Each child sees their own day. For a whole-family view, open the parent dashboard on a device you supervise. Anyone using an unlocked parent dashboard can access parent controls.',
  },
  {
    category: 'Shared Screens',
    question: 'Why does the screen ask for a PIN again?',
    answer: 'Kid sessions last up to eight hours. A browser that clears site data can ask sooner. Bookmark the Kid Login Link so the next sign-in starts at the PIN pad.',
  },
  {
    category: 'Chores',
    question: 'What does waiting for a grown-up mean?',
    answer: 'The child has submitted the chore. A parent can review it on the dashboard. Photo chores always need review. Approved chores count toward progress and earnings.',
    guide: 'approval-mode',
  },
  {
    category: 'Chores',
    question: 'How do chore rewards work?',
    answer: REWARDS,
  },
  {
    category: 'Chores',
    question: 'Can I edit multiple chores at once?',
    answer: 'Yes. Go to Settings > Chores and click "Open Bulk Editor". You can select multiple chores and change their category, reward, or delete them all at once.'
  },
  {
    category: 'Chores',
    question: 'Can I pause chores while we are on vacation?',
    answer: 'Yes. Go to Settings > Family and turn on Vacation mode with your travel dates. Nothing is due while you are away, so streaks and perfect weeks stay safe, and the grid shows no misses. Kids see a friendly note that their streak is waiting for them, and the reward store stays open. It ends on its own, or you can end it early from the dashboard.'
  },
  {
    category: 'Chores',
    question: 'What are chore categories?',
    answer: 'Categories help organize chores into groups like Household Chores, Reading, Physical Activity, Creative Time, and more. This makes it easier to track different types of activities.'
  },
  {
    category: 'Settings',
    question: 'How do I change the theme?',
    answer: 'Go to Settings > Appearance. You can choose from 13 seasonal themes or enable auto-seasonal mode. Premium themes (Ocean, Sunset, Forest, etc.) require a Premium subscription.'
  },
  {
    category: 'Settings',
    question: 'How does kid login work?',
    answer: KID_LOGIN,
    guide: 'kid-login',
  },
  {
    category: 'Account',
    question: 'What\'s included in Premium?',
    answer: 'Premium includes unlimited children and chores (the free plan has 3 kids and 20 chores), chores that rotate between your kids each week, bonus chores the first kid to finish earns, 10 extra routine templates, a weekly family report email, unlimited reward store items and savings goals, family sharing with a co-parent, PDF and CSV export reports, advanced analytics, and premium themes, family challenges and all six Star Pets. Printable chore charts stay free. Upgrade in Settings > Billing.'
  },
  {
    category: 'Account',
    question: 'Is there a free trial?',
    answer: 'Yes. The monthly and yearly plans both start with 7 days free for new subscribers, on the web and in the iPhone app. Cancel at least a day before the trial ends and you are not charged.'
  },
  {
    category: 'Account',
    question: 'What happens when Premium ends?',
    answer: 'You keep Premium until the end of the period you paid for (or the end of your free trial). After that your family goes back to the free plan: 3 kids and 20 chores stay on, and anything beyond that is paused, never deleted. A parent can choose which kids and chores stay on, and everything comes back if you subscribe again.'
  },
  {
    category: 'Settings',
    question: 'Can I change the currency?',
    answer: 'Yes. Go to Settings > Family and select your preferred currency from the dropdown. ChoreStar supports 12 major currencies worldwide.'
  },
  {
    category: 'Settings',
    question: 'How do I edit all my children at once?',
    answer: 'Go to Settings > Family and click "Open Editor" in the Edit All Children section. You can navigate through each child and update their information one by one.'
  },
  {
    category: 'Tracking',
    question: 'What do the weekly stats show?',
    answer: 'Weekly stats display total completions, earnings, completion rate percentage, and current streak. Kids can also earn achievement badges for milestones.'
  },
  {
    category: 'Tracking',
    question: 'How are streaks calculated?',
    answer: 'Finish every chore due that day to add a day to the streak. Vacation days and days without chores are skipped. Today stays open until the day ends.',
  },
  {
    category: 'Tracking',
    question: 'What achievement badges can I earn?',
    answer: '🔥 5+ Day Streak, ⭐ Perfect Week (100% completion), 🏆 Super Productive (10+ completions), and more. Badges appear automatically when you reach milestones.'
  },
  {
    category: 'Account',
    question: 'How can I keep our family information private?',
    answer: 'Use Kid Mode on shared screens and keep your parent sign-in private. Only invite trusted adults to manage your family. See our privacy policy for how ChoreStar handles family information.',
  },
  {
    category: 'Account',
    question: 'Can I delete a child?',
    answer: 'Yes, open the child\'s edit modal (click their card or go to Settings > Family > Open Editor) and click the trash icon in the header or the Delete button at the bottom. This will also delete all their chores and completion history.'
  },
  {
    category: 'Family Sharing',
    question: 'What is Family Sharing?',
    answer: 'With Premium, Family Sharing lets you invite a co-parent or guardian to access your ChoreStar family. Shared members get full access to manage children, chores, and routines, perfect for two-parent households or blended families.'
  },
  {
    category: 'Family Sharing',
    question: 'How do I invite a co-parent or guardian?',
    answer: 'Go to Settings > Family and click "Manage Sharing". Enter their email address and click "Send Invite". They\'ll receive an email with a link to accept. They\'ll need a ChoreStar account (free to create) to join.'
  },
  {
    category: 'Family Sharing',
    question: 'What can a shared family member do?',
    answer: 'Shared members have full access: they can view and manage all children, chores, and routines just like the account owner. They log in with their own account and see your family\'s data.'
  },
  {
    category: 'Family Sharing',
    question: 'How do I remove a family member?',
    answer: 'Go to Settings > Family > Manage Sharing. You\'ll see a list of active members. Click the remove button next to anyone you want to revoke access for. They\'ll lose access immediately.'
  },
  {
    category: 'Family Sharing',
    question: 'Can I resend an invite if they didn\'t get the email?',
    answer: 'Yes. Open Manage Sharing and find the pending invite. Click the resend icon next to it. This refreshes the invite link and sends a fresh email.'
  },
]
