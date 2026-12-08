/** Normalisasi baris Master Sasaran Program — hilangkan kosong, jembatan, duplikat. */

import { canonicalSpGroupKey, sasaranLabelWithKode } from '@/utils/renstraLanOfficial'
import { parseIkspSequenceFromDbKode } from '@/utils/renstraIndikatorKode'
import { resolveRowUnitToEselon1, type UnitKerjaRow } from '@/utils/sasaranUnitFilter'

export type RawSasaranProgramRow = {
  id?: number
  ssId?: number | null
  nomorUrut?: number
  kode?: string
  kode_sp?: string
  indikatorId?: number | null
  indikator_id?: number | null
  indikatorNama?: string | null
  sasaran_program_text?: string | null
  nama_sp?: string | null
  unit_kerja?: string | null
  ssNama?: string | null
  isNama?: string | null
  [key: string]: unknown
}

export function parseSasaranProgramApiList(raw: unknown): RawSasaranProgramRow[] {
  if (Array.isArray(raw)) return raw as RawSasaranProgramRow[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: RawSasaranProgramRow[] }).data
  }
  return []
}

export function isBridgeSpRow(item: RawSasaranProgramRow): boolean {
  const kode = String(item.kode || item.kode_sp || '').toUpperCase()
  return kode.includes('SP-BRIDGE')
}

/** Nama indikator uji/impor — tidak ditampilkan di master & dihapus saat cleanup DB. */
export function isJunkProgramIndikatorName(nama: string | null | undefined): boolean {
  const n = String(nama ?? '')
    .trim()
    .toLowerCase()
  if (!n || n === '-') return true
  if (/^(test|tets|tes+|sss+|coba|testtt+)$/.test(n)) return true
  if (/^tes(s{2,})$/.test(n)) return true
  return false
}

export function hasLinkedProgramIndikator(item: RawSasaranProgramRow): boolean {
  const indId = item.indikatorId ?? item.indikator_id
  if (indId == null) return false
  const name = String(item.indikatorNama || '').trim()
  if (isJunkProgramIndikatorName(name)) return false
  return name.length > 0 && name !== '-'
}

export function sasaranProgramIndikatorKey(item: RawSasaranProgramRow): string {
  const spId = Number(item.id ?? 0)
  const indId = Number(item.indikatorId ?? item.indikator_id ?? 0)
  return `${spId}:${indId}`
}

/** Hanya baris IKU program yang terhubung SS↔SP (bukan jembatan SK, bukan SP tanpa indikator). */
export function prepareMasterSasaranProgramRows(items: RawSasaranProgramRow[]): RawSasaranProgramRow[] {
  const seen = new Set<string>()
  const out: RawSasaranProgramRow[] = []

  for (const item of items) {
    if (isBridgeSpRow(item)) continue
    if (!hasLinkedProgramIndikator(item)) continue
    const key = sasaranProgramIndikatorKey(item)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(item)
  }

  out.sort((a, b) => {
    const ssA = Number(a.ssId ?? 0)
    const ssB = Number(b.ssId ?? 0)
    if (ssA !== ssB) return ssA - ssB
    const unitA = String(a.unit_kerja || '')
    const unitB = String(b.unit_kerja || '')
    if (unitA !== unitB) return unitA.localeCompare(unitB, 'id')
    const orderA = Number(a.nomorUrut ?? 0)
    const orderB = Number(b.nomorUrut ?? 0)
    if (orderA !== orderB) return orderA - orderB
    const spA = Number(a.id ?? 0)
    const spB = Number(b.id ?? 0)
    if (spA !== spB) return spA - spB
    return Number(a.indikatorId ?? a.indikator_id ?? 0) - Number(b.indikatorId ?? b.indikator_id ?? 0)
  })

  return out
}

export function countHiddenProgramRows(all: RawSasaranProgramRow[], visible: RawSasaranProgramRow[]): number {
  return Math.max(0, all.length - visible.length)
}

export type ProgramListHygiene = {
  /** Record teknis impor (penghubung ke sasaran kegiatan) — sengaja tidak ditampilkan. */
  bridgeRows: number
  /** Sasaran program tanpa IKSP — normal jika belum diisi. */
  emptySpRows: number
  junkIndikatorRows: number
  duplicateIndikatorRows: number
  message: string
}

/** Banner hanya untuk duplikat/junk; baris jembatan/kosong tidak dianggap error. */
export function computeProgramListHygiene(
  scoped: RawSasaranProgramRow[],
  eselon1Units: UnitKerjaRow[],
): ProgramListHygiene {
  let bridgeRows = 0
  let emptySpRows = 0
  let junkIndikatorRows = 0

  for (const item of scoped) {
    if (isBridgeSpRow(item)) {
      bridgeRows++
      continue
    }
    const indId = item.indikatorId ?? item.indikator_id
    if (indId == null) {
      emptySpRows++
      continue
    }
    if (isJunkProgramIndikatorName(String(item.indikatorNama ?? ''))) {
      junkIndikatorRows++
    }
  }

  const prepared = prepareMasterSasaranProgramRows(scoped)
  const cleaned = dedupeMasterSasaranProgramDisplayRows(prepared, eselon1Units)
  const duplicateIndikatorRows = Math.max(0, prepared.length - cleaned.length)

  const parts: string[] = []
  if (duplicateIndikatorRows > 0) {
    parts.push(`${duplicateIndikatorRows} duplikat indikator (impor ganda)`)
  }
  if (junkIndikatorRows > 0) {
    parts.push(`${junkIndikatorRows} indikator uji/kosong`)
  }

  const actionable = duplicateIndikatorRows + junkIndikatorRows
  const message =
    actionable > 0 ? `${actionable} baris perlu dibersihkan: ${parts.join(' · ')}.` : ''

  return {
    bridgeRows,
    emptySpRows,
    junkIndikatorRows,
    duplicateIndikatorRows,
    message,
  }
}

export function normalizeProgramIndikatorNameKey(nama: string | null | undefined): string {
  return String(nama ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function programIndikatorKodeFromRow(item: RawSasaranProgramRow): string {
  const r = item as Record<string, unknown>
  for (const key of ['kode_iku', 'indikatorKode', 'kodeIku', 'kode']) {
    const v = String(r[key] ?? '').trim()
    if (v && !/^SP[-.]/i.test(v)) return v
  }
  return ''
}

function preferProgramRow(a: RawSasaranProgramRow, b: RawSasaranProgramRow): RawSasaranProgramRow {
  const score = (row: RawSasaranProgramRow) => {
    let s = 0
    const spId = Number(row.id ?? 0)
    const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (Number.isFinite(spId)) s += 100 - Math.min(spId, 99)
    if (Number.isFinite(indId)) s += 50 - Math.min(indId, 49)
    if (String(row.kode_iku || '').match(/^IKSP-\d+$/i)) s += 20
    return s
  }
  return score(a) >= score(b) ? a : b
}

function programIndikatorDedupeKey(
  item: RawSasaranProgramRow,
  spGroupKey: string,
): string {
  const kodeDb = programIndikatorKodeFromRow(item)
  const seq = parseIkspSequenceFromDbKode(kodeDb)
  if (seq != null) return `seq:${spGroupKey}:${seq}`
  const name = normalizeProgramIndikatorNameKey(String(item.indikatorNama ?? ''))
  if (name.length > 2) return `name:${spGroupKey}:${name}`
  const indId = Number(item.indikatorId ?? item.indikator_id ?? 0)
  return `id:${spGroupKey}:${indId}`
}

/**
 * Satu baris per IKSP dalam grup unit+SP (gabung duplikat impor: banyak sp_id / ss_id).
 */
export function dedupeMasterSasaranProgramDisplayRows(
  items: RawSasaranProgramRow[],
  eselon1Units: UnitKerjaRow[],
): RawSasaranProgramRow[] {
  const byDedupe = new Map<string, RawSasaranProgramRow>()

  for (const item of items) {
    const indId = Number(item.indikatorId ?? item.indikator_id ?? 0)
    const unitResolved =
      resolveRowUnitToEselon1(item.unit_kerja, eselon1Units) ||
      String(item.unit_kerja ?? '').trim()
    const spGroupKey = canonicalSpGroupKey(item as Record<string, unknown>, unitResolved)
    // Satu baris per indikator di DB — jangan gabung IKSP baru dengan duplikat impor (seq sama, id beda).
    const dedupeKey =
      indId > 0 ? `ind:${indId}` : programIndikatorDedupeKey(item, spGroupKey)
    const prev = byDedupe.get(dedupeKey)
    byDedupe.set(dedupeKey, prev ? preferProgramRow(prev, item) : item)
  }

  return [...byDedupe.values()].sort((a, b) => {
    const unitA =
      resolveRowUnitToEselon1(a.unit_kerja, eselon1Units) || String(a.unit_kerja || '')
    const unitB =
      resolveRowUnitToEselon1(b.unit_kerja, eselon1Units) || String(b.unit_kerja || '')
    const keyA = canonicalSpGroupKey(a as Record<string, unknown>, unitA)
    const keyB = canonicalSpGroupKey(b as Record<string, unknown>, unitB)
    if (keyA !== keyB) return keyA.localeCompare(keyB, 'id')
    const seqA = parseIkspSequenceFromDbKode(programIndikatorKodeFromRow(a)) ?? 9999
    const seqB = parseIkspSequenceFromDbKode(programIndikatorKodeFromRow(b)) ?? 9999
    if (seqA !== seqB) return seqA - seqB
    return Number(a.indikatorId ?? a.indikator_id ?? 0) - Number(b.indikatorId ?? b.indikator_id ?? 0)
  })
}

export function ssIndukLabel(item: RawSasaranProgramRow): string {
  const ss = String(item.ssNama || item.ss_nama || '').trim()
  const is = String(item.isNama || '').trim()
  const nama = ss || is
  if (!nama) return '—'
  const meta = item as Record<string, unknown>
  return sasaranLabelWithKode('SS', {
    kode_ss: meta.ssKode ?? meta.ss_kode,
    kodeSs: meta.ssKode ?? meta.ss_kode,
    nomorUrut: meta.ssNomorUrut,
  }, nama)
}
