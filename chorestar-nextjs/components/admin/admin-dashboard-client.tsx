'use client'

import { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { AmbientBackground } from '@/components/ui/ambient-background'
import {
  ArrowLeft,
  BarChart3,
  DollarSign,
  Mail,
  PenLine,
  RefreshCw,
  Send,
  Shield,
  UserPlus,
  Users,
} from 'lucide-react'
import type { PowerUserReport, PowerUserStat } from '@/lib/admin/types'
import type { HubReport, ProductMetrics } from '@/lib/admin/hub'
import type { SignupsReport } from '@/lib/admin/signups'
import { SignupsPanel } from '@/components/admin/signups-panel'
import { RevenuePanel } from '@/components/admin/revenue-panel'
import { ComposePanel } from '@/components/admin/compose-panel'
import type { RevenueReport } from '@/lib/admin/revenue'

interface CampaignMeta {
  id: string
  label: string
  description: string
}

interface PresetStep {
  campaign: string
  emails?: string[]
}

interface PresetMeta {
  id: string
  label: string
  description: string
  steps: PresetStep[]
}

interface ManualSendLogMeta {
  id: string
  label: string
  hint?: string
  count: number
}

interface OutreachPreview {
  campaign: string
  email: string
  familyName: string
  subject: string
  text: string
}

interface SentRow {
  id: string
  campaign: string
  email: string
  family_name: string | null
  resend_id: string | null
  sent_at: string
}

type Tab = 'users' | 'signups' | 'revenue' | 'compose' | 'outreach' | 'history'

const adminCardClass =
  'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700 shadow-sm backdrop-blur-none'

function tierColor(tier: string) {
  switch (tier) {
    case 'power':
      return 'text-purple-600 dark:text-purple-400 bg-purple-50 dark:bg-purple-900/30'
    case 'active':
      return 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30'
    case 'light':
      return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/30'
    default:
      return 'text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800'
  }
}

function timeAgo(iso: string): string {
  const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 48) return `${hours}h ago`
  return `${Math.floor(hours / 24)}d ago`
}

function ProductCard({ title, m, note }: { title: string; m: ProductMetrics | null; note?: string }) {
  const rows = m
    ? [
        { label: 'Users', value: m.users.total },
        { label: 'New, 7d', value: m.users.new7 },
        { label: 'New, 30d', value: m.users.new30 },
        { label: 'Active, 7d', value: m.users.active7 },
        { label: 'Paid', value: m.paid.active },
        ...m.extras,
      ]
    : []
  return (
    <Card className={adminCardClass}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base text-gray-900 dark:text-white">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        {m ? (
          <dl className="grid grid-cols-3 gap-x-4 gap-y-3">
            {rows.map((r) => (
              <div key={r.label}>
                <dt className="text-xs text-gray-500 dark:text-gray-400">{r.label}</dt>
                <dd className="text-xl font-black text-gray-900 dark:text-white">{r.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="text-sm text-amber-700 dark:text-amber-300">{note || 'Unavailable'}</p>
        )}
      </CardContent>
    </Card>
  )
}

function HubPanel({ hub, loading, onRefresh }: { hub: HubReport | null; loading: boolean; onRefresh: () => void }) {
  const signups = hub?.chorestar.recentSignups ?? []
  return (
    <section className="mb-8">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400">
          Growth
          {hub && (
            // Panels are cached for up to 5 minutes; Refresh pulls live numbers.
            <span className="ml-2 normal-case tracking-normal font-normal text-gray-500 dark:text-gray-400">
              as of {new Date(hub.generatedAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
            </span>
          )}
        </h2>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1 text-xs font-medium text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>
      {loading && !hub ? (
        <p className="text-sm text-gray-500">Loading…</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <ProductCard title="ChoreStar" m={hub?.chorestar ?? null} />
          <Card className={adminCardClass}>
            <CardHeader className="pb-2">
              <CardTitle className="text-base text-gray-900 dark:text-white">Recent signups</CardTitle>
            </CardHeader>
            <CardContent>
              {signups.length === 0 ? (
                <p className="text-sm text-gray-500">None yet</p>
              ) : (
                <ul className="space-y-2 text-sm">
                  {signups.map((s) => (
                    <li key={`${s.email}-${s.createdAt}`} className="flex items-center justify-between gap-2">
                      <span className="truncate text-gray-900 dark:text-gray-100">{s.email}</span>
                      <span className="shrink-0 text-xs text-gray-500 dark:text-gray-400">
                        {timeAgo(s.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </section>
  )
}

export function AdminDashboardClient() {
  const [tab, setTab] = useState<Tab>('users')
  // Family chosen with a row's Email button, handed to the Compose tab.
  const [composeUserId, setComposeUserId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [report, setReport] = useState<PowerUserReport | null>(null)
  const [hub, setHub] = useState<HubReport | null>(null)
  const [hubLoading, setHubLoading] = useState(true)
  const [signups, setSignups] = useState<SignupsReport | null>(null)
  const [signupsLoading, setSignupsLoading] = useState(true)
  const [revenue, setRevenue] = useState<RevenueReport | null>(null)
  const [revenueLoading, setRevenueLoading] = useState(false)
  const [campaigns, setCampaigns] = useState<CampaignMeta[]>([])
  const [presets, setPresets] = useState<PresetMeta[]>([])
  const [manualSendLogs, setManualSendLogs] = useState<ManualSendLogMeta[]>([])
  const [selected, setSelected] = useState('campaign:no-child')
  const [loggingBatch, setLoggingBatch] = useState<string | null>(null)
  const [previews, setPreviews] = useState<OutreachPreview[]>([])
  const [sentRows, setSentRows] = useState<SentRow[]>([])
  const [tableMissing, setTableMissing] = useState(false)
  const [previewLoading, setPreviewLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const [authError, setAuthError] = useState(false)

  const loadReport = useCallback(async (fresh = false) => {
    setLoading(true)
    setAuthError(false)
    try {
      const res = await fetch(`/api/admin/power-users${fresh ? '?fresh=1' : ''}`)
      if (res.status === 404) {
        setAuthError(true)
        return
      }
      if (!res.ok) throw new Error('Failed to load')
      setReport(await res.json())
    } catch {
      toast.error('Could not load power user report')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadHub = useCallback(async (fresh = false) => {
    setHubLoading(true)
    try {
      const res = await fetch(`/api/admin/hub${fresh ? '?fresh=1' : ''}`)
      if (res.ok) setHub(await res.json())
    } catch {
      // The Power Users report still renders; the hub panel shows its own notice.
    } finally {
      setHubLoading(false)
    }
  }, [])

  // Revenue asks Apple and Stripe live, so it loads when its tab opens rather
  // than on every visit to the hub.
  const loadRevenue = useCallback(async () => {
    setRevenueLoading(true)
    try {
      const res = await fetch('/api/admin/revenue')
      if (res.ok) setRevenue(await res.json())
    } catch {
      // The panel shows its own unavailable notice.
    } finally {
      setRevenueLoading(false)
    }
  }, [])

  useEffect(() => {
    if (tab === 'revenue' && !revenue && !revenueLoading) loadRevenue()
  }, [tab, revenue, revenueLoading, loadRevenue])

  const loadSignups = useCallback(async (fresh = false) => {
    setSignupsLoading(true)
    try {
      const res = await fetch(`/api/admin/signups${fresh ? '?fresh=1' : ''}`)
      if (res.ok) setSignups(await res.json())
    } catch {
      // The panel shows its own "could not load" notice.
    } finally {
      setSignupsLoading(false)
    }
  }, [])

  const loadMeta = useCallback(async () => {
    const res = await fetch('/api/admin/outreach')
    if (res.ok) {
      const data = await res.json()
      setCampaigns(data.campaigns || [])
      setPresets(data.presets || [])
      setManualSendLogs(data.manualSendLogs || [])
    }
  }, [])

  const loadHistory = useCallback(async () => {
    const res = await fetch('/api/admin/outreach/sent')
    if (res.ok) {
      const data = await res.json()
      setSentRows(data.rows || [])
      setTableMissing(!!data.tableMissing)
    }
  }, [])

  useEffect(() => {
    loadReport()
    loadHub()
    loadSignups()
    loadMeta()
    loadHistory()
  }, [loadReport, loadHub, loadSignups, loadMeta, loadHistory])

  const loadPreview = async () => {
    setPreviewLoading(true)
    try {
      const [type, id] = selected.split(':')
      const param = type === 'preset' ? `preset=${id}` : `campaign=${id}`
      const res = await fetch(`/api/admin/outreach?${param}`)
      if (!res.ok) throw new Error('Preview failed')
      const data = await res.json()
      setPreviews(data.previews || [])
      setTableMissing(!!data.tableMissing)
      if (!data.previews?.length) {
        toast.info('No recipients. Everyone may already have been emailed for this campaign')
      }
    } catch {
      toast.error('Could not load preview')
    } finally {
      setPreviewLoading(false)
    }
  }

  const handleSend = async () => {
    if (!previews.length) {
      toast.error('Preview first. No emails queued')
      return
    }
    if (!confirm(`Send ${previews.length} personal email(s) via Resend?`)) return

    setSending(true)
    try {
      const [type, id] = selected.split(':')
      const body = type === 'preset' ? { preset: id } : { campaign: id }
      const res = await fetch('/api/admin/outreach', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Send failed')

      const ok = data.results?.filter((r: { success: boolean }) => r.success).length || 0
      const fail = data.results?.filter((r: { success: boolean }) => !r.success).length || 0
      toast.success(`Sent ${ok} email(s)${fail ? `, ${fail} failed` : ''}`)
      setPreviews([])
      loadHistory()
      loadReport()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Send failed')
    } finally {
      setSending(false)
    }
  }

  const logManualBatch = async (batchId: string) => {
    const meta = manualSendLogs.find((b) => b.id === batchId)
    if (meta?.count === 0) {
      toast.info(meta.hint || 'No manual entries for this week. Sends via preset auto-log.')
      return
    }
    if (!confirm(`Log ${meta?.count ?? ''} manual send(s) for ${meta?.label ?? batchId}?`)) return

    setLoggingBatch(batchId)
    try {
      const res = await fetch('/api/admin/outreach/sent', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ batch: batchId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to log')

      if (data.empty) {
        toast.info(data.hint || 'Nothing to log')
        return
      }

      toast.success(
        `${meta?.label}: ${data.added} logged${data.skipped ? `, ${data.skipped} already recorded` : ''}`
      )
      loadHistory()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to log sends')
    } finally {
      setLoggingBatch(null)
    }
  }

  const selectedPreset = selected.startsWith('preset:')
    ? presets.find((p) => p.id === selected.split(':')[1])
    : null

  const campaignLabel = (id: string) => campaigns.find((c) => c.id === id)?.label || id

  return (
    <div className="relative min-h-screen" style={{ background: 'var(--gradient-bg)' }}>
      <AmbientBackground />
      <header className="relative z-10 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-950">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="text-sm text-indigo-500 dark:text-indigo-400 hover:underline inline-flex items-center gap-1"
            >
              <ArrowLeft className="w-4 h-4" />
              Dashboard
            </Link>
            <h1 className="text-lg font-bold text-gray-900 dark:text-white inline-flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-500" />
              Founder Admin
            </h1>
          </div>
          <Button variant="outline" size="sm" onClick={() => { loadReport(true); loadHub(true); loadSignups(true) }} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>
      </header>

      <main className="relative z-10 container mx-auto px-4 py-8 max-w-6xl">
        {authError && (
          <div className="mb-6 rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-900/20 p-4 text-sm text-red-900 dark:text-red-200">
            Admin API returned not found. Set <code className="text-xs px-1 rounded bg-red-100 dark:bg-red-900/40">ADMIN_EMAIL=bsiegel13@gmail.com</code> in
            your environment and restart the dev server.
          </div>
        )}

        {tableMissing && (
          <div className="mb-6 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 p-4 text-sm text-amber-900 dark:text-amber-200">
            <strong>Setup needed:</strong> Run{' '}
            <code className="text-xs bg-amber-100 dark:bg-amber-900/40 px-1 rounded">database-migrations/004_outreach_sent_log.sql</code>{' '}
            in the Supabase SQL Editor before sending outreach from the UI.
          </div>
        )}

        {/* Tabs */}
        <div className="flex flex-wrap gap-2 mb-6">
          {([
            ['users', 'Power Users', Users],
            ['signups', 'Signups', UserPlus],
            ['revenue', 'Revenue', DollarSign],
            ['compose', 'Compose', PenLine],
            ['outreach', 'Outreach', Send],
            ['history', 'Send History', Mail],
          ] as const).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                tab === id
                  ? 'accent-fill'
                  : 'bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          ))}
        </div>

        {tab === 'users' && (
          <>
            <HubPanel hub={hub} loading={hubLoading} onRefresh={() => loadHub(true)} />

            {report && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-8">
                {[
                  { label: 'Profiles', value: report.totals.profiles },
                  { label: 'With activity', value: report.totals.withAnyActivity },
                  { label: 'Power users', value: report.totals.powerUsers },
                  { label: 'Premium', value: report.totals.premiumOrLifetime },
                ].map(({ label, value }) => (
                  <Card key={label} className={adminCardClass}>
                    <CardContent className="pt-6">
                      <div className="text-2xl font-black text-gray-900 dark:text-white">{value}</div>
                      <div className="text-xs text-gray-500 dark:text-gray-400">{label}</div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            <Card className={adminCardClass}>
              <CardHeader>
                <CardTitle className="text-base text-gray-900 dark:text-white inline-flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Top families by activity
                </CardTitle>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                {loading ? (
                  <p className="text-sm text-gray-500">Loading…</p>
                ) : (
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                        <th className="pb-2 pr-4">Family</th>
                        <th className="pb-2 pr-4">Score</th>
                        <th className="pb-2 pr-4">Chores</th>
                        <th className="pb-2 pr-4">Check-offs</th>
                        <th className="pb-2 pr-4">Last active</th>
                        <th className="pb-2 pr-4">Tier</th>
                        <th className="pb-2"><span className="sr-only">Email</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {(report?.topByActivity || []).slice(0, 15).map((u: PowerUserStat) => (
                        <tr key={u.userId} className="border-b border-gray-100 dark:border-gray-800">
                          <td className="py-2 pr-4 font-medium text-gray-900 dark:text-white">{u.familyName}</td>
                          <td className="py-2 pr-4 text-gray-700 dark:text-gray-300">{Math.round(u.activityScore)}</td>
                          <td className="py-2 pr-4 text-gray-700 dark:text-gray-300">
                            {u.activeChoreCount}
                            {/* Free families at the 20-chore cap: the next chore they add opens the paywall. */}
                            {u.subscription === 'free' && u.activeChoreCount >= 20 && (
                              <span className="ml-1.5 text-xs font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300">
                                at cap
                              </span>
                            )}
                          </td>
                          <td className="py-2 pr-4 text-gray-700 dark:text-gray-300">{u.choreCompletions}</td>
                          <td className="py-2 pr-4">
                            {u.daysSinceLastActivity != null ? `${u.daysSinceLastActivity}d ago` : '—'}
                          </td>
                          <td className="py-2">
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${tierColor(u.engagementTier)}`}>
                              {u.engagementTier}
                            </span>
                          </td>
                          <td className="py-2">
                            <button
                              type="button"
                              onClick={() => {
                                setComposeUserId(u.userId)
                                setTab('compose')
                              }}
                              className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
                              aria-label={`Email ${u.familyName}`}
                            >
                              <Mail className="w-3.5 h-3.5" />
                              Email
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </CardContent>
            </Card>
          </>
        )}

        {tab === 'signups' && <SignupsPanel data={signups} loading={signupsLoading} onRefresh={() => loadSignups(true)} />}

        {tab === 'compose' && <ComposePanel key={composeUserId ?? 'new'} initialUserId={composeUserId} />}
        {tab === 'revenue' && <RevenuePanel data={revenue} loading={revenueLoading} onRefresh={loadRevenue} />}

        {tab === 'outreach' && (
          <div className="space-y-6">
            <Card className={adminCardClass}>
              <CardHeader>
                <CardTitle className="text-base text-gray-900 dark:text-white">Send founder outreach</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <select
                  value={selected}
                  onChange={(e) => setSelected(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-800 px-3 py-2 text-sm text-gray-900 dark:text-white"
                >
                  <optgroup label="Presets (week sequences)">
                    {presets.map((p) => (
                      <option key={p.id} value={`preset:${p.id}`}>
                        {p.label}: {p.description}
                      </option>
                    ))}
                  </optgroup>
                  <optgroup label="Campaigns">
                    {campaigns.map((c) => (
                      <option key={c.id} value={`campaign:${c.id}`}>
                        {c.label}: {c.description}
                      </option>
                    ))}
                  </optgroup>
                </select>

                {selectedPreset && (
                  <div className="rounded-lg border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-900/50 px-3 py-2 text-xs text-gray-600 dark:text-gray-400 space-y-1">
                    <p className="font-semibold text-gray-700 dark:text-gray-300">This preset includes:</p>
                    {selectedPreset.steps.map((step) => (
                      <p key={step.campaign}>
                        • {campaignLabel(step.campaign)}
                        {step.emails?.length
                          ? ` (${step.emails.length} specific ${step.emails.length === 1 ? 'address' : 'addresses'})`
                          : ' (segment from power-user report)'}
                      </p>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap gap-3">
                  <Button onClick={loadPreview} disabled={previewLoading} variant="outline">
                    {previewLoading ? 'Loading…' : 'Preview emails'}
                  </Button>
                  <Button onClick={handleSend} disabled={sending || !previews.length} variant="gradient">
                    <Send className="w-4 h-4 mr-2" />
                    {sending ? 'Sending…' : `Send ${previews.length || ''} email(s)`}
                  </Button>
                </div>

                <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                  <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-2">
                    Log manual sends (emailed outside admin)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {manualSendLogs.map((batch) => (
                      <Button
                        key={batch.id}
                        onClick={() => logManualBatch(batch.id)}
                        variant="outline"
                        size="sm"
                        disabled={loggingBatch === batch.id}
                      >
                        {loggingBatch === batch.id ? 'Logging…' : `Log ${batch.label}`}
                        {batch.count > 0 && (
                          <span className="ml-1 text-gray-500 dark:text-gray-400">({batch.count})</span>
                        )}
                      </Button>
                    ))}
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                    Skips addresses already in send history.
                  </p>
                </div>
              </CardContent>
            </Card>

            {previews.map((p) => (
              <Card key={`${p.campaign}-${p.email}`} className={adminCardClass}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium text-gray-900 dark:text-white">
                    {p.familyName} · {p.email}
                  </CardTitle>
                  <p className="text-sm font-medium text-gray-800 dark:text-gray-200">
                    Subject: {p.subject}
                  </p>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Internal log tag: {p.campaign}
                  </p>
                </CardHeader>
                <CardContent>
                  <pre className="text-xs whitespace-pre-wrap text-gray-700 dark:text-gray-300 font-sans leading-relaxed">
                    {p.text}
                  </pre>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {tab === 'history' && (
          <Card className={adminCardClass}>
            <CardHeader>
              <CardTitle className="text-base text-gray-900 dark:text-white">Outreach send log</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              {sentRows.length === 0 ? (
                <p className="text-sm text-gray-500">No sends logged yet.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500 dark:text-gray-400 border-b border-gray-200 dark:border-gray-700">
                      <th className="pb-2 pr-4">When</th>
                      <th className="pb-2 pr-4">Log tag</th>
                      <th className="pb-2 pr-4">Email</th>
                      <th className="pb-2">Family</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sentRows.map((row) => (
                      <tr key={row.id} className="border-b border-gray-100 dark:border-gray-800">
                        <td className="py-2 pr-4 text-gray-600 dark:text-gray-400">
                          {new Date(row.sent_at).toLocaleDateString()}
                        </td>
                        <td className="py-2 pr-4 text-gray-700 dark:text-gray-300">{row.campaign}</td>
                        <td className="py-2 pr-4 text-gray-700 dark:text-gray-300">{row.email}</td>
                        <td className="py-2 text-gray-700 dark:text-gray-300">{row.family_name}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        )}
      </main>
    </div>
  )
}
