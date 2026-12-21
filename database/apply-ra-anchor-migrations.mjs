/**
 * Jalankan SQL migrasi rencana aksi SS/SP (0030, 0031) bila belum ada di Drizzle journal.
 * Dipakai setelah update backend RA strategis/program.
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

const files = [
  '0030_rencana_aksi_indikator_program.sql',
  '0031_rencana_aksi_indikator_strategis.sql',
]

const client = new pg.Client({ connectionString: url })
await client.connect()

try {
  for (const name of files) {
    const path = join(dirname(fileURLToPath(import.meta.url)), 'migrations', name)
    const sql = readFileSync(path, 'utf8')
    console.log(`→ ${name}`)
    await client.query(sql)
    console.log(`  OK`)
  }
  console.log('Migrasi RA SS/SP selesai.')
} catch (err) {
  console.error('Gagal:', err?.message ?? err)
  process.exitCode = 1
} finally {
  await client.end()
}