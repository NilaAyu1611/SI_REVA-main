/**
 * Migrasi tabel ra_paket_usulan (status ajuan RA ke verifikator).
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

const client = new pg.Client({ connectionString: url })
await client.connect()

try {
  const path = join(dirname(fileURLToPath(import.meta.url)), 'migrations', '0032_ra_paket_usulan.sql')
  const sql = readFileSync(path, 'utf8')
  console.log('→ 0032_ra_paket_usulan.sql')
  await client.query(sql)
  console.log('Migrasi RA paket usulan selesai.')
} catch (err) {
  console.error('Gagal:', err?.message ?? err)
  process.exitCode = 1
} finally {
  await client.end()
}