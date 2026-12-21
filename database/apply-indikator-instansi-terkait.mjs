/**
 * Migrasi 0049 — instansi_terkait pada indikator_strategis & indikator_program
 * Usage: node database/apply-indikator-instansi-terkait.mjs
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

const sql = readFileSync(join(root, 'database/migrations/0049_indikator_instansi_terkait.sql'), 'utf8')
const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()
try {
  await client.query(sql)
  const check = await client.query(`
    SELECT table_name, column_name FROM information_schema.columns
    WHERE table_schema = 'sireva'
      AND table_name IN ('indikator_strategis', 'indikator_program')
      AND column_name = 'instansi_terkait'
    ORDER BY table_name
  `)
  console.log(
    check.rowCount === 2
      ? 'OK: kolom instansi_terkait pada indikator strategis & program.'
      : `Periksa manual: ${check.rowCount} kolom terdeteksi.`,
  )
} finally {
  await client.end()
}