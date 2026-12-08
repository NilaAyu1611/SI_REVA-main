import { normalizeSatuanPresentaseNilai, type SatuanPresentaseNilai } from '@/utils/indikatorSatuan'
import {
  canonicalLanSsGroupKey,
  officialSsTitle,
  resolveSasaranKodeFromRow,
  ssGroupSortIndex,
} from '@/utils/renstraLanOfficial'
import {
  displaySsIndikatorKode,
  parseIkssSequenceFromDbKode,
} from '@/utils/renstraIndikatorKode'
import { parseSasaranSequenceFromKode } from '@/utils/renstraKodeStandar'
import { canonicalSsDisplayKode, listRegisteredMasterSs, normalizeFlatSasaranList } from '@/utils/sasaranStrategisApi'

export type SsFlatRow = {
  rowKey: string
  ssId: number
  indId: number | null
  groupKey: string
  kodeSs: string
  sasaranNama: string
  indikator: string
  targetRenstra: number | null
  satuanKind: SatuanPresentaseNilai
  satuan: string
  indikatorKodeDb: string
  ownerUnitName: string
  pengampu: string
  unitKerjaId: number | null
  hasTargetForYear: boolean
  baseline: number | null
  baselineTahun: number | null
}

export type SsAccordionIndicator = {
  rowKey: string
  ssId: number
  indId: number
  displayNo: number
  kodeIk: string
  indikator: string
  targetRenstra: number | null
  satuanKind: SatuanPresentaseNilai
  satuan: string
  hasTargetForYear: boolean
  ownerUnitName: string
  unitKerjaId: number | null
  baseline: number | null
  baselineTahun: number | null
}

export type SsAccordionGroup = {
  groupKey: string
  ssId: number
  kodeSs: string
  sasaranTitle: string
  ownerUnitName: string
  indicators: SsAccordionIndicator[]
}

function ssTableSortKey(kode: string): number {
  const n = parseSasaranSequenceFromKode('SS', kode)
  if (n != null) return n
  return ssGroupSortIndex(kode)
}

function ikSortNum(kodeDb: string): number {
  return parseIkssSequenceFromDbKode(kodeDb) ?? 9999
}

function flatRowDedupeKey(row: SsFlatRow): string {
  const hierarchical = row.indikatorKodeDb.match(/^SS-\d+\.(\d+)$/i)
  const sub = hierarchical?.[1]
  if (sub != null) return `seq:${row.groupKey}:${sub}`
  const seq = parseIkssSequenceFromDbKode(row.indikatorKodeDb)
  if (seq != null) return `seq:${row.groupKey}:${seq}`
  return `id:${row.indId}`
}

function preferFlatRow(a: SsFlatRow, b: SsFlatRow, primarySsId: number): SsFlatRow {
  const score = (r: SsFlatRow) => {
    let s = 0
    if (r.ssId === primarySsId) s += 100
    if (r.hasTargetForYear) s += 15
    if (r.indId != null && Number.isFinite(r.indId)) s += 50 - Math.min(r.indId, 49)
    return s
  }
  return score(a) >= score(b) ? a : b
}

export function mapFlatSasaranRows(
  raw: unknown,
  selectedYear: string,
): SsFlatRow[] {
  const rows = normalizeFlatSasaranList(raw)
  if (!rows.length) return []

  return rows.map((item, index) => {
    const targetObj = (item.targets as { tahun?: number; target?: number }[] | undefined)?.find(
      (t) => Number(t.tahun) === Number(selectedYear),
    )
    const idParts = String(item.id).split('-')
    const ssId = Number(item.ssId ?? idParts[0])
    const indId =
      item.indikatorId != null
        ? Number(item.indikatorId)
        : idParts[1]
          ? Number(idParts[1])
          : null
    const groupKey = canonicalSsDisplayKode(canonicalLanSsGroupKey(item))
    const satuanDb = String(item.indikatorSatuan || '')
    const satuanKind = normalizeSatuanPresentaseNilai(String(item.indikatorNama || ''), satuanDb)

    return {
      rowKey: `${ssId}-${indId ?? index}`,
      ssId,
      indId,
      groupKey,
      kodeSs: groupKey,
      sasaranNama: String(item.sasaranText || item.namaSs || '').trim(),
      indikator: String(item.indikatorNama || '—'),
      targetRenstra:
        targetObj != null && targetObj.target != null && !Number.isNaN(Number(targetObj.target))
          ? Number(targetObj.target)
          : null,
      satuan: satuanKind,
      satuanKind,
      indikatorKodeDb: String(item.indikatorKode || ''),
      ownerUnitName: String(item.ownerUnitName || item.pengampu || '').trim(),
      pengampu: String(item.pengampu || '').trim(),
      unitKerjaId:
        item.unitKerjaId != null && Number.isFinite(Number(item.unitKerjaId))
          ? Number(item.unitKerjaId)
          : null,
      hasTargetForYear:
        targetObj != null && targetObj.target != null && !Number.isNaN(Number(targetObj.target)),
      baseline: parseOptionalNumber(item.baseline ?? item.baseline_nilai),
      baselineTahun: parseOptionalNumber(item.baselineTahun ?? item.baseline_tahun),
    }
  })
}

function parseOptionalNumber(raw: unknown): number | null {
  if (raw == null || raw === '') return null
  const n = Number(raw)
  return Number.isFinite(n) ? n : null
}

export function buildSsAccordionGroups(flatRows: SsFlatRow[], raw: unknown): SsAccordionGroup[] {
  type Acc = { primarySsId: number; byKey: Map<string, SsFlatRow> }
  const groups = new Map<string, Acc>()

  for (const row of flatRows) {
    if (row.indId == null || !Number.isFinite(row.indId)) continue
    if (!groups.has(row.groupKey)) {
      groups.set(row.groupKey, { primarySsId: row.ssId, byKey: new Map() })
    }
    const g = groups.get(row.groupKey)!
    if (row.ssId < g.primarySsId) g.primarySsId = row.ssId
    const dedupeKey = flatRowDedupeKey(row)
    const prev = g.byKey.get(dedupeKey)
    g.byKey.set(dedupeKey, prev ? preferFlatRow(prev, row, g.primarySsId) : row)
  }

  const map = new Map<string, SsAccordionGroup>()
  for (const s of listRegisteredMasterSs(normalizeFlatSasaranList(raw))) {
    const gk = canonicalSsDisplayKode(s.kode)
    map.set(gk, {
      groupKey: gk,
      ssId: s.ssId,
      kodeSs: gk,
      sasaranTitle: officialSsTitle(s.kode) || s.sasaranText || '—',
      ownerUnitName: '',
      indicators: [],
    })
  }

  for (const [rawKey, acc] of groups) {
    const groupKey = canonicalSsDisplayKode(rawKey)
    const items = [...acc.byKey.values()].sort(
      (a, b) => ikSortNum(a.indikatorKodeDb) - ikSortNum(b.indikatorKodeDb),
    )
    const title =
      officialSsTitle(groupKey) || items[0]?.sasaranNama || map.get(groupKey)?.sasaranTitle || '—'
    const ownerUnitName = items.find((i) => i.ownerUnitName)?.ownerUnitName || ''
    const kodeSs = groupKey

    const indicators: SsAccordionIndicator[] = items.map((item, idx) => ({
      rowKey: item.rowKey,
      ssId: acc.primarySsId,
      indId: item.indId!,
      displayNo: idx + 1,
      kodeIk: displaySsIndikatorKode(kodeSs, null, idx + 1),
      indikator: item.indikator,
      targetRenstra: item.targetRenstra,
      satuanKind: item.satuanKind,
      satuan: item.satuan,
      hasTargetForYear: item.hasTargetForYear,
      ownerUnitName: item.ownerUnitName,
      unitKerjaId: item.unitKerjaId,
      baseline: item.baseline,
      baselineTahun: item.baselineTahun,
    }))

    map.set(groupKey, {
      groupKey,
      ssId: acc.primarySsId,
      kodeSs,
      sasaranTitle: title,
      ownerUnitName,
      indicators,
    })
  }

  for (const row of flatRows) {
    if (row.indId != null) continue
    if (map.has(row.groupKey)) continue
    map.set(row.groupKey, {
      groupKey: row.groupKey,
      ssId: row.ssId,
      kodeSs: row.kodeSs,
      sasaranTitle: officialSsTitle(row.groupKey) || row.sasaranNama || '—',
      ownerUnitName: row.ownerUnitName,
      indicators: [],
    })
  }

  return [...map.values()].sort((a, b) => ssTableSortKey(a.kodeSs) - ssTableSortKey(b.kodeSs))
}

