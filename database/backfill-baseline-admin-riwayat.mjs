/**
 * Salin audit planning_baseline_logs (yang ada alasan) → riwayat baseline_admin_edit
 * untuk usulan SK yang belum punya event serupa.
 */
import dotenv from 'dotenv'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import pg from 'pg'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
dotenv.config({ path: join(root, '.env') })

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()

const logs = await client.query(`
  SELECT l.*, u.indikator_kinerja_id, u.unit_kerja_id, u.tahun, u.target_usulan, u.link_referensi
  FROM sireva.planning_baseline_logs l
  JOIN sireva.pk_usulan_indikator_kegiatan u ON u.id = l.pk_usulan_id
  WHERE l.level = 'kegiatan'
    AND l.alasan IS NOT NULL
    AND btrim(l.alasan) <> ''
  ORDER BY l.id
`)

let inserted = 0
for (const log of logs.rows) {
  const dup = await client.query(
    `
    SELECT 1 FROM sireva.pk_usulan_kegiatan_riwayat
    WHERE usulan_id = $1
      AND event_type = 'baseline_admin_edit'
      AND created_at = $2
    LIMIT 1
    `,
    [log.pk_usulan_id, log.created_at],
  )
  if (dup.rowCount > 0) continue

  const lama = log.nilai_lama != null ? String(log.nilai_lama) : '—'
  const baru = log.nilai_baru != null ? String(log.nilai_baru) : '—'
  const catatan = `Perubahan: ${lama} → ${baru}. Alasan: ${String(log.alasan).trim()}`

  await client.query(
    `
    INSERT INTO sireva.pk_usulan_kegiatan_riwayat
      (usulan_id, indikator_kinerja_id, unit_kerja_id, tahun, event_type, actor_role,
       baseline_nilai, target_usulan, target_disetujui, link_referensi, baseline_link_referensi, catatan, created_at)
    VALUES ($1,$2,$3,$4,'baseline_admin_edit','super_admin',$5,$6,NULL,$7,$8,$9,$10)
    `,
    [
      log.pk_usulan_id,
      log.indikator_kinerja_id,
      log.unit_kerja_id,
      log.tahun,
      log.nilai_baru,
      log.target_usulan,
      log.link_referensi ?? '',
      log.url_baru ?? '',
      catatan,
      log.created_at,
    ],
  )
  inserted++
}

console.log(`Backfill selesai: ${inserted} baris riwayat baseline_admin_edit.`)
await client.end()