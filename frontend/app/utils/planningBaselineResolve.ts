export type PlanningBaselineLevel = 'strategis' | 'program' | 'kegiatan'

export type PlanningBaselineSumber = 'usulan_pk' | 'capaian_tahun_sebelumnya' | 'none'

export type PlanningBaselineResolved = {
  nilai: number | null
  display: string
  fromPemantauan: boolean
  sumber: PlanningBaselineSumber
}

export const PLANNING_BASELINE_EMPTY_DISPLAY = '—'

function capaianNumeric(raw: unknown): number | null {
  if (raw == null || raw === '') return null
  const n = Number(typeof raw === 'string' ? raw.trim().replace(',', '.') : raw)
  return Number.isFinite(n) ? n : null
}

/** Baseline usulan PK yang sah: NULL kosong; 0 hanya jika ada link referensi. */
export function meaningfulPkBaselineNilai(
  baselineNilai: unknown,
  referensiUrl?: string | null,
): number | null {
  const n = capaianNumeric(baselineNilai)
  if (n == null) return null
  if (n === 0) {
    const link = String(referensiUrl ?? '').trim()
    if (!link) return null
  }
  return n
}

/** Prioritas: baseline usulan PK (unit/admin perencanaan) → capaian pemantauan T−1 → belum diisi */
export function planningBaselineSumberShortLabel(
  sumber?: PlanningBaselineSumber,
  fromPemantauan?: boolean,
): 'Usulan' | 'Pemantauan' | null {
  if (sumber === 'usulan_pk') return 'Usulan'
  if (sumber === 'capaian_tahun_sebelumnya' || fromPemantauan) return 'Pemantauan'
  return null
}

export function resolvePlanningBaselineNilai(
  indikatorId: number | null | undefined,
  unitKerjaId: number | null | undefined,
  _manualByKey: Map<PlanningBaselineOverrideKey, number> | undefined,
  capaianByIndikatorId: Map<number, number>,
  manualByIndikatorId?: Map<number, number>,
  pkBaselineNilai?: number | null,
  pkBaselineReferensiUrl?: string | null,
): PlanningBaselineResolved {
  const fromPk = meaningfulPkBaselineNilai(pkBaselineNilai, pkBaselineReferensiUrl)
  if (fromPk != null) {
    return {
      nilai: fromPk,
      display: String(fromPk),
      fromPemantauan: false,
      sumber: 'usulan_pk',
    }
  }
  if (indikatorId != null && Number.isFinite(indikatorId) && indikatorId > 0) {
    const fromPm = capaianByIndikatorId.get(indikatorId)
    if (fromPm != null && Number.isFinite(fromPm)) {
      return {
        nilai: fromPm,
        display: String(fromPm),
        fromPemantauan: true,
        sumber: 'capaian_tahun_sebelumnya',
      }
    }
  }
  return {
    nilai: null,
    display: PLANNING_BASELINE_EMPTY_DISPLAY,
    fromPemantauan: false,
    sumber: 'none',
  }
}

/** Kunci manual lintas unit: `indikatorId:unitKerjaId` */
export type PlanningBaselineOverrideKey = `${number}:${number}`

export function overrideKey(indikatorId: number, unitKerjaId: number): PlanningBaselineOverrideKey {
  return `${indikatorId}:${unitKerjaId}`
}

export function capaianMapFromPemantauanRows(rows: Record<string, unknown>[]): Map<number, number> {
  const map = new Map<number, number>()
  for (const row of rows) {
    const indId = Number(row.indikator_id ?? row.indikatorId ?? row.indikator_program_id ?? 0)
    if (!Number.isFinite(indId) || indId <= 0) continue
    const rawVal =
      row.capaian ?? row.realisasi ?? row.realisasi_kik ?? row.realisasiKik
    const n = capaianNumeric(rawVal)
    if (n == null) continue
    map.set(indId, n)
  }
  return map
}

export function manualOverrideMapFromApiRows(
  rows: Record<string, unknown>[],
): Map<PlanningBaselineOverrideKey, number> {
  const map = new Map<PlanningBaselineOverrideKey, number>()
  for (const row of rows) {
    const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    const ukId = Number(row.unitKerjaId ?? row.unit_kerja_id ?? 0)
    const nilai = capaianNumeric(row.nilai)
    if (!Number.isFinite(indId) || indId <= 0 || !Number.isFinite(ukId) || ukId <= 0 || nilai == null) continue
    map.set(overrideKey(indId, ukId), nilai)
  }
  return map
}

export function manualOverrideMapByIndikatorForUnit(
  rows: Record<string, unknown>[],
  unitKerjaId: number | null,
): Map<number, number> {
  const map = new Map<number, number>()
  if (unitKerjaId == null || unitKerjaId <= 0) return map
  for (const row of rows) {
    const ukId = Number(row.unitKerjaId ?? row.unit_kerja_id ?? 0)
    if (ukId !== unitKerjaId) continue
    const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    const nilai = capaianNumeric(row.nilai)
    if (!Number.isFinite(indId) || indId <= 0 || nilai == null) continue
    map.set(indId, nilai)
  }
  return map
}