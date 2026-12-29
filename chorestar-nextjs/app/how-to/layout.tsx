import type { Metadata } from 'next'
import { X_HANDLE } from '@/lib/constants/social'

export const metadata: Metadata = {
  title: 'How-To Guides & Tutorials',
  description: 'Step-by-step guides for getting the most out of ChoreStar. Set up Kid Mode in a browser on shared screens, add children and create routines.',
  keywords: [
    'ChoreStar tutorial',
    'chore chart setup',
    'kids chore app guide',
    'family chore tracker tips',
    'how to use ChoreStar',
  ],
  openGraph: {
    images: ['/og-image.png'],
    title: 'How-To Guides & Tutorials | ChoreStar',
    description: 'Step-by-step guides for setting up and using ChoreStar with your family.',
    url: 'https://chorestar.app/how-to',
  },
  twitter: {
    site: X_HANDLE,
    creator: X_HANDLE,
    card: 'summary_large_image',
    title: 'How-To Guides & Tutorials | ChoreStar',
    description: 'Step-by-step guides for setting up and using ChoreStar with your family.',
  },
  alternates: { canonical: 'https://chorestar.app/how-to' },
}

export default function HowToLayout({ children }: { children: React.ReactNode }) {
  return children
}
