import type { Metadata } from 'next'
import { X_HANDLE } from '@/lib/constants/social'

export const metadata: Metadata = {
  title: {
    template: '%s | ChoreStar Blog',
    // The root layout's '%s | ChoreStar' template wraps this — a full
    // 'Blog | ChoreStar' here would render 'Blog | ChoreStar | ChoreStar'.
    default: 'Chore Chart Tips for Parents',
  },
  description: 'Practical tips for parents on chore charts, morning routines, allowance systems, and raising responsible kids.',
  keywords: [
    'parenting tips',
    'chore chart ideas',
    'kids morning routine',
    'chore app for kids',
    'allowance tracker',
    'gamify chores',
    'age-appropriate chores',
    'family organization',
  ],
  openGraph: {
    images: ['/og-image.png'],
    title: 'ChoreStar Blog',
    description: 'Practical tips for parents on chore charts, morning routines, allowance systems, and raising responsible kids.',
    url: 'https://chorestar.app/blog',
    siteName: 'ChoreStar',
  },
  twitter: {
    site: X_HANDLE,
    creator: X_HANDLE,
    card: 'summary_large_image',
    title: 'ChoreStar Blog',
    description: 'Practical tips for parents on chore charts, routines, and raising responsible kids.',
  },
  alternates: {
    canonical: 'https://chorestar.app/blog',
  },
}

export default function BlogLayout({ children }: { children: React.ReactNode }) {
  return children
}
