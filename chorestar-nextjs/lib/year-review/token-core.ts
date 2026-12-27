import crypto from 'node:crypto'

/**
 * Year in Review links: /year-review/<year>/<familyId>.<signature>. The page works
 * without signing in, because most families use the iPhone app and aren't
 * signed in on the web, so the link itself is the key: an HMAC of the family
 * id and year, 128 bits. No table, nothing to migrate, and a link can't be
 * turned into another family's by editing the id.
 *
 * Keyed by YEAR_REVIEW_SECRET when set, else the service-role key, which
 * every environment that can read the data already has. Rotating that key
 * invalidates old links, which is fine for a seasonal page.
 *
 * No server-only guard here so the local New Year email script can sign
 * links; app code imports ./token, which has the guard.
 */
function secret(): string {
  const s =
    process.env.YEAR_REVIEW_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.SUPABASE_SERVICE_KEY?.trim()
  if (!s) throw new Error('No secret for Year in Review links')
  return `chorestar-year-review:${s}`
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

function signature(familyId: string, year: number): string {
  return crypto.createHmac('sha256', secret()).update(`${familyId}:${year}`).digest('hex').slice(0, 32)
}

export function yearReviewToken(familyId: string, year: number): string {
  return `${familyId.toLowerCase()}.${signature(familyId.toLowerCase(), year)}`
}

/** The family id a token is for, or null when it isn't valid for that year. */
export function verifyYearReviewToken(token: string, year: number): string | null {
  const [id, sig] = decodeURIComponent(token).split('.')
  if (!id || !sig || !UUID.test(id) || !/^[0-9a-f]{32}$/.test(sig)) return null
  const want = Buffer.from(signature(id, year), 'hex')
  const got = Buffer.from(sig, 'hex')
  return want.length === got.length && crypto.timingSafeEqual(want, got) ? id : null
}

export function yearReviewUrl(familyId: string, year: number, origin = 'https://chorestar.app'): string {
  return `${origin}/year-review/${year}/${yearReviewToken(familyId, year)}`
}
