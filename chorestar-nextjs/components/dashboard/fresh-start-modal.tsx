'use client'

import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ListChecks, PiggyBank, Repeat } from 'lucide-react'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { createClient } from '@/lib/supabase/client'
import { copyChoresToKids, openPremium } from '@/lib/chores/copy-client'
import { DEFAULT_CHORE_REWARD_CENTS } from '@/components/chores/reward-amount-input'
import { dailyRewardCents, isPerChoreMode, type EarningsSettings } from '@/lib/utils/earnings'
import { freshStartYear, kidsWithEmptyCharts, nameList, newYearTemplates, starterChores } from '@/lib/fresh-start/fresh-start'

interface Kid {
  id: string
  name: string
}

/**
 * 2027 Fresh Start: a New Year routine for a kid, a savings goal for each
 * kid (Settings > Rewards), and four starter chores for any kid whose chart
 * is empty. Opened by the dashboard card, /dashboard?fresh-start=1 (the Year
 * in Review page and the New Year email), and nothing else.
 */
export function FreshStartModal({
  open,
  onOpenChange,
  kids,
  selectedKidId,
  settings,
  onStartRoutine,
  onOpenGoals,
  onChoresAdded,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  kids: Kid[]
  selectedKidId: string | null
  settings: EarningsSettings | null | undefined
  onStartRoutine: (kidId: string, templateName: string) => void
  onOpenGoals: () => void
  onChoresAdded: () => void
}) {
  const year = freshStartYear()
  const [kidId, setKidId] = useState<string | null>(selectedKidId ?? kids[0]?.id ?? null)
  const [emptyKids, setEmptyKids] = useState<Kid[] | null>(null)
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    if (open) setKidId(selectedKidId ?? kids[0]?.id ?? null)
  }, [open, selectedKidId, kids])

  // Which kids have nothing on their chart, checked each time it opens.
  useEffect(() => {
    if (!open || kids.length === 0) return
    let active = true
    createClient()
      .from('chores')
      .select('child_id')
      .in('child_id', kids.map((k) => k.id))
      .eq('is_active', true)
      .then(({ data }) => {
        if (active) setEmptyKids(kidsWithEmptyCharts(kids, (data ?? []).map((r: { child_id: string }) => r.child_id)))
      })
    return () => {
      active = false
    }
  }, [open, kids])

  const reward = isPerChoreMode(settings) ? DEFAULT_CHORE_REWARD_CENTS : dailyRewardCents(settings)
  const firstName = (n: string) => n.trim().split(/\s+/)[0] || n

  const addStarters = async () => {
    if (!emptyKids?.length) return
    setAdding(true)
    const result = await copyChoresToKids(starterChores(reward), emptyKids.map((k) => k.id))
    setAdding(false)
    if (result.ok) {
      toast.success(`Added ${result.added} starter ${result.added === 1 ? 'chore' : 'chores'} for ${nameList(emptyKids.map((k) => firstName(k.name)))}.`)
      setEmptyKids([])
      onChoresAdded()
    } else if (result.limit) {
      toast.error(result.message, { action: { label: 'See Premium', onClick: () => openPremium('fresh_start') } })
    } else {
      toast.error(result.message)
    }
  }

  const templates = newYearTemplates()

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent onClose={() => onOpenChange(false)} className="max-w-lg max-h-[90vh] overflow-y-auto dialog-content-bg">
        <DialogHeader>
          <DialogTitle className="font-display text-2xl font-bold" style={{ color: 'var(--text-primary)' }}>
            Start {year}
          </DialogTitle>
        </DialogHeader>
        <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
          Three things that take a few minutes and make January run itself.
        </p>

        <div className="mt-4 space-y-4" data-testid="fresh-start-modal">
          <section className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <h3 className="font-semibold flex items-center gap-2 text-gray-900 dark:text-white">
              <Repeat className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden /> A New Year routine
            </h3>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">Pick one to start from. You can change every step before saving.</p>
            {kids.length > 1 && (
              <label className="mt-3 flex items-center gap-2 text-sm text-gray-700 dark:text-gray-200">
                For
                <select
                  value={kidId ?? ''}
                  onChange={(e) => setKidId(e.target.value)}
                  className="min-h-[40px] rounded-[10px] border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-2 text-gray-900 dark:text-white"
                >
                  {kids.map((k) => <option key={k.id} value={k.id}>{k.name}</option>)}
                </select>
              </label>
            )}
            <div className="mt-3 grid gap-2">
              {templates.map((t) => (
                <button
                  key={t.name}
                  type="button"
                  disabled={!kidId}
                  onClick={() => kidId && onStartRoutine(kidId, t.name)}
                  className="text-left rounded-[10px] border border-gray-200 dark:border-gray-700 px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 disabled:opacity-50"
                >
                  <div className="font-semibold text-gray-900 dark:text-white">{t.name}</div>
                  <div className="text-xs text-gray-500 dark:text-gray-400">{t.steps.map((s) => s.title).slice(0, 3).join(', ')} and {t.steps.length - 3} more</div>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-xl border border-gray-200 dark:border-gray-700 p-4">
            <h3 className="font-semibold flex items-center gap-2 text-gray-900 dark:text-white">
              <PiggyBank className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden /> A savings goal for each kid
            </h3>
            <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
              Something they want by summer. Their chores fill the progress bar.
            </p>
            <button
              type="button"
              onClick={onOpenGoals}
              className="mt-3 inline-flex items-center min-h-[44px] px-4 rounded-[10px] font-semibold border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-gray-800"
            >
              Set goals
            </button>
          </section>

          {emptyKids && emptyKids.length > 0 && (
            <section className="rounded-xl border border-gray-200 dark:border-gray-700 p-4" data-testid="fresh-start-starters">
              <h3 className="font-semibold flex items-center gap-2 text-gray-900 dark:text-white">
                <ListChecks className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden /> Starter chores
              </h3>
              <p className="mt-1 text-sm text-gray-600 dark:text-gray-300">
                {nameList(emptyKids.map((k) => firstName(k.name)))} {emptyKids.length === 1 ? 'has' : 'have'} nothing on the chart yet.
                Add four everyday ones: make your bed, dirty clothes in the hamper, clear your plate, tidy your room.
              </p>
              <button
                type="button"
                onClick={() => void addStarters()}
                disabled={adding}
                className="mt-3 inline-flex items-center min-h-[44px] px-4 rounded-[10px] font-semibold accent-fill accent-fill-hover disabled:opacity-60"
              >
                {adding ? 'Adding…' : `Add starter chores`}
              </button>
            </section>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
