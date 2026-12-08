import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import {
  dispatchIntegrationChange,
  getLevelLaporanForUnit,
  getLevelPkUsulanForUnit,
  listLevelLaporan,
  saveLevelLaporan,
} from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { parsePemantauanApiList, pemantauanNum } from '@/utils/pemantauanDisplay'
import { laporanVisibleToVerifikator } from '@/utils/verifikatorLaporanRows'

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

function unitKerjaIdFromPemantauanRow(row: Record<string, unknown>): number | null {
  const direct = Number(row.unitKerjaId ?? row.unit_kerja_id ?? 0)
  if (Number.isFinite(direct) && direct > 0) return direct
  const ids = row.unit_kerja_ids ?? row.unitKerjaIds
  if (Array.isArray(ids) && ids.length) {
    const n = Number(ids[0])
    if (Number.isFinite(n) && n > 0) return n
  }
  return null
}

/**
 * Isi cache integrasi laporan dari API pemantauan (DB) agar role lain / profil browser
 * selaras dengan verifikator tanpa menyalin localStorage manual.
 */
export function hydrateLevelLaporanFromPemantauanApi(opts: {
  level: KinerjaIntegrationLevel
  pemantauanRaw: unknown
  tahun: number
  triwulan: LaporanTriwulan
  /** false saat dipanggil dari sync massal — hindari loop event integrasi. */
  notifyIntegration?: boolean
}): number {
  if (import.meta.server) return 0
  let merged = 0
  for (const row of parsePemantauanApiList(opts.pemantauanRaw)) {
    const ind = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (!Number.isFinite(ind) || ind <= 0) continue
    const hasRealisasiField =
      row.realisasi != null || row.capaian != null || row.realisasiKik != null || row.realisasi_kik != null
    if (!hasRealisasiField) continue
    const realisasi = pemantauanNum(row.realisasi ?? row.capaian ?? row.realisasiKik ?? row.realisasi_kik)
    const ukId = unitKerjaIdFromPemantauanRow(row)
    const recordIdRaw = ind
    const recordId =
      opts.level === 'kegiatan' && ukId != null
        ? pkUsulanStoreRecordId('kegiatan', recordIdRaw, ukId)
        : opts.level === 'program' && ukId != null
          ? pkUsulanStoreRecordId('program', recordIdRaw, ukId)
          : recordIdRaw
    const existing = getLevelLaporanForUnit(
      opts.level,
      recordId,
      opts.tahun,
      opts.triwulan,
      ukId,
    )
    if (existing && laporanVisibleToVerifikator(existing.status)) continue

    const unitLabel = String(
      row.unitKerjaNama ?? row.unit_kerja ?? row.unitKerja ?? row.pengampu ?? '',
    ).trim()
    const pk = getLevelPkUsulanForUnit(opts.level, recordIdRaw, opts.tahun, ukId)
    const targetFromApi = pemantauanNum(row.targetValue ?? row.target_value ?? row.target)
    const targetPk = pk?.targetDisetujui ?? (targetFromApi > 0 ? targetFromApi : null)

    saveLevelLaporan(
      {
        level: opts.level,
        recordId,
        rowKey: `${opts.level}-${recordId}-${opts.tahun}-${opts.triwulan}`,
        tahun: opts.tahun,
        triwulan: opts.triwulan,
        unitKerja: unitLabel || 'Unit Kerja',
        targetPkDisetujui: targetPk,
        realisasi,
        linkReferensi: '',
        analisa: '',
        capaianAksi: [],
        status: 'approved',
        updatedAt: new Date().toISOString(),
      },
      { notify: false, sync: false },
    )
    merged++
  }
  if (merged > 0 && opts.notifyIntegration !== false) dispatchIntegrationChange('level-laporan')
  return merged
}