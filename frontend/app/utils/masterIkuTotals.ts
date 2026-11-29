import { enrichSasaranKegiatanRow } from '@/utils/apiSasaranRowEnrich'
import { RENSTRA_DEFAULT_YEAR } from '@/utils/masterSasaranDisplay'
import {
  dedupeMasterSasaranKegiatanDisplayRows,
  parseSasaranKegiatanApiList,
  prepareMasterSasaranKegiatanRows,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import {
  dedupeMasterSasaranProgramDisplayRows,
  hasLinkedProgramIndikator,
  isBridgeSpRow,
  parseSasaranProgramApiList,
  prepareMasterSasaranProgramRows,
  type RawSasaranProgramRow,
} from '@/utils/masterSasaranProgramRows'
import { parseIkssSequenceFromDbKode } from '@/utils/renstraIndikatorKode'
import { canonicalLanSsGroupKey } from '@/utils/renstraLanOfficial'
import { canonicalSsDisplayKode, normalizeFlatSasaranList } from '@/utils/sasaranStrategisApi'
import {
  normalizeUnitList,
  rowUnitIsEselon1ProgramPengampu,
  rowUnitIsEselon2Kegiatan,
  unitsForSasaranKegiatan,
  unitsForSasaranProgram,
  type UnitKerjaRow,
} from '@/utils/sasaranUnitFilter'

export type MasterIkuTotals = {
  strategis: number
  program: number
  kegiatan: number
  total: number
  sumber: 'master_ui_parity'
}

type SsCountRow = {
  ssId: number
  indId: number
  groupKey: string
  indikatorKodeDb: string
  renstraAnchor: string
}

function ssFlatRowDedupeKey(row: SsCountRow): string {
  const hierarchical = row.indikatorKodeDb.match(/^SS[.\-]\d+\.(\d+)$/i)
  const sub = hierarchical?.[1]
  if (sub != null) return `seq:${row.groupKey}:${sub}`
  const seq = parseIkssSequenceFromDbKode(row.indikatorKodeDb)
  if (seq != null) return `seq:${row.groupKey}:${seq}`
  return `id:${row.indId}`
}

function preferSsCountRow(a: SsCountRow, b: SsCountRow, primarySsId: number): SsCountRow {
  const score = (r: SsCountRow) => {
    let s = 0
    if (r.ssId === primarySsId) s += 100
    if (r.renstraAnchor === RENSTRA_DEFAULT_YEAR) s += 30
    if (r.indId != null && Number.isFinite(r.indId)) s += 50 - Math.min(r.indId, 49)
    return s
  }
  return score(a) >= score(b) ? a : b
}

/** Selaras `tableRows.length` di Master Sasaran Strategis (tanpa pencarian). */
export function countStrategisMasterIndikators(flat: Record<string, unknown>[]): number {
  const flatRows: SsCountRow[] = []
  for (const item of flat) {
    const idParts = String(item.id).split('-')
    const ssId = Number(item.ssId ?? idParts[0])
    const indRaw = item.indikatorId ?? (idParts[1] ? Number(idParts[1]) : null)
    if (indRaw == null || !Number.isFinite(Number(indRaw))) continue
    const indId = Number(indRaw)
    flatRows.push({
      ssId,
      indId,
      groupKey: canonicalSsDisplayKode(canonicalLanSsGroupKey(item)),
      indikatorKodeDb: String(item.indikatorKode || ''),
      renstraAnchor: String(item.tahun ?? '2025'),
    })
  }

  type Acc = { primarySsId: number; byKey: Map<string, SsCountRow> }
  const groups = new Map<string, Acc>()

  for (const row of flatRows) {
    if (!groups.has(row.groupKey)) {
      groups.set(row.groupKey, { primarySsId: row.ssId, byKey: new Map() })
    }
    const g = groups.get(row.groupKey)!
    if (row.ssId < g.primarySsId) g.primarySsId = row.ssId
    const dedupeKey = ssFlatRowDedupeKey(row)
    const prev = g.byKey.get(dedupeKey)
    g.byKey.set(dedupeKey, prev ? preferSsCountRow(prev, row, g.primarySsId) : row)
  }

  let n = 0
  for (const g of groups.values()) n += g.byKey.size
  return n
}

function scopeProgramMasterRows(
  items: RawSasaranProgramRow[],
  allUnits: UnitKerjaRow[],
): RawSasaranProgramRow[] {
  const eselon1 = unitsForSasaranProgram(allUnits)
  return items.filter(
    (item) =>
      !isBridgeSpRow(item) &&
      rowUnitIsEselon1ProgramPengampu(item.unit_kerja, eselon1, allUnits),
  )
}

/** Selaras `tableRows.length` di Master Sasaran Program (semua unit Eselon I). */
export function countProgramMasterIndikators(
  raw: unknown,
  allUnits: UnitKerjaRow[],
): number {
  const eselon1 = unitsForSasaranProgram(allUnits)
  const scoped = scopeProgramMasterRows(parseSasaranProgramApiList(raw), allUnits)
  const rows = dedupeMasterSasaranProgramDisplayRows(
    prepareMasterSasaranProgramRows(scoped),
    eselon1,
  )
  return rows.filter((item) => hasLinkedProgramIndikator(item)).length
}

function scopeKegiatanMasterRows(
  items: RawSasaranKegiatanRow[],
  allUnits: UnitKerjaRow[],
): RawSasaranKegiatanRow[] {
  const eselon2 = unitsForSasaranKegiatan(allUnits)
  return items.filter((item) => rowUnitIsEselon2Kegiatan(item.unit_kerja, eselon2, allUnits))
}

/** Selaras jumlah indikator di Master Sasaran Kegiatan (grup SK, semua unit Eselon II). */
export function countKegiatanMasterIndikators(raw: unknown, allUnits: UnitKerjaRow[]): number {
  const list = parseSasaranKegiatanApiList(raw).map((item) =>
    enrichSasaranKegiatanRow(item as Record<string, unknown>, allUnits),
  ) as RawSasaranKegiatanRow[]
  const scoped = scopeKegiatanMasterRows(list, allUnits)
  return dedupeMasterSasaranKegiatanDisplayRows(prepareMasterSasaranKegiatanRows(scoped)).length
}

export function computeMasterIkuTotalsFromApi(
  sasaranStrategis: unknown,
  sasaranProgram: unknown,
  sasaranKegiatan: unknown,
  unitKerjaRaw: unknown,
): MasterIkuTotals {
  const allUnits = normalizeUnitList(unitKerjaRaw)
  const ssFlat = normalizeFlatSasaranList(sasaranStrategis) as Record<string, unknown>[]
  const strategis = countStrategisMasterIndikators(ssFlat)
  const program = countProgramMasterIndikators(sasaranProgram, allUnits)
  const kegiatan = countKegiatanMasterIndikators(sasaranKegiatan, allUnits)
  return {
    strategis,
    program,
    kegiatan,
    total: strategis + program + kegiatan,
    sumber: 'master_ui_parity',
  }
}