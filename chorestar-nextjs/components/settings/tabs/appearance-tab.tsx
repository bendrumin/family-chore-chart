'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Moon, Sun, Monitor, Sparkles, Calendar, Bell, BellOff, CircleOff, Mail, Crown } from 'lucide-react'
import { useSettings } from '@/lib/contexts/settings-context'
import { SEASONAL_THEMES_DATA, ACCENT_THEMES, getCurrentSeasonalTheme } from '@/lib/constants/seasonal-themes'
import { Lock } from 'lucide-react'
import { useEntitlements } from '@/lib/hooks/use-entitlements'
import { isPremium, isPremiumTheme } from '@/lib/utils/subscription'
import { PremiumGate } from '@/components/settings/premium-gate'
import { ChoreIcon } from '@/components/ui/chore-icon'
import type { CustomTheme } from '@/lib/supabase/database.types'
import { toast } from 'sonner'
import { SeasonalSuggestionsModal } from '@/components/chores/seasonal-suggestions-modal'
import { useAuth } from '@/lib/hooks/use-auth'
import { notificationManager } from '@/lib/utils/notifications'
import {
  nativeRemindersAvailable,
  reminderState,
  enableDailyReminder,
  disableDailyReminder,
  formatReminderTime,
  parseReminderTime,
  DEFAULT_REMINDER_TIME,
  type ReminderTime,
} from '@/lib/utils/native-reminders'

/**
 * Pickable themes, derived from the canonical tables so the picker can't drift
 * from what actually gets applied. This was a hand-kept fourth copy of the
 * colors; four of its entries (forest, aurora, coral, lavender) existed only
 * here, so choosing them applied no accent at all.
 */
const SEASONAL_THEMES = [
  ...Object.values(SEASONAL_THEMES_DATA),
  ...Object.values(ACCENT_THEMES),
].map(t => ({ id: t.id, name: t.name, emoji: t.icon, colors: t.colors }))

export function AppearanceTab() {
  const { settings, updateSettings } = useSettings()
  const { user } = useAuth()
  const [localTheme, setLocalTheme] = useState<'light' | 'dark' | 'auto'>('auto')
  const [seasonalTheme, setSeasonalTheme] = useState<string | null>(null)
  const [autoSeasonalEnabled, setAutoSeasonalEnabled] = useState(false)
  const [accentColor, setAccentColor] = useState<string | null>(null)
  const [draftAccent, setDraftAccent] = useState('#6366f1')
  const [isSeasonalSuggestionsOpen, setIsSeasonalSuggestionsOpen] = useState(false)
  const [notificationsEnabled, setNotificationsEnabled] = useState(false)
  const [activityPushEnabled, setActivityPushEnabled] = useState(true)
  // Weekly report email (Premium, opt-in; migration 026).
  const [weeklyReport, setWeeklyReport] = useState(false)
  // Android shell only: Android posts the daily reminder itself, because the
  // Push API the browser path uses does not exist in a WebView.
  const [nativeReminders, setNativeReminders] = useState(false)
  const [reminderOn, setReminderOn] = useState(false)
  const [reminderTime, setReminderTime] = useState<ReminderTime>(DEFAULT_REMINDER_TIME)

  useEffect(() => {
    if (settings) {
      const customTheme = (settings.custom_theme as CustomTheme) || {}
      setLocalTheme(customTheme.mode || 'auto')
      setSeasonalTheme(customTheme.autoSeasonal ? null : customTheme.seasonalTheme || null)
      setAutoSeasonalEnabled(customTheme.autoSeasonal || false)
      setAccentColor(customTheme.accentColor || null)
      setDraftAccent(customTheme.accentColor || '#6366f1')
      setActivityPushEnabled(settings.activity_push_enabled !== false)
      setWeeklyReport((settings as { weekly_report_email?: boolean }).weekly_report_email === true)
    }
    
    // Check notification permission
    if (typeof window !== 'undefined') {
      setNotificationsEnabled(notificationManager.isEnabled())
    }
  }, [settings])
  
  useEffect(() => {
    if (!nativeRemindersAvailable()) return
    setNativeReminders(true)
    void reminderState().then(({ scheduled, time }) => {
      setReminderOn(scheduled)
      setReminderTime(time)
    })
  }, [])

  const handleReminderToggle = async () => {
    // Every branch reports. A rejected plugin call used to leave the click
    // handler's promise unhandled, so a reminder that never scheduled looked
    // exactly like one that did.
    try {
      if (reminderOn) {
        await disableDailyReminder()
        setReminderOn(false)
        toast.success('Daily reminder turned off')
        return
      }
      const result = await enableDailyReminder(reminderTime)
      if (result === 'ok') {
        const { scheduled } = await reminderState()
        setReminderOn(scheduled)
        if (scheduled) toast.success(`Reminder set for ${formatReminderTime(reminderTime)} every day`)
        else toast.error('Android accepted the reminder but did not keep it. Please report this.')
      } else if (result === 'denied') {
        toast.error('Android blocked notifications for ChoreStar. Turn them on in Android Settings > Apps > ChoreStar > Notifications.')
      } else {
        toast.error('Reminders are not available on this device')
      }
    } catch (error) {
      toast.error(`Could not set the reminder: ${error instanceof Error ? error.message : 'unknown error'}`)
    }
  }

  const handleReminderTimeChange = async (value: string) => {
    const parsed = parseReminderTime(value)
    if (!parsed) return
    setReminderTime(parsed)
    // Already on: move the existing reminder rather than waiting for a toggle.
    if (reminderOn) {
      try {
        const result = await enableDailyReminder(parsed)
        if (result === 'ok') toast.success(`Reminder moved to ${formatReminderTime(parsed)}`)
      } catch (error) {
        toast.error(`Could not move the reminder: ${error instanceof Error ? error.message : 'unknown error'}`)
      }
    }
  }

  const handleNotificationToggle = async () => {
    if (notificationsEnabled) {
      // Can't revoke permission, but we can note it's disabled
      setNotificationsEnabled(false)
      toast.info('Notifications disabled. Enable in browser settings to re-enable.')
    } else {
      const granted = await notificationManager.requestPermission()
      if (granted) {
        setNotificationsEnabled(true)
        toast.success('Notifications enabled!')
      } else {
        toast.error('Notification permission denied')
      }
    }
  }

  const handleActivityPushToggle = async () => {
    const next = !activityPushEnabled
    setActivityPushEnabled(next)
    try {
      await updateSettings({ activity_push_enabled: next })
      toast.success(next ? 'Activity alerts on' : 'Activity alerts off')
    } catch (error) {
      console.error('Error updating activity push:', error)
      setActivityPushEnabled(!next)
      toast.error('Failed to update activity alerts')
    }
  }

  const handleWeeklyReportToggle = async () => {
    const next = !weeklyReport
    setWeeklyReport(next)
    try {
      // weekly_report_email (migration 026) isn't in the generated types.
      await updateSettings({ weekly_report_email: next } as Parameters<typeof updateSettings>[0])
      toast.success(next ? 'Weekly report on: it arrives Sunday' : 'Weekly report off')
    } catch (error) {
      console.error('Error updating weekly report:', error)
      setWeeklyReport(!next)
      toast.error('Failed to update the weekly report')
    }
  }

  const handleThemeChange = async (theme: 'light' | 'dark' | 'auto') => {
    try {
      setLocalTheme(theme)
      const currentCustomTheme = (settings?.custom_theme as CustomTheme) || {}
      const newCustomTheme = { ...currentCustomTheme, mode: theme }
      await updateSettings({ custom_theme: newCustomTheme })
      toast.success(theme === 'auto' ? 'Auto theme activated!' : theme === 'light' ? 'Light theme activated!' : 'Dark theme activated!')
    } catch (error) {
      console.error('Error updating theme:', error)
      toast.error('Failed to update theme')
      // Revert on error
      const customTheme = (settings?.custom_theme as CustomTheme) || {}
      setLocalTheme(customTheme.mode || 'light')
    }
  }

  const entitlements = useEntitlements()
  const themesLocked = !entitlements.loading && !entitlements.can('themes')

  const handleSeasonalThemeChange = async (themeId: string | null) => {
    if (themeId && themesLocked && isPremiumTheme(themeId)) {
      window.dispatchEvent(new CustomEvent('chorestar:open-settings', { detail: { tab: 'billing', source: 'theme_locked' } }))
      return
    }
    try {
      setSeasonalTheme(themeId)
      const currentCustomTheme = (settings?.custom_theme as CustomTheme) || {}

      // "None" has to clear every source of a theme, not just the named pick.
      // Clearing seasonalTheme alone let auto-seasonal immediately re-resolve
      // today's season, so the accent never went away and None looked broken.
      // Picking a theme turns Auto off: a pick and Auto are one choice, as on
      // iOS and Android. Leaving Auto on made the pick look applied while the
      // date-based theme won (or, before the resolver fix, pinned it forever).
      const newCustomTheme = themeId
        ? { ...currentCustomTheme, seasonalTheme: themeId, accentColor: null, autoSeasonal: false }
        : { ...currentCustomTheme, seasonalTheme: null, accentColor: null, autoSeasonal: false }

      setAutoSeasonalEnabled(false)
      setAccentColor(null)
      setDraftAccent('#6366f1')

      await updateSettings({ custom_theme: newCustomTheme })
      toast.success(themeId ? `${SEASONAL_THEMES.find(t => t.id === themeId)?.emoji} Theme applied!` : 'Back to the default accent')
    } catch (error) {
      console.error('Error updating seasonal theme:', error)
      toast.error('Failed to update seasonal theme')
      const customTheme = (settings?.custom_theme as CustomTheme) || {}
      setSeasonalTheme(customTheme.autoSeasonal ? null : customTheme.seasonalTheme || null)
      setAutoSeasonalEnabled(customTheme.autoSeasonal || false)
      setAccentColor(customTheme.accentColor || null)
      setDraftAccent(customTheme.accentColor || '#6366f1')
    }
  }

  const handleAccentColorChange = async (hex: string | null) => {
    try {
      setAccentColor(hex)
      // A custom accent replaces a named theme rather than layering on it.
      if (hex) setSeasonalTheme(null)
      const currentCustomTheme = (settings?.custom_theme as CustomTheme) || {}
      await updateSettings({
        custom_theme: { ...currentCustomTheme, accentColor: hex, seasonalTheme: hex ? null : currentCustomTheme.seasonalTheme ?? null },
      })
      toast.success(hex ? 'Accent color applied' : 'Custom accent cleared')
    } catch (error) {
      console.error('Error updating accent color:', error)
      toast.error('Failed to update accent color')
      const customTheme = (settings?.custom_theme as CustomTheme) || {}
      setAccentColor(customTheme.accentColor || null)
      setSeasonalTheme(customTheme.autoSeasonal ? null : customTheme.seasonalTheme || null)
    }
  }

  const handleAutoSeasonalToggle = async () => {
    try {
      const newValue = !autoSeasonalEnabled
      setAutoSeasonalEnabled(newValue)
      const currentCustomTheme = (settings?.custom_theme as CustomTheme) || {}
      // Auto on clears the pick and any custom accent, so the date decides
      // (iOS writes the same shape). Auto off leaves the brand palette.
      const newCustomTheme = newValue
        ? { ...currentCustomTheme, autoSeasonal: true, seasonalTheme: null, accentColor: null }
        : { ...currentCustomTheme, autoSeasonal: false }
      if (newValue) {
        setSeasonalTheme(null)
        setAccentColor(null)
        setDraftAccent('#6366f1')
      }
      await updateSettings({ custom_theme: newCustomTheme })
      toast.success(newValue ? 'Auto seasonal themes enabled!' : 'Auto seasonal themes disabled!')
    } catch (error) {
      console.error('Error updating auto seasonal:', error)
      toast.error('Failed to update auto seasonal setting')
      const customTheme = (settings?.custom_theme as CustomTheme) || {}
      setAutoSeasonalEnabled(customTheme.autoSeasonal || false)
      setAccentColor(customTheme.accentColor || null)
      setDraftAccent(customTheme.accentColor || '#6366f1')
    }
  }

  // What auto-seasonal would pick right now, for the explanatory copy.
  const activeSeasonal = getCurrentSeasonalTheme()

  return (
    <>
    <div className="space-y-6">
      {/* Theme Toggle */}
      <div className="space-y-3">
        <Label className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          <span>Theme</span>
        </Label>
        <div className="grid grid-cols-3 gap-3">
          <Button
            variant={localTheme === 'auto' ? 'default' : 'outline'}
            onClick={() => handleThemeChange('auto')}
            className="h-16 text-base font-bold hover-glow"
            size="lg"
          >
            <Monitor className="w-6 h-6 mr-2" />
            Auto
          </Button>
          <Button
            variant={localTheme === 'light' ? 'default' : 'outline'}
            onClick={() => handleThemeChange('light')}
            className="h-16 text-base font-bold hover-glow"
            size="lg"
          >
            <Sun className="w-6 h-6 mr-2" />
            Light
          </Button>
          <Button
            variant={localTheme === 'dark' ? 'default' : 'outline'}
            onClick={() => handleThemeChange('dark')}
            className="h-16 text-base font-bold hover-glow"
            size="lg"
          >
            <Moon className="w-6 h-6 mr-2" />
            Dark
          </Button>
        </div>
        {localTheme === 'auto' && (
          <p className="text-xs" style={{ color: 'var(--text-secondary)' }}>
            Follows your system preference and time of day (dark after 7 PM)
          </p>
        )}
      </div>

      {/* Seasonal Themes Section */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Label className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
            <Sparkles className="w-5 h-5" />
            Seasonal Themes
          </Label>
          <Button
            variant={autoSeasonalEnabled ? 'default' : 'outline'}
            size="sm"
            onClick={handleAutoSeasonalToggle}
            className="text-xs font-bold"
          >
            {autoSeasonalEnabled ? 'Auto: ON' : 'Auto: OFF'}
          </Button>
        </div>

        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-2 max-h-80 overflow-y-auto p-2 bg-gray-50/50 dark:bg-gray-900/50 rounded-xl">
          {/* None option */}
          <button
            onClick={() => handleSeasonalThemeChange(null)}
            className={`p-3 rounded-lg border-2 text-center transition-colors duration-200 ${
              seasonalTheme === null
                ? 'border-transparent shadow-lg scale-105'
                : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white/80 dark:bg-gray-800/80'
            }`}
            style={{
              background: seasonalTheme === null
                ? 'color-mix(in srgb, var(--primary) 10%, transparent)'
                : undefined,
              borderColor: seasonalTheme === null ? 'var(--primary)' : undefined
            }}
          >
            <CircleOff
              className="w-6 h-6 mb-1 mx-auto"
              style={{ color: seasonalTheme === null ? 'var(--primary)' : 'var(--text-tertiary)' }}
            />
            <div className="text-xs font-bold" style={{
              color: seasonalTheme === null ? 'var(--primary)' : 'var(--text-primary)'
            }}>
              None
            </div>
          </button>

          {/* Seasonal theme options */}
          {SEASONAL_THEMES.map((theme) => (
            <button
              key={theme.id}
              onClick={() => handleSeasonalThemeChange(theme.id)}
              className={`relative p-3 rounded-lg border-2 text-center transition-colors duration-200 ${
                seasonalTheme === theme.id
                  ? 'border-transparent shadow-lg scale-105'
                  : 'border-gray-200 dark:border-gray-700 hover:border-gray-300 dark:hover:border-gray-600 bg-white/80 dark:bg-gray-800/80'
              }`}
              style={{
                background: seasonalTheme === theme.id
                  ? `linear-gradient(180deg, ${localTheme === 'dark' ? theme.colors.dark.primary : theme.colors.light.primary}15, ${localTheme === 'dark' ? theme.colors.dark.secondary : theme.colors.light.secondary}15)`
                  : undefined,
                borderColor: seasonalTheme === theme.id ? (localTheme === 'dark' ? theme.colors.dark.primary : theme.colors.light.primary) : undefined
              }}
            >
              {themesLocked && isPremiumTheme(theme.id) && (
                <Lock className="w-3.5 h-3.5 absolute top-1.5 right-1.5 text-purple-600 dark:text-purple-400" aria-label="Premium theme" />
              )}
              <ChoreIcon emoji={theme.emoji} className="w-7 h-7 mx-auto mb-1" />
              <div className="text-xs font-bold" style={{
                color: seasonalTheme === theme.id ? (localTheme === 'dark' ? theme.colors.dark.primary : theme.colors.light.primary) : 'var(--text-primary)'
              }}>
                {theme.name}
              </div>
            </button>
          ))}
        </div>

        {themesLocked && (
          <div className="mt-4"><PremiumGate feature="themes" compact /></div>
        )}

        <p className="text-xs text-center px-4" style={{ color: 'var(--text-secondary)' }}>
          {seasonalTheme
            ? 'A theme you picked stays until you choose None.'
            : autoSeasonalEnabled
              ? activeSeasonal
                ? `Auto is on. Today falls in the ${activeSeasonal.name} window.`
                : 'Auto is on. No season is active today, so no accent is applied.'
              : 'Enable auto mode to have themes change automatically throughout the year.'}
        </p>
        {seasonalTheme && (
          <div className="mt-4 text-center">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsSeasonalSuggestionsOpen(true)}
              className="font-bold"
            >
              <Calendar className="w-4 h-4 mr-2" />
              View Seasonal Activities
            </Button>
          </div>
        )}

        {/* Custom accent */}
        <div className="mt-5 rounded-xl border border-gray-200 p-4 dark:border-gray-700">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <Label htmlFor="accent-color" className="text-sm font-bold" style={{ color: 'var(--text-primary)' }}>
                Custom accent color
              </Label>
              <p className="mt-0.5 text-xs" style={{ color: 'var(--text-secondary)' }}>
                {accentColor
                  ? 'Overrides the themes above.'
                  : 'Pick any color. It\'s adjusted automatically to stay readable.'}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="accent-color"
                type="color"
                value={draftAccent}
                // A color input fires change continuously while the picker is
                // dragged, so only the local draft tracks that; the write and
                // the toast happen once, on blur.
                onChange={(e) => setDraftAccent(e.target.value)}
                onBlur={() => {
                  if (draftAccent.toLowerCase() !== (accentColor ?? '').toLowerCase()) {
                    handleAccentColorChange(draftAccent)
                  }
                }}
                aria-label="Custom accent color"
                className="h-10 w-14 cursor-pointer rounded-lg border border-gray-300 bg-transparent p-1 dark:border-gray-600"
              />
              {accentColor && (
                <>
                  <span
                    className="rounded-full px-2.5 py-1 text-xs font-bold tabular-nums accent-fill"
                    title="Preview. This is how a badge will look."
                  >
                    {accentColor}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => { setDraftAccent('#6366f1'); handleAccentColorChange(null) }}
                    className="font-bold"
                  >
                    Clear
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Notifications Section */}
      <div className="space-y-3">
        <Label className="text-lg font-bold flex items-center gap-2" style={{ color: 'var(--text-primary)' }}>
          {notificationsEnabled ? (
            <Bell className="w-5 h-5" />
          ) : (
            <BellOff className="w-5 h-5" />
          )}
          Push Notifications
        </Label>
        <div className="p-4 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/60 space-y-4">
          <div>
            <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
              Activity alerts buzz on the iOS app when a kid finishes all chores or a routine. Shared with the whole family.
            </p>
            <Button
              variant={activityPushEnabled ? 'outline' : 'gradient'}
              size="lg"
              onClick={handleActivityPushToggle}
              className="font-bold hover-glow w-full"
            >
              {activityPushEnabled ? (
                <>
                  <BellOff className="w-5 h-5 mr-2" />
                  Turn Off Activity Alerts
                </>
              ) : (
                <>
                  <Bell className="w-5 h-5 mr-2" />
                  Turn On Activity Alerts
                </>
              )}
            </Button>
          </div>
          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            <p className="text-sm mb-3 flex items-center gap-1.5" style={{ color: 'var(--text-secondary)' }}>
              <Mail className="w-4 h-4" aria-hidden />
              A Sunday email with each kid&apos;s week: chores done, money earned, streaks and goals.
              {!entitlements.loading && !isPremium(entitlements.tier) && (
                <span className="ml-1 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                  <Crown className="w-3 h-3" aria-hidden /> Premium
                </span>
              )}
            </p>
            {!entitlements.loading && isPremium(entitlements.tier) ? (
              <Button
                variant={weeklyReport ? 'outline' : 'gradient'}
                size="lg"
                onClick={handleWeeklyReportToggle}
                className="font-bold hover-glow w-full"
              >
                <Mail className="w-5 h-5 mr-2" />
                {weeklyReport ? 'Turn Off Weekly Report' : 'Turn On Weekly Report'}
              </Button>
            ) : (
              <Button
                variant="outline"
                size="lg"
                onClick={() => window.dispatchEvent(new CustomEvent('chorestar:open-settings', { detail: { tab: 'billing', source: 'weekly_report' } }))}
                className="font-bold w-full"
              >
                <Crown className="w-5 h-5 mr-2" />
                See Premium
              </Button>
            )}
          </div>
          <div className="border-t border-gray-200 dark:border-gray-700 pt-4">
            {nativeReminders ? (
              /* In the Android app the browser path is dead (a WebView has no
                 Push API), so Android schedules the reminder itself. */
              <>
                <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
                  A daily nudge on this phone to check off chores. Stays on this device.
                </p>
                <div className="flex items-center gap-3 mb-3">
                  <Label htmlFor="reminder-time" className="text-sm font-semibold" style={{ color: 'var(--text-primary)' }}>
                    Remind me at
                  </Label>
                  <input
                    id="reminder-time"
                    type="time"
                    value={formatReminderTime(reminderTime)}
                    onChange={(e) => handleReminderTimeChange(e.target.value)}
                    className="rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-900 px-3 py-2 text-sm font-semibold text-gray-900 dark:text-gray-100 min-h-[44px]"
                  />
                </div>
                <Button
                  variant={reminderOn ? 'outline' : 'gradient'}
                  size="lg"
                  onClick={handleReminderToggle}
                  className="font-bold hover-glow w-full"
                >
                  {reminderOn ? (
                    <>
                      <BellOff className="w-5 h-5 mr-2" />
                      Turn Off Daily Reminder
                    </>
                  ) : (
                    <>
                      <Bell className="w-5 h-5 mr-2" />
                      Turn On Daily Reminder
                    </>
                  )}
                </Button>
              </>
            ) : (
              <>
                <p className="text-sm mb-3" style={{ color: 'var(--text-secondary)' }}>
                  Browser reminders for daily chores and weekly progress (this device only).
                </p>
                <Button
                  variant={notificationsEnabled ? 'outline' : 'gradient'}
                  size="lg"
                  onClick={handleNotificationToggle}
                  className="font-bold hover-glow w-full"
                >
                  {notificationsEnabled ? (
                    <>
                      <BellOff className="w-5 h-5 mr-2" />
                      Disable Browser Notifications
                    </>
                  ) : (
                    <>
                      <Bell className="w-5 h-5 mr-2" />
                      Enable Browser Notifications
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </div>
      </div>

    </div>

    {/* Seasonal Suggestions Modal */}
    {user && (
      <SeasonalSuggestionsModal
        open={isSeasonalSuggestionsOpen}
        onOpenChange={setIsSeasonalSuggestionsOpen}
        childId={null}
        userId={user.id}
      />
    )}
    </>
  )
}
