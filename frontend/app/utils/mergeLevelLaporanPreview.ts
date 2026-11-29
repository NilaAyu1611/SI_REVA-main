import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import {
  computeCapaianPct,
  getLevelLaporan,
  getLevelPkUsulan,
  listLevelLaporan,
} from '@/utils/kinerjaIntegrationStore'
import { parseRenstraTargetNumber } from '@/utils/buildUnitPemantauanIndicators'
import type {
  VerifikatorLaporanRow,
  VerifikatorLaporanUnitGroup,
} from '@/utils/verifikatorLaporanRows'
import { buildLaporanGroupsByUnit } from '@/utils/verifikatorLaporanRows'

const DEFAULT_TW: LaporanTriwulan = 'III'

export function mergeLevelLaporanIntoRows(
  level: KinerjaIntegrationLevel,
  rows: VerifikatorLaporanRow[],
  tahun: string,
  triwulan: LaporanTriwulan = DEFAULT_TW,
): VerifikatorLaporanRow[] {
  const y = Number(tahun)
  if (!Number.isFinite(y)) return rows
  return rows.map((row) => overlayLaporanRow(level, row, y, triwulan))
}

export function overlayLaporanRow(
  level: KinerjaIntegrationLevel,
  row: VerifikatorLaporanRow,
  tahun: number,
  triwulan: LaporanTriwulan,
): VerifikatorLaporanRow {
  const lap = getLevelLaporan(level, row.recordId, tahun, triwulan)
  if (lap) {
    const cap = computeCapaianPct(lap.targetPkDisetujui, lap.realisasi)
    let statusLabel = 'Draft laporan'
    if (lap.status === 'proposed') statusLabel = 'Dilaporkan — menunggu verifikasi'
    if (lap.status === 'approved') statusLabel = 'Disetujui'
    if (lap.status === 'rejected') statusLabel = 'Ditolak'
    const rsNum = parseRenstraTargetNumber(row.targetRenstraDisplay ?? '')
    const capRs = computeCapaianPct(rsNum, lap.realisasi ?? null)
    return {
      ...row,
      targetDisplay: lap.targetPkDisetujui != null ? String(lap.targetPkDisetujui) : row.targetDisplay,
      realisasiDisplay: lap.realisasi != null ? String(lap.realisasi) : row.realisasiDisplay,
      capaianPct: cap ?? row.capaianPct,
      capaianPctRenstra: capRs ?? row.capaianPctRenstra,
      statusLabel,
    }
  }
  const pk = getLevelPkUsulan(level, row.recordId, tahun)
  if (pk?.status === 'approved' && pk.targetDisetujui != null) {
    return {
      ...row,
      targetDisplay: String(pk.targetDisetujui),
      statusLabel: 'Belum dilaporkan',
    }
  }
  return row
}

function unwrapList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

/** Gabungkan laporan demo (localStorage) dengan daftar pemantauan API. */
export function buildKegiatanLaporanGroupsMerged(
  pemantauanRaw: unknown,
  skRaw: unknown,
  tahun: string,
  triwulan: LaporanTriwulan = DEFAULT_TW,
): VerifikatorLaporanUnitGroup[] {
  const base = buildLaporanGroupsByUnit(pemantauanRaw, 'kegiatan').map((g) => ({
    ...g,
    rows: mergeLevelLaporanIntoRows('kegiatan', g.rows, tahun, triwulan),
  }))

  const y = Number(tahun)
  if (!Number.isFinite(y)) return base

  const knownIds = new Set<string>()
  for (const g of base) {
    for (const r of g.rows) knownIds.add(String(r.recordId))
  }

  const map = new Map<string, VerifikatorLaporanUnitGroup>()
  for (const g of base) map.set(g.groupKey, { ...g, rows: [...g.rows] })

  for (const lap of listLevelLaporan().filter(
    (l) => l.level === 'kegiatan' && l.tahun === y && l.triwulan === triwulan,
  )) {
    if (knownIds.has(String(lap.recordId))) continue
    const sk = unwrapList(skRaw).find((r) => String(r.id ?? r.skId) === String(lap.recordId))
    const unitLabel = lap.unitKerja || 'Unit Kerja'
    const groupKey = `unit:${unitLabel}`
    let g = map.get(groupKey)
    if (!g) {
      g = { groupKey, unitLabel, rows: [] }
      map.set(groupKey, g)
    }
    const row: VerifikatorLaporanRow = overlayLaporanRow(
      'kegiatan',
      {
        rowKey: lap.rowKey,
        recordId: lap.recordId,
        unitLabel,
        sasaranKode: String(sk?.kode ?? sk?.kode_sk ?? `SK-${lap.recordId}`),
        sasaranTitle: String(sk?.sasaran_kegiatan_text ?? sk?.sasaranText ?? 'Sasaran kegiatan'),
        indikatorLabel: String(sk?.indikator_kinerja ?? sk?.indikatorNama ?? 'Indikator'),
        targetDisplay: lap.targetPkDisetujui != null ? String(lap.targetPkDisetujui) : '—',
        realisasiDisplay: lap.realisasi != null ? String(lap.realisasi) : '—',
        capaianPct: computeCapaianPct(lap.targetPkDisetujui, lap.realisasi) ?? 0,
        capaianPctRenstra: null,
        statusLabel: 'Draft laporan',
      },
      y,
      triwulan,
    )
    g.rows.push(row)
    knownIds.add(String(lap.recordId))
  }

  return [...map.values()].sort((a, b) => a.unitLabel.localeCompare(b.unitLabel, 'id'))
}

export function countLaporanMenunggu(
  level: KinerjaIntegrationLevel,
  rows: VerifikatorLaporanRow[],
  tahun: string,
  triwulan: LaporanTriwulan = DEFAULT_TW,
): number {
  const y = Number(tahun)
  if (!Number.isFinite(y)) return 0
  let n = 0
  for (const row of rows) {
    const lap = getLevelLaporan(level, row.recordId, y, triwulan)
    if (lap?.status === 'proposed') n++
  }
  return n
}
