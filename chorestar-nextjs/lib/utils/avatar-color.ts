/**
 * children.avatar_color holds either a hex value (web picker) or a swatch
 * name from the iOS/Android picker. Several of those names (rose, mint,
 * emerald) aren't CSS colours, so the browser drew nothing: a blank circle.
 * This mirrors the apps' palette (iOS Color.fromString, Android Palette.hex)
 * so a kid looks the same on every platform.
 */
const NAMED: Record<string, string> = {
  red: '#ef4444', blue: '#3b82f6', green: '#22c55e', orange: '#f97316',
  purple: '#8b5cf6', violet: '#8b5cf6', pink: '#ec4899', yellow: '#f59e0b', amber: '#f59e0b',
  teal: '#14b8a6', indigo: '#6366f1', mint: '#34d399', cyan: '#06b6d4',
  brown: '#a16207', gray: '#6b7280', grey: '#6b7280',
  coral: '#ff804f', turquoise: '#40e0d1', rose: '#ff0080', emerald: '#4fc778',
  lime: '#84cc16', magenta: '#d946ef', lavender: '#a78bfa', peach: '#fdba74',
  sky: '#38bdf8', gold: '#eab308', navy: '#1e3a8a', maroon: '#7f1d1d',
  olive: '#65a30d', aqua: '#22d3ee', salmon: '#fb7185',
}

/** A CSS hex colour for a stored avatar colour, or null when there is none (callers keep their fallback). */
export function avatarHex(stored: string | null | undefined): string | null {
  const v = stored?.trim().toLowerCase()
  if (!v) return null
  // Six digits so callers can append an alpha pair (child-list's gradient).
  if (/^#[0-9a-f]{3}$/.test(v)) return '#' + [...v.slice(1)].map(c => c + c).join('')
  if (/^#([0-9a-f]{6}|[0-9a-f]{8})$/.test(v)) return v.slice(0, 7)
  return NAMED[v] ?? null
}
