'use client'

import { useLayoutEffect, useRef, type ReactNode } from 'react'
import Link from 'next/link'
import { ChevronDown, Crown, LogOut, X, type LucideIcon } from 'lucide-react'
import { ChoreStarLogo } from '@/components/brand/logo'

type Item = { label: string; icon: LucideIcon } & (
  { href: string; external?: boolean } | { action: () => void }
)

export function MenuItem({ item, close }: { item: Item; close: () => void }) {
  const content = <><item.icon size={19} aria-hidden className="shrink-0 text-[var(--primary)]" />{item.label}</>
  const style = 'flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-sm font-semibold hover:bg-gray-100 dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-indigo-500'
  if ('action' in item) {
    return <button type="button" className={style} onClick={() => { close(); item.action() }}>{content}</button>
  }
  if (item.external || item.href.includes('#')) {
    return <a className={style} href={item.href} target={item.external ? '_blank' : undefined} rel="noopener noreferrer" onClick={close}>{content}</a>
  }
  return <Link className={style} href={item.href} onClick={close}>{content}</Link>
}

export function MenuGroup({ title, open = false, children }: { title: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group border-t border-gray-200 py-1 dark:border-white/10">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between px-3 text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)] [&::-webkit-details-marker]:hidden">
        {title}<ChevronDown size={16} aria-hidden className="group-open:rotate-180" />
      </summary>
      {children}
    </details>
  )
}

export function NavigationDrawer({ close, title, premium, logout, children }: {
  close: () => void
  title?: string
  premium?: boolean
  logout?: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useLayoutEffect(() => {
    const dialog = ref.current!
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    return () => {
      dialog.close()
      document.body.style.overflow = previous
    }
  }, [])

  return (
    <dialog ref={ref} aria-label="Navigation menu" onCancel={close}
      onClick={event => { if (event.target === event.currentTarget) close() }}
      className="fixed inset-y-0 left-0 m-0 h-full max-h-full w-[min(22rem,92vw)] max-w-none bg-[var(--card-bg)] p-0 text-[var(--text-primary)] shadow-2xl backdrop:bg-slate-950/40 backdrop:backdrop-blur-sm">
      <nav aria-label="Site navigation" className="flex h-full flex-col">
        <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-3 dark:border-white/10">
          <ChoreStarLogo size={28} />
          <span className="min-w-0 truncate text-lg font-black">{title || 'ChoreStar'}</span>
          {premium && <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900 dark:bg-amber-900 dark:text-amber-100"><Crown size={13} aria-hidden />Premium</span>}
          <button type="button" aria-label="Close navigation menu" onClick={close} className="ml-auto grid size-11 shrink-0 place-items-center rounded-xl hover:bg-gray-100 dark:hover:bg-white/10"><X size={20} /></button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-3 py-2">{children}</div>
        {logout && <div className="border-t border-gray-200 p-3 dark:border-white/10">
          <MenuItem item={{ label: 'Sign Out', icon: LogOut, action: logout }} close={close} />
        </div>}
      </nav>
    </dialog>
  )
}
