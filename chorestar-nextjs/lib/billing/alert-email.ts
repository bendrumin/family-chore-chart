/**
 * Branded HTML for the founder's billing alerts, in the weekly report's style
 * (lavender page, white card, indigo #6366f1 button). Table layout and inline
 * styles only, so Gmail, Apple Mail and Outlook all render it the same.
 */

export interface AlertEmail {
  /** Small badge above the title, e.g. "Checkout failing". */
  badge: string
  tone: 'red' | 'amber'
  title: string
  lead: string
  /** Label/value rows; a value marked `code` is set in a monospace box. */
  rows?: { label: string; value: string; code?: boolean }[]
  bullets?: string[]
  buttons: { label: string; href: string }[]
  footer: string
}

const SITE = 'https://chorestar.app'
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif"
const TONES = {
  red: { bg: '#fef2f2', border: '#fecaca', text: '#b91c1c', dot: '#ef4444' },
  amber: { bg: '#fffbeb', border: '#fde68a', text: '#b45309', dot: '#f59e0b' },
}

export function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export function renderAlertEmail(a: AlertEmail): string {
  const tone = TONES[a.tone]
  const rows = (a.rows ?? [])
    .map((r) => {
      const value = r.code
        ? `<div style="font-family:SFMono-Regular,Menlo,Consolas,monospace;font-size:13px;line-height:1.5;color:#111827;background:#f9fafb;border:1px solid #e5e7eb;border-radius:8px;padding:10px 12px;word-break:break-word">${esc(r.value)}</div>`
        : `<div style="font-size:15px;color:#111827">${esc(r.value)}</div>`
      return `<tr><td style="padding:0 0 14px">
        <div style="font-size:12px;font-weight:700;color:#6b7280;text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px">${esc(r.label)}</div>
        ${value}
      </td></tr>`
    })
    .join('')
  const bullets = a.bullets?.length
    ? `<tr><td style="padding:0 0 14px">${a.bullets
        .map(
          (b) => `<div style="font-size:14px;line-height:1.5;color:#111827;padding:10px 12px;margin-bottom:8px;background:${tone.bg};border:1px solid ${tone.border};border-radius:8px">${esc(b)}</div>`
        )
        .join('')}</td></tr>`
    : ''
  const buttons = a.buttons
    .map(
      (b, i) => `<a href="${esc(b.href)}" style="display:inline-block;margin:0 8px 8px 0;padding:11px 18px;border-radius:10px;font-size:14px;font-weight:700;text-decoration:none;${
        i === 0 ? 'background:#6366f1;color:#ffffff' : 'background:#ffffff;color:#4f46e5;border:1px solid #c7d2fe'
      }">${esc(b.label)}</a>`
    )
    .join('')

  return `<!doctype html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>${esc(a.title)}</title></head>
<body style="margin:0;padding:0;background:#f5f3ff">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f3ff;font-family:${FONT}">
<tr><td align="center" style="padding:28px 16px">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px">
    <tr><td style="padding:0 4px 16px">
      <table role="presentation" cellpadding="0" cellspacing="0"><tr>
        <td style="vertical-align:middle"><img src="${SITE}/icon-192.png" width="32" height="32" alt="" style="display:block;border-radius:8px"></td>
        <td style="vertical-align:middle;padding-left:10px;font-size:16px;font-weight:800;color:#111827">ChoreStar</td>
        <td style="vertical-align:middle;padding-left:8px;font-size:13px;color:#6b7280">Founder alert</td>
      </tr></table>
    </td></tr>
    <tr><td style="background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;padding:24px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr><td style="padding:0 0 12px">
          <span style="display:inline-block;padding:4px 10px;border-radius:9999px;background:${tone.bg};border:1px solid ${tone.border};color:${tone.text};font-size:12px;font-weight:700">
            <span style="color:${tone.dot}">&#9679;</span>&nbsp;${esc(a.badge)}
          </span>
        </td></tr>
        <tr><td style="padding:0 0 8px;font-size:22px;line-height:1.3;font-weight:800;color:#111827">${esc(a.title)}</td></tr>
        <tr><td style="padding:0 0 20px;font-size:15px;line-height:1.55;color:#4b5563">${esc(a.lead)}</td></tr>
        ${bullets}
        ${rows}
        <tr><td style="padding:6px 0 0">${buttons}</td></tr>
      </table>
    </td></tr>
    <tr><td style="padding:14px 4px 0;font-size:12px;line-height:1.5;color:#6b7280">${esc(a.footer)}</td></tr>
  </table>
</td></tr>
</table>
</body></html>`
}

/** Plain-text twin for clients that block HTML, and for previews. */
export function renderAlertText(a: AlertEmail): string {
  return [
    `[${a.badge}] ${a.title}`,
    '',
    a.lead,
    '',
    ...(a.bullets ?? []).map((b) => `- ${b}`),
    ...(a.rows ?? []).map((r) => `${r.label}: ${r.value}`),
    '',
    ...a.buttons.map((b) => `${b.label}: ${b.href}`),
    '',
    a.footer,
  ].join('\n')
}
