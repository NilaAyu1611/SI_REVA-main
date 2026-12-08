/**
 * Satu pintu integrasi master Renstra ↔ perencanaan ↔ verifikator.
 * Master super admin, unit, dan pimpinan memanggil helper yang sama — tidak menduplikasi logika kode/target/ID.
 */

import {
  formatMasterIkuLabel,
  resolveMasterIkuKode,
  targetForYear,
  type SasaranLevel,
} from '@/utils/masterSasaranDisplay'
import {
  canonicalSsKodeFromFlatRow,
  normalizeFlatSasaranList,
  parseSsIdFromFlatRow,
  resolveSsIndikatorDisplayKode,
  ssRenstraTargetForYear,
} from '@/utils/sasaranStrategisApi'

export const MASTER_SASARAN_LIST_API: Record<SasaranLevel, string> = {
  SS: '/api/sasaran-strategis',
  SP: '/api/sasaran-program',
  SK: '/api/sasaran-kegiatan',
}

export type KinerjaPlanningLevel = 'strategis' | 'program' | 'kegiatan'

export function planningLevelToSasaranLevel(level: KinerjaPlanningLevel): SasaranLevel {
  if (level === 'strategis') return 'SS'
  if (level === 'program') return 'SP'
  return 'SK'
}

export function unwrapMasterFlatList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: Record<string, unknown>[] }).data
  }
  return []
}

/** Kode sasaran strategis tampilan (SS.01) — sama dengan halaman master. */
export function masterSsKodeDisplay(row: Record<string, unknown>, flatList?: unknown): string {
  const list = flatList != null ? unwrapMasterFlatList(flatList) : undefined
  return canonicalSsKodeFromFlatRow(row, list)
}

/** Target Renstra kolom tabel — sama dengan halaman master. */
export function masterRenstraTargetDisplay(
  row: Record<string, unknown>,
  year: string,
  level: SasaranLevel,
): string {
  if (level === 'SS') return ssRenstraTargetForYear(row, year)
  const v = targetForYear(row, year, level)
  if (v == null || v === '' || v === 0) return '—'
  return String(v)
}

/** Kode IKSS/IKSP/IKSK tampilan — dari field API, bukan ditebak ulang. */
export function masterIndikatorKodeDisplay(
  row: Record<string, unknown>,
  level: SasaranLevel,
  urutDalamSasaran?: number,
): string {
  if (level === 'SS') return resolveSsIndikatorDisplayKode(row, urutDalamSasaran)
  const raw = resolveMasterIkuKode(row, level)
  if (!raw) return '—'
  return formatMasterIkuLabel(row, level) || raw
}

/** ID indikator resmi (PK & pemantauan mengacu ke sini). */
export function masterIndikatorIdFromRow(row: Record<string, unknown>, level: SasaranLevel): number | null {
  const keys =
    level === 'SS'
      ? ['indikatorId', 'indikator_id', 'indikatorStrategisId']
      : level === 'SP'
        ? ['indikatorId', 'indikator_id', 'indikatorProgramId']
        : ['indikatorId', 'indikator_id', 'indikatorKinerjaId', 'indikatorKegiatanId']
  for (const key of keys) {
    const n = Number(row[key])
    if (Number.isFinite(n) && n > 0) return n
  }
  return null
}

/** ID sasaran (ss/sp/sk) dari baris flat API. */
export function masterSasaranIdFromRow(row: Record<string, unknown>, level: SasaranLevel): number {
  if (level === 'SS') return parseSsIdFromFlatRow(row)
  if (level === 'SP') {
    const sp = Number(row.spId ?? row.id ?? 0)
    if (Number.isFinite(sp) && sp > 0) return sp
    const composite = String(row.id ?? '').split('-')[0]
    const n = Number(composite)
    return Number.isFinite(n) && n > 0 ? n : 0
  }
  const sk = Number(row.skId ?? row.id ?? 0)
  if (Number.isFinite(sk) && sk > 0) return sk
  const composite = String(row.id ?? '').split('-')[0]
  const n = Number(composite)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** Nama indikator dari master (nama tidak disalin ke tabel PK). */
export function masterIndikatorNamaFromRow(row: Record<string, unknown>): string {
  return String(
    row.indikatorNama ??
      row.indikator_nama ??
      row.indikator_strategis ??
      row.indikator_program ??
      row.indikator_kegiatan ??
      row.indikator ??
      'Indikator',
  ).trim()
}

/** Kunci unik usulan PK: satu indikator × unit × tahun × level. */
export function masterPkUsulanKey(
  level: KinerjaPlanningLevel,
  indikatorId: number,
  tahun: number,
  unitKerjaId?: number | null,
): string {
  return `${level}:${indikatorId}:${tahun}:${unitKerjaId ?? 0}`
}

export async function fetchMasterSasaranFlat(level: SasaranLevel): Promise<Record<string, unknown>[]> {
  const url = MASTER_SASARAN_LIST_API[level]
  const raw = await $fetch<unknown>(url)
  return unwrapMasterFlatList(raw)
}

/** Cari baris master per indikatorId (untuk enrich kartu dari API PK). */
export function findMasterRowByIndikatorId(
  flatList: unknown,
  level: SasaranLevel,
  indikatorId: number,
): Record<string, unknown> | null {
  for (const row of normalizeFlatSasaranList(flatList)) {
    const id = masterIndikatorIdFromRow(row, level)
    if (id === indikatorId) return row
  }
  for (const row of unwrapMasterFlatList(flatList)) {
    const id = masterIndikatorIdFromRow(row, level)
    if (id === indikatorId) return row
  }
  return null
}
