/**
 * Seed Supabase with dummy gift data.
 *
 * Prefer: set SUPABASE_DB_PASSWORD (Database settings → Database password)
 *   SUPABASE_DB_PASSWORD='...' node scripts/seed.mjs
 *
 * Or if tables already exist, this script seeds via the publishable REST key.
 */
import { createClient } from '@supabase/supabase-js'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')

const URL = process.env.VITE_SUPABASE_URL || 'https://gqzzbrnkwgklpaikzdjf.supabase.co'
const KEY =
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_8TtctOMt_KCANsW_2UHOMQ_xiFJG3zW'
const REF = 'gqzzbrnkwgklpaikzdjf'
const DB_PASSWORD = process.env.SUPABASE_DB_PASSWORD || process.env.POSTGRES_PASSWORD || ''

const photo = (seed) => `https://picsum.photos/seed/${seed}/640/640`

const CONTRIBUTORS = [
  {
    id: '11111111-1111-1111-1111-111111111101',
    token: 'shankar-demo',
    name: 'শঙ্কর',
    role: 'admin',
    sort_order: 0,
  },
  {
    id: '11111111-1111-1111-1111-111111111102',
    token: 'dishaani-demo',
    name: 'Dishaani',
    role: 'contributor',
    sort_order: 1,
  },
  {
    id: '11111111-1111-1111-1111-111111111103',
    token: 'srijoni-demo',
    name: 'Srijoni',
    role: 'contributor',
    sort_order: 2,
  },
  {
    id: '11111111-1111-1111-1111-111111111104',
    token: 'rohit-demo',
    name: 'Rohit',
    role: 'contributor',
    sort_order: 3,
  },
  {
    id: '11111111-1111-1111-1111-111111111105',
    token: 'sancharina-demo',
    name: 'সঞ্চারিণা',
    role: 'contributor',
    sort_order: 4,
  },
  {
    id: '11111111-1111-1111-1111-111111111199',
    token: 'srishti-demo',
    name: 'Srishti',
    role: 'srishti',
    sort_order: 999,
  },
]

const ENTRIES = [
  {
    id: '22222222-2222-2222-2222-222222222201',
    contributor_id: CONTRIBUTORS[0].id,
    body: 'What I’ve learned from you\nHow to listen without fixing, how to love without keeping score, and how to make a small flat feel like home.\n\nA memory I keep\nEvening tea after long days — your laugh turning the room warm again.\n\nWhat I want you to carry\nThat I am so proud to be your husband, and Canada will still have our jokes and our home.',
    photo_path: photo('shankar-for-srishti'),
    relation_note: 'Your husband',
  },
  {
    id: '22222222-2222-2222-2222-222222222202',
    contributor_id: CONTRIBUTORS[1].id,
    body: 'What I’ve learned from you\nKindness is not soft — it is brave. You make people feel chosen.\n\nA memory I keep\nLate-night talks where you somehow turned my worries into something lighter.\n\nWhat I want you to carry\nWe will be right here, cheering for every ordinary Tuesday you make beautiful.',
    photo_path: photo('dishaani-for-srishti'),
    relation_note: 'Friend',
  },
  {
    id: '22222222-2222-2222-2222-222222222203',
    contributor_id: CONTRIBUTORS[2].id,
    body: 'What I’ve learned from you\nHow to celebrate small wins, and how to show up even when life is messy.\n\nA memory I keep\nYour laugh in the room — the loud one that starts everyone else laughing too.\n\nWhat I want you to carry\nA piece of home is always waiting for you. Write to us. Visit in stories.',
    photo_path: photo('srijoni-for-srishti'),
    relation_note: 'Sister-friend',
  },
  {
    id: '22222222-2222-2222-2222-222222222204',
    contributor_id: CONTRIBUTORS[3].id,
    body: 'What I’ve learned from you\nStrength can be gentle.\n\nA memory I keep\nAdvice you never made heavy, and jokes at exactly the right time.\n\nWhat I want you to carry\nWhenever you feel far away, remember how many of us are rooting for you — loudly and proudly.',
    photo_path: photo('rohit-for-srishti'),
    relation_note: 'Friend',
  },
  {
    id: '22222222-2222-2222-2222-222222222205',
    contributor_id: CONTRIBUTORS[4].id,
    body: 'What I’ve learned from you\nভালোবাসা মানেই প্রতিদিন একটু করে খেয়াল রাখা।\n\nA memory I keep\nতোর হাসিতে বাড়ি ভরে যায়।\n\nWhat I want you to carry\nকানাডায় যখন নতুন সকাল আসবে, মনে রেখো — এখানেও তোর জন্য একটা জায়গা সবসময় খালি থাকবে।',
    photo_path: photo('sancharina-for-srishti'),
    relation_note: 'পরিবার',
  },
]

async function applyViaPostgres(password) {
  const sql = fs.readFileSync(path.join(root, 'supabase/setup_and_seed.sql'), 'utf8')
  const hosts = [
    { host: `db.${REF}.supabase.co`, user: 'postgres', port: 5432 },
    { host: `aws-0-us-east-1.pooler.supabase.com`, user: `postgres.${REF}`, port: 6543 },
    { host: `aws-0-us-east-2.pooler.supabase.com`, user: `postgres.${REF}`, port: 6543 },
    { host: `aws-0-ap-south-1.pooler.supabase.com`, user: `postgres.${REF}`, port: 6543 },
    { host: `aws-0-ca-central-1.pooler.supabase.com`, user: `postgres.${REF}`, port: 6543 },
  ]

  let lastErr
  for (const h of hosts) {
    const client = new pg.Client({
      host: h.host,
      port: h.port,
      user: h.user,
      password,
      database: 'postgres',
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 4000,
    })
    try {
      await client.connect()
      await client.query(sql)
      await client.end()
      console.log('Applied setup_and_seed.sql via', h.host)
      return true
    } catch (e) {
      lastErr = e
      try {
        await client.end()
      } catch {
        /* ignore */
      }
    }
  }
  throw lastErr || new Error('Could not connect with DB password')
}

async function seedViaRest() {
  const supabase = createClient(URL, KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  const { error: probe } = await supabase.from('contributors').select('id').limit(1)
  if (probe) throw probe

  // Replace roster
  await supabase.from('entries').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  await supabase.from('contributors').delete().neq('id', '00000000-0000-0000-0000-000000000000')

  const { error: cErr } = await supabase.from('contributors').insert(CONTRIBUTORS)
  if (cErr) throw cErr
  const { error: eErr } = await supabase.from('entries').insert(ENTRIES)
  if (eErr) throw eErr

  const { data, error } = await supabase
    .from('contributors')
    .select('name, role, entries(id)')
    .order('sort_order')
  if (error) throw error
  console.log(
    'Seeded via REST:',
    data.map((d) => `${d.name} (${d.role})`).join(', '),
  )
}

async function main() {
  if (DB_PASSWORD) {
    await applyViaPostgres(DB_PASSWORD)
    console.log('Done.')
    return
  }

  try {
    await seedViaRest()
    console.log('Done.')
  } catch (e) {
    const msg = e?.message || String(e)
    console.error('Seed failed:', msg)
    console.error(`
Tables are missing or unreachable.

1) Open: https://supabase.com/dashboard/project/${REF}/sql/new
2) Paste supabase/setup_and_seed.sql and click Run
   OR set your DB password and re-run:
   SUPABASE_DB_PASSWORD='your-db-password' node scripts/seed.mjs
`)
    process.exit(1)
  }
}

main()
