/**
 * Salin notifikasi antrian verifikator (30 hari terakhir) ke semua user super_admin
 * dengan link yang disesuaikan — untuk data sebelum fan-out backend diperbarui.
 */
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import pg from 'pg'

const Kinds = [
  'pk_submitted',
  'pk_baseline_admin_edit',
  'laporan_submitted',
  'laporan_kinerja_saved',
]

function superAdminLink(linkPath) {
  if (!linkPath || !String(linkPath).trim()) return '/super_admin/dashboard'
  const p = String(linkPath).trim()
  if (p.startsWith('/super_admin')) return p
  if (p.startsWith('/verifikator/perencanaan/sasaran-strategis')) return '/super_admin/sasaran-strategis'
  if (p.startsWith('/verifikator/perencanaan/sasaran-program')) return '/super_admin/sasaran-program'
  if (p.startsWith('/verifikator/perencanaan/sasaran-kegiatan')) return '/super_admin/sasaran-kegiatan'
  if (p.startsWith('/verifikator/verifikasi-usulan/strategis')) return '/super_admin/sasaran-strategis'
  if (p.startsWith('/verifikator/verifikasi-usulan/program')) return '/super_admin/sasaran-program'
  if (p.startsWith('/verifikator/verifikasi-usulan/kegiatan')) return '/super_admin/sasaran-kegiatan'
  if (p.startsWith('/verifikator/pemantauan-kinerja/')) {
    return '/super_admin/pemantauan-kinerja/' + p.slice('/verifikator/pemantauan-kinerja/'.length)
  }
  if (p.startsWith('/verifikator/')) return p.replace(/^\/verifikator\//, '/super_admin/')
  return p
}

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: join(root, '.env') })

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()

try {
  const saUsers = await client.query(`
    SELECT DISTINCT u.id
    FROM sireva.users u
    LEFT JOIN sireva.user_roles ur ON ur.user_id = u.id
    LEFT JOIN sireva.roles r ON r.id = ur.role_id
    WHERE COALESCE(u.is_active, TRUE) = TRUE
      AND (
        LOWER(COALESCE(r.kode, '')) = 'super_admin'
        OR u.role_id = 1
      )
  `)
  const superAdminIds = saUsers.rows.map((r) => Number(r.id)).filter((id) => id > 0)
  if (!superAdminIds.length) {
    console.log('Tidak ada user super_admin.')
    process.exit(0)
  }

  const source = await client.query(
    `
    SELECT DISTINCT ON (kind, title, body, date_trunc('minute', created_at))
      kind, title, body, link_path, created_at
    FROM sireva.notifications
    WHERE kind = ANY($1::text[])
      AND created_at > NOW() - INTERVAL '30 days'
    ORDER BY kind, title, body, date_trunc('minute', created_at), created_at DESC
    `,
    [Kinds],
  )

  let inserted = 0
  for (const row of source.rows) {
    const saLink = superAdminLink(row.link_path)
    for (const uid of superAdminIds) {
      const exists = await client.query(
        `
        SELECT 1 FROM sireva.notifications
        WHERE user_id = $1 AND kind = $2 AND title = $3 AND body = $4
        LIMIT 1
        `,
        [uid, row.kind, row.title, row.body],
      )
      if (exists.rows.length) continue
      await client.query(
        `
        INSERT INTO sireva.notifications (user_id, kind, title, body, link_path, created_at)
        VALUES ($1, $2, $3, $4, $5, $6)
        `,
        [uid, row.kind, row.title, row.body, saLink, row.created_at],
      )
      inserted += 1
    }
  }
  console.log(`Backfill selesai: ${inserted} notifikasi baru untuk super_admin.`)
} catch (err) {
  console.error('Gagal:', err?.message ?? err)
  process.exit(1)
} finally {
  await client.end()
}