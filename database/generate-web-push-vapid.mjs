/**
 * Cetak pasangan kunci VAPID untuk Web Push. Salin ke .env:
 *   WEB_PUSH_VAPID_PUBLIC_KEY=...
 *   WEB_PUSH_VAPID_PRIVATE_KEY=...
 *   WEB_PUSH_VAPID_SUBJECT=mailto:admin@lan.go.id
 */
import { execSync } from 'node:child_process'

try {
  const out = execSync('npx --yes web-push generate-vapid-keys', {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  console.log(out.trim())
  console.log('\nTambahkan juga WEB_PUSH_VAPID_SUBJECT=mailto:admin@lan.go.id')
} catch (err) {
  console.error('Gagal menjalankan web-push:', err?.message ?? err)
  process.exit(1)
}