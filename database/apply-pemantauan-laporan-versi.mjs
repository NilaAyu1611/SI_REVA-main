/**
 * Tabel pemantauan_laporan_versi & pemantauan_laporan_riwayat (arsip isi laporan per pengajuan).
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
  const path = join(dirname(fileURLToPath(import.meta.url)), 'migrations', '0047_pemantauan_laporan_versi.sql')
  const sql = readFileSync(path, 'utf8')
  console.log('→ 0047_pemantauan_laporan_versi.sql')
  for (const stmt of splitSqlStatements(sql)) {
    await client.query(stmt)
  }
  console.log('Migrasi arsip versi pemantauan selesai.')
} catch (err) {
  console.error('Gagal:', err?.message ?? err)
  process.exitCode = 1
} finally {
  await client.end()
}