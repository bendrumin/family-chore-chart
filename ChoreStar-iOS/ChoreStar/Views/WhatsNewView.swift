import SwiftUI

/// iOS release notes. Bump `latestVersion` and prepend an entry when shipping
/// user-facing features — the sheet auto-shows once per version on the dashboard.
enum Changelog {
    static let latestVersion = "3.0.1"

    struct Feature: Identifiable {
        let icon: String
        let title: String
        let description: String
        var id: String { title }
    }

    struct Entry: Identifiable {
        let version: String
        let date: String
        let title: String
        let features: [Feature]
        var id: String { version }
    }

    static let entries: [Entry] = [
        Entry(
            version: "3.0.1",
            date: "December 2026",
            title: "Make Home your own",
            features: [
                Feature(
                    icon: "🎛️",
                    title: "Dashboard Studio for Premium",
                    description: "Tap the sliders on Home to move Today’s Chores up or hide sections you don’t use. Your layout is saved on this device."
                ),
                Feature(
                    icon: "🏡",
                    title: "Less empty space",
                    description: "Hidden sections no longer leave gaps below the family card."
                )
            ]
        ),
        Entry(
            version: "3.0",
            date: "December 2026",
            title: "Welcome to ChoreStar 3.0",
            features: [
                Feature(
                    icon: "🏡",
                    title: "A fresh look for Home",
                    description: "Your family’s progress sits above a new landscape. See how today is going at a glance."
                ),
                Feature(
                    icon: "⭐️",
                    title: "A softer look for Star Pets",
                    description: "Meet your pet’s new fluffy portrait. Your pet keeps its progress and outfits."
                ),
                Feature(
                    icon: "🌌",
                    title: "Fill the sky together",
                    description: "Watch stars light up as your family makes progress on a challenge."
                ),
                Feature(
                    icon: "✅",
                    title: "More room in Kid Mode",
                    description: "Today’s chores are easier to reach on smaller screens. Kids can see which chores are waiting for approval and find the exit without crowding their name."
                ),
            ]
        ),
        Entry(
            version: "2.8.2",
            date: "December 2026",
            title: "Routines with Siri",
            features: [
                Feature(
                    icon: "🌅",
                    title: "Start a routine with Siri",
                    description: "Say \"Start Emma's Morning Routine in ChoreStar\". On your phone, kid mode opens on Emma's PIN pad and the routine starts after her PIN. On her own tablet it starts right away."
                ),
            ]
        ),
        Entry(
            version: "2.8.0",
            date: "December 2026",
            title: "Your Year, and Siri",
            features: [
                Feature(
                    icon: "🎉",
                    title: "Your year on ChoreStar",
                    description: "Your Home screen has a card for your family's year: chores, routines, streaks and each kid's favorites. Tap \"See your year\" to open it, then share the picture with your family or keep it."
                ),
                Feature(
                    icon: "🗣️",
                    title: "Ask Siri",
                    description: "Say \"Check off Make bed in ChoreStar\" or \"How are the kids doing in ChoreStar\". Siri can also open kid mode or start a new chore. You'll find them all in the Shortcuts app too."
                ),
            ]
        ),
        Entry(
            version: "2.7.0",
            date: "December 2026",
            title: "Copy to Other Kids",
            features: [
                Feature(
                    icon: "👯",
                    title: "Every kid does it",
                    description: "When you add a chore, choose \"Every kid does it\" and each kid gets their own copy in one step. Editing a chore or routine has \"Copy to other kids\" too, and it skips any kid who already has it."
                ),
                Feature(
                    icon: "🐶",
                    title: "Icons for your own steps",
                    description: "Routine steps you type yourself get a matching icon. Tap the icon next to a step to pick a different one."
                ),
            ]
        ),
        Entry(
            version: "2.6.6",
            date: "December 2026",
            title: "Sign In with Google",
            features: [
                Feature(
                    icon: "🔑",
                    title: "Continue with Google",
                    description: "The sign-in screen has Sign in with Google next to Sign in with Apple: one tap, no password to remember. If your ChoreStar account uses the same email as your Google account, it opens your same family."
                ),
            ]
        ),
        Entry(
            version: "2.6.5",
            date: "December 2026",
            title: "A Faster Start for New Kids",
            features: [
                Feature(
                    icon: "✅",
                    title: "First Chores in One Tap",
                    description: "Add a kid and three chores picked for their age are ready to go. Keep the ones you like, or write your own."
                ),
                Feature(
                    icon: "🔢",
                    title: "Their Own Login, Right on Home",
                    description: "The setup card on Home now lets you set your kid's PIN in place, then hand them this phone or set up their own tablet, and suggests a starter routine."
                ),
            ]
        ),
        Entry(
            version: "2.6",
            date: "October 2026",
            title: "Star Pets",
            features: [
                Feature(
                    icon: "🐾",
                    title: "Star Pets",
                    description: "Each kid adopts a pet on their own screen and it grows with every chore and routine. Every family gets a pup. Premium adds five more pets, hats and extras to unlock, a new prize every month, and growing all the way up."
                ),
                Feature(
                    icon: "🏠",
                    title: "Every Pet at a Glance",
                    description: "Your kids' pets show on Home once adopted. Turn pets on or off for each kid in Settings > Star Pets."
                ),
                Feature(
                    icon: "✨",
                    title: "Something New to Try",
                    description: "Once you're set up, Home points out one feature your family hasn't tried yet. Not now moves on to the next."
                ),
            ]
        ),
        Entry(
            version: "2.5.3",
            date: "October 2026",
            title: "Money Jars, Team Challenges, Smarter Routines",
            features: [
                Feature(
                    icon: "🎨",
                    title: "Appearance, All in One Place",
                    description: "Light or dark, your theme and your accent colour now have their own screen: Settings > Appearance. Settings is much shorter."
                ),
                Feature(
                    icon: "🌅",
                    title: "Routine Rewards Count",
                    description: "When a kid finishes every step of a routine with a reward, that money now goes into their balance."
                ),
                Feature(
                    icon: "🏦",
                    title: "Spend, Save, Give",
                    description: "Premium: split what each kid earns into three jars, pay a weekly allowance on your day, add interest on Save, take off fines with a reason, and give screen-time minutes. Settings > Money."
                ),
                Feature(
                    icon: "🏆",
                    title: "Family Challenges",
                    description: "Premium: siblings team up, like 50 chores this week for pizza night. Everyone sees the team bar, and confetti flies when they get there."
                ),
                Feature(
                    icon: "🔊",
                    title: "Routines Read Aloud",
                    description: "Free for everyone: a speaker button reads each step out loud, and a routine can read every step by itself."
                ),
                Feature(
                    icon: "📸",
                    title: "Picture Steps and a Finish-By Timer",
                    description: "Premium: add a photo to any step for kids who don't read yet, set a calm finish-by time, build a routine with AI, and see who is mid-routine on Home."
                ),
                Feature(
                    icon: "📅",
                    title: "Family Calendar Feed",
                    description: "Premium: add chores and routines to Apple Calendar, Google Calendar or Outlook from Settings > Calendar Feed."
                ),
            ]
        ),
        Entry(
            version: "2.5.2",
            date: "October 2026",
            title: "Clearer Upgrades, Safer Sharing",
            features: [
                Feature(
                    icon: "✨",
                    title: "Know Before You Type",
                    description: "At the free limit of 3 kids or 20 chores, tapping add now shows Premium right away instead of after you fill in the whole form."
                ),
                Feature(
                    icon: "👨‍👩‍👧",
                    title: "Who Can Upgrade",
                    description: "Co-parents now see that the family owner buys Premium. When they do, everyone in the family gets it, on every iPhone."
                ),
                Feature(
                    icon: "🔒",
                    title: "Safer Family Sharing",
                    description: "Joining with an invite code is checked on our server. Owners on the free plan can still remove a co-parent and replace or turn off their code."
                ),
            ]
        ),
        Entry(
            version: "2.5.1",
            date: "October 2026",
            title: "Try Premium Free for a Week",
            features: [
                Feature(
                    icon: "🎁",
                    title: "7 Days Free on Yearly",
                    description: "New to Premium? The yearly plan now starts with a free week. Cancel at least a day before it ends and you pay nothing."
                ),
                Feature(
                    icon: "💡",
                    title: "See What Yearly Costs a Month",
                    description: "The yearly plan now leads the paywall and shows its monthly price, about two months free compared with paying monthly."
                ),
            ]
        ),
        Entry(
            version: "2.5",
            date: "October 2026",
            title: "Fair Shares, More Goals, iPhone Duo",
            features: [
                Feature(
                    icon: "🔄",
                    title: "Chores That Take Turns",
                    description: "Premium: in Add Chore, share a chore with your other kids. Take turns rotates it every Sunday; Bonus goes to whoever finishes first that day."
                ),
                Feature(
                    icon: "📚",
                    title: "10 More Routine Templates",
                    description: "Premium: School Morning Express, Homework Hour, Weekend Room Reset, Pet Care and more, ready in one tap. The original four stay free."
                ),
                Feature(
                    icon: "📬",
                    title: "A Weekly Report by Email",
                    description: "Premium: turn it on in Settings and every Sunday you get each kid's week: chores done, money earned, streaks and goals."
                ),
                Feature(
                    icon: "🎯",
                    title: "Save for More Than One Thing",
                    description: "Premium kids can save for several goals at once, each with its own bar. Tap Save for something else too under their goal."
                ),
                Feature(
                    icon: "👥",
                    title: "Co-Parents Share Premium",
                    description: "A co-parent in a Premium family now gets all of Premium on their own iPhone, from unlimited chores to Stats and Export."
                ),
                Feature(
                    icon: "🔐",
                    title: "Sign in with Apple",
                    description: "New families can sign up in one tap, with Hide My Email if you like. Email accounts sign in exactly as before."
                ),
                Feature(
                    icon: "📱",
                    title: "Made for iPhone Duo",
                    description: "Open it for two-column kid mode and a routine player that shows every step beside the current one. Half-open, nothing sits on the fold."
                ),
                Feature(
                    icon: "🔁",
                    title: "Restore Purchases Says What Happened",
                    description: "Restoring now tells you whether Premium is on, or why it couldn't be applied."
                ),
            ]
        ),
        Entry(
            version: "2.3",
            date: "September 2026",
            title: "Print It, Share It, Jump Right In",
            features: [
                Feature(
                    icon: "✅",
                    title: "Tick Chores From Your Home Screen",
                    description: "Tap a chore on the medium or large ChoreStar widget to mark it done, or to approve a kid's tick, without opening the app. The new Large widget shows every kid's list for today."
                ),
                Feature(
                    icon: "🖨️",
                    title: "Export & Print",
                    description: "Settings > Family > Export & Print makes a chore chart for the fridge and weekly templates in three styles, free for every family. Premium adds the family report PDF and a spreadsheet of the week. Every currency and every language prints correctly."
                ),
                Feature(
                    icon: "👆",
                    title: "Home Screen Shortcuts",
                    description: "Press and hold the ChoreStar icon to jump to Today, add a chore, or hand the phone over in Kid Mode."
                ),
                Feature(
                    icon: "🗓️",
                    title: "Weeks Match the Web",
                    description: "If your iPhone starts the week on Monday or Saturday, ticks now land in the same week as they do on the web."
                ),
            ]
        ),
        Entry(
            version: "2.2.3",
            date: "September 2026",
            title: "Filters Up Front, Themes at a Glance",
            features: [
                Feature(
                    icon: "🏷️",
                    title: "Chore Filters in the List",
                    description: "Pick a kid, or All, Pending and Completed, right above your chores. No more hunting in a menu."
                ),
                Feature(
                    icon: "🎨",
                    title: "Every Theme at Once",
                    description: "The theme gallery is a grid now, with Light, Dark and System as one tap and ten preset accent colours beside the picker. Selected chips and pills wear your theme."
                ),
                Feature(
                    icon: "🧒",
                    title: "A Clear Way Out of Kid Mode",
                    description: "The exit button says what it does."
                ),
                Feature(
                    icon: "🗣️",
                    title: "Parent Screens in Your Language",
                    description: "Spanish, Portuguese and Arabic now cover the parent screens too, not just kid mode. ChoreStar follows your iPhone's language."
                ),
            ]
        ),
        Entry(
            version: "2.2.2",
            date: "September 2026",
            title: "Get Rolling in Three Steps",
            features: [
                Feature(
                    icon: "✅",
                    title: "A Getting-Started Checklist",
                    description: "New families see three steps on the dashboard: add a kid, give them chores, let them check one off. It points at the next step, shows your family code for kid login, and disappears once your chart is running."
                ),
            ]
        ),
        Entry(
            version: "2.2.1",
            date: "September 2026",
            title: "Go Back and Check It Off",
            features: [
                Feature(
                    icon: "📅",
                    title: "The Week View Travels",
                    description: "Flip back to any earlier week and mark what actually got done. Especially handy on Sundays, when yesterday already belongs to last week. Backfills count toward earnings and streaks quietly."
                ),
            ]
        ),
        Entry(
            version: "2.2",
            date: "September 2026",
            title: "Your Kids Lead the Dashboard",
            features: [
                Feature(
                    icon: "👨‍👩‍👧‍👦",
                    title: "A Hero Built Around Your Family",
                    description: "Home opens with your family name and each kid's own progress ring around their avatar. Tap a kid to jump straight to their chores. Seasonal themes paint it exactly like before."
                ),
                Feature(
                    icon: "🎨",
                    title: "A Quieter, Sharper Look",
                    description: "One solid accent color, cleaner cards, softer shadows, and headings in a new typeface across the parent screens. Kid mode keeps every bit of its color and confetti."
                ),
                Feature(
                    icon: "🏖️",
                    title: "Vacation Mode",
                    description: "Set a date range in Settings and nothing is due while you're away. Streaks and perfect weeks stay safe, and it ends on its own."
                ),
            ]
        ),
        Entry(
            version: "2.1.2",
            date: "September 2026",
            title: "A Week That Fits Your Screen",
            features: [
                Feature(
                    icon: "📅",
                    title: "The Whole Week, No Scrolling",
                    description: "The week grid now shows all seven days at once on iPhone, matching the web. Chore names sit above their row, and every cell still taps to toggle."
                ),
                Feature(
                    icon: "🗣️",
                    title: "Routines in Your Language",
                    description: "Template routine names and steps now speak Spanish, Portuguese, and Arabic along with the rest of kid mode."
                ),
            ]
        ),
        Entry(
            version: "2.1.1",
            date: "September 2026",
            title: "Catch-Up Tools for Busy Weeks",
            features: [
                Feature(
                    icon: "✅",
                    title: "Mark the Week Done in One Tap",
                    description: "Life happens and the chart falls behind. Mark Today Done and Mark Week So Far Done live in the week view's toolbar: only scheduled days count, anything waiting for your OK gets approved, and you see exactly how much allowance it adds before you commit."
                ),
                Feature(
                    icon: "💵",
                    title: "Pay Out Any Amount",
                    description: "Your kid spent a dollar at the dollar store? Subtract exactly that dollar. Paid Out now asks how much, starts at the full balance, and shows what will remain."
                ),
            ]
        ),
        Entry(
            version: "2.1",
            date: "September 2026",
            title: "Allowance in Your Money",
            features: [
                Feature(
                    icon: "💰",
                    title: "More Currencies, Including the Gulf",
                    description: "Pick Saudi Riyal, UAE Dirham, and dozens more in Settings > Rewards & Currency. Rewards and allowance use that symbol everywhere on iPhone."
                ),
                Feature(
                    icon: "🌍",
                    title: "Family Time Zone",
                    description: "Set your city's time zone in the same screen. In the Gulf, Weekdays and Weekends on a new chore mean Sunday–Thursday and Friday–Saturday."
                ),
                Feature(
                    icon: "🗣️",
                    title: "Kid Mode in 3 More Languages",
                    description: "The kid dashboard, routines, celebrations, and widgets now speak Spanish, Portuguese, and Arabic, following each device's language. Arabic runs right to left."
                ),
                Feature(
                    icon: "📅",
                    title: "Weeks Start Where You Live",
                    description: "The week grid and day pickers begin on your calendar's first day: Monday in Europe, Sunday in the Americas and the Gulf."
                ),
            ]
        ),
        Entry(
            version: "2.0",
            date: "September 2026",
            title: "Somewhere for the Money to Go",
            features: [
                Feature(
                    icon: "🎯",
                    title: "Goals",
                    description: "Kids pick what they are saving for, right on their screen, and watch the bar fill as their unspent allowance grows. When it is full you get a nudge to pay it out. Set or change goals from a child's page."
                ),
                Feature(
                    icon: "🛍️",
                    title: "The Reward Store",
                    description: "Price the things money cannot buy: screen time, picking dinner, staying up late. Kids see what they can afford and ask with a tap; you say yes or no from Needs Your OK on Home, and the price comes off their balance. Settings > Reward Store to set it up."
                ),
                Feature(
                    icon: "📅",
                    title: "Chores on Their Own Days",
                    description: "Pick the days a chore is due: Every day, Weekdays, Weekends, or any mix. Today's list, the week grid, and the widget only show what is due, and a day with nothing due never breaks a streak."
                ),
                Feature(
                    icon: "🔥",
                    title: "Kids See Their Streak and Badges",
                    description: "The kid dashboard now shows their day streak, this week's earnings, and how many badges they have unlocked. Tap the badges row for the full cabinet and what to earn next."
                ),
                Feature(
                    icon: "🎨",
                    title: "Kid Mode Wears Your Theme",
                    description: "The kid screen, the celebration, the confetti, the widgets, and the Live Activity all follow the seasonal or accent theme you picked. Halloween arrives in October on its own."
                ),
                Feature(
                    icon: "✅",
                    title: "Approve Chores First (Optional)",
                    description: "Turn it on in Settings and kids' ticks wait in a Needs Your OK list before they count. Approve from the alert on your phone, or send one back. Any chore can also ask for a photo."
                ),
            ]
        ),
        Entry(
            version: "1.7",
            date: "August 2026",
            title: "Feel Progress Without Opening the App",
            features: [
                Feature(
                    icon: "🔔",
                    title: "Smarter Activity Alerts",
                    description: "Tap a push when a kid finishes chores or a routine and jump straight to their page. Turn alerts on or off in Settings."
                ),
                Feature(
                    icon: "📱",
                    title: "Widget Deep Links",
                    description: "Tap Today's Progress (or a child on the medium widget) to open the right place in ChoreStar."
                ),
                Feature(
                    icon: "🔒",
                    title: "Lock Screen Widget",
                    description: "A new rectangular Lock Screen widget shows who's ahead on today's chores."
                ),
            ]
        ),
        Entry(
            version: "1.1",
            date: "July 2026",
            title: "The Big Catch-Up",
            features: [
                Feature(
                    icon: "🧒",
                    title: "Kid Login on Any Device",
                    description: "Kids can now sign in on their own iPad or iPhone with just the family code and their PIN, no parent account needed."
                ),
                Feature(
                    icon: "📊",
                    title: "Insights Charts",
                    description: "The Stats tab now shows your family's weekly completion trend and a per-child comparison chart."
                ),
                Feature(
                    icon: "🏆",
                    title: "10 Achievement Badges",
                    description: "The full badge collection from the web app (with rarity tiers and progress bars) is now on iOS."
                ),
                Feature(
                    icon: "💡",
                    title: "Smart Chore Suggestions",
                    description: "Adding a chore now suggests age-appropriate, seasonal ideas tailored to each child."
                ),
                Feature(
                    icon: "👑",
                    title: "Premium in the App",
                    description: "Upgrade to ChoreStar Premium right from Settings, monthly or annual."
                ),
                Feature(
                    icon: "📱",
                    title: "Better on iPad",
                    description: "Chores, routines, and stats now use multi-column layouts that make the most of the big screen."
                ),
            ]
        ),
    ]
}

struct WhatsNewView: View {
    @Environment(\.dismiss) var dismiss

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 24) {
                    ForEach(Changelog.entries) { entry in
                        VStack(alignment: .leading, spacing: 16) {
                            VStack(alignment: .leading, spacing: 4) {
                                Text(entry.title)
                                    .font(.display(22, weight: .bold))
                                    .foregroundColor(.choreStarTextPrimary)

                                Text("Version \(entry.version) · \(entry.date)")
                                    .font(.caption)
                                    .foregroundColor(.choreStarTextSecondary)
                            }

                            ForEach(entry.features) { feature in
                                HStack(alignment: .top, spacing: 14) {
                                    Text(feature.icon)
                                        .font(.title2)

                                    VStack(alignment: .leading, spacing: 4) {
                                        Text(feature.title)
                                            .font(.headline)
                                            .foregroundColor(.choreStarTextPrimary)

                                        Text(feature.description)
                                            .font(.subheadline)
                                            .foregroundColor(.choreStarTextSecondary)
                                            .fixedSize(horizontal: false, vertical: true)
                                    }
                                }
                                .padding(14)
                                .frame(maxWidth: .infinity, alignment: .leading)
                                .background(Color.choreStarCardBackground)
                                .cornerRadius(14)
                            }
                        }
                    }

                    Button(action: { dismiss() }) {
                        Text("Done")
                            .font(.headline)
                            .fontWeight(.bold)
                            .foregroundColor(.white)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 16)
                            .background(Color.choreStarFill)
                            .cornerRadius(16)
                    }
                    .padding(.top, 8)
                }
                .frame(maxWidth: 560)
                .frame(maxWidth: .infinity)
                .padding(24)
            }
            .background(Color.choreStarBackground)
            .navigationTitle("What's New")
            .navigationBarTitleDisplayMode(.inline)
        }
    }
}

#Preview {
    WhatsNewView()
}
