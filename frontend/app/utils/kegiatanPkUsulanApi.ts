import type { LevelPkUsulanRecord } from '@/utils/kinerjaIntegrationStore'
import { mergeLevelPkUsulanBatch } from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { kegiatanIntegrationRowKey } from '@/utils/kinerjaKegiatanRecordId'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import { meaningfulPkBaselineNilai } from '@/utils/planningBaselineResolve'

/** Endpoint backend (PostgreSQL). */
export const KEGIATAN_PK_USULAN_API = '/api/perencanaan/kegiatan/pk-usulan'

const PK_USULAN_TIMEOUT_MS = 20_000

async function fetchKegiatanPk<T>(url: string, options: Record<string, unknown> = {}): Promise<T> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), PK_USULAN_TIMEOUT_MS)
  try {
    return await $fetch<T>(url, { ...options, signal: ctrl.signal })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      const timeoutErr = new Error(
        'Server tidak merespons (timeout 20 detik). Pastikan backend jalan (port 8081) dan coba lagi.',
      ) as Error & { statusCode?: number }
      timeoutErr.statusCode = 408
      throw timeoutErr
    }
    throw err
  } finally {
    clearTimeout(timer)
  }
}

export type KegiatanPkUsulanApiRow = {
  id?: number
  pkUsulanId?: number
  indikatorKinerjaId?: number | null
  indikatorId?: number | null
  namaIkuUsulan?: string | null
  satuanUsulan?: string | null
  indikatorUsulanBaru?: boolean
  skId?: number
  unitKerjaId?: number
  tahun?: number
  baselineNilai?: number | null
  baselineTahun?: number | null
  baselineReferensiUrl?: string
  baselineLinkReferensi?: string
  targetUsulan?: number | null
  targetDisetujui?: number | null
  linkReferensi?: string
  catatanVerifikator?: string | null
  status?: PkUsulanStatus
  unitKerja?: string
  kodeSk?: string
  kodeIku?: string
  recordId?: number | string
}

function num(v: unknown): number | null {
  if (v == null || v === '') return null
  const n = Number(typeof v === 'string' ? v.trim() : v)
  return Number.isFinite(n) ? n : null
}

export function mapApiRowToLevelRecord(row: KegiatanPkUsulanApiRow): LevelPkUsulanRecord {
  const pkId = Number(row.pkUsulanId ?? row.id ?? 0)
  const indId = Number(row.indikatorKinerjaId ?? row.indikatorId ?? 0)
  const recordId =
    Number.isFinite(indId) && indId > 0
      ? indId
      : pkId > 0
        ? `pk-${pkId}`
        : (row.recordId ?? 0)
  const tahun = Number(row.tahun ?? 0)
  const uk = Number(row.unitKerjaId ?? 0)
  const storeId = pkUsulanStoreRecordId('kegiatan', recordId, uk > 0 ? uk : null)
  return {
    level: 'kegiatan',
    recordId: storeId,
    rowKey: kegiatanIntegrationRowKey(storeId),
    tahun,
    unitKerja: String(row.unitKerja ?? ''),
    baselineNilai: meaningfulPkBaselineNilai(
      row.baselineNilai,
      String(row.baselineReferensiUrl ?? row.baselineLinkReferensi ?? ''),
    ),
    baselineLinkReferensi: String(row.baselineReferensiUrl ?? row.baselineLinkReferensi ?? ''),
    targetUsulan: num(row.targetUsulan),
    targetDisetujui: num(row.targetDisetujui),
    linkReferensi: String(row.linkReferensi ?? ''),
    catatanVerifikator:
      row.catatanVerifikator != null && String(row.catatanVerifikator).trim() !== ''
        ? String(row.catatanVerifikator).trim()
        : null,
    rencanaAksi: [],
    status: (row.status ?? 'draft') as PkUsulanStatus,
    updatedAt: new Date().toISOString(),
  }
}

/** Tarik usulan dari DB → cache integrasi (localStorage) agar UI existing tetap jalan. */
export async function hydrateKegiatanPkFromApi(options: {
  tahun: number
  unitKerjaId?: number | null
  status?: string
}): Promise<number> {
  const q: Record<string, string | number> = { tahun: options.tahun }
  if (options.unitKerjaId != null) q.unit_kerja_id = options.unitKerjaId
  if (options.status) q.status = options.status

  const rows = await fetchKegiatanPk<KegiatanPkUsulanApiRow[]>(KEGIATAN_PK_USULAN_API, { query: q })
  const mapped = (rows ?? []).map((row) => mapApiRowToLevelRecord(row))
  if (mapped.length) mergeLevelPkUsulanBatch(mapped)
  return rows ?? []
}

export type SaveKegiatanPkPayload = {
  indikatorKinerjaId?: number | string | null
  pkUsulanId?: number
  namaIkuUsulan?: string
  satuanUsulan?: string | null
  skId: number
  unitKerjaId: number
  tahun: number
  baselineNilai?: number | null
  baselineTahun?: number | null
  baselineReferensiUrl?: string
  baselineLinkReferensi?: string
  targetUsulan?: number | null
  linkReferensi?: string
}

export function buildKegiatanPkApiBody(
  card: {
    skId: number
    unitKerjaId: number | null
    recordId: number | string
    indikatorKinerjaId?: number | null
    pkUsulanId?: number | null
  },
  tahun: number,
  fields: {
    baselineNilai?: number | null
    baselineTahun?: number | null
    baselineReferensiUrl?: string
    baselineLinkReferensi?: string
    targetUsulan?: number | null
    linkReferensi?: string
    namaIkuUsulan?: string
    satuanUsulan?: string | null
  },
): SaveKegiatanPkPayload | null {
  const uk = card.unitKerjaId
  if (uk == null || card.skId <= 0 || !Number.isFinite(tahun)) return null
  const indikatorId = resolveKegiatanIndikatorIdForApi(card.recordId, card.indikatorKinerjaId)
  const pkUsulanId =
    card.pkUsulanId ??
    (typeof card.recordId === 'string' && card.recordId.startsWith('pk-')
      ? Number(card.recordId.slice(3))
      : null)
  if (indikatorId == null && (!pkUsulanId || !Number.isFinite(pkUsulanId))) return null
  return {
    skId: card.skId,
    unitKerjaId: uk,
    tahun,
    ...fields,
    ...(indikatorId != null ? { indikatorKinerjaId: indikatorId } : {}),
    ...(indikatorId == null && pkUsulanId ? { pkUsulanId } : {}),
    ...(indikatorId == null && fields.namaIkuUsulan ? { namaIkuUsulan: fields.namaIkuUsulan } : {}),
    ...(indikatorId == null && fields.satuanUsulan != null ? { satuanUsulan: fields.satuanUsulan } : {}),
  }
}

export async function apiSaveKegiatanPkDraft(payload: SaveKegiatanPkPayload) {
  return fetchKegiatanPk<KegiatanPkUsulanApiRow>(KEGIATAN_PK_USULAN_API, {
    method: 'PUT',
    body: payload,
  })
}

export async function apiSubmitKegiatanPk(payload: SaveKegiatanPkPayload) {
  return fetchKegiatanPk<KegiatanPkUsulanApiRow>(`${KEGIATAN_PK_USULAN_API}/submit`, {
    method: 'POST',
    body: payload,
  })
}

export async function apiApproveKegiatanPk(payload: {
  indikatorKinerjaId?: number | string | null
  pkUsulanId?: number
  unitKerjaId: number
  tahun: number
  targetDisetujui?: number | null
}) {
  return $fetch<KegiatanPkUsulanApiRow>(`${KEGIATAN_PK_USULAN_API}/approve`, {
    method: 'POST',
    body: payload,
  })
}

export async function apiAdminSaveKegiatanPk(
  payload: SaveKegiatanPkPayload & {
    status?: string
    targetDisetujui?: number | null
    baselineAlasan?: string
    alasanBaseline?: string
  },
) {
  return fetchKegiatanPk<KegiatanPkUsulanApiRow>(`${KEGIATAN_PK_USULAN_API}/admin`, {
    method: 'PUT',
    body: payload,
  })
}

export async function apiDeleteKegiatanPk(payload: {
  indikatorKinerjaId?: number | string | null
  pkUsulanId?: number
  unitKerjaId: number
  tahun: number
}) {
  return fetchKegiatanPk<void>(KEGIATAN_PK_USULAN_API, {
    method: 'DELETE',
    body: payload,
  })
}

/** Unit boleh mengeluarkan indikator dari daftar perencanaan (hapus usulan PK), bukan saat sudah diajukan/disetujui. */
export function canUnitRemoveKegiatanPkFromPlanning(status?: string | null): boolean {
  if (!status || status === 'empty') return true
  return status === 'draft'
}

export type IndikatorKinerjaSumber = 'renstra' | 'usulan_unit'

export async function fetchIndikatorKinerjaSumber(
  indikatorKinerjaId: number,
): Promise<IndikatorKinerjaSumber | null> {
  try {
    const row = await $fetch<Record<string, unknown>>(`/api/indikator-kinerja/${indikatorKinerjaId}`)
    const raw = String(row.sumber ?? '').trim()
    return raw === 'usulan_unit' ? 'usulan_unit' : 'renstra'
  } catch {
    return null
  }
}

/**
 * Hapus permanen hanya indikator usulan unit (sumber=usulan_unit).
 * Indikator Renstra (master) tidak dihapus — tetap di dropdown sasaran.
 */
export async function apiDeleteIndikatorKinerjaUsulanUnit(
  indikatorKinerjaId: number,
): Promise<'deleted' | 'skipped_renstra' | 'not_found'> {
  const sumber = await fetchIndikatorKinerjaSumber(indikatorKinerjaId)
  if (sumber === 'renstra') return 'skipped_renstra'
  if (sumber === null) return 'not_found'
  try {
    await $fetch(`/api/indikator-kinerja/${indikatorKinerjaId}`, { method: 'DELETE' })
    return 'deleted'
  } catch (err: unknown) {
    const code = kegiatanPkApiStatus(err) ?? (err as { statusCode?: number })?.statusCode
    if (code === 409) return 'skipped_renstra'
    if (code === 404) return 'not_found'
    throw err
  }
}

export async function apiListKegiatanPk(options: {
  tahun: number
  unitKerjaId?: number | null
  status?: string
}) {
  const q: Record<string, string | number> = { tahun: options.tahun }
  if (options.unitKerjaId != null) q.unit_kerja_id = options.unitKerjaId
  if (options.status) q.status = options.status
  return fetchKegiatanPk<KegiatanPkUsulanApiRow[]>(KEGIATAN_PK_USULAN_API, { query: q })
}

export async function apiRejectKegiatanPk(payload: {
  indikatorKinerjaId?: number | string | null
  pkUsulanId?: number
  unitKerjaId: number
  tahun: number
  catatan: string
}) {
  return $fetch<KegiatanPkUsulanApiRow>(`${KEGIATAN_PK_USULAN_API}/reject`, {
    method: 'POST',
    body: payload,
  })
}

export function isKegiatanPkApiError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  if ('statusCode' in err) return true
  const name = String((err as { name?: string }).name ?? '')
  if (name === 'FetchError') return true
  return false
}

export function kegiatanPkApiStatus(err: unknown): number | null {
  if (!isKegiatanPkApiError(err)) return null
  const code = Number((err as { statusCode?: number }).statusCode)
  return Number.isFinite(code) ? code : null
}

export function kegiatanPkApiMessage(err: unknown): string {
  if (!err || typeof err !== 'object') return 'Gagal menyimpan ke database.'
  const e = err as {
    data?: { message?: string }
    statusMessage?: string
    message?: string
  }
  const fromData = e.data?.message
  if (fromData && String(fromData).trim()) return String(fromData).trim()
  if (e.statusMessage && String(e.statusMessage).trim()) return String(e.statusMessage).trim()
  if (e.message && String(e.message).trim()) return String(e.message).trim()
  return 'Gagal menyimpan ke database.'
}

/** ID numerik indikator kinerja untuk payload API (bukan kunci sintetis sk-Ln). */
export function resolveKegiatanIndikatorIdForApi(
  recordId: number | string,
  indikatorKinerjaId?: number | null,
): number | null {
  if (indikatorKinerjaId != null && Number.isFinite(indikatorKinerjaId) && indikatorKinerjaId > 0) {
    return indikatorKinerjaId
  }
  if (typeof recordId === 'number' && Number.isFinite(recordId) && recordId > 0) return recordId
  const n = Number(recordId)
  return Number.isFinite(n) && n > 0 ? n : null
}
