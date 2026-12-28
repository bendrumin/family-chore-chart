package com.chorestar.app.ui.settings

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.material3.Card
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.chorestar.app.R

/** The changelog the web and iOS show (lib/constants/changelog.ts), newest first. */
data class ChangelogFeature(val icon: String, val title: String, val description: String)
data class ChangelogEntry(val version: String, val date: String, val title: String, val features: List<ChangelogFeature>)

object Changelog {
    const val LATEST = "2026.12.5"
    val entries = listOf(
        ChangelogEntry("2026.12.5", "December 2026", "Routine Shortcuts", listOf(
            ChangelogFeature("🌅", "Start a Routine from Your Home Screen", "Long-press the ChoreStar icon to see your kids' routines, or drag one to your Home Screen. On your phone it opens that kid's PIN pad and the routine starts after their PIN. On their own tablet it starts right away."),
        )),
        ChangelogEntry("2026.12.4", "December 2026", "Your 2026 on ChoreStar", listOf(
            ChangelogFeature("🎉", "Your Year on ChoreStar", "If your kids checked things off this year, Home has a card that opens your family's 2026: chores done, routines finished, money earned, best streaks, and each kid's most-done chore. Save it as an image or share the link with grandparents. It's here through the end of January, in your family's theme."),
        )),
        ChangelogEntry("2026.12.2", "December 2026", "Same Chores, Every Kid", listOf(
            ChangelogFeature("👨‍👩‍👧‍👦", "Every Kid Does It", "When you add a chore, choose Every kid does it and pick the kids. Each one gets their own copy to check off and earn from, so you only type it once."),
            ChangelogFeature("📋", "Copy Chores and Routines", "Copy a chore from its edit screen, or a routine from its menu. Steps, timers and rewards come along, and kids who already have it are skipped."),
            ChangelogFeature("🪥", "Icons for Your Own Steps", "Routine steps you type yourself pick a matching icon (type Brush teeth and it gets a toothbrush), and you can tap any step's icon to choose a different one."),
        )),
        ChangelogEntry("2026.12.1", "December 2026", "Continue with Google", listOf(
            ChangelogFeature("🔑", "Sign In with Google", "The sign-in screen has Continue with Google: one tap, no password to remember. If your ChoreStar account uses the same email as your Google account, it opens your same family."),
        )),
        ChangelogEntry("2026.11.2", "November 2026", "Star Pets, and Kids on Their Own Devices", listOf(
            ChangelogFeature("🐶", "Meet Star Pets", "Each kid adopts a pet that grows every time they finish a chore or a routine. Every family gets a pup that grows to its kid stage; Premium adds the kitty, bunny, dino, panda and owl, outfits, a new prize every month, and growing all the way up. Kids adopt theirs in kid mode, and you'll find everyone's pet on Home. Settings > Star Pets turns a pet off for any kid."),
            ChangelogFeature("🙋", "Kids Can Ask for a Star Pet", "When a kid taps a pet they don't have yet, they can ask you for it. You get a notification and see \"Maya wants the owl\" in Needs Your OK, with Not now if it isn't the right time."),
            ChangelogFeature("📱", "Scan to Sign In", "Settings > Family Sharing & Kid Login has a QR code: scan it on your kid's tablet or an old phone and their login opens with your family code filled in."),
            ChangelogFeature("📋", "10 More Routine Templates", "Premium: School Morning Express, Homework Hour, Weekend Room Reset, Pet Care and six more, each one ready to change in the builder."),
            ChangelogFeature("📅", "Switch to Yearly", "Paying monthly? Home shows what you'd save on the yearly plan at your Google Play price, and switches you over with the unused month credited."),
            ChangelogFeature("⏸️", "If Premium Ends, You Choose", "Over the free plan's 3 kids and 20 chores when Premium ends? Home shows who and what is paused (nothing is deleted) and lets you pick which kids and chores stay on."),
        )),
        ChangelogEntry("2026.10.5", "October 2026", "Money Jars, Family Challenges, Smarter Routines", listOf(
            ChangelogFeature("🫙", "Spend, Save & Give Jars", "Premium: pick a split like 70/20/10 and everything your kid earns lands in three jars. The store spends from Spend, goals fill from Save. Add a weekly allowance that pays itself, interest on savings, fines or a weekly payback, and screen-time minutes as a reward. Settings > Family > Money."),
            ChangelogFeature("🍕", "Family Challenges", "Premium: siblings team up for a shared reward, like 50 chores this week for pizza night. One team bar on Home, everyone's part shown kindly, confetti in kid mode when they get there."),
            ChangelogFeature("🖼️", "Routines for Little Kids and Busy Brains", "Read-aloud steps for everyone (free). Premium adds picture steps for pre-readers, a gentle finish-by timer, Build with AI, and a live view of the step your kid is on."),
            ChangelogFeature("📅", "Family Calendar Feed", "Premium: see chores and routines in Google Calendar, Apple Calendar, Outlook or a wall calendar. Settings > Family > Calendar feed."),
        )),
        ChangelogEntry("2026.10.4", "October 2026", "Easier Shared Chores, Safer Family Sharing", listOf(
            ChangelogFeature("🔄", "Manage Shared Chores in One Place", "On chorestar.app, chores that take turns or are up for grabs carry a \"Takes turns\" or \"Bonus\" badge. Edit one and every kid's copy updates; \"Stop sharing\" ends it for everyone."),
            ChangelogFeature("🔒", "Safer Family Sharing", "Joining a family with a code is now checked on our servers, with limits on wrong guesses. If Premium ends, you can still see and remove co-parents and turn off your code."),
            ChangelogFeature("🎯", "Clearer Limits", "When a kid reaches the free savings goal limit, a \"See Premium\" button shows how to add more."),
        )),
        ChangelogEntry("2026.10.2", "October 2026", "Fair Shares and More Goals", listOf(
            ChangelogFeature("🎯", "Save for More Than One Thing", "Premium kids can save for several goals at once, each with its own progress bar."),
            ChangelogFeature("🔄", "Chores That Take Turns", "Premium: chores can rotate between your kids every week, or be a bonus chore the first kid to finish earns. Set them up from Add Chore on chorestar.app; they show up here for whoever's turn it is."),
            ChangelogFeature("📬", "A Weekly Report in Your Inbox", "Premium: turn it on in Settings > Appearance on chorestar.app for a Sunday email with each kid's week."),
            ChangelogFeature("🎨", "Your Themes Stay Yours", "Families who joined before Premium themes and sharing were gated keep them on Android too, like on the web and iPhone."),
        )),
        ChangelogEntry("2026.9.6", "September 2026", "Vacation Mode", listOf(
            ChangelogFeature("🏖️", "Pause the Chart, Keep the Streaks", "Going away? Set a date range in Settings and nothing is due while you're gone: no misses, no broken streaks, no red grid to come home to. Kids see a friendly note that their streak is safe, the reward store stays open, and it all ends on its own."),
        )),
        ChangelogEntry("2026.9.5", "September 2026", "Your Kids Lead the Dashboard", listOf(
            ChangelogFeature("👨‍👩‍👧‍👦", "A Hero Built Around Your Family", "The dashboard now opens with your family name and each kid's own progress ring around their avatar, so you see who's done what at a glance. Tap a kid to jump straight to their chores. Seasonal themes paint it exactly like before."),
        )),
        ChangelogEntry("2026.9.3", "September 2026", "Catch-Up Tools for Busy Weeks", listOf(
            ChangelogFeature("✅", "Mark Today or the Week Done", "Life happens and the chart falls behind. Two buttons above the week grid check off everything due through today in one tap: only scheduled days count, anything waiting for your OK gets approved, and the confirmation shows exactly what will change."),
            ChangelogFeature("💵", "Pay Out Any Amount", "Your kid spends a dollar at the dollar store? Subtract exactly that dollar. The Paid Out button asks how much, defaults to the full balance, and shows what will remain. Goals and balances update everywhere on their own."),
        )),
        ChangelogEntry("2026.9.2", "September 2026", "ChoreStar Around the World", listOf(
            ChangelogFeature("🗣️", "Kid Mode in Spanish, Portuguese, and Arabic", "The kid dashboard, routines, celebrations, and store follow each device's language, so kids can use ChoreStar on their own long before their English catches up. Arabic runs right to left."),
            ChangelogFeature("💰", "Dozens of Currencies", "Pick your family's currency in Settings, from riyals to reais, and every reward, goal, and payout shows the right symbol and decimals. Yen and Chilean pesos skip the decimals entirely, as they should."),
            ChangelogFeature("📅", "Weeks That Match Your Calendar", "The chore grid and day pickers start the week on your calendar's first day: Monday in Europe, Sunday in the Americas. In the Gulf, the Weekdays and Weekends presets mean Sunday to Thursday and Friday to Saturday."),
        )),
        ChangelogEntry("2026.9.1", "September 2026", "Somewhere for the Money to Go", listOf(
            ChangelogFeature("🎯", "Goals", "Kids pick what they are saving for, right from their dashboard, and watch the bar fill as their unspent allowance grows. When it is full, you get a nudge to pay it out and the goal goes on their trophy shelf."),
            ChangelogFeature("🛍️", "The Reward Store", "Price the things money cannot buy: 30 minutes of screen time, picking Friday dinner, staying up late. Kids see what they can afford and ask with one tap; you say yes or no from the Needs your OK tray, and the price comes off their balance."),
        )),
    )
}

@Composable
fun WhatsNewScreen(onBack: () -> Unit) {
    SubScreen(stringResource(R.string.whats_new), onBack) { padding ->
        LazyColumn(Modifier.padding(padding).fillMaxSize(), contentPadding = PaddingValues(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Changelog.entries.forEach { entry ->
                item(key = entry.version) {
                    Card(Modifier.fillMaxWidth()) {
                        Column(Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text(entry.title, style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.Bold)
                            Text("${entry.version} · ${entry.date}", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            entry.features.forEach { f ->
                                Row {
                                    Text(f.icon, style = MaterialTheme.typography.headlineSmall); Spacer(Modifier.width(12.dp))
                                    Column { Text(f.title, style = MaterialTheme.typography.titleMedium); Text(f.description, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant) }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
