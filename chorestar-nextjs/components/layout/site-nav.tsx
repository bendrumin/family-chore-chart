'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import dynamic from 'next/dynamic'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { GRADIENT_TEXT, ACCENT_SURFACE_STYLE } from '@/lib/constants/brand'
import {
  Menu, X, Home, LayoutDashboard, BookOpen, Handshake,
  HelpCircle, Mail, Sparkles, LogOut, Tablet,
} from 'lucide-react'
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

  const drawerRef = useRef<HTMLElement>(null)
  const hamburgerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data: { user } }) => {
      setIsLoggedIn(!!user)
    }).catch(() => {
      setIsLoggedIn(false)
    })
  }, [])

  // Focus trap and keyboard handling for drawer
  useEffect(() => {
    if (!isNavOpen) return

    const drawer = drawerRef.current
    if (!drawer) return

    const focusableEls = drawer.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
    const firstEl = focusableEls[0]
    const lastEl = focusableEls[focusableEls.length - 1]

    firstEl?.focus()

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setIsNavOpen(false)
        hamburgerRef.current?.focus()
        return
      }

      if (e.key !== 'Tab') return

      if (e.shiftKey) {
        if (document.activeElement === firstEl) {
          e.preventDefault()
          lastEl?.focus()
        }
      } else {
        if (document.activeElement === lastEl) {
          e.preventDefault()
          firstEl?.focus()
        }
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [isNavOpen])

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
        <div className="container mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            {isLoggedIn && (
              <button
                ref={hamburgerRef}
                type="button"
                onClick={() => setIsNavOpen(prev => !prev)}
                aria-label="Toggle navigation"
                aria-expanded={isNavOpen}
                className="inline-flex items-center justify-center w-11 h-11 rounded-lg transition-colors hover:bg-white/15 active:bg-white/25 dark:hover:bg-white/[0.08] dark:active:bg-white/[0.12]"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            {isLoggedIn ? (
              <Link href="/" className="text-xl font-black flex items-center gap-1.5">
                <ChoreStarLogo size={28} variant="white" /> <span className="max-[479px]:sr-only">ChoreStar</span>
              </Link>
            ) : (
              <Link href="/" className="text-xl font-black flex items-center gap-1.5" style={GRADIENT_TEXT}>
                <ChoreStarLogo size={28} /> ChoreStar
              </Link>
            )}
          </div>
          <div className="flex items-center gap-2 lg:gap-3">
            {isLoggedIn === false && (
              <div className="hidden md:flex items-center gap-2 lg:gap-4 text-sm font-medium text-gray-600 dark:text-gray-300">
                <Link href="/compare" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Compare
                </Link>
                <Link href="/how-to" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  How-to
                </Link>
                <Link href="/faq" className="hover:text-indigo-600 dark:hover:text-indigo-400">FAQ</Link>
                <Link href="/blog" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Blog
                </Link>
                <Link href="/partners" className="hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors">
                  Partners
                </Link>
              </div>
            )}
            {isLoggedIn !== null && (
              <Link
                href="/kid-login"
                data-testid="nav-kid-login"
                className={`items-center gap-1.5 px-2 sm:px-2.5 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap transition-colors ${
                  isLoggedIn
                    ? 'inline-flex hover:bg-white/15 dark:hover:bg-white/[0.08]'
                    // Logged out on a small phone, Sign In + Sign Up fill the bar; the hero has the link.
                    : 'hidden min-[400px]:inline-flex text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800'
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
                  className="inline-flex items-center justify-center px-2.5 sm:px-3 py-1.5 rounded-lg text-sm font-semibold whitespace-nowrap text-gray-700 dark:text-gray-200 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  className="inline-flex items-center justify-center px-3.5 py-1.5 rounded-lg text-sm font-semibold text-white whitespace-nowrap transition-all hover:opacity-90 hover:shadow-md"
                  style={ACCENT_SURFACE_STYLE}
                >
                  <span className="sm:hidden md:inline lg:hidden">Sign Up</span>
                  <span className="hidden sm:inline md:hidden lg:inline">Create Account</span>
                </Link>
              </>
            )}
          </div>
        </div>
        {isLoggedIn === false && (
          <div className="flex justify-center gap-5 border-t border-gray-100 text-sm font-semibold text-gray-700 md:hidden dark:border-gray-800 dark:text-gray-200">
            <Link className="py-3" href="/how-to">How-to guides</Link>
            <Link className="py-3" href="/faq">FAQ</Link>
            <Link className="py-3" href="/support">Support</Link>
            <Link className="py-3" href="/blog">Blog</Link>
          </div>
        )}
      </nav>

      {/* Slide-out nav drawer for logged-in users */}
      {isLoggedIn && isNavOpen && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="absolute inset-0 bg-black/30 backdrop-blur-sm"
            onClick={() => setIsNavOpen(false)}
          />
          <nav
            ref={drawerRef}
            aria-label="Site navigation"
            className="absolute top-0 left-0 h-full w-72 shadow-2xl border-r flex flex-col bg-white dark:bg-gray-900 border-gray-200 dark:border-gray-700"
          >
            {/* Drawer header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-gray-700">
              <span className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
                <ChoreStarLogo size={24} /> ChoreStar
              </span>
              <button
                type="button"
                onClick={() => { setIsNavOpen(false); hamburgerRef.current?.focus() }}
                aria-label="Close navigation menu"
                className="w-11 h-11 inline-flex items-center justify-center rounded-lg transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50 active:bg-gray-200 dark:active:bg-gray-600 text-gray-500 dark:text-gray-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Nav items */}
            <div className="flex-1 py-3 px-3 space-y-1 overflow-y-auto">
              <NavLink href="/" icon={<Home className="w-5 h-5 shrink-0" />} label="Home" onClick={() => setIsNavOpen(false)} />
              <NavLink href="/dashboard" icon={<LayoutDashboard className="w-5 h-5 shrink-0" />} label="Dashboard" onClick={() => setIsNavOpen(false)} />
              <NavLink href="/kid-login" icon={<Tablet className="w-5 h-5 shrink-0" />} label="Kid login" onClick={() => setIsNavOpen(false)} />
              <NavLink href="/how-to" icon={<BookOpen className="w-5 h-5 shrink-0" />} label="How-to guides" onClick={() => setIsNavOpen(false)} />
              <NavLink href="/blog" icon={<BookOpen className="w-5 h-5 shrink-0" />} label="Blog" onClick={() => setIsNavOpen(false)} />
              <NavLink href="/partners" icon={<Handshake className="w-5 h-5 shrink-0" />} label="Partners" onClick={() => setIsNavOpen(false)} />

              <div className="my-2 border-t border-gray-200 dark:border-gray-700" role="separator" />

              <NavLink href="/faq" icon={<HelpCircle className="w-5 h-5 shrink-0" />} label="FAQ & Help" onClick={() => setIsNavOpen(false)} />
              <NavButton icon={<Mail className="w-5 h-5 shrink-0" />} label="Contact Us" onClick={() => { setIsContactOpen(true); setIsNavOpen(false) }} />
              <NavButton icon={<Sparkles className="w-5 h-5 shrink-0" />} label="What's New" onClick={() => { setIsNewFeaturesOpen(true); setIsNavOpen(false) }} />
            </div>

            {/* Sign Out at bottom */}
            <div className="px-3 py-4 border-t border-gray-200 dark:border-gray-700">
              <button
                onClick={() => { handleLogout(); setIsNavOpen(false) }}
                className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 dark:text-red-400"
              >
                <LogOut className="w-5 h-5 shrink-0" aria-hidden="true" />
                Sign Out
              </button>
            </div>
          </nav>
        </div>
      )}

      {/* Modals */}
      <NewFeaturesModal open={isNewFeaturesOpen} onOpenChange={setIsNewFeaturesOpen} />
      <ContactModal open={isContactOpen} onOpenChange={setIsContactOpen} />
    </>
  )
}

function NavLink({ href, icon, label, onClick }: { href: string; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <Link
      href={href}
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50 text-gray-800 dark:text-gray-200"
    >
      <span className="text-indigo-600 dark:text-indigo-400" aria-hidden="true">{icon}</span>
      {label}
    </Link>
  )
}

function NavButton({ icon, label, onClick }: { icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors hover:bg-gray-100 dark:hover:bg-gray-700/50 text-gray-800 dark:text-gray-200"
    >
      <span className="text-indigo-600 dark:text-indigo-400" aria-hidden="true">{icon}</span>
      {label}
    </button>
  )
}
