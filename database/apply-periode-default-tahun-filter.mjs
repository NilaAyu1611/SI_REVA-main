/**
 * Migrasi 0043 — kolom default_tahun_filter pada sireva.periode
 * Usage: node database/apply-periode-default-tahun-filter.mjs
 */
import dotenv from 'dotenv'
import pg from 'pg'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: join(root, '.env') })

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL tidak ada di .env')
  process.exit(1)
}

const sql = readFileSync(join(root, 'database/migrations/0043_periode_default_tahun_filter.sql'), 'utf8')
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()
try {
  await client.query(sql)
  const check = await client.query(`
    SELECT column_name FROM information_schema.columns
    WHERE table_schema = 'sireva' AND table_name = 'periode' AND column_name = 'default_tahun_filter'
  `)
  console.log(
    check.rowCount ? 'OK: sireva.periode.default_tahun_filter ada.' : 'Gagal: kolom tidak terdeteksi.',
  )
} finally {
  await client.end()
}