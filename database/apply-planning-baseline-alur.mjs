/**
 * Model baseline perencanaan (0040): metadata kolom + planning_baseline_logs + migrasi NULL.
 */
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: join(root, '.env') })

const url = process.env.DATABASE_URL
if (!url) {
  console.error('DATABASE_URL tidak ada di .env')
  process.exit(1)
}

function splitSqlStatements(sql) {
  return sql
    .split(/-->\s*statement-breakpoint\s*/i)
    .map((part) => part.trim())
    .filter(Boolean)
}

const client = new pg.Client({ connectionString: url })
await client.connect()

try {
  for (const file of [
    '0040_planning_baseline_alur.sql',
    '0041_pk_riwayat_baseline_link.sql',
    '0042_pk_riwayat_baseline_admin_event.sql',
  ]) {
    const path = join(dirname(fileURLToPath(import.meta.url)), 'migrations', file)
    const sql = readFileSync(path, 'utf8')
    console.log(`→ ${file}`)
    for (const stmt of splitSqlStatements(sql)) {
      await client.query(stmt)
    }
  }
  console.log('Migrasi alur baseline perencanaan selesai.')
} catch (err) {
  console.error('Gagal:', err?.message ?? err)
  process.exit(1)
} finally {
  await client.end()
}