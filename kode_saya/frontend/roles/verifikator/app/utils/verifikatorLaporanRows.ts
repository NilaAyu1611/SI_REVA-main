import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import {
  formatPemantauanNum,
  normalizePemantauanRow,
  parsePemantauanApiList,
  type PemantauanVariant,
} from '@/utils/pemantauanDisplay'

export type VerifikatorLaporanStatusBucket =
  | 'belum'
  | 'draft'
  | 'menunggu'
  | 'disetujui'
  | 'ditolak'

export type VerifikatorLaporanRow = {
  rowKey: string
  recordId: number | string
  unitKerjaId?: number | null
  unitLabel: string
  sasaranKode: string
  sasaranTitle: string
  kodeIk: string
  indikatorLabel: string
  triwulan: LaporanTriwulan
  triwulanLabel: string
  integrationLevel?: KinerjaIntegrationLevel
  targetDisplay: string
  /** Target Renstra tahun berjalan (jika tersedia dari master). */
  targetRenstraDisplay?: string
  realisasiDisplay: string
  capaianPct: number
  /** Persentase capaian ÷ target Renstra; null jika target tidak valid. */
  capaianPctRenstra: number | null
  status: VerifikatorLaporanStatusBucket
  statusLabel: string
  laporanStatus?: PkUsulanStatus | null
}

const TW_LABEL: Record<LaporanTriwulan, string> = {
  I: 'TW 1',
  II: 'TW 2',
  III: 'TW 3',
  IV: 'TW 4',
}

/** Laporan hanya masuk antrian verifikator setelah unit klik Ajukan (bukan draft). */
export function laporanVisibleToVerifikator(
  lapStatus: PkUsulanStatus | null | undefined,
): boolean {
  return lapStatus === 'proposed' || lapStatus === 'approved' || lapStatus === 'rejected'
}

export function verifikatorLaporanStatusBucket(
  lapStatus: PkUsulanStatus | null | undefined,
  hasRealisasi: boolean,
): VerifikatorLaporanStatusBucket {
  if (!lapStatus) return hasRealisasi ? 'draft' : 'belum'
  if (lapStatus === 'proposed') return 'menunggu'
  if (lapStatus === 'approved') return 'disetujui'
  if (lapStatus === 'rejected') return 'ditolak'
  return hasRealisasi ? 'draft' : 'belum'
}

export function verifikatorLaporanStatusLabel(bucket: VerifikatorLaporanStatusBucket): string {
  switch (bucket) {
    case 'menunggu':
      return 'Menunggu verifikasi'
    case 'disetujui':
      return 'Disetujui'
    case 'ditolak':
      return 'Perlu revisi'
    case 'draft':
      return 'Draft'
    default:
      return 'Belum dilaporkan'
  }
}

/** Label ringkas untuk sel TW di tabel rekapan. */
export function verifikatorLaporanStatusShort(bucket: VerifikatorLaporanStatusBucket): string {
  switch (bucket) {
    case 'menunggu':
      return 'Verifikasi'
    case 'disetujui':
      return 'Disetujui'
    case 'ditolak':
      return 'Revisi'
    case 'draft':
      return 'Draft'
    default:
      return '—'
  }
}

export function verifikatorTriwulanShort(tw: LaporanTriwulan): string {
  return TW_LABEL[tw]
}

function unitFromPemantauan(row: Record<string, unknown>): string {
  return String(
    row.unitKerjaNama ?? row.unit_kerja ?? row.unitKerja ?? row.pengampu ?? '—',
  ).trim()
}

function mapToLaporanRow(row: Record<string, unknown>, variant: PemantauanVariant): VerifikatorLaporanRow {
  const n = normalizePemantauanRow(row)
  const id = row.id ?? row.laporan_id ?? '—'
  const realisasi = n._realisasi
  let statusLabel = 'Belum dilaporkan'
  if (realisasi > 0) statusLabel = 'Dilaporkan — menunggu verifikasi'
  if (row.status_verifikasi === 'approved' || row.verifikasi_status === 'disetujui') {
    statusLabel = 'Disetujui'
  }
  if (row.status_verifikasi === 'rejected' || row.verifikasi_status === 'ditolak') {
    statusLabel = 'Ditolak'
  }

  if (variant === 'rencana-aksi') {
    const bucket: VerifikatorLaporanStatusBucket =
      statusLabel.includes('menunggu') ? 'menunggu'
      : statusLabel === 'Disetujui' ? 'disetujui'
      : statusLabel === 'Ditolak' ? 'ditolak'
      : realisasi > 0 ? 'draft'
      : 'belum'
    return {
      rowKey: String(id),
      recordId: id as number | string,
      unitLabel: unitFromPemantauan(row),
      sasaranKode: String(row.kode_sk ?? row.kode ?? 'RA'),
      sasaranTitle: String(row.sasaranText ?? row.sasaran_text ?? row.rencanaAksiNama ?? 'Rencana aksi'),
      kodeIk: String(row.kode_ik ?? row.kodeIk ?? '—'),
      indikatorLabel: String(row.indikatorNama ?? row.rencanaAksiNama ?? '—'),
      triwulan: 'III',
      triwulanLabel: TW_LABEL.III,
      targetDisplay: formatPemantauanNum(n._target),
      realisasiDisplay: formatPemantauanNum(n._realisasi),
      capaianPct: n._capaianPct,
      capaianPctRenstra: null,
      status: bucket,
      statusLabel,
    }
  }

  const bucket: VerifikatorLaporanStatusBucket =
    statusLabel.includes('menunggu') ? 'menunggu'
    : statusLabel === 'Disetujui' ? 'disetujui'
    : statusLabel === 'Ditolak' ? 'ditolak'
    : realisasi > 0 ? 'draft'
    : 'belum'
  return {
    rowKey: String(id),
    recordId: id as number | string,
    unitLabel: unitFromPemantauan(row),
    sasaranKode: String(row.kode ?? row.kode_sk ?? row.kode_ss ?? '—'),
    sasaranTitle: String(row.sasaranText ?? row.sasaran_text ?? '—'),
    kodeIk: String(row.kode_ik ?? row.kodeIk ?? '—'),
    indikatorLabel: String(row.indikatorNama ?? row.indikator_nama ?? '—'),
    triwulan: 'III',
    triwulanLabel: TW_LABEL.III,
    targetDisplay: formatPemantauanNum(n._target),
    realisasiDisplay: formatPemantauanNum(n._realisasi),
    capaianPct: n._capaianPct,
    capaianPctRenstra: null,
    status: bucket,
    statusLabel,
  }
}

export type VerifikatorLaporanUnitGroup = {
  groupKey: string
  unitLabel: string
  rows: VerifikatorLaporanRow[]
}

export function buildLaporanGroupsByUnit(raw: unknown, variant: PemantauanVariant): VerifikatorLaporanUnitGroup[] {
  const map = new Map<string, { groupKey: string; unitLabel: string; rows: VerifikatorLaporanRow[] }>()
  for (const row of parsePemantauanApiList(raw).map((r) => mapToLaporanRow(r, variant))) {
    const groupKey = `unit:${row.unitLabel}`
    let g = map.get(groupKey)
    if (!g) {
      g = { groupKey, unitLabel: row.unitLabel, rows: [] }
      map.set(groupKey, g)
    }
    g.rows.push(row)
  }
  return [...map.values()].sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, 'id'))
}

export function laporanSections(rows: VerifikatorLaporanRow[]) {
  const sections: { key: string; kode: string; title: string; rows: VerifikatorLaporanRow[] }[] = []
  for (const row of rows) {
    const key = `${row.sasaranKode}|${row.sasaranTitle}`
    const last = sections[sections.length - 1]
    if (last && last.key === key) last.rows.push(row)
    else sections.push({ key, kode: row.sasaranKode, title: row.sasaranTitle, rows: [row] })
  }
  return sections
}
