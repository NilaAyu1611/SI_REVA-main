import { parsePemantauanApiList } from '@/utils/pemantauanDisplay'
import { resolveSkBaselineNilai } from '~/composables/usePerencanaanSkBaseline'
import { resolveSpBaselineNilai } from '~/composables/usePerencanaanSpBaseline'
import type { VerifikatorPreviewUnitRow } from '@/utils/verifikatorLevelPreviewRows'

export type PlanningBaselineLevel = 'program' | 'kegiatan'

export function capaianMapFromPemantauanList(
  rows: Record<string, unknown>[],
): Map<number, number> {
  const map = new Map<number, number>()
  for (const row of rows) {
    const indId = Number(row.indikator_id ?? row.indikatorId ?? row.indikator_program_id ?? 0)
    if (!Number.isFinite(indId) || indId <= 0) continue
    const rawVal = row.realisasi ?? row.realisasi_kik ?? row.realisasiKik
    if (rawVal == null || rawVal === '') continue
    const n = Number(typeof rawVal === 'string' ? rawVal.trim().replace(',', '.') : rawVal)
    if (!Number.isFinite(n)) continue
    map.set(indId, n)
  }
  return map
}

/** Capaian tahun acuan (tahun perencanaan − 1) — lintas unit untuk verifikator SS. */
export async function fetchPemantauanCapaianStrategis(acuanYear: number): Promise<Map<number, number>> {
  if (!Number.isFinite(acuanYear)) return new Map()
  try {
    const raw = await $fetch<unknown>(`/api/pemantauan-sasaran-strategis?tahun=${acuanYear}`)
    return capaianMapFromPemantauanList(parsePemantauanApiList(raw))
  } catch {
    return new Map()
  }
}

export async function fetchPemantauanCapaianForLevel(
  level: PlanningBaselineLevel,
  acuanYear: number,
): Promise<Map<number, number>> {
  if (!Number.isFinite(acuanYear)) return new Map()
  const api =
    level === 'program' ? `/api/pemantauan-program?tahun=${acuanYear}` : `/api/pemantauan-kegiatan?tahun=${acuanYear}`
  try {
    const raw = await $fetch<unknown>(api)
    return capaianMapFromPemantauanList(parsePemantauanApiList(raw))
  } catch {
    return new Map()
  }
}

export function enrichRowsWithBaselineAcuan(
  level: PlanningBaselineLevel,
  rows: VerifikatorPreviewUnitRow[],
  capaianByIndikatorId: Map<number, number>,
): VerifikatorPreviewUnitRow[] {
  return rows.map((row) => {
    const indId = Number(row.recordId)
    const resolver = level === 'program' ? resolveSpBaselineNilai : resolveSkBaselineNilai
    const bl = resolver(Number.isFinite(indId) && indId > 0 ? indId : null, null, capaianByIndikatorId)
    return {
      ...row,
      baselineDisplay: bl.display,
      baselineFromPemantauan: bl.fromPemantauan,
    }
  })
}
