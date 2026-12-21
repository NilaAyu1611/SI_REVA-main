import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: join(root, '.env') })

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL tidak ada di .env')
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
try {
  const migration = join(root, 'database', 'migrations', '0035_rencana_aksi_strategis_scope.sql')
  await client.query(readFileSync(migration, 'utf8'))
  console.log('Migrasi cakupan aktivitas strategis selesai.')
} finally {
  await client.end()
}
