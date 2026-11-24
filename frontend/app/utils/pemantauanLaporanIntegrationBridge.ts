import type { KinerjaIntegrationLevel } from '@/utils/kinerjaIntegrationStore'
import { listLevelLaporan } from '@/utils/kinerjaIntegrationStore'
import { parsePemantauanApiList, pemantauanNum } from '@/utils/pemantauanDisplay'

export type PemantauanApiIndexEntry = {
  pemantauanId: number | string
  indikatorId: number
  target: number | null
  realisasi: number | null
  unitLabel: string
}

/** Indeks baris laporan pemantauan di DB per ID indikator master. */
export function indexPemantauanApiByIndikatorId(raw: unknown): Map<number, PemantauanApiIndexEntry> {
  const map = new Map<number, PemantauanApiIndexEntry>()
  for (const row of parsePemantauanApiList(raw)) {
    const ind = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (!Number.isFinite(ind) || ind <= 0) continue
    const target = pemantauanNum(row.targetValue ?? row.target_value ?? row.target)
    const realisasi = pemantauanNum(
      row.realisasi ?? row.capaian ?? row.realisasiKik ?? row.realisasi_kik,
    )
    const unitLabel = String(
      row.unitKerjaNama ?? row.unit_kerja ?? row.unitKerja ?? row.pengampu ?? '',
    ).trim()
    if (!map.has(ind)) {
      map.set(ind, {
        pemantauanId: row.id ?? row.laporan_id ?? ind,
        indikatorId: ind,
        target: target > 0 ? target : null,
        realisasi: realisasi > 0 || row.realisasi != null || row.capaian != null ? realisasi : null,
        unitLabel,
      })
    }
  }
  return map
}

export function countLevelLaporanForYear(level: KinerjaIntegrationLevel, tahun: number): number {
  return listLevelLaporan().filter((r) => r.level === level && r.tahun === tahun).length
}