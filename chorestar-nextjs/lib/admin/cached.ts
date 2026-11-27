import { revalidateTag, unstable_cache } from 'next/cache'
import { createServiceRoleClient } from '@/lib/supabase/server'

/**
 * The admin panels read whole tables, which takes a second or more per panel.
 * Results are kept in the Vercel data cache for five minutes and served stale
 * while they refresh in the background, so reopening the admin page is
 * instant. `?fresh=1` (the Refresh buttons) drops the cached copy first.
 *
 * Only call this after requireAdminApi(): the cache is shared, not per user.
 */
export async function adminCached<T>(
  key: string,
  request: Request,
  load: (admin: ReturnType<typeof createServiceRoleClient>) => Promise<T>
): Promise<T> {
  const tag = `admin:${key}`
  if (new URL(request.url).searchParams.get('fresh') === '1') revalidateTag(tag)
  return unstable_cache(() => load(createServiceRoleClient()), ['admin', key], {
    revalidate: 300,
    tags: [tag],
  })()
}
