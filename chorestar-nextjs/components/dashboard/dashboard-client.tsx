'use client'

import { useCallback, useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { clientLogger } from '@/lib/utils/logger'
import { Button } from '@/components/ui/button'
import { FamilyBanner } from '@/components/brand/family-banner'
import { LoadingScreen } from '@/components/ui/loading-spinner'
import { useDashboardStudio } from './dashboard-studio'
import { FamilyRecap } from './family-recap'
import { isPremium } from '@/lib/utils/subscription'
import { DashboardHero } from '@/components/dashboard/dashboard-hero'
import { IosAppBanner } from '@/components/dashboard/ios-app-banner'
import { AmbientBackground } from '@/components/ui/ambient-background'
import { useTodaySnapshot } from '@/lib/hooks/use-today-snapshot'
import { useAppBadge } from '@/lib/hooks/use-app-badge'
import { badgeCountForToday, clearAppBadge } from '@/lib/utils/app-badge'
import { ChoreList } from '@/components/chores/chore-list'
import { FamilyTodayChores } from '@/components/dashboard/family-today-chores'
import { GettingStartedCard } from '@/components/dashboard/getting-started-card'
import { DiscoverCard } from '@/components/dashboard/discover-card'
import { PlanLimitsBanner } from '@/components/dashboard/plan-limits-banner'
import { TrialCard } from '@/components/dashboard/trial-card'
import type { FeatureId } from '@/lib/engagement/discovery'
import { ApprovalTray } from '@/components/dashboard/approval-tray'
import { FamilyChallengesCard } from '@/components/challenges/family-challenges-card'
import { RoutineLiveCard } from '@/components/dashboard/routine-live-card'
import { FamilyPetsCard } from '@/components/pets/family-pets-card'
import { SettingsMenu, type SettingsTab } from '@/components/settings/settings-menu'
import { WeeklyStats } from '@/components/dashboard/weekly-stats'
import { ShellTabBar, type ShellTab } from '@/components/dashboard/shell-tab-bar'
import { isAndroidShell, useAndroidShell } from '@/lib/utils/platform'
import dynamic from 'next/dynamic'

const AddChildModal = dynamic(() => import('@/components/children/add-child-modal').then(m => ({ default: m.AddChildModal })), { ssr: false })
const EditChildModal = dynamic(() => import('@/components/children/edit-child-modal').then(m => ({ default: m.EditChildModal })), { ssr: false })
const FAQModal = dynamic(() => import('@/components/help/faq-modal').then(m => ({ default: m.FAQModal })), { ssr: false })
const NewFeaturesModal = dynamic(() => import('@/components/help/new-features-modal').then(m => ({ default: m.NewFeaturesModal })), { ssr: false })
const ContactModal = dynamic(() => import('@/components/help/contact-modal').then(m => ({ default: m.ContactModal })), { ssr: false })
const SeasonalSuggestionsModal = dynamic(() => import('@/components/chores/seasonal-suggestions-modal').then(m => ({ default: m.SeasonalSuggestionsModal })), { ssr: false })
const OnboardingWizard = dynamic(() => import('@/components/onboarding/onboarding-wizard').then(m => ({ default: m.OnboardingWizard })), { ssr: false })
const NameFamilyDialog = dynamic(() => import('@/components/onboarding/name-family-dialog').then(m => ({ default: m.NameFamilyDialog })), { ssr: false })
import { SettingsProvider, useSettings } from '@/lib/contexts/settings-context'
import { logPaywallOpen } from '@/lib/utils/paywall-events'
import { getWeekStart } from '@/lib/utils/date-helpers'
import { Plus, HelpCircle, Mail, ListTodo, Repeat, BookOpen, Sparkles, Menu, X, LogOut, Home, Handshake, Shield, Tablet } from 'lucide-react'
import Link from 'next/link'
import { ChoreStarLogo } from '@/components/brand/logo'
import type { Database } from '@/lib/supabase/database.types'
import type { Profile, Child } from '@/lib/types'
import { isOnVacation, vacationWindowFromSettings } from '@/lib/utils/schedule'
import { trimVacationHistory } from '@/lib/utils/vacation'
import { RoutineList } from '@/components/routines/routine-list'
import { KidDeviceModal } from '@/components/dashboard/kid-device-modal'
import { YearReviewCard } from '@/components/dashboard/year-review-card'
import { FreshStartCard } from '@/components/dashboard/fresh-start-card'
import { FreshStartModal } from '@/components/dashboard/fresh-start-modal'
import { applyThemeMode, clearStoredThemeMode, clearStoredThemeVars } from '@/lib/utils/theme-mode'

export function DashboardClient({ initialUser, initialProfile, effectiveUserId, isSharedMember, isAdmin }: {
  initialUser: any
  initialProfile: Profile | null
  effectiveUserId?: string
  isSharedMember?: boolean
  isAdmin?: boolean
}) {
  const router = useRouter()
  const [children, setChildren] = useState<Child[]>([])
  const [selectedChildId, setSelectedChildId] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [isAddChildModalOpen, setIsAddChildModalOpen] = useState(false)
  const [isFAQOpen, setIsFAQOpen] = useState(false)
  const [isNewFeaturesOpen, setIsNewFeaturesOpen] = useState(false)
  const [isContactOpen, setIsContactOpen] = useState(false)
  const [isSeasonalSuggestionsOpen, setIsSeasonalSuggestionsOpen] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)
  // Set by /auth/callback after a first Apple/Google sign-in whose family name
  // was only a guess. Read from the URL directly to avoid a Suspense boundary.
  const [showNameFamily, setShowNameFamily] = useState(false)

  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('welcome') === 'name-family') {
      setShowNameFamily(true)
    }
  }, [])

  // Cancel the tour if the first child is added before the delay expires.
  useEffect(() => {
    if (isLoading || isSharedMember || showNameFamily || children.length > 0) return
    if (localStorage.getItem('hasSeenOnboarding')) return
    const timer = window.setTimeout(() => setShowOnboarding(true), 800)
    return () => window.clearTimeout(timer)
  }, [isLoading, isSharedMember, showNameFamily, children.length])

  // Naming comes first; the tour follows (via the effect above) once it closes.
  const handleNameFamilyDone = (saved: boolean) => {
    setShowNameFamily(false)
    router.replace('/dashboard', { scroll: false })
    if (saved) router.refresh()
  }

  const handleOnboardingComplete = () => {
    localStorage.setItem('hasSeenOnboarding', 'true')
    setShowOnboarding(false)
  }

  const loadChildren = useCallback(async () => {
    try {
      clientLogger.log('🔍 Loading children for user:', initialUser?.id)

      if (!initialUser?.id) {
        clientLogger.error('❌ No user ID available')
        setIsLoading(false)
        return
      }

      const supabase = createClient()

      const queryUserId = effectiveUserId ?? initialUser.id
      const { data, error } = await supabase
        .from('children')
        .select('*')
        .eq('user_id', queryUserId)
        .order('created_at', { ascending: true })

      clientLogger.log('📊 Query result:', {
        dataCount: data?.length || 0,
        error: error ? {
          message: error.message,
          code: error.code,
          details: error.details
        } : null
      })

      if (error) {
        clientLogger.error('❌ Supabase error:', error)
        if (error.code !== 'PGRST116') {
          toast.error(error.message || 'Failed to load children')
        }
        setChildren([])
      } else {
        setChildren(data || [])
        // Stay on family overview (Everyone) by default — matches iOS Home.
        // Parents tap a child ring to drill into week grid / routines / stats.
      }
    } catch (error: any) {
      clientLogger.error('💥 Error loading children:', error)
      toast.error(error.message || 'Failed to load children')
    } finally {
      setIsLoading(false)
    }
  }, [initialUser?.id, effectiveUserId])

  useEffect(() => { void loadChildren() }, [loadChildren])

  const handleLogout = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    void clearAppBadge()
    clearStoredThemeMode()
    clearStoredThemeVars()
    applyThemeMode('auto')
    router.push('/login')
    router.refresh()
  }

  if (isLoading) {
    return <LoadingScreen />
  }

  return (
    <SettingsProvider userId={initialUser.id}>
      <DashboardContent
        initialUser={initialUser}
        initialProfile={initialProfile}
        effectiveUserId={effectiveUserId ?? initialUser.id}
        isSharedMember={isSharedMember ?? false}
        children={children}
        selectedChildId={selectedChildId}
        setSelectedChildId={setSelectedChildId}
        isLoading={isLoading}
        isAddChildModalOpen={isAddChildModalOpen}
        setIsAddChildModalOpen={setIsAddChildModalOpen}
        isFAQOpen={isFAQOpen}
        setIsFAQOpen={setIsFAQOpen}
        isNewFeaturesOpen={isNewFeaturesOpen}
        setIsNewFeaturesOpen={setIsNewFeaturesOpen}
        isContactOpen={isContactOpen}
        setIsContactOpen={setIsContactOpen}
        isSeasonalSuggestionsOpen={isSeasonalSuggestionsOpen}
        setIsSeasonalSuggestionsOpen={setIsSeasonalSuggestionsOpen}
        showOnboarding={showOnboarding}
        setShowOnboarding={setShowOnboarding}
        handleLogout={handleLogout}
        loadChildren={loadChildren}
        handleOnboardingComplete={handleOnboardingComplete}
        isAdmin={isAdmin}
      />
      <NameFamilyDialog
        open={showNameFamily}
        userId={initialUser.id}
        currentName={initialProfile?.family_name || ''}
        onDone={handleNameFamilyDone}
      />
    </SettingsProvider>
  )
}

function DashboardContent({
  initialUser,
  initialProfile,
  effectiveUserId,
  isSharedMember,
  children,
  selectedChildId,
  setSelectedChildId,
  isLoading,
  isAddChildModalOpen,
  setIsAddChildModalOpen,
  isFAQOpen,
  setIsFAQOpen,
  isNewFeaturesOpen,
  setIsNewFeaturesOpen,
  isContactOpen,
  setIsContactOpen,
  isSeasonalSuggestionsOpen,
  setIsSeasonalSuggestionsOpen,
  showOnboarding,
  setShowOnboarding,
  handleLogout,
  loadChildren,
  handleOnboardingComplete,
  isAdmin,
}: any) {
  const { settings, themeSettings, updateSettings } = useSettings()
  const studio = useDashboardStudio(effectiveUserId, isPremium(initialProfile?.subscription_type))
  const todaySnapshot = useTodaySnapshot(children, settings)
  useAppBadge(badgeCountForToday(todaySnapshot))
  const [editingChild, setEditingChild] = useState<Child | null>(null)

  // Vacation mode (migration 019): the live window rides on family_settings
  // and is read loosely, so a pre-migration row simply means "no vacation".
  // Only a window covering TODAY changes the dashboard; an expired or future
  // one leaves everything as-is.
  const vacationWindow = vacationWindowFromSettings(settings)
  const onVacationToday = vacationWindow ? isOnVacation(new Date(), [vacationWindow]) : false

  const handleEndVacation = async () => {
    if (!vacationWindow) return
    try {
      type FamilySettingsRow = Database['public']['Tables']['family_settings']['Row']
      await updateSettings({
        vacation_starts_on: null,
        vacation_ends_on: null,
      } as unknown as Partial<FamilySettingsRow>)
      // History stays, but records the vacation actually taken (best-effort).
      void trimVacationHistory(settings?.user_id ?? initialUser.id, vacationWindow)
      toast.success('Vacation ended. Chores are due again today.')
    } catch {
      toast.error('Could not end the vacation. Try again.')
    }
  }

  const detectDarkMode = () =>
    typeof window !== 'undefined' &&
    (document.documentElement.classList.contains('dark') ||
     document.documentElement.getAttribute('data-theme') === 'dark')

  const [isDarkHeader, setIsDarkHeader] = useState(() => detectDarkMode())
  const [activeTab, setActiveTab] = useState<'chores' | 'routines'>('chores')
  const [openRoutineBuilderTrigger, setOpenRoutineBuilderTrigger] = useState(false)
  // Fresh Start: which template the next new routine starts from, and a key
  // bump that remounts the chore views after starter chores land.
  const [routineTemplateRequest, setRoutineTemplateRequest] = useState<string | null>(null)
  const [choresVersion, setChoresVersion] = useState(0)
  const [freshStartOpen, setFreshStartOpen] = useState(false)

  const THEME_EMOJIS: Record<string, string> = {
    christmas: '🎄', halloween: '🎃', easter: '🐰', summer: '☀️',
    spring: '🌸', fall: '🍂', winter: '❄️', valentine: '💕',
    stPatricks: '☘️', thanksgiving: '🦃', newYear: '🎉',
    ocean: '🌊', sunset: '🌅',
  }

  const customTheme = themeSettings

  // Accent sticky header in light mode (iOS-like white type on themed fill).
  // Dark mode stays neutral — white-on-accent fights the dark chrome.
  const headerInk = isDarkHeader
    ? { color: 'var(--text-primary)', logo: 'white' as const, onAccent: false }
    : {
        color: 'var(--hero-foreground, var(--primary-foreground))',
        logo: 'white' as const,
        onAccent: true,
      }
  const settingsButtonColor = isDarkHeader ? 'black' : 'white'
  const headerEmoji = customTheme?.seasonalTheme
    ? (THEME_EMOJIS[customTheme.seasonalTheme] ?? '⭐')
    : '⭐'

  const [isNavOpen, setIsNavOpen] = useState(false)

  // Android shell (Capacitor WebView): app-style chrome. The settings dialog
  // state is lifted here so the header gear and the bottom tab bar drive the
  // same dialog, and the Insights tab can deep-open the insights section.
  const isShell = useAndroidShell()
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [settingsTab, setSettingsTab] = useState<SettingsTab>('family')

  // Deep-open a settings tab from anywhere on the page (the add-child and
  // add-chore modals use this to land upgraders directly on Billing).
  useEffect(() => {
    const onOpenSettings = (e: Event) => {
      const detail = (e as CustomEvent).detail as { tab?: SettingsTab; source?: string } | undefined
      if (detail?.tab) setSettingsTab(detail.tab)
      setIsSettingsOpen(true)
      // Every upgrade prompt opens Billing with its reason; remember which.
      if (detail?.tab === 'billing' && detail.source) {
        // Read at event time: this effect runs once, so `isShell` here would
        // be the first render's value (false before the shell is detected).
        void logPaywallOpen(detail.source, isAndroidShell() ? 'android' : 'web')
      }
    }
    window.addEventListener('chorestar:open-settings', onOpenSettings)
    return () => window.removeEventListener('chorestar:open-settings', onOpenSettings)
  }, [])

  // ...and from a link: /dashboard?settings=billing (the logged-in home's
  // upgrade button, emails). The param is dropped once honored so a refresh
  // doesn't reopen the dialog.
  useEffect(() => {
    const url = new URL(window.location.href)
    const tab = url.searchParams.get('settings') as SettingsTab | null
    const tabs: SettingsTab[] = ['family', 'chores', 'rewards', 'appearance', 'insights', 'downloads', 'billing', 'account']
    if (!tab || !tabs.includes(tab)) return
    setSettingsTab(tab)
    setIsSettingsOpen(true)
    if (tab === 'billing') void logPaywallOpen('home_upgrade', isAndroidShell() ? 'android' : 'web')
    url.searchParams.delete('settings')
    window.history.replaceState(null, '', url.pathname + url.search + url.hash)
  }, [])

  // Which of the five shell tabs is lit. A settings tab wins while the dialog
  // is open, because that is what the person is looking at.
  const activeShellTab: ShellTab = isSettingsOpen
    ? settingsTab === 'insights'
      ? 'stats'
      : settingsTab === 'family'
        ? 'family'
        : 'settings'
    : selectedChildId && activeTab === 'chores'
      ? 'chores'
      : 'home'

  const showFamily = () => {
    if (selectedChildId) void todaySnapshot.refresh()
    setSelectedChildId(null)
  }

  const handleShellTab = (tab: ShellTab) => {
    if (tab === 'home') {
      // Back to the dashboard root: family overview, top of page.
      setIsSettingsOpen(false)
      showFamily()
      window.scrollTo({ top: 0, behavior: 'smooth' })
      return
    }
    if (tab === 'family') {
      // The children live in the Family settings tab, behind Edit Children.
      setSettingsTab('family')
      setIsSettingsOpen(true)
      return
    }
    if (tab === 'chores') {
      // A child's chores, which is what the iOS tab shows. Falls back to the
      // first child so the tab always lands somewhere.
      setIsSettingsOpen(false)
      setActiveTab('chores')
      if (!selectedChildId && children.length > 0) setSelectedChildId(children[0].id)
      requestAnimationFrame(() => {
        document.getElementById('tab-panel-chores')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
      return
    }
    if (tab === 'stats') {
      setSettingsTab('insights')
      setIsSettingsOpen(true)
      return
    }
    // Settings proper: never land on insights or family, those are their own tabs.
    if (settingsTab === 'insights' || settingsTab === 'family') setSettingsTab('chores')
    setIsSettingsOpen(true)
  }

  const handleAddRoutine = () => startRoutine(null)
  /** Opens a new routine, from a template when Fresh Start picked one. */
  const startRoutine = (templateName: string | null) => {
    setRoutineTemplateRequest(templateName)
    setActiveTab('routines')
    setOpenRoutineBuilderTrigger(true)
  }

  // A feature suggested by the discover or trial card: open where it lives.
  const [inTrial, setInTrial] = useState(false)
  const [kidDeviceOpen, setKidDeviceOpen] = useState(false)
  // The header button and drawer speak to all the kids; the discover tip to one.
  const [kidDeviceForAll, setKidDeviceForAll] = useState(false)
  const openKidLogin = () => {
    setIsNavOpen(false)
    setKidDeviceForAll(true)
    setKidDeviceOpen(true)
  }
  const openFeature = (id: FeatureId) => {
    const firstKid = children[0]
    if (id === 'kid_login') {
      if (firstKid) setEditingChild(firstKid)
    } else if (id === 'kid_device') {
      setKidDeviceForAll(false)
      setKidDeviceOpen(true)
    } else if (id === 'routines') {
      if (!selectedChildId && firstKid) setSelectedChildId(firstKid.id)
      handleAddRoutine()
    } else if (id === 'shared_chores') {
      // Add Chore under a kid, where the rotating / bonus options live.
      if (!selectedChildId && firstKid) setSelectedChildId(firstKid.id)
      setActiveTab('chores')
      setAddChoreRequest(n => n + 1)
    } else if (id === 'challenges') {
      showFamily()
      setTimeout(() => document.getElementById('family-challenges-title')?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50)
    } else {
      setSettingsTab(id === 'money_jars' ? 'rewards' : 'family')
      setIsSettingsOpen(true)
    }
  }

  // App shortcut (manifest.json): /dashboard?action=new-chore lands on a
  // child's chores with Add Chore open. Waits for children so there is
  // someone to add it for; with none, the getting-started card takes over.
  const [addChoreRequest, setAddChoreRequest] = useState(0)
  // /dashboard?fresh-start=1 (Year in Review page, New Year email) opens Fresh Start.
  useEffect(() => {
    if (isLoading) return
    const params = new URLSearchParams(window.location.search)
    if (params.get('fresh-start') !== '1') return
    window.history.replaceState(null, '', '/dashboard')
    if (children.length > 0) setFreshStartOpen(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading])

  useEffect(() => {
    if (isLoading) return
    const params = new URLSearchParams(window.location.search)
    if (params.get('action') !== 'new-chore') return
    window.history.replaceState(null, '', '/dashboard')
    if (children.length === 0) return
    if (!selectedChildId) setSelectedChildId(children[0].id)
    setActiveTab('chores')
    setAddChoreRequest(n => n + 1)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoading])

  useEffect(() => {
    setIsDarkHeader(detectDarkMode())
  }, [settings])

  if (isLoading) {
    return <LoadingScreen />
  }

  return (
    <div className="min-h-screen relative" style={{ background: 'var(--gradient-bg)' }}>
      {/* Ambient aurora backdrop — theme-tinted, purely decorative */}
      <AmbientBackground />

      {/* Header — accent fill + white-preferring ink in light mode (a11y-safe) */}
      <header
        className={`sticky top-0 z-50 border-b ${
          headerInk.onAccent
            ? 'border-white/15'
            : 'border-black/[0.06] dark:border-white/[0.08]'
        }`}
        style={{
          backgroundColor: headerInk.onAccent
            ? 'var(--hero-fill, var(--primary-fill))'
            : 'var(--card-bg)',
          color: headerInk.color,
        }}
      >
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {/* Hamburger - all screen sizes (mobile users need nav + sign out) */}
              <button
                type="button"
                onClick={() => setIsNavOpen(prev => !prev)}
                aria-label="Toggle navigation"
                className={`inline-flex items-center justify-center w-11 h-11 rounded-lg transition-colors ${
                  headerInk.onAccent
                    ? 'hover:bg-white/15 active:bg-white/25'
                    : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.08] active:bg-black/[0.08] dark:active:bg-white/[0.12]'
                }`}
                style={{ color: headerInk.color }}
              >
                <Menu className="w-5 h-5" />
              </button>
              <h1 className="text-2xl font-bold tracking-tight flex items-center">
                {customTheme?.seasonalTheme
                  ? <span className="mr-1">{headerEmoji}</span>
                  : <ChoreStarLogo size={28} className="mr-1" variant={headerInk.logo} />
                }
                <span style={{ color: headerInk.color }}>
                  ChoreStar
                </span>
              </h1>
            </div>
            <div className="flex items-center gap-1">
            {/* Always here, unlike the setup card's link: getting a kid signed in. */}
            <button
              type="button"
              onClick={openKidLogin}
              aria-label="Kid login"
              data-testid="header-kid-login"
              className={`inline-flex items-center justify-center gap-2 min-w-11 h-11 px-3 rounded-lg text-sm font-semibold transition-colors ${
                headerInk.onAccent
                  ? 'hover:bg-white/15 active:bg-white/25'
                  : 'hover:bg-black/[0.05] dark:hover:bg-white/[0.08] active:bg-black/[0.08] dark:active:bg-white/[0.12]'
              }`}
              style={{ color: headerInk.color }}
            >
              <Tablet className="w-5 h-5" aria-hidden />
              <span className="hidden sm:inline">Kid login</span>
            </button>
            <SettingsMenu
              buttonColor={settingsButtonColor}
              onLogout={handleLogout}
              open={isSettingsOpen}
              onOpenChange={setIsSettingsOpen}
              tab={settingsTab}
              onTabChange={setSettingsTab}
            />
            </div>
          </div>
        </div>
      </header>

      {/* Slide-out nav drawer - all screen sizes */}
      {isNavOpen && (
        <div className="fixed inset-0 z-[60]">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setIsNavOpen(false)}
          />
          <nav
            className="absolute top-0 left-0 h-full w-72 shadow-2xl border-r flex flex-col animate-slide-in-left"
            style={{
              background: 'var(--card-bg)',
              borderColor: 'hsl(var(--border))',
            }}
          >
            {/* Drawer header */}
            <div className="flex items-center justify-between px-5 py-4 border-b" style={{ borderColor: 'hsl(var(--border))' }}>
              <span className="text-lg font-bold flex items-center gap-1.5" style={{ color: 'var(--text-primary)' }}>
                {customTheme?.seasonalTheme
                  ? <span>{headerEmoji}</span>
                  : <ChoreStarLogo size={24} />
                }
                ChoreStar
              </span>
              <button
                type="button"
                onClick={() => setIsNavOpen(false)}
                aria-label="Close navigation menu"
                className="w-11 h-11 inline-flex items-center justify-center rounded-lg transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50 active:bg-gray-200 dark:active:bg-gray-600"
                style={{ color: 'var(--text-secondary)' }}
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nav items. Inside the Android shell the drawer slims down to
                functional items only: web pages (marketing home, guides,
                partners) read as "a website in a box" there. */}
            <div className="flex-1 py-3 px-3 space-y-1">
              <button
                type="button"
                onClick={openKidLogin}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50"
                style={{ color: 'var(--text-primary)' }}
              >
                <Tablet className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} aria-hidden />
                Kid login
              </button>
              {!isShell && (
                <>
                  <Link
                    href="/"
                    onClick={() => setIsNavOpen(false)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Home className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} />
                    Home
                  </Link>
                  <Link
                    href="/how-to"
                    onClick={() => setIsNavOpen(false)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <BookOpen className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} />
                    How-To Guides
                  </Link>
                  <Link
                    href="/partners"
                    onClick={() => setIsNavOpen(false)}
                    className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50"
                    style={{ color: 'var(--text-primary)' }}
                  >
                    <Handshake className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} />
                    Partners
                  </Link>
                </>
              )}
              {isAdmin && (
                <Link
                  href="/dashboard/admin"
                  onClick={() => setIsNavOpen(false)}
                  className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50"
                  style={{ color: 'var(--text-primary)' }}
                >
                  <Shield className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} />
                  Founder Admin
                </Link>
              )}

              {(!isShell || isAdmin) && (
                <div className="my-2 border-t" style={{ borderColor: 'hsl(var(--border))' }} />
              )}

              <a
                href="/support"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setIsNavOpen(false)}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50"
                style={{ color: 'var(--text-primary)' }}
              >
                <HelpCircle className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} />
                Help &amp; FAQ
              </a>
              <button
                type="button"
                onClick={() => { setIsContactOpen(true); setIsNavOpen(false) }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50"
                style={{ color: 'var(--text-primary)' }}
              >
                <Mail className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} />
                Contact Us
              </button>
              <button
                type="button"
                onClick={() => { setIsNewFeaturesOpen(true); setIsNavOpen(false) }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50"
                style={{ color: 'var(--text-primary)' }}
              >
                <Sparkles className="w-5 h-5 shrink-0" style={{ color: 'var(--primary)' }} />
                What&apos;s New
              </button>
            </div>

            {/* Sign Out at bottom */}
            <div className="px-3 py-4 border-t" style={{ borderColor: 'hsl(var(--border))' }}>
              <button
                onClick={() => { handleLogout(); setIsNavOpen(false) }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400"
              >
                <LogOut className="w-5 h-5 shrink-0" />
                Sign Out
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Main Content — extra bottom padding in the shell so nothing hides
          behind the fixed tab bar */}
      <main
        id="main-content"
        className="container mx-auto px-3 py-4 sm:px-5 sm:py-6 relative z-10"
        style={isShell ? { paddingBottom: 'calc(5.5rem + env(safe-area-inset-bottom))' } : undefined}
      >
        {children.length === 0 ? (
          <div className="mx-auto max-w-3xl">
            <FamilyBanner label="ChoreStar" title="Welcome to ChoreStar!"
              description="Add your first child to start tracking chores, rewards, and routines." />
            <Button variant="gradient" size="lg" className="font-bold" onClick={() => setIsAddChildModalOpen(true)}>
              <Plus className="w-6 h-6 mr-2" /> Add Your First Child
            </Button>
          </div>
        ) : (
          /* Flex column so CSS `order` can move sections per breakpoint:
             on phones the weekly stats drop below the chores/routines
             section (the actionable grid stays above the fold); md+ keeps
             the original order. Single instances only — WeeklyStats and
             ApprovalTray fetch internally, so duplicating them would
             double-fetch and double-subscribe. */
          <div className="flex flex-col gap-5 sm:gap-6">
            {/* Hero — today at a glance */}
            <div className="order-1">
              <DashboardHero
                familyName={initialProfile?.family_name || 'My Family'}
                done={todaySnapshot.familyDone}
                total={todaySnapshot.familyTotal}
                earnedCents={todaySnapshot.earnedTodayCents}
                isSharedMember={isSharedMember}
                children={children}
                perChild={todaySnapshot.perChild}
                selectedChildId={selectedChildId}
                onSelectChild={id => id ? setSelectedChildId(id) : showFamily()}
                onAddChild={() => setIsAddChildModalOpen(true)}
                onEditChild={setEditingChild}
                currencyCode={settings?.currency_code}
                vacation={onVacationToday && vacationWindow ? { endsOn: vacationWindow.ends_on } : null}
                onEndVacation={handleEndVacation}
              />
            </div>

            {/* Premium ending (renewal off) or ended with kids/chores paused
                over the free limits. Renders nothing otherwise. */}
            <div className="order-2 empty:hidden">
              <PlanLimitsBanner isSharedMember={isSharedMember ?? false} onKidsChanged={loadChildren} />
            </div>

            <FreshStartModal
              open={freshStartOpen}
              onOpenChange={setFreshStartOpen}
              kids={children.map((c: Child) => ({ id: c.id, name: c.name }))}
              selectedKidId={selectedChildId}
              settings={settings}
              onStartRoutine={(kidId, templateName) => {
                setFreshStartOpen(false)
                setSelectedChildId(kidId)
                startRoutine(templateName)
              }}
              onOpenGoals={() => {
                setFreshStartOpen(false)
                setSettingsTab('rewards')
                setIsSettingsOpen(true)
              }}
              onChoresAdded={() => {
                setChoresVersion(v => v + 1)
                void todaySnapshot.refresh()
              }}
            />

            <KidDeviceModal
              open={kidDeviceOpen}
              onOpenChange={setKidDeviceOpen}
              familyCode={initialProfile?.kid_login_code ?? null}
              kidName={kidDeviceForAll ? undefined : (children[0]?.name.trim().split(/\s+/)[0] ?? 'Your kid')}
            />
            {/* Setup checklist — renders only while the funnel is incomplete */}
            <div className="order-2 empty:hidden">
              <GettingStartedCard
                key={`setup-${choresVersion}`}
                kids={children}
                familyCode={initialProfile?.kid_login_code ?? null}
                isSharedMember={isSharedMember}
                todayTotal={todaySnapshot.familyTotal}
                todayDone={todaySnapshot.familyDone}
                onSelectChild={(id: string) => {
                  setSelectedChildId(id)
                  setActiveTab('chores')
                }}
                onOpenFamilySettings={() => {
                  setSettingsTab('family')
                  setIsSettingsOpen(true)
                }}
                onEditChild={setEditingChild}
                onOpenRoutineBuilder={() => {
                  // The builder lives inside a child's routine list, so pick one
                  // first or the tab renders empty.
                  if (!selectedChildId && children.length > 0) setSelectedChildId(children[0].id)
                  handleAddRoutine()
                }}
              />
            </div>

            {/* Weekly Stats — per-child drill-in only. Last on phones so the
                chore grid isn't buried under stats. */}
            {selectedChildId && (
              <div className="order-5 md:order-3">
                <WeeklyStats
                  child={children.find((c: Child) => c.id === selectedChildId)!}
                  weekStart={getWeekStart()}
                />
              </div>
            )}

            {/* Ticks waiting for a parent's OK (approval mode / photo chores).
                Renders nothing when there is nothing to review. */}
            <ApprovalTray onChanged={todaySnapshot.refresh} currencyCode={settings?.currency_code} className="order-3 md:order-4" />

            {/* A kid mid-routine: "Maya is on step 3 of 6 — Brush teeth".
                Renders nothing when no one is. */}
            <RoutineLiveCard className="order-3 md:order-4" />

            {/* Main — family overview OR selected-child tabs */}
            <div className="order-4 md:order-5">
                {!selectedChildId ? (
                  <div className="space-y-4">
                  {studio.controls}
                  <div className={`flex flex-col items-start gap-5 ${studio.stacked ? '' : 'xl:flex-row xl:gap-6'}`}>
                    <div className="w-full min-w-0 xl:flex-1">
                      <FamilyTodayChores
                        children={children}
                        today={todaySnapshot}
                        onOpenWeek={id => {
                          setSelectedChildId(id)
                          setActiveTab('chores')
                          requestAnimationFrame(() => document.getElementById('tab-chores')?.focus())
                        }}
                      />
                    </div>
                    <aside aria-label="Family challenges and pets" className={`flex w-full min-w-0 flex-col gap-5 empty:hidden ${studio.stacked ? '' : 'xl:w-1/3'}`}>
                      {studio.challenges && <FamilyChallengesCard
                        familyId={effectiveUserId}
                        kids={children}
                        timeZone={settings?.timezone}
                        currencyCode={settings?.currency_code}
                      />}
                      {studio.pets && <div className={studio.petsFirst ? 'order-first empty:hidden' : 'empty:hidden'}>
                        <FamilyPetsCard refreshKey={children.length} />
                      </div>}
                      {studio.recap && <FamilyRecap kids={children} zone={settings?.timezone} done={todaySnapshot.familyDone} />}
                    </aside>
                  </div>
                  </div>
                ) : (
                  <div className="space-y-6">
                    {/* Professional Tab Switcher + Add Routine */}
                    <div className="flex items-center gap-3 flex-wrap">
                      <div
                        role="tablist"
                        aria-label="Content type"
                        className="flex items-center gap-1 p-1.5 rounded-lg border shadow-sm w-fit"
                        style={{ background: 'var(--card-bg)', borderColor: 'hsl(var(--border))' }}
                      >
                        <button
                          role="tab"
                          aria-selected={activeTab === 'chores'}
                          aria-controls="tab-panel-chores"
                          id="tab-chores"
                          onClick={() => setActiveTab('chores')}
                          className={`flex items-center gap-2 px-5 py-2.5 rounded-md font-semibold text-sm transition-all ${
                            activeTab === 'chores'
                              ? 'accent-fill shadow-md'
                              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                          }`}
                        >
                          <ListTodo className="w-4 h-4" aria-hidden="true" />
                          Chores
                        </button>
                        <button
                          role="tab"
                          aria-selected={activeTab === 'routines'}
                          aria-controls="tab-panel-routines"
                          id="tab-routines"
                          onClick={() => setActiveTab('routines')}
                          className={`flex items-center gap-2 px-5 py-2.5 rounded-md font-semibold text-sm transition-all ${
                            activeTab === 'routines'
                              ? 'accent-fill shadow-md'
                              : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/50'
                          }`}
                        >
                          <Repeat className="w-4 h-4" aria-hidden="true" />
                          Routines
                        </button>
                      </div>
                      {activeTab === 'routines' && (
                        <Button
                          onClick={handleAddRoutine}
                          size="sm"
                          variant="outline"
                          className="gap-2 font-semibold"
                          style={{ borderColor: 'var(--primary)', color: 'var(--primary)' }}
                        >
                          <Plus className="w-4 h-4" />
                          Add Routine
                        </Button>
                      )}
                    </div>

                    {/* Tab Content */}
                    <div
                      role="tabpanel"
                      id="tab-panel-chores"
                      aria-labelledby="tab-chores"
                      hidden={activeTab !== 'chores'}
                    >
                      <ChoreList
                        key={`chores-${selectedChildId}-${choresVersion}`}
                        childId={selectedChildId}
                        userId={effectiveUserId}
                        iconTint={children.find((c: Child) => c.id === selectedChildId)?.avatar_color}
                        childName={children.find((c: Child) => c.id === selectedChildId)?.name}
                        addChoreRequest={addChoreRequest}
                      />
                    </div>
                    <div
                      role="tabpanel"
                      id="tab-panel-routines"
                      aria-labelledby="tab-routines"
                      hidden={activeTab !== 'routines'}
                    >
                      <RoutineList
                        childId={selectedChildId}
                        childName={children.find((c: Child) => c.id === selectedChildId)?.name}
                        defaultRewardCents={settings?.daily_reward_cents || 7}
                        openRoutineBuilderTrigger={openRoutineBuilderTrigger}
                        onRoutineBuilderTriggerConsumed={() => setOpenRoutineBuilderTrigger(false)}
                        routineTemplateName={routineTemplateRequest}
                      />
                    </div>
                  </div>
                )}
            </div>
            {/* Year in Review, Dec 15 to Jan 31, for families with a recap. */}
            <div className="order-6 empty:hidden">
              <YearReviewCard />
            </div>
            {children.length > 0 && (
              <div className="order-6 empty:hidden">
                <FreshStartCard onOpen={() => setFreshStartOpen(true)} />
              </div>
            )}
            {/* The free week: day N of 7, what they've done, one Premium
                feature to try. Renders nothing outside a trial. */}
            <div className="order-6 empty:hidden">
              <TrialCard onAction={openFeature} onTrial={setInTrial} />
            </div>

            {/* One untried feature at a time, once setup is done. Renders
                nothing until the getting-started card has retired, or
                during a trial, when the trial card offers the feature. */}
            <div className={`order-6 empty:hidden ${inTrial ? 'hidden' : ''}`}>
              <DiscoverCard
                isSharedMember={isSharedMember ?? false}
                onAction={openFeature}
              />
            </div>

          </div>
        )}
        <div className="mt-6 empty:hidden"><IosAppBanner /></div>
      </main>

      {/* App-style bottom tab bar — Android shell only (self-gating), and
          only here on the parent dashboard, never on kid-mode routes */}
      <ShellTabBar active={activeShellTab} onSelect={handleShellTab} />

      {/* Add Child Modal */}
      <AddChildModal
        familyId={effectiveUserId ?? initialUser?.id}
        open={isAddChildModalOpen}
        onOpenChange={setIsAddChildModalOpen}
        onSuccess={() => {
          setIsAddChildModalOpen(false)
          loadChildren()
        }}
      />

      {/* Edit Child Modal — opened from the pencil on the hero's selected ring */}
      {editingChild && (
        <EditChildModal
          child={editingChild}
          open={!!editingChild}
          onOpenChange={(open: boolean) => !open && setEditingChild(null)}
          onSuccess={() => {
            setEditingChild(null)
            loadChildren()
          }}
          onRefresh={loadChildren}
        />
      )}

      {/* FAQ Modal */}
      <FAQModal
        open={isFAQOpen}
        onOpenChange={setIsFAQOpen}
      />

      {/* New Features Modal */}
      <NewFeaturesModal
        open={isNewFeaturesOpen}
        onOpenChange={setIsNewFeaturesOpen}
      />

      {/* Contact Modal */}
      <ContactModal
        open={isContactOpen}
        onOpenChange={setIsContactOpen}
      />

      {/* Seasonal Suggestions Modal */}
      <SeasonalSuggestionsModal
        open={isSeasonalSuggestionsOpen}
        onOpenChange={setIsSeasonalSuggestionsOpen}
        childId={selectedChildId}
        userId={effectiveUserId}
        onSuccess={loadChildren}
      />

      <OnboardingWizard
        open={showOnboarding}
        onOpenChange={setShowOnboarding}
        onComplete={handleOnboardingComplete}
      />
    </div>
  )
}
