export interface ChangelogFeature {
  icon: string
  title: string
  description: string
}

export interface ChangelogEntry {
  version: string
  date: string
  title: string
  features: ChangelogFeature[]
}

export const LATEST_CHANGELOG_VERSION = '2026.12.6'

export const CHANGELOG_DATA: Record<string, ChangelogEntry> = {
  '2026.12.6': {
    version: '2026.12.6',
    date: 'December 2026',
    title: 'Make Home your own in ChoreStar 3.0.1 for iOS',
    features: [
      {
        icon: '🎛️',
        title: 'Dashboard Studio for Premium families',
        description: 'Tap the sliders on Home to open Dashboard Studio. Drag Today’s Chores above Family challenges, move Star Pets down, or hide sections you don’t use. Tap Done to save your layout on this device.',
      },
      {
        icon: '🏡',
        title: 'Less empty space on Home',
        description: 'Hidden sections no longer leave a large gap below the family card, so you can see more of your day without scrolling.',
      },
    ],
  },
  '2026.12.5': {
    version: '2026.12.5',
    date: 'December 2026',
    title: 'Welcome to the new ChoreStar',
    features: [
      { icon: '🌅', title: 'A new view of today', description: 'See everyone’s chores together. Pick a family landscape in Appearance and watch the light change throughout the day.' },
      { icon: '🐾', title: 'Meet your fuzzy Star Pets', description: 'Your pet keeps its name, progress and wardrobe. Try your favorite outfit or switch to the animated view in Kid Mode.' },
      { icon: '🏕️', title: 'Family adventures', description: 'Premium families can plan a living room campout, revisit recent wins and customize the family dashboard with Dashboard Studio.' },
    ],
  },
  '2026.12.4': {
    version: '2026.12.4',
    date: 'December 2026',
    title: 'Your 2026, and a Clean Slate for 2027',
    features: [
      {
        icon: '🎉',
        title: 'Your Year on ChoreStar',
        description: 'If your kids checked things off this year, your dashboard has a card that opens your family\'s 2026: chores done, routines finished, money earned, best streaks, and each kid\'s most-done chore. Save it as an image or share the link with grandparents. It\'s here through the end of January.',
      },
      {
        icon: '🗓️',
        title: 'Start 2027',
        description: 'Set up 2027 on your dashboard walks you through three things: a New Year routine (Room Reset, Sunday Reset or New Year Goals), a savings goal for each kid, and four starter chores for any kid whose chart is empty.',
      },
      {
        icon: '🧹',
        title: 'New Year Routine Templates',
        description: 'Through January, the routine builder\'s templates start with three New Year ones. Every step can be changed before you save.',
      },
    ],
  },
  '2026.12.3': {
    version: '2026.12.3',
    date: 'December 2026',
    title: 'Kid Login, Always One Tap Away',
    features: [
      {
        icon: '📱',
        title: 'A Kid Login Button on Your Dashboard',
        description: 'The top of your dashboard now has a Kid login button, and it stays there after setup. It shows your family code, a QR code to scan on your kid\'s tablet, a link to copy, and Open kid login on this device for handing over the one you\'re holding.',
      },
      {
        icon: '🔗',
        title: 'Easier to Find Everywhere',
        description: 'Kid login is also in the menu, at the top of chorestar.app, and on the sign-in page, so nobody has to type the address.',
      },
      {
        icon: '👋',
        title: 'Shared Tablets Remember Your Family',
        description: 'Once a kid signs in on a device, it remembers your family code: when they log out, the next kid goes straight to the PIN pad. Saving kid login to the Home Screen now opens kid login, and longer PINs (5 or 6 digits) no longer get checked before they\'re finished.',
      },
    ],
  },
  '2026.12.2': {
    version: '2026.12.2',
    date: 'December 2026',
    title: 'Same Chores, Every Kid',
    features: [
      {
        icon: '👨‍👩‍👧‍👦',
        title: 'Every Kid Does It',
        description: 'When you add a chore, choose Every kid does it and pick the kids. Each one gets their own copy to check off and earn from, so you only type it once.',
      },
      {
        icon: '📋',
        title: 'Copy Chores and Routines',
        description: 'Copy a chore from its edit screen, a whole batch from Bulk Edit, or a routine with the copy button on its card. Steps, timers and rewards come along, and kids who already have a chore are skipped.',
      },
      {
        icon: '🪥',
        title: 'Icons for Your Own Steps',
        description: 'Routine steps you type yourself pick a matching icon (type Brush teeth and it gets the Brush Teeth icon), and you can tap any step\'s icon to choose a different one. Icons now show on phones too.',
      },
    ],
  },
  '2026.12.1': {
    version: '2026.12.1',
    date: 'December 2026',
    title: 'Sign In with Google',
    features: [
      {
        icon: '🔑',
        title: 'Continue with Google',
        description: 'The login and signup pages have Continue with Google: one click, no password to remember. If your ChoreStar account uses the same email as your Google account, it opens your same family. It\'s in the Android app too.',
      },
    ],
  },
  '2026.11.2': {
    version: '2026.11.2',
    date: 'November 2026',
    title: 'Kids on Their Own Devices',
    features: [
      {
        icon: '📱',
        title: 'Scan to Sign In',
        description: 'Kids who have a PIN can sign in on their own tablet or an old phone: scan the code (on your dashboard, or any time in Settings, Family, next to the Kid Login Link) and their login opens with your family code filled in.',
      },
    ],
  },
  '2026.11.1': {
    version: '2026.11.1',
    date: 'November 2026',
    title: 'Kids Can Ask for a Star Pet',
    features: [
      {
        icon: '🙋',
        title: 'Asks Land in Needs Your OK',
        description: 'When a kid taps a pet they don\'t have yet, they can ask you for it. You get a notification and see "Maya wants the owl" in Needs Your OK, with Not now if it isn\'t the right time.',
      },
      {
        icon: '🔁',
        title: 'Chores That Take Turns',
        description: 'Premium families with more than one kid now get a tip about rotating chores, which move to the next kid every week, and bonus chores, which go to whoever finishes first.',
      },
    ],
  },
  '2026.10.7': {
    version: '2026.10.7',
    date: 'October 2026',
    title: 'Meet Star Pets',
    features: [
      {
        icon: '🐾',
        title: 'A Pet That Grows With Every Chore',
        description: 'Every kid can adopt a Star Pet that grows from the chores, routines, streaks and team challenges they already do. It\'s never sad: just a little hungry or sleepy until today\'s done, then happy. Every family gets a starter pup for free.',
      },
      {
        icon: '🎩',
        title: 'Six Pets, Outfits and a Monthly Surprise',
        description: 'Premium unlocks all six pets (pup, kitty, bunny, dino, panda, owl), every stage up to grown-up and a rare star form, hats, extras and places as it levels up, plus a new seasonal item to collect every month.',
      },
    ],
  },
  '2026.10.6': {
    version: '2026.10.6',
    date: 'October 2026',
    title: 'Routine Rewards Now Count',
    features: [
      {
        icon: '🌅',
        title: 'Routines Pay What They Promise',
        description: 'When a kid finishes every step of a routine with a reward, that money now goes into their balance, from today on, on every device. Earlier routines don\'t change anyone\'s balance.',
      },
    ],
  },
  '2026.10.5': {
    version: '2026.10.5',
    date: 'October 2026',
    title: 'Money Jars, Family Challenges, Smarter Routines',
    features: [
      {
        icon: '🫙',
        title: 'Spend, Save & Give Jars',
        description: 'Premium: pick a split like 70/20/10 and everything your kid earns lands in three jars. The store spends from Spend, goals fill from Save. Add a weekly allowance that pays itself, interest on savings, fines or a weekly payback, and screen-time minutes as a reward. Settings > Rewards > Money.',
      },
      {
        icon: '🍕',
        title: 'Family Challenges',
        description: 'Premium: siblings team up for a shared reward, like 50 chores this week for pizza night. One team bar, everyone\'s part shown kindly, confetti when they get there.',
      },
      {
        icon: '🖼️',
        title: 'Routines for Little Kids and Busy Brains',
        description: 'Read-aloud steps for everyone (free). Premium adds picture steps for pre-readers, a gentle finish-by timer, Build with AI, and a live view of the step your kid is on.',
      },
      {
        icon: '📅',
        title: 'Family Calendar Feed',
        description: 'Premium: see chores and routines in Apple Calendar, Google Calendar, Outlook or a wall calendar. Settings > Family.',
      },
    ],
  },
  '2026.10.4': {
    version: '2026.10.4',
    date: 'October 2026',
    title: 'Easier Shared Chores, Safer Family Sharing',
    features: [
      {
        icon: '🔄',
        title: 'Manage Shared Chores in One Place',
        description: 'Chores that take turns or are up for grabs now carry a "Takes turns" or "Bonus" badge. Edit one and every kid\'s copy updates; "Stop sharing" ends it for everyone, so it never pops back up on another kid.',
      },
      {
        icon: '🔒',
        title: 'Safer Family Sharing',
        description: 'Joining a family with a code is now checked on our servers, with limits on wrong guesses. If Premium ends, you can still see and remove co-parents and turn off your code.',
      },
      {
        icon: '🎯',
        title: 'Clearer Limits',
        description: 'When a kid reaches the free savings goal limit, a "See Premium" button shows how to add more. Ticking a bonus chore a sibling already did now tells you so.',
      },
    ],
  },
  '2026.10.3': {
    version: '2026.10.3',
    date: 'October 2026',
    title: 'Try Premium Free for 7 Days',
    features: [
      {
        icon: '🎁',
        title: '7 Days Free on the Yearly Plan',
        description: 'New to Premium? The yearly plan now starts with a free week on the web and iPhone. Cancel before it ends and you pay nothing. Yearly works out to about $4.17 a month, two months free compared with monthly.',
      },
      {
        icon: '🎨',
        title: 'Your Theme, Everywhere',
        description: 'Signed in, the blog and how-to guides now wear your family\'s theme too, not just the dashboard.',
      },
    ],
  },
  '2026.10.2': {
    version: '2026.10.2',
    date: 'October 2026',
    title: 'Fair Shares: Rotating Chores, Bonus Chores, More Goals',
    features: [
      {
        icon: '🔄',
        title: 'Chores That Take Turns',
        description: 'Premium: add a chore once and let it rotate between your kids every Sunday. Dishes are Maya\'s week, then Leo\'s, and nobody has to keep score. Each kid keeps what they earned on their turn. Pick "Take turns weekly" when you add a chore.',
      },
      {
        icon: '⭐',
        title: 'Bonus Chores: First to Finish Earns It',
        description: 'Premium: post an extra job for every kid at once. Whoever does it first that day gets the reward, and the others see someone beat them to it. Great for a car wash or a garage sweep.',
      },
      {
        icon: '🎯',
        title: 'Save for More Than One Thing',
        description: 'Premium kids can now save for several goals at once, each with its own progress bar. Lego and a scooter, side by side.',
      },
      {
        icon: '📚',
        title: '10 More Routine Templates',
        description: 'Premium: School Morning Express, Homework Hour, Weekend Room Reset, Pet Care, Teen Morning, Calm-Down Bedtime and more, ready to start in one tap. The original four stay free.',
      },
      {
        icon: '📬',
        title: 'A Weekly Report in Your Inbox',
        description: 'Premium: turn it on in Settings > Appearance and every Sunday you get each kid\'s week by email: chores done, money earned, streaks, and how close they are to their goals. One click stops it.',
      },
      {
        icon: '👥',
        title: 'Co-Parents Share Everything',
        description: 'A co-parent in a Premium family gets all of Premium, and children they add land in the family where everyone can see them.',
      },
    ],
  },
  '2026.10.1': {
    version: '2026.10.1',
    date: 'October 2026',
    title: 'Sign in with Apple',
    features: [
      {
        icon: '🍎',
        title: 'One Tap to Get Started',
        description: 'New families can sign up with their Apple ID instead of a password, on the web and on iPhone and iPad. Choose Hide My Email and ChoreStar never sees your real address.',
      },
      {
        icon: '🏡',
        title: 'Name Your Family First',
        description: 'Signing in with Apple asks what to call your family before anything else, so your kids see "The Garcias" at login instead of an email address.',
      },
      {
        icon: '🔑',
        title: 'Already Have a Password?',
        description: 'Nothing changes for existing families. Keep signing in with your email and password, so you don\'t end up with a second, empty family.',
      },
    ],
  },
  '2026.9.7': {
    version: '2026.9.7',
    date: 'September 2026',
    title: 'Sharper Printables, Faster Shortcuts',
    features: [
      {
        icon: '🖨️',
        title: 'Reports in Your Currency',
        description: 'PDF reports, charts, and CSV exports now use your family\'s currency, including riyals and dirhams, with the right number of decimals. Week dates no longer slip a day early, and CSV files open cleanly in Excel.',
      },
      {
        icon: '👆',
        title: 'App Shortcuts',
        description: 'Installed ChoreStar on your phone or computer? Right-click or long-press the app icon to jump to Today, add a chore, or open Kid Mode.',
      },
      {
        icon: '🔴',
        title: 'Chores Left, Right on the Icon',
        description: 'The installed ChoreStar app now shows a badge on its icon with how many chores are still left today.',
      },
    ],
  },
  '2026.9.6': {
    version: '2026.9.6',
    date: 'September 2026',
    title: 'Vacation Mode',
    features: [
      {
        icon: '🏖️',
        title: 'Pause the Chart, Keep the Streaks',
        description: 'Going away? Set a date range in Settings and nothing is due while you\'re gone: no misses, no broken streaks, no red grid to come home to. Kids see a friendly note that their streak is safe, the reward store stays open, and it all ends on its own.',
      },
    ],
  },
  '2026.9.5': {
    version: '2026.9.5',
    date: 'September 2026',
    title: 'Your Kids Lead the Dashboard',
    features: [
      {
        icon: '👨‍👩‍👧‍👦',
        title: 'A Hero Built Around Your Family',
        description: 'The dashboard now opens with your family name and each kid\'s own progress ring around their avatar, so you see who\'s done what at a glance. Tap a kid to jump straight to their chores. Seasonal themes paint it exactly like before.',
      },
    ],
  },
  '2026.9.4': {
    version: '2026.9.4',
    date: 'September 2026',
    title: 'A Calmer Parent Dashboard',
    features: [
      {
        icon: '🎨',
        title: 'A Quieter, Sharper Look',
        description: 'The parent dashboard traded its gradient buttons and rainbow accents for one solid indigo, clean white cards, and headings in a new display typeface. Your kids\' chore icons, avatars, and rewards keep every bit of their color, and kid mode is exactly as playful as before.',
      },
      {
        icon: '📊',
        title: 'Facts Over Fanfare',
        description: 'Dashboard messages now tell you what happened, without the cheering. The stars still show perfect days at a glance, and the celebrations stayed where they belong: on your kids\' screens.',
      },
    ],
  },
  '2026.9.3': {
    version: '2026.9.3',
    date: 'September 2026',
    title: 'Catch-Up Tools for Busy Weeks',
    features: [
      {
        icon: '✅',
        title: 'Mark Today or the Week Done',
        description: 'Life happens and the chart falls behind. Two new buttons above the week grid check off everything due through today in one tap: only scheduled days count, anything waiting for your OK gets approved, and the confirmation shows exactly how much allowance it adds before you commit.',
      },
      {
        icon: '💵',
        title: 'Pay Out Any Amount',
        description: 'Your kid spends a dollar at the dollar store? Subtract exactly that dollar. The Paid Out button now asks how much, defaults to the full balance, and shows what will remain. Goals and balances update everywhere on their own.',
      },
    ],
  },
  '2026.9.2': {
    version: '2026.9.2',
    date: 'September 2026',
    title: 'ChoreStar Around the World',
    features: [
      {
        icon: '🗣️',
        title: 'Kid Mode in Spanish, Portuguese, and Arabic',
        description: 'The kid dashboard, routines, celebrations, and store now follow each device\'s language, so kids can use ChoreStar on their own long before their English catches up. Arabic runs right to left. Parent screens stay in English for now.',
      },
      {
        icon: '💰',
        title: 'Dozens of Currencies',
        description: 'Pick your family\'s currency in Settings, from riyals to reais, and every reward, goal, and payout shows the right symbol and decimals. Yen and Chilean pesos skip the decimals entirely, as they should.',
      },
      {
        icon: '📅',
        title: 'Weeks That Match Your Calendar',
        description: 'The chore grid, day pickers, and printable charts now start the week on your calendar\'s first day: Monday in Europe, Sunday in the Americas. In the Gulf, the Weekdays and Weekends presets mean Sunday to Thursday and Friday to Saturday.',
      },
    ],
  },
  '2026.9.1': {
    version: '2026.9.1',
    date: 'September 2026',
    title: 'Somewhere for the Money to Go',
    features: [
      {
        icon: '🎯',
        title: 'Goals',
        description: 'Kids pick what they are saving for, right from their dashboard, and watch the bar fill as their unspent allowance grows. When it is full, you get a nudge to pay it out and the goal goes on their trophy shelf. One active goal per kid on the free plan, unlimited on Premium. You can set or change goals in Settings › Rewards.',
      },
      {
        icon: '🛍️',
        title: 'The Reward Store',
        description: 'Price the things money cannot buy: 30 minutes of screen time, picking Friday dinner, staying up late. Kids see what they can afford and ask with one tap; you say yes or no from the Needs your OK tray, and the price comes off their balance. Start with our starter set, then make it yours. Three rewards on the free plan, unlimited on Premium.',
      },
    ],
  },
  '2026.9.0': {
    version: '2026.9.0',
    date: 'September 2026',
    title: 'Chores on Their Own Days',
    features: [
      {
        icon: '✅',
        title: 'Approve Chores Before They Count (Optional)',
        description: 'Turn on "Ask me to approve" in Settings › Family and chores your kids check off wait for your OK before they earn anything. A "Needs your OK" tray appears on your dashboard, your phone gets a tap-to-approve alert, and you can send a chore back with one tap. Any chore can also ask for a photo: kids snap it right from their list, and you see it in the tray.',
      },
      {
        icon: '🔥',
        title: 'Kids See Their Streak, Money, and Badges',
        description: 'The kid dashboard now opens with the numbers that matter to them: their day streak (with their personal best), what they have earned this week, and how many badges they have unlocked. Tap the badges tile for the full cabinet, with a progress bar on every badge still to earn. Finishing the whole list for the day gets its own celebration.',
      },
      {
        icon: '📅',
        title: 'Pick the Days a Chore Is Due',
        description: 'Trash on Tuesdays. Piano on Mon, Wed, Fri. Every chore now has a schedule: tap the days in the chore editor, or use Every day, Weekdays, or Weekends. The day checklist, the kid dashboard, the week grid, and the printable charts only show what is actually due.',
      },
      {
        icon: '⭐',
        title: 'Perfect Days That Are Fair',
        description: 'A perfect day means every chore due that day is done. Days with nothing due are skipped, so they never break a streak or cost the week bonus. Off days show as dashed cells in the grid, and you can still tick one to credit work done early or late.',
      },
    ],
  },
  '2026.8.3': {
    version: '2026.8.3',
    date: 'August 2026',
    title: 'Home That Feels Like the App',
    features: [
      {
        icon: '🏠',
        title: "Today's Chores, by Kid",
        description: 'The Everyone view is now a day checklist like the iPhone app. One tap to mark today done. Chores stay grouped under each child so siblings never get mixed up, and you can switch between 1, 2, or 3 columns on wider screens. Tap a child for the full week grid and routines.',
      },
      {
        icon: '🎨',
        title: 'Themes Match Across Web & App',
        description: 'Seasonal and accent colors now use the same palettes as iOS, with soft gradients and white text on the header and hero, contrast-checked so everything stays readable, even on bright summer colors.',
      },
      {
        icon: '✨',
        title: 'A Calmer Dashboard',
        description: 'Cards and buttons dropped the heavy glass and hover bounce. You get quiet surfaces, a soft theme glow in the background, and light seasonal particles on the hero. The sticker piles are gone.',
      },
    ],
  },
  '2026.8.2': {
    version: '2026.8.2',
    date: 'August 2026',
    title: 'ChoreStar is on the App Store!',
    features: [
      {
        icon: '📱',
        title: 'The iPhone & iPad App Is Live',
        description: 'After months in the making, the fully native ChoreStar app is out of beta and on the App Store, including home screen widgets, kid mode with PIN login, step-by-step routine timers in the Dynamic Island, seasonal themes, and confetti celebrations. Your same family account works everywhere: set up chores on the web, and the kids can check them off from the iPad. Search "ChoreStar" on the App Store or grab it from the link on the home page.',
      },
    ],
  },
  '2026.8.1': {
    version: '2026.8.1',
    date: 'August 2026',
    title: 'Four Seasons, Four Palettes',
    features: [
      {
        icon: '🌸',
        title: 'Spring, Summer, Fall & Winter Got Repainted',
        description: 'Each season now uses a palette drawn from a real photograph (cherry blossom, flamingos at the water\'s edge, autumn maple, a frozen valley). Each palette pairs two colors, so the soft background glow picks up a second shade: pink blossom against a powder-blue sky, blush against deep teal. Pick a season any time of year under Settings › Appearance.',
      },
    ],
  },
  '2026.8.0': {
    version: '2026.8.0',
    date: 'August 2026',
    title: 'Your Colors, Your Account',
    features: [
      {
        icon: '🎨',
        title: 'Pick Any Accent Color',
        description: 'Settings › Appearance now has a full color picker. Whatever you choose recolors the whole dashboard (header, buttons, progress ring, and the day checkboxes on every chore). Seasonal themes each bring their own color too, and every one is contrast-checked so text stays readable.',
      },
      {
        icon: '⚙️',
        title: 'New Account Tab',
        description: 'Your sign-in email and account controls now live together under Settings › Account, including the option to permanently delete your account and all of your family\'s data, if you ever want to.',
      },
    ],
  },
  '2026.7.0': {
    version: '2026.7.0',
    date: 'July 2026',
    title: 'Smarter Chore Suggestions',
    features: [
      {
        icon: '✨',
        title: 'AI-Powered Suggestions',
        description: 'Smart Chore Suggestions now use AI to tailor ideas to each child (their age, the chores they already have, how they\'ve been doing lately, and the time of year). Open Smart Suggestions and look for the "AI-personalized" badge.',
      },
      {
        icon: '🎯',
        title: 'Personal, and Always Instant',
        description: 'Ideas come back in a tap, and if the AI is ever unavailable we fall back to our built-in suggestions automatically, so you never wait and never hit a dead end.',
      },
    ],
  },
  '2026.6.1': {
    version: '2026.6.1',
    date: 'June 2026',
    title: 'Summer Guides & Polish',
    features: [
      {
        icon: '🏫',
        title: "School's Out: Now What?",
        description: 'New blog guide for the first two weeks of summer break: sleep, screens, daily rhythm, and when to add chores, without overscheduling.',
      },
      {
        icon: '🌙',
        title: 'Consistent Dark Mode',
        description: 'Your light/dark/auto theme preference now follows you across the dashboard, homepage, and login. No more flipping between modes.',
      },
    ],
  },
  '2026.6.0': {
    version: '2026.6.0',
    date: 'June 2026',
    title: 'Summer Chores & Sunny Themes',
    features: [
      {
        icon: '☀️',
        title: 'Summer Chore Suggestions',
        description: 'Smart Suggestions now boost outdoor summer jobs (watering plants, washing the car, BBQ prep, pool cleanup, mowing, and more), age-filtered for each child.'
      },
      {
        icon: '🏖️',
        title: 'Summer Theme',
        description: 'The sunny Summer theme is live in Settings → Appearance. Turn on Auto-Seasonal and your dashboard picks it up automatically through August.'
      },
    ]
  },
  '2026.5.0': {
    version: '2026.5.0',
    date: 'May 2026',
    title: 'Spring Cleanup Chore Ideas',
    features: [
      {
        icon: '🌎',
        title: 'New Spring & Earth Day Suggestions',
        description: 'Smart Suggestions now include outdoor cleanup ideas like dog poop cleanup, litter pickup, weed pulling, planting flowers, patio sweeping, bird feeder refills, and trash bin washing.'
      },
      {
        icon: '🌷',
        title: 'More Yard Work for Kids',
        description: 'Spring chores are age-filtered and seasonally boosted so families see helpful yard work ideas right when the weather turns.'
      },
    ]
  },
  '2026.3.1': {
    version: '2026.3.1',
    date: 'March 2026',
    title: 'Smart Suggestions, Analytics & Polish',
    features: [
      {
        icon: '💡',
        title: 'Smart Chore Suggestions',
        description: 'Get age-appropriate, seasonal chore ideas tailored to each child. One tap to add them. No more blank-page brainstorming.'
      },
      {
        icon: '📈',
        title: 'Analytics Charts',
        description: 'New completion trend and per-child comparison charts on the Insights tab. See exactly how your family is doing week over week.'
      },
      {
        icon: '🖨️',
        title: 'Printable Weekly Templates',
        description: 'Download themed chore sheets (Stars, Rainbow, or Minimal) as PDFs. Great for sticking on the fridge.'
      },
      {
        icon: '📖',
        title: 'Redesigned How-To Guides',
        description: 'The tutorials page got a fresh timeline layout, cleaner, scannable, and easier to follow.'
      },
      {
        icon: '✨',
        title: 'UI & Brand Polish',
        description: 'Consistent brand gradient across all buttons, loading skeletons for charts, tighter iOS TestFlight copy, and cleaner page titles.'
      },
    ]
  },
  '2026.3.0': {
    version: '2026.3.0',
    date: 'March 2026',
    title: 'Per-Chore Rewards & Week Bonus',
    features: [
      {
        icon: '💰',
        title: 'Per-Chore Reward Mode',
        description: 'Switch to "Per Chore" mode in Settings → Family and set a unique reward amount on each chore. Earnings add up as kids complete them. Bigger chores can be worth more.'
      },
      {
        icon: '🎉',
        title: 'Full Week Bonus Reward',
        description: 'Replace the old weekly bonus cents with a fun label ("pizza night," "movie night," "stay up late"). When kids complete every chore every day, the label pops up as a celebration.'
      },
      {
        icon: '🏷️',
        title: 'Reward Amount on Chore Cards',
        description: 'Each chore card now shows its reward amount so kids always know exactly what they\'re working toward.'
      },
    ]
  },
  '2026.2.0': {
    version: '2026.2.0',
    date: 'February 2026',
    title: 'Family Sharing & Visual Overhaul',
    features: [
      {
        icon: '👨‍👩‍👧‍👦',
        title: 'Family Sharing (Multi-Parent)',
        description: 'Invite a co-parent or guardian via email. They get full access to manage children, chores, and routines, all synced in real time.'
      },
      {
        icon: '🎨',
        title: 'Seasonal Themes',
        description: 'The dashboard now dresses up for the season (Spring blossoms, Summer sunshine, Fall harvest, and Winter snowflakes). Automatically applied based on the time of year.'
      },
      {
        icon: '🔄',
        title: 'Daily Routines',
        description: 'Create morning, afternoon, and evening routines for each child. Routines reset daily and can include any mix of tasks.'
      },
      {
        icon: '✏️',
        title: 'Edit Family Name',
        description: 'Personalize your dashboard by setting your family name directly from Settings → Family.'
      },
      {
        icon: '🏠',
        title: 'Full Visual Consistency',
        description: 'Every page (login, signup, how-to guide, and more) now shares a unified look and feel with the main dashboard.'
      }
    ]
  },
  '2026.1.0': {
    version: '2026.1.0',
    date: 'January 2026',
    title: 'Kid Mode & Routines',
    features: [
      {
        icon: '🧒',
        title: 'Kid Mode',
        description: 'Kids can now log in on their own device using a family code, no email or password required. PIN-protected so only they can mark their own chores done.'
      },
      {
        icon: '📋',
        title: 'Chore Routines',
        description: 'Build repeating daily routines (morning, evening, etc.) that reset automatically. Perfect for consistent habits.'
      },
      {
        icon: '🌟',
        title: 'Seasonal Chore Suggestions',
        description: 'Get age-appropriate chore ideas based on the current season. One click to add them to any child\'s list.'
      },
      {
        icon: '📖',
        title: 'How-To Guide',
        description: 'New dedicated guide page walking through every feature, great for getting new family members up to speed quickly.'
      }
    ]
  },
}
