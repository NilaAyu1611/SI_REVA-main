/**
 * Kolom updated_at laporan kinerja triwulan & tahunan (0050, 0051).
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

const dir = dirname(fileURLToPath(import.meta.url))
const files = ['0050_laporan_triwulan_updated_at.sql', '0051_laporan_tahunan_updated_at.sql']

const client = new pg.Client({ connectionString: url })
await client.connect()

try {
  for (const file of files) {
    const sql = readFileSync(join(dir, 'migrations', file), 'utf8')
    console.log('→', file)
    await client.query(sql)
  }
  console.log('OK: kolom updated_at laporan triwulan & tahunan')
} catch (err) {
  console.error('Gagal:', err?.message ?? err)
  process.exit(1)
} finally {
  await client.end()
}