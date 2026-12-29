import Link from 'next/link'
import { GRADIENT_TEXT } from '@/lib/constants/brand'
import { ChoreStarLogo } from '@/components/brand/logo'
import { X_HANDLE, X_URL } from '@/lib/constants/social'

const FOOTER_GUIDES: [string, string][] = [
  ['/printable-chore-chart', 'Free Printable Chore Chart'],
  ['/blog/best-free-chore-apps-for-kids', 'Best Free Chore Apps'],
  ['/blog/age-appropriate-chores-by-age', 'Chores by Age'],
  ['/blog/split-chores-fairly-between-siblings', 'Fair Chores for Siblings'],
  ['/blog/spend-save-give-jars-allowance-for-kids', 'Spend, Save, Give Jars'],
  ['/blog/keep-kids-motivated-chores-after-novelty', 'Keeping Kids Motivated'],
  ['/blog/why-gamifying-chores-works', 'Why Gamifying Chores Works'],
  ['/blog/spring-cleaning-chores-for-kids', 'Spring Cleaning Chores'],
]

export function SiteFooter() {
  const currentYear = new Date().getFullYear()

  return (
    <footer className="bg-gray-900 text-gray-300 mt-16">
      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-2 md:grid-cols-5 gap-8 mb-10">
          {/* Brand */}
          <div className="col-span-2 md:col-span-1">
            <Link href="/" className="text-xl font-black text-white mb-3 flex items-center gap-1.5">
              <ChoreStarLogo size={24} /> ChoreStar
            </Link>
            <p className="text-sm text-gray-400 leading-relaxed">
              Turn household chores into a game kids love. Built by a parent who gets it.
            </p>
          </div>

          {/* Product */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Product</h4>
            <ul className="space-y-2.5">
              <li>
                <Link href="/signup" className="text-sm hover:text-white transition-colors">
                  Sign Up Free
                </Link>
              </li>
              <li>
                <Link href="/login" className="text-sm hover:text-white transition-colors">
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/dashboard" className="text-sm hover:text-white transition-colors">
                  Dashboard
                </Link>
              </li>
              <li>
                <Link href="/kid-login" className="text-sm hover:text-white transition-colors">
                  Kid Login
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Resources</h4>
            <ul className="space-y-2.5">
              <li>
                <Link href="/themes" className="text-sm hover:text-white transition-colors">
                  Family themes
                </Link>
              </li>
              <li>
                <Link href="/compare" className="text-sm hover:text-white transition-colors">
                  Compare
                </Link>
              </li>
              <li>
                <Link href="/how-to" className="text-sm hover:text-white transition-colors">
                  How-to guides
                </Link>
              </li>
              <li>
                <Link href="/blog" className="text-sm hover:text-white transition-colors">
                  Blog
                </Link>
              </li>
              <li>
                <Link href="/partners" className="text-sm hover:text-white transition-colors">
                  Partners
                </Link>
              </li>
              <li>
                <Link href="/faq" className="text-sm hover:text-white transition-colors">
                  FAQ
                </Link>
              </li>
              <li>
                <Link href="/support" className="text-sm hover:text-white transition-colors">
                  Help &amp; Support
                </Link>
              </li>
              <li>
                <Link href="/#ios-app" className="text-sm hover:text-white transition-colors">
                  iPhone &amp; iPad App
                </Link>
              </li>
              <li>
                <Link href="/android-beta" className="text-sm hover:text-white transition-colors">
                  Android Beta
                </Link>
              </li>
            </ul>
          </div>

          {/* Guides: sitewide links to the evergreen articles, so every
              public page points at them (Google crawls barely-linked pages
              last, and several sat "discovered, not indexed"). */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Guides</h4>
            <ul className="space-y-2.5">
              {FOOTER_GUIDES.map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="text-sm hover:text-white transition-colors">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Legal / Trust */}
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider mb-4">Trust</h4>
            <ul className="space-y-2.5">
              <li className="text-sm text-gray-400">No ads. We never sell data.</li>
              <li className="text-sm text-gray-400">COPPA-friendly</li>
              <li>
                <Link href="/privacy" className="text-sm hover:text-white transition-colors">
                  Privacy Policy
                </Link>
              </li>
              <li>

                <Link href="/delete-account" className="text-sm hover:text-white transition-colors">

                  Delete Account

                </Link>

              </li>
              <li>
                <Link href="/terms" className="text-sm hover:text-white transition-colors">
                  Terms of Use
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-gray-800 pt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-gray-400">
            © {currentYear} ChoreStar.
            {' '}Chore icons by{' '}
            <a href="https://openmoji.org" target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-300 transition-colors">
              OpenMoji
            </a>{' '}
            (CC BY-SA 4.0).
          </p>
          <div className="flex items-center gap-4">
            <a href="mailto:hi@chorestar.app" className="text-xs text-gray-400 hover:text-gray-300 transition-colors">
              hi@chorestar.app
            </a>
            <a href={X_URL} target="_blank" rel="noopener noreferrer me" className="text-xs text-gray-400 hover:text-gray-300 transition-colors">
              {X_HANDLE} on X
            </a>
          </div>
        </div>
      </div>
    </footer>
  )
}
