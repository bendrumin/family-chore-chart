'use client'

import { useState, useEffect } from 'react'
import { DEFAULT_DAILY_REWARD_CENTS } from '@/lib/utils/earnings'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { useEntitlements } from '@/lib/hooks/use-entitlements'
import { PremiumGate } from '@/components/settings/premium-gate'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { DollarSign, Globe, Users, Share2, Volume2, VolumeX, Link2, Copy, Home, ShieldCheck, Palmtree, QrCode } from 'lucide-react'
import { useSettings } from '@/lib/contexts/settings-context'
import { createClient } from '@/lib/supabase/client'
import { EditChildrenPage } from '@/components/children/edit-children-page'
import { FamilySharingModal } from '@/components/settings/family-sharing-modal'
import { ExistingSharingList } from '@/components/settings/existing-sharing-list'
import { CalendarFeedSection } from '@/components/settings/calendar-feed-section'
import { PetsSection } from '@/components/settings/pets-section'
import { KidDeviceModal } from '@/components/dashboard/kid-device-modal'
import { toast } from 'sonner'
import { CURRENCIES, currencySymbol } from '@/lib/constants/currencies'
import { formatLocalDate, getWeekEnd, getWeekStart } from '@/lib/utils/date-helpers'
import { vacationWindowFromSettings } from '@/lib/utils/schedule'
import { recordVacationPeriod, trimVacationHistory } from '@/lib/utils/vacation'
import type { Database } from '@/lib/supabase/database.types'

type FamilySettingsRow = Database['public']['Tables']['family_settings']['Row']


const DATE_FORMATS = [
  { id: 'auto', label: 'Auto (Based on Locale)' },
  { id: 'MM/DD/YYYY', label: 'MM/DD/YYYY (US Format)' },
  { id: 'DD/MM/YYYY', label: 'DD/MM/YYYY (UK Format)' },
  { id: 'YYYY-MM-DD', label: 'YYYY-MM-DD (ISO Format)' },
  { id: 'DD.MM.YYYY', label: 'DD.MM.YYYY (German Format)' },
]

const LANGUAGES = [
  { code: 'en', flag: '🇺🇸', name: 'English' },
  { code: 'es', flag: '🇪🇸', name: 'Español' },
  { code: 'fr', flag: '🇫🇷', name: 'Français' },
  { code: 'de', flag: '🇩🇪', name: 'Deutsch' },
]

interface FamilyTabProps {
  onClose: () => void
}

export function FamilyTab({ onClose }: FamilyTabProps) {
  const { settings, updateSettings } = useSettings()
  const router = useRouter()
  const [isSaving, setIsSaving] = useState(false)
  const [localFamilyName, setLocalFamilyName] = useState('')
  const [localCurrencyCode, setLocalCurrencyCode] = useState('USD')
  const [localDateFormat, setLocalDateFormat] = useState('auto')
  const [localLanguage, setLocalLanguage] = useState('en')
  const [localDailyReward, setLocalDailyReward] = useState('7')
  const [localWeeklyBonus, setLocalWeeklyBonus] = useState('1')
  const [localRewardMode, setLocalRewardMode] = useState<'flat' | 'per_chore'>('flat')
  const [localWeeklyBonusLabel, setLocalWeeklyBonusLabel] = useState('')
  const [localSoundEnabled, setLocalSoundEnabled] = useState(true)
  const [localSoundVolume, setLocalSoundVolume] = useState(50)
  // Vacation mode (migration 019). The live window is a pair of date columns
  // on family_settings; both are read loosely so a pre-migration row simply
  // means "off". An expired window shows as off and is cleared on next save.
  const [vacationOn, setVacationOn] = useState(false)
  const [vacationFrom, setVacationFrom] = useState('')
  const [vacationThrough, setVacationThrough] = useState('')
  const [isEditChildrenPageOpen, setIsEditChildrenPageOpen] = useState(false)
  const [isFamilySharingOpen, setIsFamilySharingOpen] = useState(false)
  const [kidLoginUrl, setKidLoginUrl] = useState<string | null>(null)
  const [kidLoginError, setKidLoginError] = useState(false)
  const [kidLoginCode, setKidLoginCode] = useState<string | null>(null)
  const [showKidQr, setShowKidQr] = useState(false)

  useEffect(() => {
    const fetchProfile = async () => {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      if (user) {
        const { data } = await supabase
          .from('profiles')
          .select('family_name')
          .eq('id', user.id)
          .single()
        if (data?.family_name) {
          setLocalFamilyName(data.family_name)
        }
      }
    }
    fetchProfile()
  }, [])

  useEffect(() => {
    fetch('/api/kid-login-code')
      .then((r) => {
        if (!r.ok) throw new Error(`${r.status}`)
        return r.json()
      })
      .then((data) => {
        if (data?.kidLoginUrl) {
          setKidLoginUrl(data.kidLoginUrl)
          if (typeof data.code === 'string') setKidLoginCode(data.code)
        } else {
          setKidLoginError(true)
        }
      })
      .catch(() => setKidLoginError(true))
  }, [])

  useEffect(() => {
    if (settings) {
      setLocalCurrencyCode(settings.currency_code || 'USD')
      setLocalDateFormat(settings.date_format || 'auto')
      setLocalLanguage(settings.language || 'en')
      setLocalDailyReward((settings.daily_reward_cents ?? DEFAULT_DAILY_REWARD_CENTS).toString())
      setLocalWeeklyBonus((settings.weekly_bonus_cents || 1).toString())
      setLocalRewardMode((settings.reward_mode as 'flat' | 'per_chore') || 'flat')
      setLocalWeeklyBonusLabel(settings.weekly_bonus_label || '')

      // Vacation mode: a window that already ended reads as off.
      const today = formatLocalDate(new Date())
      const storedWindow = vacationWindowFromSettings(settings)
      const liveWindow = storedWindow && storedWindow.ends_on >= today ? storedWindow : null
      setVacationOn(Boolean(liveWindow))
      setVacationFrom(liveWindow?.starts_on ?? today)
      setVacationThrough(liveWindow?.ends_on ?? today)


      // Load sound settings from localStorage (sound settings are client-side only)
      if (typeof window !== 'undefined') {
        const soundSettings = localStorage.getItem('chorestar_sound_settings')
        if (soundSettings) {
          try {
            const parsed = JSON.parse(soundSettings)
            setLocalSoundEnabled(parsed.enabled !== false)
            setLocalSoundVolume(parsed.volume || 50)
          } catch (e) {
            // Use defaults
          }
        }
      }
    }
  }, [settings])

  /** Quick presets for the vacation window. Both are "starting today". */
  const applyVacationPreset = (preset: 'rest-of-week' | 'next-7-days') => {
    const now = new Date()
    const today = formatLocalDate(now)
    setVacationFrom(today)
    if (preset === 'rest-of-week') {
      setVacationThrough(getWeekEnd(getWeekStart(now)))
    } else {
      const end = new Date(now)
      end.setDate(end.getDate() + 6)
      setVacationThrough(formatLocalDate(end))
    }
  }

  const entitlements = useEntitlements()
  const sharingAllowed = entitlements.loading || entitlements.can('sharing')

  const handleSave = async () => {
    if (isSaving) return // guard against double-tap firing two save sequences

    // Vacation mode: validate before anything is written. The saved window is
    // the LIVE switch; a history row rides along for streak math (best-effort).
    const today = formatLocalDate(new Date())
    const prevWindow = vacationWindowFromSettings(settings)
    let vacationChange: { starts_on: string | null; ends_on: string | null } | null = null
    if (vacationOn) {
      if (!vacationFrom || !vacationThrough) {
        toast.error('Pick a start and end date for the vacation.')
        return
      }
      if (vacationThrough < vacationFrom) {
        toast.error('The vacation end date must be on or after the start date.')
        return
      }
      if (vacationThrough < today) {
        toast.error('That vacation already ended. Pick an end date of today or later.')
        return
      }
      if (!prevWindow || prevWindow.starts_on !== vacationFrom || prevWindow.ends_on !== vacationThrough) {
        vacationChange = { starts_on: vacationFrom, ends_on: vacationThrough }
      }
    } else if (prevWindow) {
      // Turning it off, or lazily clearing a window that already expired.
      vacationChange = { starts_on: null, ends_on: null }
    }

    setIsSaving(true)
    try {
      await updateSettings({
        currency_code: localCurrencyCode,
        date_format: localDateFormat,
        language: localLanguage,
        daily_reward_cents: parseInt(localDailyReward),
        weekly_bonus_cents: parseInt(localWeeklyBonus),
        reward_mode: localRewardMode,
        weekly_bonus_label: localWeeklyBonusLabel,
      })

      // Save family name to profiles
      if (localFamilyName.trim()) {
        const supabase = createClient()
        const { data: { user } } = await supabase.auth.getUser()
        if (user) {
          await supabase
            .from('profiles')
            .update({ family_name: localFamilyName.trim() })
            .eq('id', user.id)
        }
      }

      // Save sound settings to localStorage
      if (typeof window !== 'undefined') {
        localStorage.setItem('chorestar_sound_settings', JSON.stringify({
          enabled: localSoundEnabled,
          volume: localSoundVolume,
        }))
      }

      // Vacation mode is written separately: the columns come from migration
      // 019, so on an unmigrated database this write fails without dragging
      // the rest of the settings down with it.
      if (vacationChange) {
        try {
          await updateSettings({
            vacation_starts_on: vacationChange.starts_on,
            vacation_ends_on: vacationChange.ends_on,
          } as unknown as Partial<FamilySettingsRow>)
          const ownerId = settings?.user_id
          if (ownerId) {
            if (vacationChange.starts_on && vacationChange.ends_on) {
              void recordVacationPeriod(
                ownerId,
                { starts_on: vacationChange.starts_on, ends_on: vacationChange.ends_on },
                prevWindow
              )
            } else if (prevWindow) {
              void trimVacationHistory(ownerId, prevWindow)
            }
          }
        } catch {
          toast.error('Could not save vacation mode. Everything else was saved.')
          router.refresh()
          return
        }
      }

      toast.success('Settings saved!')
      router.refresh()
      onClose()
    } catch (error) {
      toast.error('Failed to save settings')
    } finally {
      setIsSaving(false)
    }
  }

  const getCurrencySymbol = (code: string) => currencySymbol(code)

  return (
    <>
      <div className="space-y-5">
        {/* Family Name Section */}
        <div className="space-y-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
          <div className="flex items-center gap-2 mb-1">
            <Home className="w-5 h-5" style={{ color: 'var(--primary)' }} />
            <h5 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              Family Name
            </h5>
          </div>
          <div className="space-y-2">
            <Input
              id="family-name"
              type="text"
              placeholder="e.g. The Smith Family"
              value={localFamilyName}
              onChange={(e) => setLocalFamilyName(e.target.value)}
              className="h-12 text-base font-semibold border-2 rounded-xl focus:ring-2 focus:ring-indigo-200 dark:focus:ring-indigo-700 transition-all backdrop-blur-md"
            />
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Shown in the dashboard header
            </p>
          </div>
        </div>

        {/* Reward Settings Section */}
        <div className="space-y-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
          <div className="flex items-center gap-2 mb-3">
            <DollarSign className="w-5 h-5" style={{ color: 'var(--primary)' }} />
            <h5 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              Reward Settings
            </h5>
          </div>
          <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
            Configure how much children earn for completing chores.
          </p>

          {/* Reward Mode Toggle */}
          <div className="space-y-2">
            <Label className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Reward Mode
            </Label>
            <div className="flex rounded-xl border-2 border-gray-200 dark:border-gray-700 overflow-hidden">
              <button
                type="button"
                onClick={() => setLocalRewardMode('flat')}
                className={`flex-1 py-2.5 text-sm font-semibold transition-all ${
                  localRewardMode === 'flat'
                    ? 'accent-fill'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20'
                }`}
              >
                Flat Daily Rate
              </button>
              <button
                type="button"
                onClick={() => setLocalRewardMode('per_chore')}
                className={`flex-1 py-2.5 text-sm font-semibold transition-all ${
                  localRewardMode === 'per_chore'
                    ? 'accent-fill'
                    : 'bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/20'
                }`}
              >
                Per Chore
              </button>
            </div>
          </div>

          {localRewardMode === 'flat' ? (
            <div className="space-y-2">
              <Label htmlFor="daily-reward" className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
                Daily Reward (cents)
              </Label>
              <Input
                id="daily-reward"
                type="number"
                min="1"
                max="100"
                value={localDailyReward}
                onChange={(e) => setLocalDailyReward(e.target.value)}
                className="h-12 text-base font-semibold border-2 rounded-xl focus:ring-2 focus:ring-green-200 dark:focus:ring-green-700 transition-all backdrop-blur-md"
              />
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Amount earned per day when any chore is completed
              </p>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-green-100 dark:bg-green-900/30 border border-green-200 dark:border-green-700">
              <p className="text-sm font-medium text-green-800 dark:text-green-300">
                Each chore earns its own set amount per completion. Set the reward on each chore individually.
              </p>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="weekly-bonus-label" className="text-base font-bold" style={{ color: 'var(--text-primary)' }}>
              Full Week Bonus Reward
            </Label>
            <Input
              id="weekly-bonus-label"
              type="text"
              placeholder="e.g. ice cream, movie night, stay up late"
              value={localWeeklyBonusLabel}
              onChange={(e) => setLocalWeeklyBonusLabel(e.target.value)}
              className="h-12 text-base font-semibold border-2 rounded-xl focus:ring-2 focus:ring-green-200 dark:focus:ring-green-700 transition-all backdrop-blur-md"
            />
            <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
              Shown as a celebration when all chores are done every day for the full week
            </p>
          </div>
        </div>

        {/* Edit All Children Section */}
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Users className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                <h5 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Edit All Children
                </h5>
              </div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Edit each child one by one in a dedicated page with easy navigation.
              </p>
            </div>
            <Button
              variant="gradient"
              size="lg"
              onClick={() => setIsEditChildrenPageOpen(true)}
              className="font-bold hover-glow whitespace-nowrap w-full sm:w-auto"
            >
              Open Editor
            </Button>
          </div>
        </div>

        {/* Kid Login Link Section */}
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
          <div className="flex items-center gap-2 mb-2">
            <Link2 className="w-5 h-5" style={{ color: 'var(--primary)' }} />
            <h5 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              Kid Login Link
            </h5>
          </div>
          <p className="text-sm mb-4" style={{ color: 'var(--text-secondary)' }}>
            Share this link with your kids. They&apos;ll enter their PIN (set in Edit Children). Each family has a unique link. Each child sees their own chores, routines and rewards.
          </p>
          {kidLoginUrl ? (
            <div className="flex flex-wrap gap-2">
              <Input
                readOnly
                value={kidLoginUrl}
                className="flex-1 min-w-[12rem] font-mono text-sm bg-white dark:bg-gray-800"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  navigator.clipboard.writeText(kidLoginUrl)
                  toast.success('Link copied!')
                }}
                className="shrink-0"
              >
                <Copy className="w-4 h-4 mr-2" />
                Copy
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowKidQr(true)}
                className="shrink-0"
              >
                <QrCode className="w-4 h-4 mr-2" aria-hidden />
                QR code
              </Button>
              <KidDeviceModal open={showKidQr} onOpenChange={setShowKidQr} familyCode={kidLoginCode} />
            </div>
          ) : kidLoginError ? (
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Your kid login link couldn&apos;t load. Close Settings and open it again to retry, or email hi@chorestar.app if it keeps happening.
            </p>
          ) : (
            <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
              Loading...
            </p>
          )}
        </div>

        {/* Calendar feed (Premium, migration 033) — saves on its own */}
        <CalendarFeedSection />

        {/* Star Pets on/off per kid (migration 034) — saves on its own */}
        <PetsSection />

        {/* Family Sharing Section */}
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <Share2 className="w-5 h-5" style={{ color: 'var(--primary)' }} />
                <h5 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
                  Family Sharing
                </h5>
              </div>
              <p className="text-sm" style={{ color: 'var(--text-secondary)' }}>
                Invite co-parents or guardians to manage your family's chores and routines together.
              </p>
            </div>
            {sharingAllowed && (
              <Button
                variant="gradient"
                size="lg"
                onClick={() => setIsFamilySharingOpen(true)}
                className="font-bold hover-glow whitespace-nowrap w-full sm:w-auto"
              >
                Manage Sharing
              </Button>
            )}
          </div>
          {!entitlements.loading && !sharingAllowed && (
            <>
              {/* A lapsed owner can still see and remove who's in, and turn
                  off the join code; only adding people is Premium. */}
              <ExistingSharingList />
              <div className="mt-4"><PremiumGate feature="sharing" compact /></div>
            </>
          )}
        </div>

        {/* Vacation Mode — saved with the Save Settings button below */}
        <div className="space-y-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
          <div className="flex items-center gap-2 mb-1">
            <Palmtree className="w-5 h-5" style={{ color: vacationOn ? 'var(--primary)' : 'var(--text-secondary)' }} />
            <h5 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
              Vacation mode
            </h5>
          </div>
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={vacationOn}
              onChange={(e) => setVacationOn(e.target.checked)}
              className="mt-0.5 w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
            />
            <span className="min-w-0">
              <span className="block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                Pause every chore for a set window
              </span>
              <span className="block text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
                No chores due, streaks safe, alerts quiet. It turns itself off after the last day.
              </span>
            </span>
          </label>
          {vacationOn && (
            <div className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <Label htmlFor="vacation-from" className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    From
                  </Label>
                  <Input
                    id="vacation-from"
                    type="date"
                    value={vacationFrom}
                    onChange={(e) => setVacationFrom(e.target.value)}
                    className="h-12 text-base font-semibold border-2 rounded-xl"
                  />
                </div>
                <div className="space-y-1">
                  <Label htmlFor="vacation-through" className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                    Through
                  </Label>
                  <Input
                    id="vacation-through"
                    type="date"
                    min={vacationFrom || undefined}
                    value={vacationThrough}
                    onChange={(e) => setVacationThrough(e.target.value)}
                    className="h-12 text-base font-semibold border-2 rounded-xl"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyVacationPreset('rest-of-week')}
                  className="font-semibold"
                >
                  Rest of this week
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => applyVacationPreset('next-7-days')}
                  className="font-semibold"
                >
                  Next 7 days
                </Button>
              </div>
              <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
                Both days are included. Chores are due again the day after it ends.
              </p>
            </div>
          )}
        </div>

        {/* Currency Selection */}
        <div className="space-y-2">
        <Label htmlFor="setting-currency" className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <DollarSign className="w-4 h-4" />
          Currency
        </Label>
        <select
          id="setting-currency"
          value={localCurrencyCode}
          onChange={(e) => setLocalCurrencyCode(e.target.value)}
          className="w-full h-12 px-4 text-sm font-semibold border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white/90 dark:bg-gray-800/90 text-gray-900 dark:text-gray-100 hover:border-purple-300 dark:hover:border-purple-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-700 transition-all duration-200 backdrop-blur-md"
        >
          {CURRENCIES.map((currency) => (
            <option key={currency.code} value={currency.code}>
              {currency.flag} {currency.name} ({currency.symbol})
            </option>
          ))}
        </select>
      </div>

      {/* Date Format */}
      <div className="space-y-2">
        <Label htmlFor="setting-date-format" className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          Date Format
        </Label>
        <select
          id="setting-date-format"
          value={localDateFormat}
          onChange={(e) => setLocalDateFormat(e.target.value)}
          className="w-full h-12 px-4 text-sm font-semibold border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white/90 dark:bg-gray-800/90 text-gray-900 dark:text-gray-100 hover:border-purple-300 dark:hover:border-purple-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-700 transition-all duration-200 backdrop-blur-md"
        >
          {DATE_FORMATS.map((format) => (
            <option key={format.id} value={format.id}>
              {format.label}
            </option>
          ))}
        </select>
      </div>

      {/* Language */}
      <div className="space-y-2">
        <Label htmlFor="setting-language" className="text-base font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <Globe className="w-4 h-4" />
          Language
        </Label>
        <select
          id="setting-language"
          value={localLanguage}
          onChange={(e) => setLocalLanguage(e.target.value)}
          className="w-full h-12 px-4 text-sm font-semibold border-2 border-gray-300 dark:border-gray-600 rounded-xl bg-white/90 dark:bg-gray-800/90 text-gray-900 dark:text-gray-100 hover:border-purple-300 dark:hover:border-purple-500 focus:border-purple-500 focus:outline-none focus:ring-2 focus:ring-purple-200 dark:focus:ring-purple-700 transition-all duration-200 backdrop-blur-md"
        >
          {LANGUAGES.map((lang) => (
            <option key={lang.code} value={lang.code}>
              {lang.flag} {lang.name}
            </option>
          ))}
        </select>
      </div>

      {/* Approvals — saved immediately, not part of the Save button below */}
      <div className="space-y-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
        <div className="flex items-center gap-2 mb-3">
          <ShieldCheck className="w-5 h-5" style={{ color: settings?.require_approval ? 'var(--primary)' : 'var(--text-secondary)' }} />
          <h5 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            Approvals
          </h5>
        </div>
        <label className="flex items-start gap-3 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(settings?.require_approval)}
            onChange={async (e) => {
              const next = e.target.checked
              try {
                await updateSettings({ require_approval: next })
                toast.success(next ? 'Chores now wait for your OK' : 'Chores count as soon as kids check them off')
              } catch {
                toast.error('Could not save that setting')
              }
            }}
            className="mt-0.5 w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
          />
          <span className="min-w-0">
            <span className="block text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Ask me to approve chores my kids check off
            </span>
            <span className="block text-xs mt-0.5" style={{ color: 'var(--text-secondary)' }}>
              Their ticks wait in a "Needs your OK" tray on the dashboard (and a tap-to-approve alert on your phone) before they count toward the day or the allowance. Chores you tick yourself never wait. Any chore can also ask for a photo, from its editor.
            </span>
          </span>
        </label>
      </div>

      {/* Sound Settings */}
      <div className="space-y-4 p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60">
        <div className="flex items-center gap-2 mb-3">
          {localSoundEnabled ? (
            <Volume2 className="w-5 h-5" style={{ color: 'var(--primary)' }} />
          ) : (
            <VolumeX className="w-5 h-5" style={{ color: 'var(--text-secondary)' }} />
          )}
          <h5 className="text-lg font-bold" style={{ color: 'var(--text-primary)' }}>
            Sound Effects
          </h5>
        </div>
        
        <div className="space-y-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={localSoundEnabled}
              onChange={(e) => setLocalSoundEnabled(e.target.checked)}
              className="w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
            />
            <span className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
              Enable sound effects
            </span>
          </label>
          
          {localSoundEnabled && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                  Volume: {localSoundVolume}%
                </Label>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={localSoundVolume}
                onChange={(e) => setLocalSoundVolume(parseInt(e.target.value))}
                className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-600"
              />
            </div>
          )}
        </div>
      </div>

        {/* Save Button */}
        <div className="pt-4 mt-2 border-t border-gray-200 dark:border-gray-700">
          <Button
            variant="gradient"
            size="lg"
            className="w-full font-bold hover-glow"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? 'Saving…' : 'Save Settings'}
          </Button>
        </div>
      </div>

      {/* Edit Children Page Modal */}
      <EditChildrenPage
        open={isEditChildrenPageOpen}
        onOpenChange={setIsEditChildrenPageOpen}
        onSuccess={() => {
          setIsEditChildrenPageOpen(false)
        }}
      />

      {/* Family Sharing Modal */}
      <FamilySharingModal
        open={isFamilySharingOpen}
        onOpenChange={setIsFamilySharingOpen}
      />
    </>
  )
}
