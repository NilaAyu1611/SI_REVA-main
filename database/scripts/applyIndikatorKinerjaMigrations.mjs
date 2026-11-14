/**
 * Jalankan migrasi 0020 + 0021 pada DB dari root .env (DATABASE_URL).
 * Usage: node database/scripts/applyIndikatorKinerjaMigrations.mjs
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

async function runFile(file) {
  const sql = readFileSync(join(root, 'database/migrations', file), 'utf8')
  await client.query(sql)
  console.log('OK:', file)
}

await runFile('0020_indikator_kinerja_sumber.sql')
await runFile('0021_restore_renstra_indikator_kinerja.sql')
await runFile('0022_pk_usulan_pending_indikator.sql')
await runFile('0024_pk_usulan_pending_program_strategis.sql')

const restored = await client.query(`
  SELECT COUNT(*)::int AS n FROM sireva.indikator_kinerja
  WHERE deleted_at IS NULL AND kode_iku ~ '^SK\\.[0-9]+\\.[0-9]+$'
`)
console.log('Indikator Renstra aktif (pola SK.xx.yy):', restored.rows[0].n)

await client.end()
