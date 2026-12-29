'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { GRADIENT_TEXT, ACCENT_SURFACE_STYLE } from '@/lib/constants/brand'
import { Menu, Home, LayoutDashboard, BookOpen, Handshake, Newspaper, ChevronDown,
  HelpCircle, Mail, Sparkles, Tablet, Palette, CreditCard, LogIn, Scale, LifeBuoy } from 'lucide-react'
import { MenuItem, NavigationDrawer, MenuGroup } from './navigation-drawer'

import { ChoreStarLogo } from '@/components/brand/logo'
import { applyThemeMode, clearStoredThemeMode, clearStoredThemeVars } from '@/lib/utils/theme-mode'

const NewFeaturesModal = dynamic(() => import('@/components/help/new-features-modal').then(m => ({ default: m.NewFeaturesModal })), { ssr: false })
const ContactModal = dynamic(() => import('@/components/help/contact-modal').then(m => ({ default: m.ContactModal })), { ssr: false })

export function SiteNav() {
  const router = useRouter()
  const [isLoggedIn, setIsLoggedIn] = useState<boolean | null>(null)
  const [isNavOpen, setIsNavOpen] = useState(false)
  const [isContactOpen, setIsContactOpen] = useState(false)
  const [isNewFeaturesOpen, setIsNewFeaturesOpen] = useState(false)

  const close = () => setIsNavOpen(false)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      setIsLoggedIn(!!user)
    }).catch(() => {
      setIsLoggedIn(false)
    })
  }, [])

  const handleLogout = useCallback(async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    clearStoredThemeMode()
    clearStoredThemeVars()
    applyThemeMode('auto')
    router.push('/login')
    router.refresh()
  }, [router])

  return (
    <>
      {/* Signed in, the header matches the dashboard's: the family's theme
          fill with its readable ink in light mode, a neutral card in dark.
          Logged-out visitors (no family theme) keep the brand header. */}
      <nav
        aria-label="Main navigation"
        className={`w-full sticky top-0 z-50 border-b ${
          isLoggedIn
            ? 'border-white/15 dark:border-white/[0.08] bg-[var(--hero-fill,var(--primary-fill))] dark:bg-[var(--card-bg)] text-[var(--hero-foreground,var(--primary-foreground))] dark:text-[var(--text-primary)]'
            : 'bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border-gray-200 dark:border-gray-700'
        }`}
      >
        <div className="family-frame py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            {isLoggedIn !== null && (
              <button
                type="button"
                onClick={() => setIsNavOpen(prev => !prev)}
                aria-label="Toggle navigation"
                aria-expanded={isNavOpen}
                className={`inline-flex items-center justify-center size-11 rounded-lg ${isLoggedIn ? 'hover:bg-white/15' : 'md:hidden hover:bg-gray-100 dark:hover:bg-white/10'}`}
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            {isLoggedIn ? (
              <Link href="/" className="text-xl font-black flex items-center gap-1.5">
                <ChoreStarLogo size={28} variant="white" /> <span className="max-[479px]:sr-only">ChoreStar</span>
              </Link>
            ) : (
              <Link href="/" className="text-lg font-black flex items-center gap-1.5 lg:text-xl" style={GRADIENT_TEXT}>
                <ChoreStarLogo size={28} /> <span className="max-[479px]:sr-only">ChoreStar</span>
              </Link>
            )}
          </div>
          <div className="flex items-center gap-2 lg:gap-3">
            {isLoggedIn === false && (
              <div className="hidden md:flex items-center gap-3 lg:gap-6 text-sm font-semibold text-gray-700 dark:text-gray-200">
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a plain <a> keeps the #anchor scroll across pages (363914c) */}
                <a href="/#features">Features</a>
                <Link href="/themes">Themes</Link>
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- a plain <a> keeps the #anchor scroll across pages (363914c) */}
                <a href="/#pricing">Pricing</a>
                <Resources />
              </div>
            )}
            {isLoggedIn !== null && (
              <Link
                href="/kid-login"
                data-testid="nav-kid-login"
                className={`items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  isLoggedIn
                    ? 'inline-flex hover:bg-white/15 dark:hover:bg-white/[0.08]'
                    : 'inline-flex md:max-lg:px-1 text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                <Tablet className="w-4 h-4 hidden sm:block" aria-hidden />
                Kid Login
              </Link>
            )}
            {isLoggedIn === true && (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg text-sm font-semibold transition-all bg-white/20 hover:bg-white/30 dark:bg-[var(--primary-fill)] dark:hover:bg-[var(--primary-fill-hover)] dark:text-[var(--primary-foreground)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-white/60 dark:focus-visible:ring-[var(--primary)]"
              >
                Dashboard
              </Link>
            )}
            {isLoggedIn === false && (
              <>
                <Link
                  href="/login"
                  className="hidden min-[370px]:inline-flex items-center justify-center px-1.5 lg:px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center px-2.5 lg:px-3.5 py-1.5 rounded-lg text-sm font-semibold text-white whitespace-nowrap transition-all hover:opacity-90 hover:shadow-md"
                  style={ACCENT_SURFACE_STYLE}
                >
                  Start Free
                </Link>
              </>
            )}
          </div>
        </div>
      </nav>

      {isNavOpen && (
        <NavigationDrawer close={close} logout={isLoggedIn ? handleLogout : undefined}>
          {isLoggedIn ? <>
            <MenuItem close={close} item={{ label: 'Home', icon: Home, href: '/' }} />
            <MenuItem close={close} item={{ label: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' }} />
          </> : <MenuItem close={close} item={{ label: 'Sign In', icon: LogIn, href: '/login' }} />}
          <MenuItem close={close} item={{ label: 'Kid Login', icon: Tablet, href: '/kid-login' }} />
          {!isLoggedIn && <MenuGroup title="Explore" open>
            <MenuItem close={close} item={{ label: 'Features', icon: Sparkles, href: '/#features' }} />
            <MenuItem close={close} item={{ label: 'Themes', icon: Palette, href: '/themes' }} />
            <MenuItem close={close} item={{ label: 'Pricing', icon: CreditCard, href: '/#pricing' }} />
          </MenuGroup>}
          <MenuGroup title="Resources" open>
            <ResourceLinks close={close} />
            {isLoggedIn && <>
              <MenuItem close={close} item={{ label: 'Contact Us', icon: Mail, action: () => setIsContactOpen(true) }} />
              <MenuItem close={close} item={{ label: "What's New", icon: Sparkles, action: () => setIsNewFeaturesOpen(true) }} />
            </>}
          </MenuGroup>
        </NavigationDrawer>
      )}

      {/* Modals */}
      <NewFeaturesModal open={isNewFeaturesOpen} onOpenChange={setIsNewFeaturesOpen} />
      <ContactModal open={isContactOpen} onOpenChange={setIsContactOpen} />
    </>
  )
}

function ResourceLinks({ close }: { close: () => void }) {
  return <>
    <MenuItem close={close} item={{ label: 'How-to guides', icon: BookOpen, href: '/how-to' }} />
    <MenuItem close={close} item={{ label: 'FAQ', icon: HelpCircle, href: '/faq' }} />
    <MenuItem close={close} item={{ label: 'Support', icon: LifeBuoy, href: '/support' }} />
    <MenuItem close={close} item={{ label: 'Blog', icon: Newspaper, href: '/blog' }} />
    <MenuItem close={close} item={{ label: 'Compare ChoreStar', icon: Scale, href: '/compare' }} />
    <MenuItem close={close} item={{ label: 'Partners', icon: Handshake, href: '/partners' }} />
  </>
}

function Resources() {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])
  return (
    <div ref={root} className="relative" onBlur={e => {
      if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
    }} onKeyDown={e => {
      if (e.key === 'Escape') {
        setOpen(false)
        root.current?.querySelector('button')?.focus()
      }
    }}>
      <button type="button" aria-expanded={open} className="flex items-center gap-1 py-2" onClick={() => setOpen(!open)}>
        Resources <ChevronDown size={15} aria-hidden className={open ? 'rotate-180' : ''} />
      </button>
      {open && <div className="absolute right-0 top-full mt-2 max-h-[75vh] w-60 overflow-auto rounded-2xl border border-gray-200 bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-gray-900">
        <ResourceLinks close={() => setOpen(false)} />
      </div>}
    </div>
  )
}
