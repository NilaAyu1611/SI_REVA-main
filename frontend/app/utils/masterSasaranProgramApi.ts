/** Helper form master SP — cari sasaran program existing per unit + kode SP resmi. */

import { formatSasaranKode, parseSasaranSequenceFromKode } from '@/utils/renstraKodeStandar'
import {
  canonicalSpGroupKey,
  formatRenstraSasaranKode,
  localSpKodeForUnitSasaran,
  officialSpKodeFromGroupKey,
  officialSpNamaForUnitKode,
  officialSpTitleFromGroupKey,
  OFFICIAL_SP,
  resolveSasaranKodeFromRow,
  spGroupSortIndexFromKey,
} from '@/utils/renstraLanOfficial'
import { resolveRowUnitToEselon1, unitsForSasaranProgram, type UnitKerjaRow } from '@/utils/sasaranUnitFilter'
import {
  isBridgeSpRow,
  parseSasaranProgramApiList,
  ssIndukLabel,
  type RawSasaranProgramRow,
} from '@/utils/masterSasaranProgramRows'

export type MasterSpFormHit = {
  spId: number
  kode: string
  nama: string
  ssId: number | null
  ikssId: number | null
}

function normKodeSp(raw: string): string {
  return formatRenstraSasaranKode('SP', raw, undefined) || String(raw || '').trim().toUpperCase()
}

export function officialSpNamaFromKode(kode: string, unitEselon1?: string | null): string {
  const k = normKodeSp(kode)
  const fromUnit = officialSpNamaForUnitKode(unitEselon1, k)
  if (fromUnit) return fromUnit
  const hit = OFFICIAL_SP.find((o) => o.kode.toUpperCase() === k.toUpperCase())
  return hit?.nama ?? ''
}

export function parseMasterSpFlatList(raw: unknown): RawSasaranProgramRow[] {
  return parseSasaranProgramApiList(raw)
}

/** Cari SP di unit menurut kode resmi (SP-1…) atau kode di database — tanpa dropdown. */
export type RegisteredMasterSp = {
  spId: number
  spGroupKey: string
  kode: string
  sasaranText: string
  unitKerja: string
  ssInduk: string
}

function localSpSortRank(unit: string, sasaranText: string, spId: number): number {
  const matched = localSpKodeForUnitSasaran(unit, sasaranText)
  if (matched) {
    const n = parseSpNumberFromKode(matched)
    if (n != null) return n
  }
  return 1000 + spId
}

/** Kode tampilan SP-1, SP-2, … per unit (bukan kode global di database). */
export function buildLocalSpDisplayBySpId(
  flatList: unknown[],
  eselon1Units: UnitKerjaRow[],
): Map<number, { kode: string; spGroupKey: string }> {
  const byUnit = new Map<string, Array<{ spId: number; rank: number; text: string }>>()
  const seenSp = new Set<number>()

  for (const row of parseMasterSpFlatList(flatList)) {
    if (isBridgeSpRow(row)) continue
    const spId = Number(row.id)
    if (!Number.isFinite(spId) || spId <= 0 || seenSp.has(spId)) continue
    seenSp.add(spId)
    const unit =
      resolveRowUnitToEselon1(row.unit_kerja, eselon1Units) || String(row.unit_kerja ?? '').trim()
    if (!unit) continue
    const text = String(row.sasaran_program_text ?? row.nama_sp ?? '').trim()
    if (!byUnit.has(unit)) byUnit.set(unit, [])
    byUnit.get(unit)!.push({
      spId,
      rank: localSpSortRank(unit, text, spId),
      text,
    })
  }

  const out = new Map<number, { kode: string; spGroupKey: string }>()
  for (const [unit, items] of byUnit) {
    const sorted = [...items].sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank
      return a.spId - b.spId
    })
    sorted.forEach((item, idx) => {
      const kode = formatSasaranKode('SP', idx + 1)
      out.set(item.spId, { kode, spGroupKey: `${unit}::${kode}` })
    })
  }
  return out
}

/** Satu kartu per grup unit + SP (selaras daftar accordion master). */
export function listRegisteredMasterSp(
  flatList: unknown[],
  eselon1Units: UnitKerjaRow[],
  /** Semua baris unit (tanpa filter pencarian) agar SP-1, SP-2 konsisten di daftar. */
  flatListForLocalKode?: unknown[],
): RegisteredMasterSp[] {
  const localMap = buildLocalSpDisplayBySpId(flatListForLocalKode ?? flatList, eselon1Units)
  const groups = new Map<string, RegisteredMasterSp>()
  for (const row of parseMasterSpFlatList(flatList)) {
    if (isBridgeSpRow(row)) continue
    const spId = Number(row.id)
    if (!Number.isFinite(spId) || spId <= 0) continue
    const unitResolved =
      resolveRowUnitToEselon1(row.unit_kerja, eselon1Units) || String(row.unit_kerja ?? '').trim()
    const groupKey = canonicalSpGroupKey(row as Record<string, unknown>, unitResolved)
    const local = localMap.get(spId)
    const displayKey = local?.spGroupKey ?? groupKey
    const sasaranRaw = String(row.sasaran_program_text ?? row.nama_sp ?? '').trim()
    const sasaranText =
      officialSpTitleFromGroupKey(displayKey) ||
      sasaranRaw ||
      officialSpTitleFromGroupKey(groupKey) ||
      sasaranRaw
    const kode =
      local?.kode ||
      officialSpKodeFromGroupKey(displayKey) ||
      normKodeSp(String(row.kode ?? row.kode_sp ?? '')) ||
      resolveSasaranKodeFromRow('SP', row as Record<string, unknown>)
    const hit: RegisteredMasterSp = {
      spId,
      spGroupKey: displayKey,
      kode,
      sasaranText,
      unitKerja: unitResolved || String(row.unit_kerja ?? '—'),
      ssInduk: ssIndukLabel(row),
    }
    const prev = groups.get(displayKey)
    if (!prev || spId > prev.spId) {
      groups.set(displayKey, hit)
    }
  }
  return [...groups.values()].sort((a, b) => {
    const unitCmp = a.unitKerja.localeCompare(b.unitKerja, 'id')
    if (unitCmp !== 0) return unitCmp
    const sa = spGroupSortIndexFromKey(a.spGroupKey)
    const sb = spGroupSortIndexFromKey(b.spGroupKey)
    if (sa !== sb) return sa - sb
    return a.kode.localeCompare(b.kode, 'id', { numeric: true })
  })
}

function parseSpNumberFromKode(kode: string): number | null {
  return parseSasaranSequenceFromKode('SP', normKodeSp(kode))
}

/** Nomor SP (1, 2, …) yang sudah dipakai pada ss_id (unique DB: ss_id + kode_sp). */
export function collectUsedSpNumbersForSs(flatList: unknown[], ssId: number): Set<number> {
  const used = new Set<number>()
  const ss = Number(ssId)
  if (!Number.isFinite(ss) || ss <= 0) return used

  for (const row of parseMasterSpFlatList(flatList)) {
    const rowSs = Number(row.ssId ?? row.ss_id ?? 0)
    if (rowSs !== ss) continue
    const raw = normKodeSp(String(row.kode ?? row.kode_sp ?? ''))
    const n = parseSpNumberFromKode(raw)
    if (n != null) used.add(n)
  }
  return used
}

/** Nomor SP lokal per unit (tampilan daftar). */
export function collectUsedLocalSpNumbersForUnit(
  flatList: unknown[],
  unitName: string,
  eselon1Units: UnitKerjaRow[],
): Set<number> {
  const used = new Set<number>()
  const unit = unitName.trim()
  if (!unit) return used

  for (const row of parseMasterSpFlatList(flatList)) {
    const unitResolved =
      resolveRowUnitToEselon1(row.unit_kerja, eselon1Units) || String(row.unit_kerja ?? '').trim()
    if (unitResolved !== unit) continue
    const groupKey = canonicalSpGroupKey(row as Record<string, unknown>, unitResolved)
    const kode = officialSpKodeFromGroupKey(groupKey) || normKodeSp(String(row.kode ?? row.kode_sp ?? ''))
    const n = parseSpNumberFromKode(kode)
    if (n != null) used.add(n)
  }
  return used
}

/**
 * Kode SP berikutnya yang aman disimpan (bebas di ss_id induk).
 * Untuk petunjuk form: di unit ini tampilan lokal biasanya SP-{n} jika hanya unit ini yang dihitung.
 */
export function suggestNextSpKodeForCreate(
  flatList: unknown[],
  unitName: string,
  ssId: number,
  eselon1Units: UnitKerjaRow[],
): string {
  const usedSs = collectUsedSpNumbersForSs(flatList, ssId)
  let n = 1
  while (usedSs.has(n)) n += 1
  return formatSasaranKode('SP', n)
}

export function suggestNextLocalSpLabelForUnit(
  flatList: unknown[],
  unitName: string,
  eselon1Units: UnitKerjaRow[],
): string {
  const unit = unitName.trim()
  let max = 0
  for (const [, meta] of buildLocalSpDisplayBySpId(flatList, eselon1Units)) {
    if (!meta.spGroupKey.startsWith(`${unit}::`)) continue
    const n = parseSpNumberFromKode(meta.kode)
    if (n != null) max = Math.max(max, n)
  }
  return formatSasaranKode('SP', max + 1)
}

export function isSpKodeTakenOnSs(flatList: unknown[], ssId: number, kodeSp: string): boolean {
  const want = parseSpNumberFromKode(kodeSp)
  if (want == null) return true
  return collectUsedSpNumbersForSs(flatList, ssId).has(want)
}

export function findMasterSpByKode(
  flatList: unknown[],
  unitName: string,
  kodeInput: string,
  eselon1Units: UnitKerjaRow[],
): MasterSpFormHit | null {
  const wanted = normKodeSp(kodeInput)
  const unit = unitName.trim()
  if (!wanted || !unit) return null

  const localMap = buildLocalSpDisplayBySpId(flatList, eselon1Units)
  let best: MasterSpFormHit | null = null
  for (const row of parseMasterSpFlatList(flatList)) {
    const unitResolved =
      resolveRowUnitToEselon1(row.unit_kerja, eselon1Units) || String(row.unit_kerja ?? '').trim()
    if (unitResolved !== unit) continue
    const spId = Number(row.id)
    if (!Number.isFinite(spId)) continue

    const groupKey = canonicalSpGroupKey(row as Record<string, unknown>, unitResolved)
    const displayKode = masterSpDisplayKodeForRow(row, unitResolved, localMap)
    const dbKode = normKodeSp(String(row.kode ?? row.kode_sp ?? ''))
    const official = officialSpKodeFromGroupKey(groupKey)
    const matches =
      displayKode.toUpperCase() === wanted.toUpperCase() ||
      official.toUpperCase() === wanted.toUpperCase() ||
      dbKode.toUpperCase() === wanted.toUpperCase()
    if (!matches) continue
    const nama =
      officialSpTitleFromGroupKey(groupKey) ||
      String(row.sasaran_program_text ?? row.nama_sp ?? '').trim()
    const hit: MasterSpFormHit = {
      spId,
      kode: displayKode,
      nama,
      ssId: Number(row.ssId ?? row.ss_id ?? 0) || null,
      ikssId: Number(row.ikssId ?? row.ikss_id ?? 0) || null,
    }
    if (!best || spId < best.spId) best = hit
  }
  return best
}

export type MasterSpOption = {
  spId: number
  kode: string
  title: string
}

function unitMatchesSp(rowUnit: string, unit: string): boolean {
  const r = rowUnit.trim().toLowerCase()
  const u = unit.trim().toLowerCase()
  if (!r || !u) return false
  return r === u || r.includes(u) || u.includes(r)
}

/** Daftar sasaran program per unit untuk panel tambah indikator perencanaan. */
export function listSpOptionsForUnit(flatList: unknown[], unitName: string): MasterSpOption[] {
  const unit = unitName.trim()
  if (!unit) return []
  const localMap = buildLocalSpDisplayBySpId(flatList, [])
  const bySp = new Map<number, MasterSpOption>()
  for (const row of parseMasterSpFlatList(flatList)) {
    if (isBridgeSpRow(row)) continue
    const uk = String(row.unit_kerja ?? '').trim()
    if (!unitMatchesSp(uk, unit)) continue
    const spId = Number(row.id)
    if (!Number.isFinite(spId) || spId <= 0 || bySp.has(spId)) continue
    const kode =
      localMap.get(spId)?.kode ||
      normKodeSp(String(row.kode ?? row.kode_sp ?? '')) ||
      resolveSasaranKodeFromRow('SP', row as Record<string, unknown>)
    bySp.set(spId, {
      spId,
      kode,
      title: String(row.sasaran_program_text ?? row.nama_sp ?? '—').trim(),
    })
  }
  return [...bySp.values()].sort((a, b) => a.kode.localeCompare(b.kode, 'id', { numeric: true }))
}

/** Kode SP tampilan (SP.01) — sama dengan halaman master, bukan legacy SP-1 di DB. */
export function canonicalSpKodeFromFlatRow(
  row: Record<string, unknown>,
  flatList: unknown[] = [],
): string {
  const spId = Number(row.id ?? row.spId ?? 0)
  const resolved = resolveSpDisplayKode(flatList, spId, row)
  if (resolved !== '—') return resolved
  const fromRow = resolveSasaranKodeFromRow('SP', row)
  if (fromRow !== '—') return normKodeSp(fromRow)
  const order = Number(row.nomorUrut ?? row.nomor_urut ?? 0)
  if (Number.isFinite(order) && order > 0) return formatSasaranKode('SP', order)
  return '—'
}

export function resolveSpDisplayKode(
  flatList: unknown[],
  spId: number,
  rowHint?: Record<string, unknown> | null,
): string {
  const hit = findMasterSpById(flatList, spId, [])
  if (hit?.kode) return hit.kode
  if (rowHint) {
    const db = resolveSasaranKodeFromRow('SP', rowHint)
    if (db !== '—') return normKodeSp(db)
    const raw = String(rowHint.kode ?? rowHint.kode_sp ?? rowHint.kodeSp ?? '').trim()
    if (raw) return normKodeSp(raw)
  }
  const localMap = buildLocalSpDisplayBySpId(flatList, [])
  return localMap.get(spId)?.kode ?? '—'
}

export function masterSpDisplayKodeForRow(
  row: RawSasaranProgramRow,
  unitResolved: string,
  localMap: Map<number, { kode: string; spGroupKey: string }>,
): string {
  const spId = Number(row.id)
  const groupKey = canonicalSpGroupKey(row as Record<string, unknown>, unitResolved)
  const local = localMap.get(spId)
  const spGroupKey = local?.spGroupKey ?? groupKey
  return (
    local?.kode ||
    officialSpKodeFromGroupKey(spGroupKey) ||
    normKodeSp(String(row.kode ?? row.kode_sp ?? '')) ||
    resolveSasaranKodeFromRow('SP', row as Record<string, unknown>)
  )
}

export type SpDropdownOption = {
  id: number
  kode: string
  text: string
  unitKerjaId?: number | null
  unitLabel: string
}

function normalizeSpNamaKey(text: string): string {
  return String(text ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140)
}

/** Pilih baris SP yang lebih “resmi” saat impor ganda (alias Politeknik vs kampus Jakarta, dll.). */
function scoreSpRowForDedupe(row: RawSasaranProgramRow, allUnits: UnitKerjaRow[]): number {
  let score = 0
  const ukId = Number(row.unit_kerja_id ?? row.unitKerjaId ?? 0)
  const uk = ukId > 0 ? allUnits.find((u) => u.id === ukId) : undefined
  const unitName = String(row.unit_kerja ?? uk?.nama ?? '').trim()
  const pengampu = String(row.pengampu ?? '').trim()

  if (uk?.kode && String(uk.kode).toUpperCase().startsWith('POLTEK_')) score += 120
  if (uk?.level === 2) score += 40
  if (/jakarta|bandung|makassar/i.test(unitName)) score += 25
  if (/^deputi bidang|^sekretariat utama/i.test(unitName)) score += 80
  if (pengampu === 'Politeknik STIA LAN' && !uk?.kode) score -= 60
  const spId = Number(row.id ?? 0)
  if (Number.isFinite(spId)) score += Math.min(spId, 99) / 100
  return score
}

/**
 * Dropdown induk SK: tetap tampilkan SP yang user tambahkan (termasuk Politeknik).
 * Hanya hilangkan jembatan impor & gabung duplikat teks sasaran yang sama (alias impor).
 */
export function filterAndDedupeSpDropdownForSkInduk(
  options: Array<{ id: number; kode: string; text: string; unitKerjaId?: number | null }>,
  spFlatList: unknown[],
  allUnits: UnitKerjaRow[],
): Array<{ id: number; kode: string; text: string; unitKerjaId?: number | null }> {
  const eselon1Units = unitsForSasaranProgram(allUnits)
  const rowById = new Map<number, RawSasaranProgramRow>()
  for (const row of parseMasterSpFlatList(spFlatList)) {
    const id = Number(row.id)
    if (Number.isFinite(id) && id > 0) rowById.set(id, row)
  }

  const eligible = options.filter((opt) => {
    const row = rowById.get(opt.id)
    return row && !isBridgeSpRow(row)
  })

  const byNama = new Map<
    string,
    { opt: { id: number; kode: string; text: string; unitKerjaId?: number | null }; score: number }
  >()
  const kept = new Map<number, { id: number; kode: string; text: string; unitKerjaId?: number | null }>()

  for (const opt of eligible) {
    const row = rowById.get(opt.id)!
    const namaKey = normalizeSpNamaKey(String(opt.text ?? row.sasaran_program_text ?? row.nama_sp ?? ''))
    const score = scoreSpRowForDedupe(row, allUnits)
    const prev = byNama.get(namaKey)
    if (!prev || score > prev.score) {
      if (prev) kept.delete(prev.opt.id)
      byNama.set(namaKey, { opt, score })
      kept.set(opt.id, opt)
    }
  }

  return [...kept.values()].sort((a, b) => {
    const rowA = rowById.get(a.id)
    const rowB = rowById.get(b.id)
    const unitA =
      resolveRowUnitToEselon1(rowA?.unit_kerja, eselon1Units) || String(rowA?.unit_kerja ?? '')
    const unitB =
      resolveRowUnitToEselon1(rowB?.unit_kerja, eselon1Units) || String(rowB?.unit_kerja ?? '')
    const c = unitA.localeCompare(unitB, 'id', { sensitivity: 'base' })
    if (c !== 0) return c
    return String(a.text).localeCompare(String(b.text), 'id', { sensitivity: 'base' })
  })
}

export function mapSpDropdownOptionsWithLocalKode(
  options: Array<{ id: number; kode: string; text: string; unitKerjaId?: number | null }>,
  spFlatList: unknown[],
  eselon1Units: UnitKerjaRow[],
): SpDropdownOption[] {
  const localMap = buildLocalSpDisplayBySpId(spFlatList, eselon1Units)
  const rowById = new Map<number, RawSasaranProgramRow>()
  for (const row of parseMasterSpFlatList(spFlatList)) {
    const id = Number(row.id)
    if (Number.isFinite(id) && id > 0) rowById.set(id, row)
  }
  return options.map((opt) => {
    const row = rowById.get(opt.id)
    if (!row) return { ...opt, unitLabel: '' }
    const unitResolved =
      resolveRowUnitToEselon1(row.unit_kerja, eselon1Units) || String(row.unit_kerja ?? '').trim()
    return {
      ...opt,
      kode: masterSpDisplayKodeForRow(row, unitResolved, localMap),
      unitLabel: unitResolved,
    }
  })
}

export function findMasterSpById(
  flatList: unknown[],
  spId: number,
  eselon1Units: UnitKerjaRow[],
  /** Sumber penomoran SP.01, SP.02 — harus sama dengan halaman daftar master (scope unit). */
  flatListForLocalKode?: unknown[],
): MasterSpFormHit | null {
  if (!Number.isFinite(spId) || spId <= 0) return null
  const localMap = buildLocalSpDisplayBySpId(flatListForLocalKode ?? flatList, eselon1Units)
  for (const row of parseMasterSpFlatList(flatList)) {
    if (Number(row.id) !== spId) continue
    const unitResolved =
      resolveRowUnitToEselon1(row.unit_kerja, eselon1Units) || String(row.unit_kerja ?? '').trim()
    const groupKey = canonicalSpGroupKey(row as Record<string, unknown>, unitResolved)
    const displayKode = masterSpDisplayKodeForRow(row, unitResolved, localMap)
    const nama =
      officialSpTitleFromGroupKey(groupKey) ||
      String(row.sasaran_program_text ?? row.nama_sp ?? '').trim()
    return {
      spId,
      kode: displayKode,
      nama,
      ssId: Number(row.ssId ?? row.ss_id ?? 0) || null,
      ikssId: Number(row.ikssId ?? row.ikss_id ?? 0) || null,
    }
  }
  return null
}
