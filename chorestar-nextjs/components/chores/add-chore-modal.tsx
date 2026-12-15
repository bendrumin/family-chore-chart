'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useSettings } from '@/lib/contexts/settings-context'
import { RewardAmountInput, DEFAULT_CHORE_REWARD_CENTS } from '@/components/chores/reward-amount-input'
import { isPerChoreMode, dailyRewardCents } from '@/lib/utils/earnings'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { toast } from 'sonner'
import { Sparkles, DollarSign, FileText, Palette, CalendarDays, Camera, Crown, Users } from 'lucide-react'
import { isPremium, getChoreLimit } from '@/lib/utils/subscription'
import { useAndroidShell } from '@/lib/utils/platform'
import { playBillingAvailable } from '@/lib/utils/play-billing-client'
import { IconPicker } from '@/components/ui/icon-picker'
import { ChoreIcon } from '@/components/ui/chore-icon'
import { DayOfWeekPicker } from '@/components/chores/day-of-week-picker'
import { ALL_DAYS } from '@/lib/utils/schedule'
import { getCategoryList, type ChoreCategory } from '@/lib/constants/categories'
import { playSound } from '@/lib/utils/sound'
import { copyChoresToKids, openPremium } from '@/lib/chores/copy-client'
import { copySummary } from '@/lib/chores/copy'

interface AddChoreModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  childId: string
  userId: string
  onSuccess: () => void
}

export function AddChoreModal({ open, onOpenChange, childId, userId, onSuccess }: AddChoreModalProps) {
  const { settings } = useSettings()
  const androidShell = useAndroidShell()
  const [isLoading, setIsLoading] = useState(false)
  // Free-plan chore cap, counted family-wide to match the iOS gate
  // (SupabaseManager.choreLimit). null = still loading or the check failed;
  // the gate then stays open so a metadata hiccup can't block chore creation.
  const [capState, setCapState] = useState<{ count: number; limit: number } | null>(null)
  // Shared chores (Premium): the family's kids, and how this chore is shared.
  const [familyKids, setFamilyKids] = useState<{ id: string; name: string }[]>([])
  const [familyPremium, setFamilyPremium] = useState(false)
  const [shareMode, setShareMode] = useState<'none' | 'each' | 'rotate' | 'grab'>('none')
  const [shareWith, setShareWith] = useState<string[]>([])
  const [formData, setFormData] = useState({
    name: '',
    rewardCents: DEFAULT_CHORE_REWARD_CENTS,
    icon: '📝',
    category: 'household_chores' as ChoreCategory,
    days: [...ALL_DAYS],
    requiresPhoto: false,
  })

  // The default follows the family's reward mode.
  //
  // On the flat daily rate, a chore's own amount does not affect earnings, so
  // there is no meaningful per-chore figure to invent — seeding from the daily
  // rate at least keeps every chore consistent with the number the family
  // actually thinks in, and gives sensible values if they later switch to Per
  // Chore. In Per Chore mode the amount does matter, and the daily rate is the
  // wrong quantity to copy, so a plain default is used instead.
  const defaultRewardCents = isPerChoreMode(settings)
    ? DEFAULT_CHORE_REWARD_CENTS
    : dailyRewardCents(settings)

  useEffect(() => {
    if (!open) return
    setFormData({ name: '', rewardCents: defaultRewardCents, icon: '📝', category: 'household_chores', days: [...ALL_DAYS], requiresPhoto: false })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, defaultRewardCents])

  useEffect(() => {
    if (!open) return
    setCapState(null)
    setShareMode('none')
    const checkCap = async () => {
      try {
        const supabase = createClient()
        const [{ data: profile }, { data: kids }] = await Promise.all([
          supabase.from('profiles').select('subscription_type').eq('id', userId).single(),
          supabase.from('children').select('id, name').eq('user_id', userId).order('created_at'),
        ])
        setFamilyKids(kids ?? [])
        setShareWith((kids ?? []).map((k) => k.id))
        setFamilyPremium(isPremium(profile?.subscription_type))
        if (isPremium(profile?.subscription_type)) return
        const ids = (kids ?? []).map((k) => k.id)
        if (ids.length === 0) return
        const { count } = await supabase
          .from('chores')
          .select('id', { count: 'exact', head: true })
          .in('child_id', ids)
          .eq('is_active', true)
        setCapState({ count: count ?? 0, limit: getChoreLimit(profile?.subscription_type) })
      } catch {
        // Leave capState null: no gate rather than a wrong one.
      }
    }
    checkCap()
  }, [open, userId])

  const isAtCap = capState !== null && capState.count >= capState.limit

  const categories = getCategoryList()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (isAtCap) return
    setIsLoading(true)

    try {
      if (shareMode === 'each') {
        // Every kid does it: an ordinary chore per kid, each earning their own.
        const childIds = [childId, ...shareWith.filter((id) => id !== childId)]
        const result = await copyChoresToKids([{
          name: formData.name,
          reward_cents: formData.rewardCents,
          icon: formData.icon,
          category: formData.category,
          days_of_week: formData.days,
          requires_photo: formData.requiresPhoto,
        }], childIds)
        if (!result.ok) {
          playSound('error')
          const canUpsell = result.limit && (!androidShell || playBillingAvailable())
          toast.error(result.message, canUpsell ? { duration: 10000, action: { label: 'See Premium', onClick: () => openPremium('copy_chores') } } : { duration: 8000 })
          return
        }
        playSound('success')
        toast.success(result.added === childIds.length
          ? `${formData.name} added for ${childIds.length} kids.`
          : copySummary(result.added, result.skipped, result.kidsReached))
        setFormData({ name: '', rewardCents: defaultRewardCents, icon: '📝', category: 'household_chores', days: [...ALL_DAYS], requiresPhoto: false })
        setShareMode('none')
        onSuccess()
        return
      }
      if (shareMode !== 'none') {
        // This kid first: they take the first turn of a rotation.
        const childIds = [childId, ...shareWith.filter((id) => id !== childId)]
        if (childIds.length < 2) {
          toast.error('Pick at least one more kid to share with.')
          return
        }
        const res = await fetch('/api/chores/shared', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            icon: formData.icon,
            rewardCents: formData.rewardCents,
            daysOfWeek: formData.days,
            category: formData.category,
            requiresPhoto: formData.requiresPhoto,
            mode: shareMode,
            childIds,
          }),
        })
        const data = await res.json().catch(() => ({}))
        if (!res.ok) throw new Error(data.message || data.error || 'Failed to add chore')
        playSound('success')
        toast.success(
          shareMode === 'rotate'
            ? `${formData.name} rotates between ${childIds.length} kids, starting this week.`
            : `${formData.name} is a bonus chore: first to finish earns it.`
        )
        setFormData({ name: '', rewardCents: defaultRewardCents, icon: '📝', category: 'household_chores', days: [...ALL_DAYS], requiresPhoto: false })
        setShareMode('none')
        onSuccess()
        return
      }
      const supabase = createClient()
      const { error } = await supabase.from('chores').insert({
        child_id: childId,
        name: formData.name,
        reward_cents: formData.rewardCents,
        is_active: true,
        icon: formData.icon,
        category: formData.category,
        days_of_week: formData.days,
        requires_photo: formData.requiresPhoto,
      })

      if (error) throw error

      playSound('success')
      toast.success(`${formData.name} added successfully!`)
      setFormData({ name: '', rewardCents: defaultRewardCents, icon: '📝', category: 'household_chores', days: [...ALL_DAYS], requiresPhoto: false })
      onSuccess()
    } catch (error: any) {
      console.error('Error adding chore:', error)
      playSound('error')
      toast.error(error.message || 'Failed to add chore')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        onClose={() => onOpenChange(false)}
        className="overflow-y-auto dialog-content-bg"
      >
        <form onSubmit={handleSubmit}>
          <DialogHeader className="pb-2">
            <DialogTitle className="text-3xl font-black flex items-center gap-3" style={{ color: 'var(--text-primary)' }}>
              <Sparkles className="w-8 h-8" style={{ color: 'var(--primary)' }} />
              Add New Chore
            </DialogTitle>
          </DialogHeader>

          {/* Free-plan cap. Inside the Android shell the limit is stated
              without an upsell (Play policy: no purchase CTAs outside Play
              Billing) — same split as the child cap in add-child-modal. */}
          {isAtCap && androidShell && !playBillingAvailable() && (
            <div className="my-4 p-5 rounded-2xl border-2 border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/50">
              <p className="text-sm font-semibold" style={{ color: 'var(--text-secondary)' }}>
                The free plan includes up to {capState?.limit} chores.
              </p>
            </div>
          )}
          {isAtCap && (!androidShell || playBillingAvailable()) && (
            <div className="my-4 p-5 rounded-2xl border border-indigo-200 dark:border-indigo-800" style={{ background: 'var(--card-bg)' }}>
              <div className="flex items-start gap-3 mb-4">
                <Crown className="w-6 h-6 text-purple-600 dark:text-purple-400 flex-shrink-0 mt-1" />
                <div>
                  <h4 className="text-lg font-bold mb-1" style={{ color: 'var(--text-primary)' }}>
                    Your chore list is full
                  </h4>
                  <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                    The free plan holds {capState?.limit} chores across the family. You
                    have {capState?.count}, and everything already on the list stays.
                    Premium removes the cap and adds family sharing and export reports.
                    {!androidShell && ' $4.99 a month or $49.99 a year.'}
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="gradient"
                size="lg"
                className="w-full font-bold hover-glow"
                onClick={() => {
                  onOpenChange(false)
                  window.dispatchEvent(new CustomEvent('chorestar:open-settings', { detail: { tab: 'billing', source: 'limit_chores' } }))
                }}
              >
                <Crown className="w-5 h-5 mr-2" />
                Open Billing
              </Button>
            </div>
          )}

          <div className="space-y-6 mt-6 mb-6">
            {/* Basic Info Section - Blue accent */}
            <div className="p-4 sm:p-5 rounded-2xl border-2 border-blue-200 bg-blue-50/30 dark:border-blue-800 dark:bg-blue-900/20 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <FileText className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Chore Information
                </h4>
              </div>

              <div className="space-y-2">
                <Label htmlFor="name" className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  Chore Name
                </Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Make bed, Do homework, Clean room"
                  required
                  className="h-14 text-base font-semibold border-2 rounded-xl focus:ring-2 focus:ring-blue-200 transition-all input-bg-glass"
                />
              </div>
            </div>

            {/* Reward Section - Green accent */}
            <div className="p-4 sm:p-5 rounded-2xl border-2 border-green-200 bg-green-50/30 dark:border-green-800 dark:bg-green-900/20 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <DollarSign className="w-5 h-5 text-green-600 dark:text-green-400" />
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Reward
                </h4>
              </div>

              <div className="space-y-2">
                <Label htmlFor="reward" className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                  Reward Amount
                </Label>
                <RewardAmountInput
                  id="reward"
                  valueCents={formData.rewardCents}
                  onChange={(rewardCents) => setFormData({ ...formData, rewardCents })}
                  currencyCode={settings?.currency_code}
                  affectsEarnings={isPerChoreMode(settings)}
                  dailyRateCents={dailyRewardCents(settings)}
                />
              </div>
            </div>

            {/* Schedule Section - Amber accent */}
            <div className="p-4 sm:p-5 rounded-2xl border-2 border-amber-200 bg-amber-50/30 dark:border-amber-800 dark:bg-amber-900/20 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <CalendarDays className="w-5 h-5 text-amber-600 dark:text-amber-400" />
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Schedule
                </h4>
              </div>
              <DayOfWeekPicker
                idPrefix="add-days"
                value={formData.days}
                onChange={(days) => setFormData({ ...formData, days })}
              />

              <label className="mt-4 flex items-start gap-3 cursor-pointer">
                <input
                  id="add-requires-photo"
                  type="checkbox"
                  checked={formData.requiresPhoto}
                  onChange={(e) => setFormData({ ...formData, requiresPhoto: e.target.checked })}
                  className="mt-0.5 w-5 h-5 text-amber-600 border-gray-300 rounded focus:ring-amber-500"
                />
                <span className="min-w-0">
                  <span className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <Camera className="w-4 h-4 text-amber-600 dark:text-amber-400" aria-hidden />
                    Ask for a photo
                  </span>
                  <span className="block text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                    Kids snap a picture when they check this off, and it waits for your OK.
                  </span>
                </span>
              </label>

              {familyKids.length >= 2 && (
                <fieldset className="mt-5 space-y-2">
                  <legend className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    <Users className="w-4 h-4 text-indigo-500 dark:text-indigo-400" aria-hidden />
                    Other kids
                  </legend>
                  {([
                    ['none', 'Just this kid', 'One chore, one kid, like always.'],
                    ['each', 'Every kid does it', 'Each kid you pick gets their own copy to check off and earn from.'],
                    ['rotate', 'Take turns weekly', 'One kid each week, switching every Sunday. Each kid keeps what they earn.'],
                    ['grab', 'Bonus: first to finish earns it', 'Every kid sees it; whoever does it first that day gets the reward.'],
                  ] as const).map(([value, title, hint]) => {
                    const locked = (value === 'rotate' || value === 'grab') && !familyPremium
                    return (
                      <label
                        key={value}
                        className={`flex items-start gap-3 rounded-xl border p-3 ${
                          shareMode === value
                            ? 'border-indigo-400 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-900/30'
                            : 'border-gray-200 dark:border-gray-700'
                        } ${locked ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <input
                          type="radio"
                          name="share-mode"
                          value={value}
                          checked={shareMode === value}
                          disabled={locked}
                          onChange={() => setShareMode(value)}
                          className="mt-1"
                        />
                        <span className="min-w-0">
                          <span className="flex items-center gap-1.5 text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                            {title}
                            {locked && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                <Crown className="w-3 h-3" aria-hidden /> Premium
                              </span>
                            )}
                          </span>
                          <span className="block text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>{hint}</span>
                        </span>
                      </label>
                    )
                  })}
                  {shareMode !== 'none' && (
                    <div className="flex flex-wrap gap-2 pt-1">
                      {familyKids.map((kid) => {
                        const on = shareWith.includes(kid.id)
                        const isThisKid = kid.id === childId
                        return (
                          <button
                            key={kid.id}
                            type="button"
                            disabled={isThisKid}
                            onClick={() => setShareWith(on ? shareWith.filter((id) => id !== kid.id) : [...shareWith, kid.id])}
                            className={`rounded-full px-3 py-1 text-sm font-semibold border ${
                              on
                                ? 'accent-fill border-transparent'
                                : 'border-gray-300 text-gray-700 dark:border-gray-600 dark:text-gray-300'
                            }`}
                          >
                            {kid.name}{isThisKid ? (shareMode === 'each' ? ' (this kid)' : ' (first)') : ''}
                          </button>
                        )
                      })}
                    </div>
                  )}
                  {!familyPremium && (
                    <button
                      type="button"
                      onClick={() => window.dispatchEvent(new CustomEvent('chorestar:open-settings', { detail: { tab: 'billing', source: 'shared_chores' } }))}
                      className="text-sm font-semibold text-indigo-600 dark:text-indigo-400 underline"
                    >
                      See Premium
                    </button>
                  )}
                </fieldset>
              )}
            </div>

            {/* Appearance Section - Purple accent */}
            <div className="p-4 sm:p-5 rounded-2xl border-2 border-purple-200 bg-purple-50/30 dark:border-purple-800 dark:bg-purple-900/20 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex items-center gap-2 mb-4">
                <Palette className="w-5 h-5 text-purple-600 dark:text-purple-400" />
                <h4 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Icon & Category
                </h4>
              </div>

              <div className="space-y-4">
                {/* Icon Picker */}
                <div className="space-y-2">
                  <Label className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
                    <ChoreIcon emoji={formData.icon} className="w-5 h-5 text-indigo-500 dark:text-indigo-400" />
                    Icon
                  </Label>
                  <IconPicker
                    currentIcon={formData.icon}
                    onSelect={(icon) => setFormData({ ...formData, icon })}
                  />
                </div>

                {/* Category Selection */}
                <div className="space-y-3">
                  <Label className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                    Category
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    {categories.map((category) => (
                      <button
                        key={category.id}
                        type="button"
                        onClick={() => setFormData({ ...formData, category: category.id })}
                        className={`p-3 rounded-xl border-2 text-left transition-colors duration-200 ${
                          formData.category === category.id
                            ? 'border-transparent shadow-lg scale-105'
                            : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white/80 dark:bg-gray-800/80'
                        }`}
                        style={{
                          background: formData.category === category.id
                            ? category.bgColor
                            : undefined,
                          borderColor: formData.category === category.id
                            ? category.color
                            : undefined
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <ChoreIcon emoji={category.icon} className="w-7 h-7" />
                          <div className="flex-1">
                            <div className="font-bold text-sm" style={{
                              color: formData.category === category.id ? category.color : 'var(--text-primary)'
                            }}>
                              {category.label}
                            </div>
                            <div className="text-xs opacity-70">
                              {category.description.split(',')[0]}
                            </div>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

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
            <Button
              type="submit"
              disabled={isLoading || isAtCap}
              variant="gradient"
              size="lg"
              className="flex-1 font-bold hover-glow"
            >
              {isLoading ? 'Adding...' : 'Add Chore'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
