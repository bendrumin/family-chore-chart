import type { Metadata, Viewport } from 'next'
import { Fraunces, Lexend } from 'next/font/google'
import './globals.css'
import { Toaster } from 'sonner'
import { QueryProvider } from '@/components/providers/query-provider'
import { GoogleAnalytics } from '@/components/analytics/google-analytics'
import { AttributionCapture } from '@/components/analytics/attribution-capture'
import { AndroidBackButton } from '@/components/analytics/android-back-button'
import { AndroidAppLinks } from '@/components/analytics/android-app-links'
import { AndroidSystemBars } from '@/components/analytics/android-system-bars'
import { KeyboardShortcutsProvider } from '@/components/keyboard-shortcuts/keyboard-shortcuts-provider'
import { ReducedMotionProvider } from '@/components/providers/reduced-motion-provider'
import { DarkModeProvider } from '@/components/providers/dark-mode-provider'
import { THEME_INIT_SCRIPT } from '@/lib/utils/theme-mode'
import { FAMILIES_LABEL } from '@/lib/constants/stats'
import { X_HANDLE } from '@/lib/constants/social'

// docs/DESIGN.md: Fraunces for headings, Lexend for body, labels and buttons.
//
// Chosen over Bricolage Grotesque and Nunito because both sat in the cluster
// of faces that every recently built site uses, so the page read as templated
// even once it stopped rendering in Inter. Fraunces carries the parent-facing
// side with some editorial warmth; Lexend was drawn to improve reading
// proficiency and is used in education, which is a real reason for a product
// children read, not a style pick. Kid mode is scoped out of the display face
// in globals.css and is unaffected.
const lexend = Lexend({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-body',
  display: 'swap',
})
const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['600', '700'],
  variable: '--font-display-face',
  display: 'swap',
})

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#6366f1' },
    { media: '(prefers-color-scheme: dark)', color: '#1f2937' },
  ],
}

export const metadata: Metadata = {
  metadataBase: new URL('https://chorestar.app'),
  alternates: {
    types: { 'application/rss+xml': 'https://chorestar.app/feed.xml' },
  },
  // Safari's native Smart App Banner — links iOS visitors to the App Store listing.
  itunes: { appId: '6761279049' },
  title: {
    default: 'ChoreStar: Chore Chart App & Allowance Tracker',
    template: '%s | ChoreStar',
  },
  description: 'The free chore chart app that turns household chores into a game kids love. Track chores, manage allowances, and reward responsibility on any device.',
  keywords: [
    'chore chart app',
    'chore tracker for kids',
    'kids chore chart',
    'allowance tracker',
    'kids reward system',
    'family chore app',
    'chore app for families',
    'household chore tracker',
    'kids responsibility app',
    'chore management app',
    'digital chore chart',
    'family activity tracker',
    'parenting app',
    'kids motivation app',
    'chore gamification',
    'family organization app',
    'kids earning tracker',
    'daily chore chart',
    'weekly chore chart',
    'interactive chore chart',
  ],
  authors: [{ name: 'ChoreStar' }],
  creator: 'ChoreStar',
  publisher: 'ChoreStar',
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://chorestar.app/',
    siteName: 'ChoreStar',
    title: 'ChoreStar: Chore Chart App & Allowance Tracker',
    description: `Free chore chart app that gamifies household tasks. Kids earn rewards, unlock achievements, and build responsibility. Works on any device, no download needed. Join ${FAMILIES_LABEL}.`,
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'ChoreStar: Make chores fun for kids',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    site: X_HANDLE,
    creator: X_HANDLE,
    title: 'ChoreStar: Chore Chart App & Allowance Tracker',
    description: `Free chore chart app that gamifies household tasks. Kids earn rewards, unlock achievements, and build responsibility. Join ${FAMILIES_LABEL}.`,
    images: ['/og-image.png'],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  manifest: '/manifest.json',
  // No `alternates` here on purpose: a root canonical is inherited by every
  // route that doesn't override it (404, auth flows, kid mode), making them
  // all claim to canonically be the homepage. The homepage sets its own.
  category: 'Family & Parenting',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en" className={`${lexend.variable} ${fraunces.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: THEME_INIT_SCRIPT,
          }}
        />
      </head>
      <body className={lexend.className}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-[var(--primary-fill)] focus:text-[color:var(--primary-foreground)] focus:rounded-lg focus:text-sm focus:font-semibold"
        >
          Skip to main content
        </a>
        <GoogleAnalytics />
        <AttributionCapture />
        <AndroidBackButton />
        <AndroidAppLinks />
        <AndroidSystemBars />
        <DarkModeProvider>
        <ReducedMotionProvider>
        <QueryProvider>
          <KeyboardShortcutsProvider>
            {children}
          </KeyboardShortcutsProvider>
          <Toaster position="top-center" richColors toastOptions={{ duration: 5000 }} />
        </QueryProvider>
        </ReducedMotionProvider>
        </DarkModeProvider>
      </body>
    </html>
  )
}
