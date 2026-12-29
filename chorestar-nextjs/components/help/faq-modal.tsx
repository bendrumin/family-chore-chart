'use client'

import Link from 'next/link'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { FAQBrowser } from './faq-browser'
import { HelpCircle, BookOpen } from 'lucide-react'

interface FAQModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function FAQModal({ open, onOpenChange }: FAQModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onClose={() => onOpenChange(false)}
        className="max-w-4xl max-h-[90vh] dialog-content-bg flex flex-col"
      >
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="text-3xl font-black flex items-center gap-3" style={{ color: 'var(--text-primary)' }}>
            <HelpCircle className="w-8 h-8" style={{ color: 'var(--primary)' }} />
            Help & FAQ
          </DialogTitle>
        </DialogHeader>

        <div className="my-4 min-h-0 flex-1 overflow-y-auto">
          <FAQBrowser />

          {/* How-To Guides + Contact Support */}
          <div className="flex flex-col sm:flex-row gap-3 flex-shrink-0">
            <Link
              href="/how-to"
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 flex items-center justify-center gap-2 p-4 rounded-xl border border-indigo-200 dark:border-indigo-800 font-bold hover:bg-black/[0.03] dark:hover:bg-white/[0.05] transition-colors"
              style={{ color: 'var(--text-primary)', background: 'var(--card-bg)' }}
            >
              <BookOpen className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
              <span>How-To Guides</span>
            </Link>
            <div className="flex-1 p-4 rounded-xl border border-indigo-200 dark:border-indigo-800 text-center" style={{ background: 'var(--card-bg)' }}>
              <p className="text-sm font-bold mb-2" style={{ color: 'var(--text-primary)' }}>
                Still need help?
              </p>
              <Button
                variant="gradient"
                size="sm"
                onClick={() => window.open('mailto:hi@chorestar.app', '_blank')}
                className="font-bold hover-glow"
              >
                Contact Support
              </Button>
            </div>
          </div>

        </div>

        <DialogFooter className="gap-3 flex-shrink-0 mt-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            size="lg"
            className="flex-1 font-bold"
          >
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
