import Link from 'next/link'
import { FamilyBanner } from '@/components/brand/family-banner'
import { ACCENT_SURFACE_STYLE } from '@/lib/constants/brand'
import { SiteNav } from '@/components/layout/site-nav'
import { SiteFooter } from '@/components/layout/site-footer'
import { AmbientBackground } from '@/components/ui/ambient-background'
import { Greeting } from '@/components/home/greeting'
import { ChoreStarLogo } from '@/components/brand/logo'
import { AppStoreBadge, AndroidBetaBadge, APP_STORE_REVIEW_URL } from '@/components/home/app-store-badge'
import { UpgradePriceLabel } from '@/components/payment/upgrade-price-label'
import { HideOnAndroidShell } from '@/components/payment/hide-on-android-shell'
import {
  LayoutDashboard,
  BookOpen,
  Tablet,
  Crown,
  ArrowRight,
  Users,
  Sparkles,
} from 'lucide-react'

interface LoggedInHomeProps {
  familyName: string
  subscriptionTier: string
  childCount: number
}

export function LoggedInHome({ familyName, subscriptionTier, childCount }: LoggedInHomeProps) {
  const isPremium = subscriptionTier === 'premium' || subscriptionTier === 'lifetime'

  return (
    // The dashboard's backdrop (theme-tinted page gradient + ambient glow), so
    // signed-in families see their theme here too, not the brand lavender.
    <div className="min-h-screen relative" style={{ background: 'var(--gradient-bg)' }}>
      <AmbientBackground />
      <SiteNav />

      <main id="main-content" className="relative family-frame flex flex-col gap-5 py-4 sm:gap-6 sm:py-6">
        <FamilyBanner
          familyLayout
          label="ChoreStar"
          title={<Greeting familyName={familyName} />}
          description="Welcome home. What would you like to do?"
        />

        {/* Quick Actions */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <QuickAction
            href="/dashboard"
            icon={<LayoutDashboard className="w-6 h-6" />}
            title="Dashboard"
            description="Manage chores and routines"
            primary
          />
          <QuickAction
            href="/blog"
            icon={<BookOpen className="w-6 h-6" />}
            title="Blog"
            description="Fresh chore ideas and parenting tips"
          />
          <QuickAction
            href="/how-to"
            icon={<BookOpen className="w-6 h-6" />}
            title="How-To Guides"
            description="Tips for getting the most out of ChoreStar"
          />
          <QuickAction
            href="/kid-login"
            icon={<Tablet className="w-6 h-6" />}
            title="Kid Login"
            description="Open your kids' login on this device"
          />
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          <div className="bg-white dark:bg-gray-800 rounded-xl p-1.5 py-4 sm:p-5 border border-gray-200 dark:border-gray-700 text-center">
            <Users className="w-6 h-6 mx-auto mb-2 text-[var(--primary)]" />
            <div className="text-sm sm:text-2xl font-black text-gray-900 dark:text-white">{childCount}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">
              {childCount === 1 ? 'Child' : 'Children'}
            </div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-1.5 py-4 sm:p-5 border border-gray-200 dark:border-gray-700 text-center">
            <Crown className="w-6 h-6 mx-auto mb-2 text-[var(--primary)]" />
            <div className="text-sm sm:text-2xl font-black text-gray-900 dark:text-white capitalize">{subscriptionTier}</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Plan</div>
          </div>
          <div className="bg-white dark:bg-gray-800 rounded-xl p-1.5 py-4 sm:p-5 border border-gray-200 dark:border-gray-700 text-center">
            <ChoreStarLogo size={24} className="mx-auto mb-2" />
            <div className="text-sm sm:text-2xl font-black text-gray-900 dark:text-white">ChoreStar</div>
            <div className="text-xs text-gray-500 dark:text-gray-400 font-medium">Your App</div>
          </div>
        </div>

        {/* iOS App — live on the App Store (never promoted inside the Android shell) */}
        <HideOnAndroidShell>
        <div id="ios-app" className="bg-white dark:bg-gray-800 rounded-2xl border-2 border-[color-mix(in_srgb,var(--primary)_30%,transparent)] p-6 shadow-lg">
          <div className="flex items-start gap-4">
            <div className="text-4xl shrink-0">🎉</div>
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">Get ChoreStar on your phone</h2>
              <p className="text-sm text-gray-600 dark:text-gray-300 mb-4">
                The native iPhone and iPad app is on the App Store, including home screen widgets,
                kid mode with PIN login, routine timers in the Dynamic Island, and seasonal themes.
                The Android app is in beta and you can ask for a spot. Both sync instantly with
                everything you do here: set up chores on the web, kids check them off on the iPad.
              </p>
              <div className="flex flex-wrap items-center gap-4">
                <AppStoreBadge campaign="dashboard" />
                <AndroidBetaBadge />
                <Link
                  href="/blog/chorestar-iphone-ipad-app"
                  className="text-sm font-semibold text-[var(--primary)] hover:underline"
                >
                  See everything it can do
                </Link>
                <a
                  href={APP_STORE_REVIEW_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-semibold text-[var(--primary)] hover:underline"
                >
                  Already using it? Rate it on the App Store
                </a>
              </div>
            </div>
          </div>
        </div>
        </HideOnAndroidShell>

        {/* Upgrade Banner (free users only; never in the Android shell) */}
        {!isPremium && (
          <HideOnAndroidShell>
            <div
              className="rounded-2xl p-8 text-white text-center"
              style={ACCENT_SURFACE_STYLE}
            >
              <Sparkles className="w-8 h-8 mx-auto mb-3 opacity-90" />
              <h2 className="text-2xl font-bold mb-2">Upgrade to Premium</h2>
              <p className="mb-5 max-w-lg mx-auto">
                Unlimited children, chores, store rewards and goals, plus family sharing, analytics and export reports.
              </p>
              <Link
                href="/dashboard?settings=billing"
                className="inline-flex items-center gap-2 px-6 py-3 bg-white dark:bg-gray-800 rounded-xl font-bold text-lg transition-colors shadow-lg text-[var(--primary)]"
              >
                Upgrade from <UpgradePriceLabel />
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </HideOnAndroidShell>
        )}

        {/* Helpful Links */}
        <div className="bg-white dark:bg-gray-800 rounded-xl border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="font-bold text-gray-900 dark:text-white mb-4">Helpful Resources</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <ResourceLink href="/how-to#add-child" label="How to add a child" />
            <ResourceLink href="/how-to#create-routine" label="Setting up routines" />
            <ResourceLink href="/how-to#kid-login" label="Kid login with PIN" />
            <ResourceLink href="/how-to#shared-screen" label="Set up a shared screen" />
            <ResourceLink href="/blog/spring-cleaning-chores-for-kids" label="Spring cleanup chore ideas" />
            <ResourceLink href="mailto:hi@chorestar.app" label="Contact support" external />
          </div>
        </div>

      </main>

      <SiteFooter />
    </div>
  )
}

function QuickAction({ href, icon, title, description, primary = false }: {
  href: string
  icon: React.ReactNode
  title: string
  description: string
  primary?: boolean
}) {
  const isExternal = href.startsWith('mailto:') || href.startsWith('http')
  const className = `group rounded-xl p-6 border-2 transition-colors ${
    primary
      ? 'border-[color-mix(in_srgb,var(--primary)_45%,transparent)] bg-[color-mix(in_srgb,var(--primary)_8%,transparent)]'
      : 'border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800'
  }`
  const content = (
    <>
      <div className={`mb-3 ${primary ? 'text-[var(--primary)]' : 'text-gray-600 dark:text-gray-400'}`}>
        {icon}
      </div>
      <h3 className="font-bold text-gray-900 dark:text-white mb-1">{title}</h3>
      <p className="text-sm text-gray-500 dark:text-gray-400">{description}</p>
    </>
  )

  if (isExternal) {
    return <a href={href} className={className}>{content}</a>
  }
  return <Link href={href} className={className}>{content}</Link>
}

function ResourceLink({ href, label, external = false }: { href: string; label: string; external?: boolean }) {
  const Component = external || href.includes('#') ? 'a' : Link
  const extraProps = external ? { target: '_blank', rel: 'noopener noreferrer' } : {}

  return (
    <Component
      href={href}
      className="flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
      {...extraProps}
    >
      <ArrowRight className="w-4 h-4 text-[var(--primary)] shrink-0" />
      {label}
    </Component>
  )
}

