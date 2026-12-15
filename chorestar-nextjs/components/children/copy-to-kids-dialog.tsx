'use client'

import { useEffect, useState } from 'react'
import { Copy } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'

interface CopyToKidsDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** Kid(s) the things already belong to; they are not offered. */
  excludeChildIds: string[]
  title: string
  description: string
  /** Runs the copy. Return true to close the dialog. */
  onCopy: (childIds: string[]) => Promise<boolean>
}

/**
 * "Copy to which kids?" for chores and routines. Loads the family's kids
 * itself (RLS limits it to the parent's own), all ticked by default since
 * the usual case is "my kids all do this".
 */
export function CopyToKidsDialog({ open, onOpenChange, excludeChildIds, title, description, onCopy }: CopyToKidsDialogProps) {
  const [kids, setKids] = useState<{ id: string; name: string }[] | null>(null)
  const [picked, setPicked] = useState<string[]>([])
  const [busy, setBusy] = useState(false)
  const excludeKey = excludeChildIds.join(',')

  useEffect(() => {
    if (!open) return
    setKids(null)
    let cancelled = false
    ;(async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return
      const { data } = await supabase.from('children').select('id, name').eq('user_id', user.id).order('created_at')
      if (cancelled) return
      const others = (data ?? []).filter((k) => !excludeChildIds.includes(k.id))
      setKids(others)
      setPicked(others.map((k) => k.id))
    })()
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, excludeKey])

  const submit = async () => {
    if (picked.length === 0) return
    setBusy(true)
    try {
      if (await onCopy(picked)) onOpenChange(false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)} className="dialog-content-bg max-w-md">
        <DialogHeader className="pb-2">
          <DialogTitle className="text-2xl font-black flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Copy className="w-6 h-6 text-indigo-500 dark:text-indigo-400" aria-hidden />
            {title}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>{description}</p>

        {kids === null ? (
          <p className="text-sm text-gray-500 dark:text-gray-400">Loading kids…</p>
        ) : kids.length === 0 ? (
          <p className="text-sm text-gray-600 dark:text-gray-300">Add another kid first, then you can copy to them.</p>
        ) : (
          <fieldset>
            <legend className="sr-only">Kids to copy to</legend>
            <div className="flex flex-wrap gap-2">
              {kids.map((kid) => {
                const on = picked.includes(kid.id)
                return (
                  <button
                    key={kid.id}
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => setPicked(on ? picked.filter((id) => id !== kid.id) : [...picked, kid.id])}
                    className={`rounded-full px-4 py-2 text-sm font-semibold border transition-colors ${
                      on
                        ? 'accent-fill border-transparent'
                        : 'border-gray-300 text-gray-700 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800'
                    }`}
                  >
                    {kid.name}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}

        <DialogFooter className="gap-3 mt-6">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={busy} className="flex-1 font-bold">
            Cancel
          </Button>
          <Button
            type="button"
            variant="gradient"
            onClick={submit}
            disabled={busy || !kids?.length || picked.length === 0}
            className="flex-1 font-bold"
          >
            {busy ? 'Copying…' : picked.length > 1 ? `Copy to ${picked.length} kids` : 'Copy'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
