'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { toast } from 'sonner'
import { playSound } from '@/lib/utils/sound'
import { ChevronLeft, ChevronRight, Edit2, Copy } from 'lucide-react'
import { CopyToKidsDialog } from '@/components/children/copy-to-kids-dialog'
import { copyChoresToKids, openPremium } from '@/lib/chores/copy-client'
import { copySummary } from '@/lib/chores/copy'
import { useAndroidShell } from '@/lib/utils/platform'
import { playBillingAvailable } from '@/lib/utils/play-billing-client'
import { RewardAmountInput, DEFAULT_CHORE_REWARD_CENTS } from '@/components/chores/reward-amount-input'
import { useSettings } from '@/lib/contexts/settings-context'
import { isPerChoreMode, dailyRewardCents } from '@/lib/utils/earnings'
import { splitShared, type SharedChoreFields } from '@/lib/utils/shared-chores'
import { SharedChoreBadge } from '@/components/chores/shared-chore-badge'
import type { Database } from '@/lib/supabase/database.types'

type Chore = Database['public']['Tables']['chores']['Row'] & SharedChoreFields
type Child = Database['public']['Tables']['children']['Row']

interface BulkEditChoresModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSuccess: () => void
  userId: string
}

export function BulkEditChoresModal({ open, onOpenChange, onSuccess, userId }: BulkEditChoresModalProps) {
  const [children, setChildren] = useState<Child[]>([])
  const [chores, setChores] = useState<Chore[]>([])
  const [selectedChoreIds, setSelectedChoreIds] = useState<Set<string>>(new Set())
  const [currentPage, setCurrentPage] = useState(0)
  const [isLoading, setIsLoading] = useState(false)
  const { settings } = useSettings()
  const [bulkAction, setBulkAction] = useState<'category' | 'reward' | 'delete' | null>(null)
  const [newCategory, setNewCategory] = useState('household_chores')
  const [newRewardCents, setNewRewardCents] = useState(DEFAULT_CHORE_REWARD_CENTS)
  const [showCopy, setShowCopy] = useState(false)
  const androidShell = useAndroidShell()

  const choresPerPage = 10
  const totalPages = Math.ceil(chores.length / choresPerPage)
  const currentChores = chores.slice(currentPage * choresPerPage, (currentPage + 1) * choresPerPage)

  useEffect(() => {
    if (open) {
      loadData()
    }
  }, [open, userId])

  const loadData = async () => {
    try {
      const supabase = createClient()

      // Load children
      const { data: childrenData, error: childrenError } = await supabase
        .from('children')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: true })

      if (childrenError) throw childrenError

      const children = childrenData || []
      const childIds = children.map(c => c.id)

      // Load all chores for this user's children
      let choresData: Chore[] = []
      if (childIds.length > 0) {
        const { data, error: choresError } = await supabase
          .from('chores')
          .select('*')
          .in('child_id', childIds)
          .eq('is_active', true)
          .order('created_at', { ascending: true })

        if (choresError) throw choresError
        choresData = data || []
      }

      setChildren(children)
      setChores(choresData)
    } catch (error: any) {
      console.error('Error loading data:', error)
      toast.error('Failed to load data')
    }
  }

  const toggleChoreSelection = (choreId: string) => {
    const newSelected = new Set(selectedChoreIds)
    if (newSelected.has(choreId)) {
      newSelected.delete(choreId)
    } else {
      newSelected.add(choreId)
    }
    setSelectedChoreIds(newSelected)
  }

  const selectAll = () => {
    setSelectedChoreIds(new Set(currentChores.map(c => c.id)))
  }

  const deselectAll = () => {
    setSelectedChoreIds(new Set())
  }

  const handleBulkUpdate = async () => {
    if (selectedChoreIds.size === 0) {
      toast.error('Please select at least one chore')
      return
    }

    setIsLoading(true)

    try {
      const supabase = createClient()
      const choreIds = Array.from(selectedChoreIds)
      // Shared chores (rotating/bonus) are one row per kid: change or stop
      // every copy through the server, or the rotation brings one back.
      const { plainIds, groupIds } = splitShared(chores.filter(c => selectedChoreIds.has(c.id)))
      const forGroups = async (init: (groupId: string) => [string, RequestInit]) => {
        for (const groupId of groupIds) {
          const [url, opts] = init(groupId)
          const res = await fetch(url, opts)
          if (!res.ok) {
            const data = await res.json().catch(() => null)
            throw new Error(data?.error || 'Could not update a shared chore')
          }
        }
      }
      const patchGroups = (body: Record<string, unknown>) =>
        forGroups(groupId => [
          `/api/chores/shared/${groupId}`,
          { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) },
        ])

      if (bulkAction === 'category') {
        const { error } = plainIds.length
          ? await supabase
              .from('chores')
              .update({ category: newCategory })
              .in('id', plainIds)
          : { error: null }

        if (error) throw error
        await patchGroups({ category: newCategory })
        playSound('success')
        toast.success(`Updated ${choreIds.length} chore${choreIds.length > 1 ? 's' : ''} category`)
      } else if (bulkAction === 'reward') {
        const { error } = plainIds.length
          ? await supabase
              .from('chores')
              .update({ reward_cents: newRewardCents })
              .in('id', plainIds)
          : { error: null }

        if (error) throw error
        await patchGroups({ rewardCents: newRewardCents })
        playSound('success')
        toast.success(`Updated ${choreIds.length} chore${choreIds.length > 1 ? 's' : ''} reward`)
      } else if (bulkAction === 'delete') {
        const { error } = plainIds.length
          ? await supabase
              .from('chores')
              .update({ is_active: false })
              .in('id', plainIds)
          : { error: null }

        if (error) throw error
        await forGroups(groupId => [`/api/chores/shared/${groupId}?action=archive`, { method: 'DELETE' }])
        playSound('notification')
        toast.success(`Deleted ${choreIds.length} chore${choreIds.length > 1 ? 's' : ''}`)
      }

      setSelectedChoreIds(new Set())
      setBulkAction(null)
      await loadData()
      onSuccess()
    } catch (error: any) {
      console.error('Error bulk updating chores:', error)
      playSound('error')
      toast.error(error.message || 'Failed to update chores')
    } finally {
      setIsLoading(false)
    }
  }

  const getChildName = (childId: string) => {
    const child = children.find(c => c.id === childId)
    return child?.name || 'Unknown'
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className="overflow-y-auto max-w-4xl dialog-content-bg"
      >
        <DialogHeader>
          <DialogTitle className="text-3xl font-black flex items-center gap-3" style={{ color: 'var(--text-primary)' }}>
            <Edit2 className="w-8 h-8" style={{ color: 'var(--primary)' }} />
            Bulk Edit Chores
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 my-6">
          {/* Selection Controls */}
          <div className="flex items-center justify-between p-4 bg-blue-50 rounded-xl border-2 border-blue-200">
            <div className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
              {selectedChoreIds.size} chore{selectedChoreIds.size !== 1 ? 's' : ''} selected
            </div>
            <div className="flex gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={selectAll}
                className="font-bold"
              >
                Select All on Page
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={deselectAll}
                className="font-bold"
              >
                Deselect All
              </Button>
            </div>
          </div>

          {/* Chores List */}
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {currentChores.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-base" style={{ color: 'var(--text-secondary)' }}>
                  No chores found
                </p>
              </div>
            ) : (
              currentChores.map((chore) => (
                <div
                  key={chore.id}
                  role="checkbox"
                  aria-checked={selectedChoreIds.has(chore.id)}
                  aria-label={`Select ${chore.name}`}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      toggleChoreSelection(chore.id)
                    }
                  }}
                  className={`p-4 rounded-xl border-2 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                    selectedChoreIds.has(chore.id)
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/30'
                      : 'border-gray-200 dark:border-gray-700 hover:border-blue-300 dark:hover:border-blue-600 bg-white dark:bg-gray-800'
                  }`}
                  onClick={() => toggleChoreSelection(chore.id)}
                >
                  <div className="flex items-center gap-4">
                    <span aria-hidden="true">
                      <Checkbox
                        checked={selectedChoreIds.has(chore.id)}
                        onCheckedChange={() => toggleChoreSelection(chore.id)}
                        className="pointer-events-none"
                      />
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center gap-2 font-bold" style={{ color: 'var(--text-primary)' }}>
                        {chore.name}
                        <SharedChoreBadge chore={chore} />
                      </div>
                      <div className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                        {getChildName(chore.child_id)} • {chore.category?.replace('_', ' ')} • ${(chore.reward_cents || 0) / 100}
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
                disabled={currentPage === 0}
              >
                <ChevronLeft className="w-4 h-4 mr-1" />
                Previous
              </Button>
              <span className="text-sm font-bold">
                Page {currentPage + 1} of {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
                disabled={currentPage === totalPages - 1}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          )}

          {/* Bulk Actions */}
          {selectedChoreIds.size > 0 && (
            <div className="space-y-4 p-4 rounded-xl border border-indigo-200 dark:border-indigo-800" style={{ background: 'var(--card-bg)' }}>
              <Label className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Bulk Actions
              </Label>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <Button
                  type="button"
                  variant={bulkAction === 'category' ? 'default' : 'outline'}
                  onClick={() => setBulkAction(bulkAction === 'category' ? null : 'category')}
                  className="font-bold"
                >
                  Change Category
                </Button>
                <Button
                  type="button"
                  variant={bulkAction === 'reward' ? 'default' : 'outline'}
                  onClick={() => setBulkAction(bulkAction === 'reward' ? null : 'reward')}
                  className="font-bold"
                >
                  Change Reward
                </Button>
                <Button
                  type="button"
                  variant={bulkAction === 'delete' ? 'destructive' : 'outline'}
                  onClick={() => setBulkAction(bulkAction === 'delete' ? null : 'delete')}
                  className="font-bold"
                >
                  Delete Selected
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setShowCopy(true)}
                  className="font-bold gap-1.5"
                >
                  <Copy className="w-4 h-4" aria-hidden />
                  Copy to Kids
                </Button>
              </div>

              {bulkAction === 'category' && (
                <div className="space-y-2">
                  <Label htmlFor="bulk-category">New Category</Label>
                  <select
                    id="bulk-category"
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value)}
                    className="w-full h-12 px-4 text-sm font-semibold border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                  >
                    <option value="household_chores">Household Chores</option>
                    <option value="learning_education">Learning & Education</option>
                    <option value="physical_activity">Physical Activity</option>
                    <option value="creative_time">Creative Time</option>
                    <option value="games_play">Games & Play</option>
                    <option value="reading">Reading</option>
                    <option value="family_time">Family Time</option>
                    <option value="custom">Custom</option>
                  </select>
                </div>
              )}

              {bulkAction === 'reward' && (
                <div className="space-y-2">
                  <Label htmlFor="bulk-reward">New Reward Amount</Label>
                  <RewardAmountInput
                    id="bulk-reward"
                    valueCents={newRewardCents}
                    onChange={setNewRewardCents}
                    currencyCode={settings?.currency_code}
                    affectsEarnings={isPerChoreMode(settings)}
                    dailyRateCents={dailyRewardCents(settings)}
                  />
                </div>
              )}

              {bulkAction === 'delete' && (
                <div className="p-4 bg-red-50 border-2 border-red-200 rounded-xl dark:bg-red-900/20 dark:border-red-800">
                  <p className="text-sm font-bold text-red-900 dark:text-red-100">
                    This will delete {selectedChoreIds.size} chore{selectedChoreIds.size !== 1 ? 's' : ''}. This action cannot be undone.
                  </p>
                  {splitShared(chores.filter(c => selectedChoreIds.has(c.id))).groupIds.length > 0 && (
                    <p className="mt-2 text-sm text-red-800 dark:text-red-200">
                      Shared chores stop sharing: they come off every kid who shares them.
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="gap-3">
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
            size="lg"
            className="flex-1 font-bold"
          >
            Cancel
          </Button>
          {bulkAction && (
            <Button
              type="button"
              variant={bulkAction === 'delete' ? 'destructive' : 'gradient'}
              onClick={handleBulkUpdate}
              disabled={isLoading || selectedChoreIds.size === 0}
              size="lg"
              className="flex-1 font-bold hover-glow"
            >
              {isLoading ? 'Updating...' : `Apply ${bulkAction === 'delete' ? 'Delete' : 'Changes'}`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>

      {(() => {
        const picked = chores.filter((c) => selectedChoreIds.has(c.id))
        const owners = [...new Set(picked.map((c) => c.child_id))]
        return (
          <CopyToKidsDialog
            open={showCopy}
            onOpenChange={setShowCopy}
            // All from one kid: don't offer that kid. Mixed: offer everyone;
            // a kid who already has a chore just skips it.
            excludeChildIds={owners.length === 1 ? owners : []}
            title={`Copy ${picked.length} chore${picked.length === 1 ? '' : 's'}`}
            description="Each kid gets their own copy of every selected chore, with the same reward, days and icon. Chores a kid already has are skipped."
            onCopy={async (childIds) => {
              const result = await copyChoresToKids(picked, childIds)
              if (!result.ok) {
                const canUpsell = result.limit && (!androidShell || playBillingAvailable())
                toast.error(result.message, canUpsell ? { duration: 10000, action: { label: 'See Premium', onClick: () => openPremium('copy_chores') } } : { duration: 8000 })
                return false
              }
              playSound('success')
              toast.success(copySummary(result.added, result.skipped, result.kidsReached, picked.length))
              if (result.added) {
                setSelectedChoreIds(new Set())
                await loadData()
                onSuccess()
              }
              return true
            }}
          />
        )
      })()}
    </Dialog>
  )
}
