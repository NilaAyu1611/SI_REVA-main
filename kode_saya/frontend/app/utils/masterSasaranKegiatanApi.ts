/** Helper form master SK — cari sasaran kegiatan existing per unit Eselon II + kode SK resmi. */

import {
  formatRenstraSasaranKode,
  resolveSasaranKodeFromRow,
} from '@/utils/renstraLanOfficial'
import {
  formatSasaranIndikatorKode,
  parseSasaranSequenceFromKode,
} from '@/utils/renstraKodeStandar'
import {
  parseSasaranKegiatanApiList,
  sasaranKegiatanDisplayTitle,
  spIndukLabel,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import { displayKodeIku, formatKodeIkuLabel } from '@/utils/masterSasaranDisplay'
import { isJunkKegiatanIndikatorName } from '@/utils/masterSasaranKegiatanRows'

export type MasterSkFormHit = {
  skId: number
  spId: number
  kode: string
  nama: string
  spLabel: string
}

export type MasterSkOption = {
  skId: number
  spId: number
  kode: string
  nama: string
  spLabel: string
}

function normKodeSk(raw: string): string {
  const n = formatRenstraSasaranKode('SK', raw, undefined)
  return n && n !== '—' ? n : String(raw || '').trim().toUpperCase()
}

/** Kode sasaran kegiatan resmi dari database (kode_sk); tidak pakai urutan lokal per unit. */
export function resolveSkKodeFromDatabaseRow(row: Record<string, unknown>): string {
  const db = resolveSasaranKodeFromRow('SK', row)
  if (db !== '—') {
    const n = normKodeSk(db)
    if (n) return n
  }
  const raw = String(row.kode_sk ?? row.kodeSk ?? row.kode ?? '').trim()
  if (raw) {
    const n = normKodeSk(raw)
    if (n) return n
  }
  const order = Number(row.nomorUrut ?? row.nomor_urut ?? 0)
  if (Number.isFinite(order) && order > 0) return formatRenstraSasaranKode('SK', '', order)
  return ''
}

function unitMatches(rowUnit: string, unit: string): boolean {
  const r = rowUnit.trim()
  const u = unit.trim()
  if (!r || !u) return false
  return r === u
}

function parseSkNumberFromKode(kode: string): number | null {
  return parseSasaranSequenceFromKode('SK', kode)
}

function localSkSortRank(row: RawSasaranKegiatanRow, skId: number): number {
  const kode = resolveSasaranKodeFromRow('SK', row as Record<string, unknown>)
  const n = kode !== '—' ? parseSkNumberFromKode(normKodeSk(kode)) : null
  if (n != null) return n
  const nom = Number(row.nomorUrut ?? row.nomor_urut ?? 0)
  if (Number.isFinite(nom) && nom > 0) return nom
  return 1000 + skId
}

/** Kode tampilan SK-1, SK-2, … per unit Eselon II (bukan urutan global di database). */
export function buildLocalSkDisplayBySkId(flatList: unknown[]): Map<number, { kode: string }> {
  const byUnit = new Map<string, Array<{ skId: number; rank: number }>>()
  const seenSk = new Set<number>()

  for (const row of parseMasterSkFlatList(flatList)) {
    const skId = Number(row.id)
    if (!Number.isFinite(skId) || skId <= 0 || seenSk.has(skId)) continue
    seenSk.add(skId)
    const unit = String(row.unit_kerja ?? '').trim()
    if (!unit) continue
    if (!byUnit.has(unit)) byUnit.set(unit, [])
    byUnit.get(unit)!.push({ skId, rank: localSkSortRank(row, skId) })
  }

  const out = new Map<number, { kode: string }>()
  for (const [, items] of byUnit) {
    const sorted = [...items].sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank
      return a.skId - b.skId
    })
    sorted.forEach((item, idx) => {
      out.set(item.skId, { kode: formatRenstraSasaranKode('SK', '', idx + 1) })
    })
  }
  return out
}

/** SK berikutnya di unit (tampilan daftar master). */
export function suggestNextLocalSkLabelForUnit(flatList: unknown[], unitName: string): string {
  const unit = unitName.trim()
  if (!unit) return formatRenstraSasaranKode('SK', '', 1)
  const localMap = buildLocalSkDisplayBySkId(flatList)
  let max = 0
  for (const row of parseMasterSkFlatList(flatList)) {
    if (!unitMatches(String(row.unit_kerja ?? ''), unit)) continue
    const skId = Number(row.id)
    const k = localMap.get(skId)?.kode
    const n = k ? parseSkNumberFromKode(k) : null
    if (n != null) max = Math.max(max, n)
  }
  return formatRenstraSasaranKode('SK', '', max + 1)
}

export function parseMasterSkFlatList(raw: unknown): RawSasaranKegiatanRow[] {
  return parseSasaranKegiatanApiList(raw)
}

export function listSkOptionsForUnit(flatList: unknown[], unitName: string): MasterSkOption[] {
  const unit = unitName.trim()
  if (!unit) return []
  const localMap = buildLocalSkDisplayBySkId(flatList)
  const bySk = new Map<number, MasterSkOption>()
  for (const row of parseMasterSkFlatList(flatList)) {
    if (!unitMatches(String(row.unit_kerja ?? ''), unit)) continue
    const skId = Number(row.id)
    if (!Number.isFinite(skId) || skId <= 0) continue
    if (bySk.has(skId)) continue
    const spId = Number(row.spId ?? row.sp_id ?? 0)
    const kode =
      resolveSkKodeFromDatabaseRow(row as Record<string, unknown>) ||
      localMap.get(skId)?.kode ||
      formatRenstraSasaranKode('SK', '', Number(row.nomorUrut ?? skId))
    bySk.set(skId, {
      skId,
      spId: Number.isFinite(spId) ? spId : 0,
      kode,
      nama: sasaranKegiatanDisplayTitle(row),
      spLabel: spIndukLabel(row),
    })
  }
  return [...bySk.values()].sort((a, b) => {
    const na = parseSkNumberFromKode(a.kode) ?? 0
    const nb = parseSkNumberFromKode(b.kode) ?? 0
    if (na !== nb) return na - nb
    return a.skId - b.skId
  })
}

export function findMasterSkByKode(
  flatList: unknown[],
  unitName: string,
  kodeInput: string,
): MasterSkFormHit | null {
  const wanted = normKodeSk(kodeInput)
  const unit = unitName.trim()
  if (!wanted || !unit) return null

  const localMap = buildLocalSkDisplayBySkId(flatList)
  let best: MasterSkFormHit | null = null
  for (const row of parseMasterSkFlatList(flatList)) {
    if (!unitMatches(String(row.unit_kerja ?? ''), unit)) continue
    const skId = Number(row.id)
    if (!Number.isFinite(skId) || skId <= 0) continue

    const dbKode = resolveSkKodeFromDatabaseRow(row as Record<string, unknown>)
    const localKode = localMap.get(skId)?.kode ?? ''
    const wantedUp = wanted.toUpperCase()
    if (
      dbKode.toUpperCase() !== wantedUp &&
      localKode.toUpperCase() !== wantedUp
    ) {
      continue
    }

    const spId = Number(row.spId ?? row.sp_id ?? 0)
    const hit: MasterSkFormHit = {
      skId,
      spId: Number.isFinite(spId) ? spId : 0,
      kode: dbKode || localKode,
      nama: sasaranKegiatanDisplayTitle(row),
      spLabel: spIndukLabel(row),
    }
    if (!best || skId < best.skId) best = hit
  }
  return best
}

export type SkIndikatorPickOption = {
  id: number
  kode: string
  nama: string
}

/** Indikator Renstra pada satu SK — dari flatten sasaran-kegiatan (sama sumber dengan master unit). */
export function listSkIndikatorPickOptions(flatList: unknown, skId: number): SkIndikatorPickOption[] {
  if (!Number.isFinite(skId) || skId <= 0) return []
  const byId = new Map<number, SkIndikatorPickOption>()
  for (const row of parseMasterSkFlatList(flatList)) {
    if (Number(row.id) !== skId) continue
    const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (!Number.isFinite(indId) || indId <= 0) continue
    const rawKode = String(row.kodeIku ?? row.kode_iku ?? row.indikatorKode ?? '').trim()
    const kode = rawKode ? formatKodeIkuLabel(rawKode) || displayKodeIku(rawKode) || rawKode : 'IKU'
    const nama = String(
      row.indikatorNama ?? row.indikator_kinerja ?? row.indikator ?? '',
    ).trim()
    if (!nama || isJunkKegiatanIndikatorName(nama)) continue
    const kodeNorm = rawKode.replace(/\s/g, '').toUpperCase()
    if (kodeNorm && !/^SK\.\d+\.\d+$/.test(kodeNorm) && /^IKSK-/i.test(rawKode)) continue
    byId.set(indId, { id: indId, kode, nama })
  }
  return [...byId.values()].sort((a, b) => a.kode.localeCompare(b.kode, 'id', { numeric: true }))
}

const SK_IKU_SEQ = /^SK\.\d+\.(\d+)$/i

/** Kode tampilan sementara untuk indikator usulan unit (belum ada di master). */
export function previewSkIndikatorKodeForPendingUsulan(
  flatList: unknown,
  skId: number,
  pkUsulanId: number | null,
  pendingSameSk: { pkUsulanId: number }[],
): string {
  if (!Number.isFinite(skId) || skId <= 0) return '—'
  const skHit = findMasterSkById(Array.isArray(flatList) ? flatList : parseMasterSkFlatList(flatList), skId)
  const skSeq =
    parseSasaranSequenceFromKode('SK', skHit?.kode) ??
  parseSasaranSequenceFromKode('SK', resolveSkDisplayKode(flatList, skId)) ??
    1
  let maxIk = 0
  for (const row of parseMasterSkFlatList(flatList)) {
    if (Number(row.id) !== skId) continue
    const raw = String(row.kodeIku ?? row.kode_iku ?? row.indikatorKode ?? '').trim()
    const m = SK_IKU_SEQ.exec(raw.replace(/\s/g, ''))
    if (m) maxIk = Math.max(maxIk, Number(m[1]))
  }
  const sorted = [...pendingSameSk].sort((a, b) => a.pkUsulanId - b.pkUsulanId)
  const rank =
    pkUsulanId != null && pkUsulanId > 0
      ? Math.max(0, sorted.findIndex((p) => p.pkUsulanId === pkUsulanId))
      : sorted.length
  const nextSeq = maxIk + rank + 1
  return formatSasaranIndikatorKode('SK', skSeq, nextSeq)
}

export function findMasterSkById(flatList: unknown[], skId: number): MasterSkFormHit | null {
  if (!Number.isFinite(skId) || skId <= 0) return null
  const localMap = buildLocalSkDisplayBySkId(flatList)
  for (const row of parseMasterSkFlatList(flatList)) {
    if (Number(row.id) !== skId) continue
    const spId = Number(row.spId ?? row.sp_id ?? 0)
    const order = Number(row.nomorUrut ?? row.nomor_urut ?? 0)
    const kode =
      resolveSkKodeFromDatabaseRow(row as Record<string, unknown>) ||
      localMap.get(skId)?.kode ||
      (order > 0 ? formatRenstraSasaranKode('SK', '', order) : '')
    return {
      skId,
      spId: Number.isFinite(spId) ? spId : 0,
      kode,
      nama: sasaranKegiatanDisplayTitle(row),
      spLabel: spIndukLabel(row),
    }
  }
  return null
}

export function collectSkKodesForUnit(flatList: unknown[], unitName: string): string[] {
  return listSkOptionsForUnit(flatList, unitName).map((o) => o.kode)
}

/** Kode sasaran kegiatan — prioritas `kode_sk` database, bukan urutan lokal per unit. */
export function resolveSkDisplayKode(
  flatList: unknown[],
  skId: number,
  rowHint?: Record<string, unknown> | null,
): string {
  const hit = findMasterSkById(flatList, skId)
  if (hit?.kode) return hit.kode
  if (rowHint) {
    const fromDb = resolveSkKodeFromDatabaseRow(rowHint)
    if (fromDb) return fromDb
  }
  return ''
}

/** Kode SK berikutnya per unit (SK-1, SK-2, …) — hanya petunjuk tampilan untuk sasaran baru. */
export function nextSequentialSkKode(alreadyUsed: string[]): string {
  let max = 0
  for (const k of alreadyUsed) {
    const n = normKodeSk(k).match(/^SK-(\d+)$/i)
    if (n) max = Math.max(max, Number(n[1]))
  }
  return formatRenstraSasaranKode('SK', '', max + 1)
}