/**
 * Tabel sireva.push_subscriptions (Web Push).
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
  const path = join(dirname(fileURLToPath(import.meta.url)), 'migrations', '0053_push_subscriptions.sql')
  const sql = readFileSync(path, 'utf8')
  console.log('→ 0053_push_subscriptions.sql')
  await client.query(sql)
  const r = await client.query("SELECT to_regclass('sireva.push_subscriptions') AS push_subscriptions")
  console.log('OK:', r.rows[0])
} catch (err) {
  console.error('Gagal:', err?.message ?? err)
  process.exit(1)
} finally {
  await client.end()
}