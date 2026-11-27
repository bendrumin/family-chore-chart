import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/supabase/database.types'

const PAGE = 1000

/**
 * Every row of a table, in pages of 1000. Asks for the row count first, then
 * fetches all pages at once instead of one after another, so chore_completions
 * (7k+ rows) costs two round trips rather than eight.
 */
export async function fetchAllRows<T>(
  admin: SupabaseClient<Database>,
  table: keyof Database['public']['Tables'],
  select: string
): Promise<T[]> {
  const { count, error } = await admin.from(table).select(select, { count: 'exact', head: true })
  if (error) throw new Error(`${table}: ${error.message}`)
  const pages = Math.max(1, Math.ceil((count ?? 0) / PAGE))
  const results = await Promise.all(
    Array.from({ length: pages }, (_, i) =>
      // Offset paging needs a stable order once there is more than one page.
      pages === 1
        ? admin.from(table).select(select)
        : admin.from(table).select(select).order('id').range(i * PAGE, i * PAGE + PAGE - 1)
    )
  )
  const rows: T[] = []
  for (const { data, error: e } of results) {
    if (e) throw new Error(`${table}: ${e.message}`)
    rows.push(...((data ?? []) as unknown as T[]))
  }
  // Rows added between the count and the last page land past the final range; pick them up.
  if (rows.length === pages * PAGE) {
    for (let from = rows.length; ; from += PAGE) {
      const { data, error: e } = await admin.from(table).select(select).order('id').range(from, from + PAGE - 1)
      if (e) throw new Error(`${table}: ${e.message}`)
      rows.push(...((data ?? []) as unknown as T[]))
      if (!data || data.length < PAGE) break
    }
  }
  return rows
}
