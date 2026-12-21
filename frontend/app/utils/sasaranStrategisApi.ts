import { MASTER_SS_RECORD_TAHUN } from '@/utils/masterSasaranDisplay'
import {
  canonicalLanSsGroupKey,
  formatRenstraSasaranKode,
  ssGroupSortIndex,
} from '@/utils/renstraLanOfficial'
import { formatKodeTampilan, formatSasaranKode, parseSasaranSequenceFromKode } from '@/utils/renstraKodeStandar'
import {
  displaySsIndikatorKode,
  normalizeIkssKodeInput,
  parseIkssSequenceFromDbKode,
} from '@/utils/renstraIndikatorKode'
import { pickInstansiTerkait } from '@/utils/instansiTerkait'

/** Normalisasi respons GET /api/sasaran-strategis/:id untuk halaman master. */
export function unwrapSasaranStrategisDetail(raw: unknown): Record<string, unknown> | null {
  if (!raw || typeof raw !== 'object') return null
  const o = raw as Record<string, unknown>

  const indikators =
    o.indikatorStrategis ??
    o.indikator_strategis ??
    (typeof o.data === 'object' && o.data !== null
      ? (o.data as Record<string, unknown>).indikatorStrategis ??
        (o.data as Record<string, unknown>).indikator_strategis
      : undefined)

  if (Array.isArray(indikators)) {
    return { ...o, indikatorStrategis: indikators }
  }

  const nested = o.data
  if (nested && typeof nested === 'object' && !Array.isArray(nested)) {
    const d = nested as Record<string, unknown>
    const nestedInd =
      d.indikatorStrategis ?? d.indikator_strategis ?? indikators
    return {
      ...d,
      ...o,
      id: o.id ?? d.id,
      kode: o.kode ?? d.kode ?? d.kode_ss ?? d.kodeSs,
      sasaranText: o.sasaranText ?? d.sasaranText ?? d.nama_ss ?? d.namaSs,
      nomorUrut: o.nomorUrut ?? d.nomorUrut ?? d.nomor_urut,
      indikatorStrategis: Array.isArray(nestedInd) ? nestedInd : [],
    }
  }

  return {
    ...o,
    indikatorStrategis: Array.isArray(indikators) ? indikators : [],
  }
}

export function normalizeKodeSsInput(kode: string): string {
  return formatRenstraSasaranKode('SS', kode, undefined) || kode.trim()
}

export function canonicalSsDisplayKode(input: string | null | undefined): string {
  const raw = String(input ?? '').trim()
  if (!raw || raw === '—') return '—'
  if (raw === 'SS-lain') return raw
  const normalized = normalizeKodeSsInput(raw)
  if (normalized) return formatKodeTampilan(normalized)
  return formatKodeTampilan(raw)
}

export function kodeSsMatches(a: string, b: string): boolean {
  return normalizeKodeSsInput(a).toUpperCase() === normalizeKodeSsInput(b).toUpperCase()
}

/** Cari sasaran strategis aktif di daftar flat (satu baris per indikator). */
export function findMasterSsByKode(
  flatList: unknown[],
  kode: string,
  tahun = '2025',
): { ssId: number; kode: string; sasaranText: string } | null {
  const want = normalizeKodeSsInput(kode).toUpperCase()
  const list = listRegisteredMasterSs(flatList, tahun)
  return list.find((s) => s.kode.toUpperCase() === want || kodeSsMatches(s.kode, kode)) ?? null
}

export function ssIdsInCanonicalGroup(flatList: unknown[], ssId: number): number[] {
  const rows = normalizeFlatSasaranList(flatList)
  let groupKey: string | null = null
  for (const row of rows) {
    const id = Number(row.ssId ?? String(row.id ?? '').split('-')[0])
    if (id === ssId) {
      groupKey = canonicalLanSsGroupKey(row)
      break
    }
  }
  if (!groupKey) return [ssId]
  const ids = new Set<number>()
  for (const row of rows) {
    const id = Number(row.ssId ?? String(row.id ?? '').split('-')[0])
    if (!Number.isFinite(id) || id <= 0) continue
    if (canonicalLanSsGroupKey(row) === groupKey) ids.add(id)
  }
  ids.add(ssId)
  return [...ids]
}

/** Semua kode IKSS pada grup SS yang sama (bukan hanya satu ss_id). */
export function listIkKodesForSsGroup(flatList: unknown[], ssId: number): string[] {
  const rows = normalizeFlatSasaranList(flatList)
  let groupKey: string | null = null
  for (const row of rows) {
    const id = Number(row.ssId ?? String(row.id ?? '').split('-')[0])
    if (id === ssId) {
      groupKey = canonicalLanSsGroupKey(row)
      break
    }
  }
  if (!groupKey) return listIkKodesForSs(flatList, ssId)

  const out: string[] = []
  for (const row of rows) {
    if (canonicalLanSsGroupKey(row) !== groupKey) continue
    const raw = String(row.indikatorKode ?? row.indikator_kode ?? row.kode ?? '').trim()
    if (raw) out.push(normalizeIkssKodeInput(raw))
  }
  return out
}

/** Kode IKSS yang sudah dipakai pada satu record sasaran (satu ss_id). */
export function listIkKodesForSs(flatList: unknown[], ssId: number): string[] {
  const out: string[] = []
  for (const row of normalizeFlatSasaranList(flatList)) {
    const rowSsId = Number(row.ssId ?? String(row.id ?? '').split('-')[0])
    if (rowSsId !== ssId) continue
    const raw = String(row.indikatorKode ?? row.indikator_kode ?? row.kode ?? '').trim()
    if (raw) out.push(normalizeIkssKodeInput(raw))
  }
  return out
}

/** Muat kode IK dari API + daftar flat (grup SS). */
export async function fetchIkKodesForSsGroup(
  flatList: unknown[],
  ssId: number,
): Promise<string[]> {
  const codes = [...listIkKodesForSsGroup(flatList, ssId)]
  const ssIds = ssIdsInCanonicalGroup(flatList, ssId)
  for (const id of ssIds) {
    try {
      const inds = await $fetch<{ kode?: string | null }[]>(
        `/api/indikator-strategis?sasaranStrategisId=${id}`,
      )
      for (const ind of inds) {
        const k = ind.kode?.trim()
        if (k) codes.push(normalizeIkssKodeInput(k))
      }
    } catch {
      /* abaikan — flat list cadangan */
    }
  }
  return codes
}

export function countIndikatorStrategisForSs(flatList: unknown[], ssId: number): number {
  const ids = new Set<number>()
  for (const row of normalizeFlatSasaranList(flatList)) {
    const rowSsId = Number(row.ssId ?? String(row.id ?? '').split('-')[0])
    if (rowSsId !== ssId) continue
    const indRaw = row.indikatorId ?? String(row.id ?? '').split('-')[1]
    const indId = Number(indRaw)
    if (Number.isFinite(indId) && indId > 0) ids.add(indId)
  }
  return ids.size
}

/** Satu entri per grup SS (selaras pengelompokan di daftar master). */
export function listRegisteredMasterSs(
  flatList: unknown[],
  /** Jika diisi, hanya baris dengan tahun itu; master form biarkan kosong agar SS-1/SS-2 tidak dobel (2025 vs 2026). */
  tahun?: string | null,
): { ssId: number; kode: string; sasaranText: string }[] {
  const groups = new Map<string, { ssId: number; kode: string; sasaranText: string }>()
  for (const row of normalizeFlatSasaranList(flatList)) {
    if (tahun != null && tahun !== '' && String(row.tahun ?? '2025') !== tahun) continue
    const ssId = Number(row.ssId ?? String(row.id ?? '').split('-')[0])
    if (!Number.isFinite(ssId) || ssId <= 0) continue

    const rawGroupKey = canonicalLanSsGroupKey(row)
    const groupKey = canonicalSsDisplayKode(rawGroupKey)
    const rowKode = String(row.kodeSs ?? row.kode ?? row.kode_ss ?? '')
    const seqRow = parseSasaranSequenceFromKode('SS', canonicalSsDisplayKode(rowKode))
    const kode =
      rawGroupKey === 'SS.01' || rawGroupKey === 'SS.02'
        ? groupKey
        : seqRow != null
          ? formatSasaranKode('SS', seqRow)
          : rawGroupKey !== 'SS-lain'
            ? groupKey
            : canonicalSsDisplayKode(rowKode || rawGroupKey)
    const sasaranText = String(row.sasaranText ?? row.namaSs ?? row.nama_ss ?? '')

    const prev = groups.get(groupKey)
    if (!prev) {
      groups.set(groupKey, { ssId, kode, sasaranText })
      continue
    }

    const prevDbKode = normalizeKodeSsInput(String(prev.kode))
    const rowDbKode = normalizeKodeSsInput(rowKode)
    const prevMatchesCanon = kodeSsMatches(prevDbKode, groupKey)
    const rowMatchesCanon = kodeSsMatches(rowDbKode, groupKey) || kodeSsMatches(kode, groupKey)

    let nextSsId = prev.ssId
    if (rowMatchesCanon && !prevMatchesCanon) nextSsId = ssId
    else if (rowMatchesCanon === prevMatchesCanon) nextSsId = Math.max(prev.ssId, ssId)
    else if (!rowMatchesCanon && !prevMatchesCanon) nextSsId = Math.max(prev.ssId, ssId)

    groups.set(groupKey, {
      ssId: nextSsId,
      kode,
      sasaranText: prev.sasaranText || sasaranText,
    })
  }
  return [...groups.values()].sort(
    (a, b) =>
      ssGroupSortIndex(a.kode) - ssGroupSortIndex(b.kode) ||
      a.kode.localeCompare(b.kode, 'id', { numeric: true }),
  )
}

export function findMasterSsById(
  flatList: unknown[],
  ssId: number,
): { ssId: number; kode: string; sasaranText: string } | null {
  const registered = listRegisteredMasterSs(flatList)
  const direct = registered.find((s) => s.ssId === ssId)
  if (direct) return direct
  const row = normalizeFlatSasaranList(flatList).find(
    (r) => Number(r.ssId ?? String(r.id ?? '').split('-')[0]) === ssId,
  )
  if (!row) return null
  const groupKey = canonicalLanSsGroupKey(row)
  return registered.find((s) => s.kode === groupKey || s.kode === normalizeKodeSsInput(String(row.kode ?? ''))) ?? null
}
export function mapIndikatorStrategisSelectOptions(
  rows: { id: number; nama: string; kode?: string | null }[],
  ssKode?: string | null,
): { id: number; nama: string; kode: string }[] {
  const parentSs = String(ssKode || 'SS.01').trim() || 'SS.01'
  const sorted = [...rows].sort((a, b) => {
    const sa = parseIkssSequenceFromDbKode(a.kode) ?? 9999
    const sb = parseIkssSequenceFromDbKode(b.kode) ?? 9999
    if (sa !== sb) return sa - sb
    return a.id - b.id
  })
  return sorted.map((row, idx) => ({
    id: row.id,
    nama: String(row.nama ?? '').trim(),
    kode: displaySsIndikatorKode(parentSs, row.kode, idx + 1),
  }))
}

export function normalizeFlatSasaranList(raw: unknown): Record<string, unknown>[] {
  if (!raw) return []
  if (Array.isArray(raw)) return raw as Record<string, unknown>[]
  const wrapped = raw as { data?: unknown }
  if (Array.isArray(wrapped.data)) return wrapped.data as Record<string, unknown>[]
  return []
}

/** Nomor SS yang sudah dipakai (satu entri per record sasaran, bukan per baris indikator). */
export function collectUsedSsNumbers(flatList: unknown[]): Set<number> {
  const used = new Set<number>()
  const seenSs = new Set<number>()
  for (const row of normalizeFlatSasaranList(flatList)) {
    const ssId = Number(row.ssId ?? String(row.id ?? '').split('-')[0])
    if (!Number.isFinite(ssId) || ssId <= 0 || seenSs.has(ssId)) continue
    seenSs.add(ssId)
    const raw = formatRenstraSasaranKode(
      'SS',
      String(row.kodeSs ?? row.kode ?? row.kode_ss ?? ''),
      Number(row.nomorUrut ?? row.nomor_urut ?? 0) || undefined,
    )
    const n = parseSasaranSequenceFromKode('SS', raw)
    if (n != null) used.add(n)
  }
  return used
}

/** Kode SS berikutnya: isi nomor kosong (mis. SS.03 setelah SS.01, SS.02, SS.04). */
export function suggestNextSsKodeFromFlatList(flatList: unknown[]): string {
  const used = collectUsedSsNumbers(flatList)
  let n = 1
  while (used.has(n)) n += 1
  return formatSasaranKode('SS', n)
}

/** Kode SS berikutnya dari server (sinkron DB, termasuk slot bekas hapus). */
export async function fetchNextSsKodeFromApi(
  tahun = MASTER_SS_RECORD_TAHUN,
  flatListFallback?: unknown[],
): Promise<string> {
  try {
    const res = await $fetch<{ kode?: string }>('/api/sasaran-strategis/next-kode', {
      params: { tahun },
    })
    const k = String(res?.kode ?? '').trim()
    if (k) return canonicalSsDisplayKode(k)
  } catch {
    /* API gagal (backend lama / belum restart) — fallback daftar master */
  }
  if (flatListFallback != null) {
    const rows = normalizeFlatSasaranList(flatListFallback).filter(
      (r) => String(r.tahun ?? MASTER_SS_RECORD_TAHUN) === tahun,
    )
    return suggestNextSsKodeFromFlatList(rows)
  }
  return formatSasaranKode('SS', 3)
}

export function resolveFlatRowIds(item: Record<string, unknown>) {
  const idParts = String(item.id ?? '').split('-')
  const ssId = Number(item.ssId ?? item.ss_id ?? idParts[0])
  const rawInd =
    item.indikatorId ?? item.indikator_id ?? item.indikatorStrategisId ?? item.indikator_strategis_id
  const indId =
    rawInd != null
      ? Number(rawInd)
      : idParts[1]
        ? Number(idParts[1])
        : null
  return {
    ssId: Number.isFinite(ssId) && ssId > 0 ? ssId : 0,
    indId: indId != null && Number.isFinite(indId) && indId > 0 ? indId : null,
  }
}

export function findFlatIndikatorRow(
  flatList: unknown[],
  ssId: number,
  indId: number,
): Record<string, unknown> | null {
  for (const row of normalizeFlatSasaranList(flatList)) {
    const ids = resolveFlatRowIds(row)
    if (ids.ssId === ssId && ids.indId === indId) return row
  }
  return null
}

export function mapIndikatorStrategisToFormRow(ind: Record<string, unknown>) {
  const targetsArr = ['0', '0', '0', '0', '0']
  const startYear = 2025
  const actualTargets = (ind.targets as { tahun?: number | string; target?: number | string }[]) || []
  for (let i = 0; i < 5; i++) {
    const year = startYear + i
    const found = actualTargets.find((t) => Number(t.tahun) === year)
    if (found != null && found.target != null) targetsArr[i] = String(found.target)
  }
  const idRaw = ind.id ?? ind.indikatorId
  return {
    id: idRaw != null ? Number(idRaw) : undefined,
    kode: String(ind.kode ?? ind.indikatorKode ?? ''),
    nama: String(ind.nama ?? ind.indikatorNama ?? ''),
    satuan: String(ind.satuan ?? ind.indikatorSatuan ?? ''),
    instansiTerkait: pickInstansiTerkait(ind),
    targets: targetsArr,
  }
}

export function sasaranFieldsFromFlatRow(row: Record<string, unknown>) {
  const order = Number(row.nomorUrut ?? row.nomor_urut ?? 0) || undefined
  const kodeRaw = String(row.kodeSs ?? row.kode ?? row.kode_ss ?? '')
  const instansiRaw = row.instansi_terkait ?? row.instansiTerkait
  return {
    kode: formatRenstraSasaranKode('SS', kodeRaw, order) || kodeRaw,
    sasaranText: String(row.sasaranText ?? row.namaSs ?? row.nama_ss ?? ''),
    instansiTerkait: instansiRaw == null ? '' : String(instansiRaw).trim(),
  }
}

export type MasterSsFormPayload = {
  kode: string
  sasaranText: string
  instansiTerkait: string
  ssId: number
  indikatorList: ReturnType<typeof mapIndikatorStrategisToFormRow>[]
  error?: string
}

export async function fetchMasterSsFormPayload(
  ssId: number,
  indId: number | null,
): Promise<MasterSsFormPayload> {
  const empty: MasterSsFormPayload = {
    kode: '',
    sasaranText: '',
    instansiTerkait: '',
    ssId,
    indikatorList: [],
    error: 'Data tidak ditemukan.',
  }

  const [detailRes, flatRes] = await Promise.all([
    $fetch<unknown>(`/api/sasaran-strategis/${ssId}`).catch(() => null),
    $fetch<unknown>('/api/sasaran-strategis').catch(() => []),
  ])

  const flatRow = indId != null ? findFlatIndikatorRow(flatRes, ssId, indId) : null
  let detailRaw = unwrapSasaranStrategisDetail(detailRes)
  let resolvedSsId = ssId

  const flatSasaranRow = normalizeFlatSasaranList(flatRes).find(
    (r) => Number(r.ssId ?? String(r.id ?? '').split('-')[0]) === ssId,
  )

  if (!detailRaw) {
    const altIds = ssIdsInCanonicalGroup(flatRes, ssId)
    for (const altId of altIds) {
      if (altId === resolvedSsId) continue
      const altRes = await $fetch<unknown>(`/api/sasaran-strategis/${altId}`).catch(() => null)
      const altDetail = unwrapSasaranStrategisDetail(altRes)
      if (altDetail) {
        detailRaw = altDetail
        resolvedSsId = altId
        break
      }
    }
  }

  if (!detailRaw && !flatRow && !flatSasaranRow) return empty

  const indSsIds = [...new Set([resolvedSsId, ...ssIdsInCanonicalGroup(flatRes, ssId)])]
  const indListChunks = await Promise.all(
    indSsIds.map((id) =>
      $fetch<unknown>(`/api/indikator-strategis?sasaranStrategisId=${id}`).catch(() => []),
    ),
  )
  const listFromApi = indListChunks.flatMap((chunk) =>
    Array.isArray(chunk) ? (chunk as Record<string, unknown>[]) : [],
  )
  const byId = new Map<number, Record<string, unknown>>()
  const fromDetail = (detailRaw?.indikatorStrategis as Record<string, unknown>[]) || []
  for (const ind of fromDetail) {
    if (ind?.id != null) byId.set(Number(ind.id), { ...ind })
  }
  for (const ind of listFromApi) {
    const id = Number(ind.id)
    if (!Number.isFinite(id)) continue
    const existing = byId.get(id)
    byId.set(id, existing ? { ...existing, ...ind } : { ...ind })
  }
  if (flatRow && indId != null) {
    const merged = {
      ...(byId.get(indId) || {}),
      id: indId,
      kode: byId.get(indId)?.kode ?? flatRow.indikatorKode,
      nama: byId.get(indId)?.nama ?? flatRow.indikatorNama,
      satuan: byId.get(indId)?.satuan ?? flatRow.indikatorSatuan,
      targets: byId.get(indId)?.targets ?? flatRow.targets,
    }
    byId.set(indId, merged)
  }

  let picked = [...byId.values()]
  if (indId != null) {
    picked = picked.filter((ind) => Number(ind.id) === indId)
    if (!picked.length && flatRow) picked = [flatRow as Record<string, unknown>]
    if (!picked.length) return { ...empty, error: 'Indikator tidak ditemukan.' }
  }

  let kode = ''
  let sasaranText = ''
  let instansiTerkait = ''
  if (detailRaw) {
    const f = sasaranFieldsFromDetail(detailRaw)
    kode = f.kode
    sasaranText = f.sasaranText
    instansiTerkait = f.instansiTerkait
  }
  if (flatRow) {
    const f = sasaranFieldsFromFlatRow(flatRow)
    if (!kode) kode = f.kode
    if (!sasaranText) sasaranText = f.sasaranText
    if (!instansiTerkait) instansiTerkait = f.instansiTerkait
  }
  if (!kode && flatSasaranRow) {
    const f = sasaranFieldsFromFlatRow(flatSasaranRow)
    kode = f.kode
    sasaranText = f.sasaranText
    if (!instansiTerkait) instansiTerkait = f.instansiTerkait
  }

  const indikatorList = picked.map((ind) => mapIndikatorStrategisToFormRow(ind))
  if (!indikatorList.length && indId != null) {
    return {
      ...empty,
      kode,
      sasaranText,
      instansiTerkait,
      ssId: resolvedSsId,
      error: 'Indikator tidak ditemukan.',
    }
  }

  return { kode, sasaranText, instansiTerkait, ssId: resolvedSsId, indikatorList }
}

export function sasaranFieldsFromDetail(raw: Record<string, unknown>) {
  const order = Number(raw.nomorUrut ?? raw.nomor_urut ?? 0) || undefined
  const kodeRaw = String(raw.kode ?? raw.kodeSs ?? raw.kode_ss ?? '')
  const instansiRaw = raw.instansi_terkait ?? raw.instansiTerkait
  return {
    kode: formatRenstraSasaranKode('SS', kodeRaw, order) || kodeRaw,
    sasaranText: String(raw.sasaranText ?? raw.namaSs ?? raw.nama_ss ?? ''),
    instansiTerkait: instansiRaw == null ? '' : String(instansiRaw).trim(),
  }
}

export type MasterSsPlanningOption = {
  ssId: number
  kode: string
  title: string
}

/**
 * Daftar SS untuk perencanaan — selaras master super admin (semua SS aktif, tanpa filter `ss.tahun`).
 * Tahun perencanaan dipakai pada kolom target Renstra (`targets[]`), bukan tahun record sasaran.
 */
export function listSsOptionsForPlanning(flatList: unknown[], _tahun?: string): MasterSsPlanningOption[] {
  return listRegisteredMasterSs(flatList, null).map((s) => ({
    ssId: s.ssId,
    kode: s.kode,
    title: s.sasaranText || '—',
  }))
}

/** Target Renstra IKSS untuk tahun perencanaan (sumber: `target_indikator_strategis` via API). */
export function ssRenstraTargetForYear(
  row: Record<string, unknown>,
  year: string,
): string {
  const targets = row.targets as { tahun?: number | string; target?: number | string }[] | undefined
  const hit = targets?.find((t) => String(t.tahun) === String(year))
  if (hit?.target == null || hit.target === '') return '—'
  return String(hit.target)
}

export function ssHasRenstraTargetForYear(row: Record<string, unknown>, year: string): boolean {
  const targets = row.targets as { tahun?: number | string; target?: number | string }[] | undefined
  return !!targets?.some((t) => String(t.tahun) === String(year) && t.target != null && t.target !== '')
}

/** Kode IKSS tampilan — sama dengan halaman master (prioritas `indikatorKode` dari API). */
export function resolveSsIndikatorDisplayKode(
  row: Record<string, unknown>,
  urutDalamSasaran?: number,
): string {
  const raw = String(row.indikatorKode ?? row.indikator_kode ?? row.indikatorKodeDb ?? '').trim()
  if (raw && raw !== '—') {
    const normalized = normalizeIkssKodeInput(raw)
    return normalized || raw
  }
  const ssParent = canonicalSsKodeFromFlatRow(row)
  const seq =
    urutDalamSasaran ??
    parseIkssSequenceFromDbKode(raw) ??
    parseIkssSequenceFromDbKode(String(row.kode ?? '')) ??
    1
  return displaySsIndikatorKode(ssParent || 'SS.01', raw || null, seq)
}

/** ssId numerik dari baris flat API (id gabungan "9-40" → 9). */
export function parseSsIdFromFlatRow(row: Record<string, unknown>): number {
  const direct = Number(row.ssId ?? 0)
  if (Number.isFinite(direct) && direct > 0) return direct
  const composite = String(row.id ?? '').split('-')[0]
  const n = Number(composite)
  return Number.isFinite(n) && n > 0 ? n : 0
}

/** Tahun yang punya target di master (`targets[]`), bukan field `ss.tahun`. */
export function distinctMasterSsTargetYears(flatList: unknown[]): string[] {
  const years = new Set<string>()
  for (const row of normalizeFlatSasaranList(flatList)) {
    const targets = row.targets as { tahun?: number | string }[] | undefined
    if (!Array.isArray(targets)) continue
    for (const t of targets) {
      const y = String(t.tahun ?? '').trim()
      if (y) years.add(y)
    }
  }
  return [...years].sort((a, b) => a.localeCompare(b, 'id', { numeric: true }))
}

/** Kode SS tampilan resmi (SS.01), bukan legacy DB (SS-1). */
export function canonicalSsKodeFromFlatRow(
  row: Record<string, unknown>,
  flatList?: unknown[],
): string {
  const ssId = parseSsIdFromFlatRow(row)
  const raw = String(row.kodeSs ?? row.kode_ss ?? row.kode ?? '').trim()
  if (raw) {
    const norm = normalizeKodeSsInput(raw)
    const displayed = canonicalSsDisplayKode(norm)
    if (displayed && displayed !== '—' && displayed !== 'SS-lain') return displayed
  }
  if (flatList && ssId > 0) {
    const hit = findMasterSsById(flatList, ssId)
    if (hit?.kode) return hit.kode
  }
  const order = Number(row.nomorUrut ?? row.nomor_urut ?? 0)
  if (Number.isFinite(order) && order > 0) return formatSasaranKode('SS', order)
  return '—'
}

export function resolveSsDisplayKodeForPlanning(
  flatList: unknown[],
  ssId: number,
  rowHint?: Record<string, unknown> | null,
): string {
  if (rowHint) {
    const fromRow = canonicalSsKodeFromFlatRow(rowHint, flatList)
    if (fromRow !== '—') return fromRow
  }
  const hit = findMasterSsById(flatList, ssId)
  if (hit?.kode) return hit.kode
  return '—'
}
