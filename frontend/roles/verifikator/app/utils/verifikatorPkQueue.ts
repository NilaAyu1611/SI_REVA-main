import type { PkTargetUsulan, PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import {
  formatBaselineMetric,
  formatPkTargetMetric,
  formatRenstraTargetMetric,
  perencanaanPkStatusUi,
} from '@/utils/kinerjaTargetDisplay'
import { normalizeSatuanPresentaseNilai } from '@/utils/indikatorSatuan'
import {
  canonicalSsKodeFromFlatRow,
  normalizeFlatSasaranList,
  parseSsIdFromFlatRow,
  resolveSsIndikatorDisplayKode,
} from '@/utils/sasaranStrategisApi'
import { masterRenstraTargetDisplay } from '@/utils/kinerjaMasterBridge'
import { parseSasaranSequenceFromKode } from '@/utils/renstraKodeStandar'
import { resolveSsPlanningBaselineNilai } from '~/composables/usePerencanaanSsPlanningBaseline'
import type { PlanningBaselineOverrideKey } from '@/utils/planningBaselineResolve'

export type VerifikatorPkQueueRow = {
  rowKey: string
  indikatorStrategisId: number
  sasaranStrategisId: number
  unitKerja: string
  unitKerjaId: number | null
  kodeSs: string
  sasaranText: string
  kodeIk: string
  indikatorNama: string
  satuanKind: ReturnType<typeof normalizeSatuanPresentaseNilai>
  targetRenstra: number | null
  baseline: number | null
  pk: PkTargetUsulan | null
  status: PkUsulanStatus
  statusLabel: string
  filterKey: ReturnType<typeof perencanaanPkStatusUi>['filterKey']
}

export function buildVerifikatorPkQueue(
  rawFlat: unknown,
  pkByIndikator: Map<number, PkTargetUsulan>,
  tahun: string,
  unitFilter?: string,
  capaianByIndikatorId?: Map<number, number>,
  manualByKey?: Map<PlanningBaselineOverrideKey, number>,
): VerifikatorPkQueueRow[] {
  const capaian = capaianByIndikatorId ?? new Map<number, number>()
  const rows = normalizeFlatSasaranList(rawFlat)
  const byInd = new Map<number, VerifikatorPkQueueRow>()

  for (const item of rows) {
    const indId = Number(item.indikatorId ?? String(item.id ?? '').split('-')[1])
    if (!Number.isFinite(indId) || indId <= 0) continue

    const ssId = parseSsIdFromFlatRow(item as Record<string, unknown>)
    const pk = pkByIndikator.get(indId) ?? null
    const unit = String(pk?.unitKerja ?? item.ownerUnitName ?? item.pengampu ?? 'Unit kerja').trim()
    if (unitFilter && unitFilter !== 'all' && unit !== unitFilter) continue

    const satuanKind = normalizeSatuanPresentaseNilai(
      String(item.indikatorNama ?? ''),
      String(item.indikatorSatuan ?? ''),
    )
    const renstraStr = masterRenstraTargetDisplay(item as Record<string, unknown>, tahun, 'SS')
    const renstraNum =
      renstraStr === '—' ? null : Number(typeof renstraStr === 'string' ? renstraStr.replace(',', '.') : renstraStr)

    const unitKerjaId =
      pk?.unitKerjaId != null && Number.isFinite(pk.unitKerjaId)
        ? pk.unitKerjaId
        : item.unitKerjaId != null && Number.isFinite(Number(item.unitKerjaId))
          ? Number(item.unitKerjaId)
          : null

    const row: VerifikatorPkQueueRow = {
      rowKey: `${indId}-${unit}`,
      indikatorStrategisId: indId,
      sasaranStrategisId: ssId,
      unitKerja: unit,
      unitKerjaId,
      kodeSs: canonicalSsKodeFromFlatRow(item as Record<string, unknown>, rawFlat),
      sasaranText: String(item.sasaranText ?? item.namaSs ?? ''),
      kodeIk: resolveSsIndikatorDisplayKode(item as Record<string, unknown>),
      indikatorNama: String(item.indikatorNama ?? ''),
      satuanKind,
      targetRenstra: renstraNum != null && Number.isFinite(renstraNum) ? renstraNum : null,
      baseline: resolveSsPlanningBaselineNilai(indId, item.baseline, capaian, {
        unitKerjaId,
        manualByKey,
        pkBaselineNilai: pk?.baselineNilai ?? null,
      }).nilai,
      pk,
      status: pk?.status ?? 'empty',
      statusLabel: perencanaanPkStatusUi(pk).label,
      filterKey: perencanaanPkStatusUi(pk).filterKey,
    }
    byInd.set(indId, row)
  }

  for (const pk of pkByIndikator.values()) {
    if (byInd.has(pk.indikatorStrategisId)) continue
    const unit = String(pk.unitKerja ?? 'Unit kerja').trim()
    if (unitFilter && unitFilter !== 'all' && unit !== unitFilter) continue
    const master = rows.find((r) => Number(r.indikatorId) === pk.indikatorStrategisId)
    byInd.set(pk.indikatorStrategisId, {
      rowKey: `${pk.indikatorStrategisId}-${unit}`,
      indikatorStrategisId: pk.indikatorStrategisId,
      sasaranStrategisId: master ? parseSsIdFromFlatRow(master as Record<string, unknown>) : 0,
      unitKerja: unit,
      unitKerjaId:
        pk.unitKerjaId != null && Number.isFinite(pk.unitKerjaId)
          ? pk.unitKerjaId
          : master?.unitKerjaId != null && Number.isFinite(Number(master.unitKerjaId))
            ? Number(master.unitKerjaId)
            : null,
      kodeSs: master
        ? canonicalSsKodeFromFlatRow(master as Record<string, unknown>, rawFlat)
        : '—',
      sasaranText: master ? String(master.sasaranText ?? master.namaSs ?? '—') : '—',
      kodeIk: master ? resolveSsIndikatorDisplayKode(master as Record<string, unknown>) : '—',
      indikatorNama: master ? String(master.indikatorNama ?? '') : 'Indikator #' + pk.indikatorStrategisId,
      satuanKind: 'NILAI',
      targetRenstra: master
        ? (() => {
            const s = masterRenstraTargetDisplay(master as Record<string, unknown>, tahun, 'SS')
            const n = Number(s === '—' ? NaN : s)
            return Number.isFinite(n) ? n : null
          })()
        : null,
      baseline: resolveSsPlanningBaselineNilai(pk.indikatorStrategisId, master?.baseline, capaian, {
        unitKerjaId:
          pk.unitKerjaId != null && Number.isFinite(pk.unitKerjaId)
            ? pk.unitKerjaId
            : master?.unitKerjaId != null && Number.isFinite(Number(master.unitKerjaId))
              ? Number(master.unitKerjaId)
              : null,
        manualByKey,
        pkBaselineNilai: pk.baselineNilai ?? null,
      }).nilai,
      pk,
      status: pk.status,
      statusLabel: perencanaanPkStatusUi(pk).label,
      filterKey: perencanaanPkStatusUi(pk).filterKey,
    })
  }

  return [...byInd.values()].sort((a, b) => {
    const order = (s: PkUsulanStatus) =>
      s === 'proposed' ? 0 : s === 'draft' ? 1 : s === 'empty' ? 2 : s === 'rejected' ? 3 : 4
    const d = order(a.status) - order(b.status)
    if (d !== 0) return d
    return a.unitKerja.localeCompare(b.unitKerja, 'id')
  })
}

export function metricRenstra(row: VerifikatorPkQueueRow) {
  return formatRenstraTargetMetric(row.targetRenstra, row.satuanKind)
}

export function metricBaseline(row: VerifikatorPkQueueRow) {
  return formatBaselineMetric(
    row.baseline != null
      ? { indikatorStrategisId: row.indikatorStrategisId, nilai: row.baseline }
      : null,
    row.satuanKind,
  )
}

export function metricPk(row: VerifikatorPkQueueRow) {
  return formatPkTargetMetric(row.pk, row.satuanKind)
}

export type VerifikatorPkStats = {
  menunggu: number
  disetujui: number
  ditolak: number
  inputDitutup: number
}

export function computeVerifikatorPkStats(
  rows: VerifikatorPkQueueRow[],
  inputClosedCount: number,
): VerifikatorPkStats {
  let menunggu = 0
  let disetujui = 0
  let ditolak = 0
  for (const r of rows) {
    if (r.status === 'proposed') menunggu += 1
    if (r.status === 'approved') disetujui += 1
    if (r.status === 'rejected') ditolak += 1
  }
  return {
    menunggu,
    disetujui,
    ditolak,
    inputDitutup: inputClosedCount,
  }
}

export function ssQueueSortKey(kodeSs: string): number {
  return parseSasaranSequenceFromKode('SS', kodeSs) ?? 9999
}
