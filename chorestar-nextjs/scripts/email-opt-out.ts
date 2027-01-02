/**
 * The list of people who asked not to get emails (lib/admin/email-opt-outs.ts).
 *
 *   npx tsx scripts/email-opt-out.ts add <email> ["note"]
 *   npx tsx scripts/email-opt-out.ts remove <email>      they asked to hear from us again
 *   npx tsx scripts/email-opt-out.ts list
 */
import { createClient } from '@supabase/supabase-js'
import { config } from 'dotenv'
import { normalizeEmail } from '../lib/admin/email-opt-outs'
config({ path: '.env.local', quiet: true })

// The keys in .env.local can end in a literal "\n".
const key = (process.env.SUPABASE_SERVICE_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY ?? '').trim().replace(/\\n$/, '')
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const admin: any = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!.trim(), key, { auth: { persistSession: false } })

async function main() {
  const [mode, rawEmail, note] = process.argv.slice(2)
  if (mode === 'list') {
    const { data, error } = await admin.from('email_opt_outs').select('email, note, created_at').order('created_at', { ascending: false })
    if (error) throw error
    for (const r of data) console.log(r.created_at.slice(0, 10), r.email, r.note ?? '')
    console.log(`${data.length} opted out`)
    return
  }
  const email = normalizeEmail(rawEmail ?? '')
  if ((mode !== 'add' && mode !== 'remove') || !/^\S+@\S+\.\S+$/.test(email)) throw new Error('Use: add <email> ["note"] | remove <email> | list')
  if (mode === 'remove') {
    const { data, error } = await admin.from('email_opt_outs').delete().eq('email', email).select('email')
    if (error) throw error
    console.log(data.length ? `${email} can get emails again` : `${email} was not on the list`)
    return
  }
  const { error } = await admin.from('email_opt_outs').upsert({ email, ...(note ? { note } : {}) })
  if (error) throw error
  console.log(`${email} will not get any more of these emails`)
  // People often reply from another address than the one they signed up with.
  const { data: family, error: lookupError } = await admin.from('profiles').select('id').ilike('email', email.replace(/[\\%_]/g, (c) => `\\${c}`)).limit(1)
  if (lookupError) throw lookupError
  if (!family.length) console.warn('No ChoreStar account uses this address. If they signed up with another one, add that too.')
}

main().catch((e) => { console.error(e.message ?? e); process.exit(1) })
