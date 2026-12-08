/**
 * Migrasi 0024 — usulan indikator pending di PK program & strategis.
 * Usage: node database/scripts/applyPkUsulanPendingProgramStrategis.mjs
 */
import dotenv from 'dotenv'
import pg from 'pg'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
dotenv.config({ path: join(root, '.env') })

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL tidak ada di .env')
  process.exit(1)
}

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } })
await client.connect()

const sql = readFileSync(join(root, 'database/migrations/0024_pk_usulan_pending_program_strategis.sql'), 'utf8')
await client.query(sql)
console.log('OK: 0024_pk_usulan_pending_program_strategis.sql')

await client.end()