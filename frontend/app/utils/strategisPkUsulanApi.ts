import type { LevelPkUsulanRecord } from '@/utils/kinerjaIntegrationStore'
import { getLevelPkUsulan, mergeLevelPkUsulanBatch } from '@/utils/kinerjaIntegrationStore'
import { strategisIntegrationRowKey } from '@/utils/kinerjaStrategisRecordId'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'

export const STRATEGIS_PK_USULAN_API = '/api/perencanaan/strategis/pk-usulan'

const PK_USULAN_TIMEOUT_MS = 20_000

async function fetchStrategisPk<T>(url: string, options: Record<string, unknown> = {}): Promise<T> {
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

export type StrategisPkUsulanApiRow = {
  id?: number
  pkUsulanId?: number
  indikatorStrategisId?: number | null
  indikatorId?: number | null
  namaIkuUsulan?: string | null
  satuanUsulan?: string | null
  indikatorUsulanBaru?: boolean
  ssId?: number
  unitKerjaId?: number
  tahun?: number
  baselineNilai?: number | null
  baselineLinkReferensi?: string
  targetUsulan?: number | null
  targetDisetujui?: number | null
  linkReferensi?: string
  catatanVerifikator?: string | null
  status?: PkUsulanStatus
  unitKerja?: string
  kodeSs?: string
  kodeIkss?: string
  recordId?: number | string
}

function num(v: unknown): number | null {
  if (v == null || v === '') return null
  const n = Number(typeof v === 'string' ? v.trim() : v)
  return Number.isFinite(n) ? n : null
}

export function mapApiRowToLevelRecord(row: StrategisPkUsulanApiRow): LevelPkUsulanRecord {
  const pkId = Number(row.pkUsulanId ?? row.id ?? 0)
  const indId = Number(row.indikatorStrategisId ?? row.indikatorId ?? 0)
  const recordId =
    Number.isFinite(indId) && indId > 0
      ? indId
      : pkId > 0
        ? `pk-${pkId}`
        : (row.recordId ?? 0)
  const tahun = Number(row.tahun ?? 0)
  return {
    level: 'strategis',
    recordId,
    rowKey: strategisIntegrationRowKey(recordId),
    tahun,
    unitKerja: String(row.unitKerja ?? ''),
    baselineNilai: num(row.baselineNilai),
    baselineLinkReferensi: String(row.baselineLinkReferensi ?? ''),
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

export function resolveStrategisPkUsulanFromStore(
  indikatorStrategisId: number | string,
  tahun: number,
): LevelPkUsulanRecord | null {
  return getLevelPkUsulan('strategis', indikatorStrategisId, tahun)
}

export async function hydrateStrategisPkFromApi(options: {
  tahun: number
  unitKerjaId?: number | null
  status?: string
}): Promise<number> {
  const q: Record<string, string | number> = { tahun: options.tahun }
  if (options.unitKerjaId != null) q.unit_kerja_id = options.unitKerjaId
  if (options.status) q.status = options.status

  const rows = await fetchStrategisPk<StrategisPkUsulanApiRow[]>(STRATEGIS_PK_USULAN_API, { query: q })
  const mapped = (rows ?? []).map((row) => mapApiRowToLevelRecord(row))
  if (mapped.length) mergeLevelPkUsulanBatch(mapped)
  return mapped.length
}

export type SaveStrategisPkPayload = {
  indikatorStrategisId?: number | string | null
  pkUsulanId?: number
  namaIkuUsulan?: string
  satuanUsulan?: string | null
  ssId: number
  unitKerjaId: number
  tahun: number
  baselineNilai?: number | null
  baselineLinkReferensi?: string
  targetUsulan?: number | null
  linkReferensi?: string
}

export function buildStrategisPkApiBody(
  card: {
    ssId: number
    unitKerjaId: number | null
    recordId: number | string
    indikatorStrategisId?: number | null
    pkUsulanId?: number | null
  },
  tahun: number,
  fields: {
    baselineNilai?: number | null
    baselineLinkReferensi?: string
    targetUsulan?: number | null
    linkReferensi?: string
    namaIkuUsulan?: string
    satuanUsulan?: string | null
  },
): SaveStrategisPkPayload | null {
  const uk = card.unitKerjaId
  if (uk == null || card.ssId <= 0 || !Number.isFinite(tahun)) return null
  const indikatorId = resolveStrategisIndikatorIdForApi(card.recordId, card.indikatorStrategisId)
  const pkUsulanId =
    card.pkUsulanId ??
    (typeof card.recordId === 'string' && card.recordId.startsWith('pk-')
      ? Number(card.recordId.slice(3))
      : null)
  if (indikatorId == null && (!pkUsulanId || !Number.isFinite(pkUsulanId))) return null
  return {
    ssId: card.ssId,
    unitKerjaId: uk,
    tahun,
    ...fields,
    ...(indikatorId != null ? { indikatorStrategisId: indikatorId } : {}),
    ...(indikatorId == null && pkUsulanId ? { pkUsulanId } : {}),
    ...(indikatorId == null && fields.namaIkuUsulan ? { namaIkuUsulan: fields.namaIkuUsulan } : {}),
    ...(indikatorId == null && fields.satuanUsulan != null ? { satuanUsulan: fields.satuanUsulan } : {}),
  }
}

export async function apiSaveStrategisPkDraft(payload: SaveStrategisPkPayload) {
  return fetchStrategisPk<StrategisPkUsulanApiRow>(STRATEGIS_PK_USULAN_API, {
    method: 'PUT',
    body: payload,
  })
}

export async function apiAdminSaveStrategisPk(
  payload: SaveStrategisPkPayload & {
    status?: string
    targetDisetujui?: number | null
  },
) {
  return fetchStrategisPk<StrategisPkUsulanApiRow>(`${STRATEGIS_PK_USULAN_API}/admin`, {
    method: 'PUT',
    body: payload,
  })
}

export async function apiSubmitStrategisPk(payload: SaveStrategisPkPayload) {
  return fetchStrategisPk<StrategisPkUsulanApiRow>(`${STRATEGIS_PK_USULAN_API}/submit`, {
    method: 'POST',
    body: payload,
  })
}

export async function apiListStrategisPk(options: {
  tahun: number
  unitKerjaId?: number | null
  status?: string
}) {
  const q: Record<string, string | number> = { tahun: options.tahun }
  if (options.unitKerjaId != null) q.unit_kerja_id = options.unitKerjaId
  if (options.status) q.status = options.status
  return fetchStrategisPk<StrategisPkUsulanApiRow[]>(STRATEGIS_PK_USULAN_API, { query: q })
}

export async function apiDeleteStrategisPk(payload: {
  indikatorStrategisId?: number
  pkUsulanId?: number
  unitKerjaId: number
  tahun: number
}) {
  return fetchStrategisPk<void>(STRATEGIS_PK_USULAN_API, {
    method: 'DELETE',
    body: payload,
  })
}

/** Unit boleh mengeluarkan indikator dari daftar perencanaan (hapus usulan PK), bukan saat sudah diajukan/disetujui. */
export function canUnitRemoveStrategisPkFromPlanning(status?: string | null): boolean {
  if (!status || status === 'empty') return true
  return status === 'draft'
}

/**
 * Hapus baris indikator strategis hanya jika usulan unit (belum punya target Renstra di master).
 */
export async function apiDeleteIndikatorStrategisUsulanUnit(
  indikatorStrategisId: number,
): Promise<'deleted' | 'skipped_renstra' | 'not_found'> {
  try {
    const targets = await $fetch<unknown[]>('/api/target-indikator-strategis', {
      query: { indikatorId: indikatorStrategisId },
    })
    if (Array.isArray(targets) && targets.length > 0) return 'skipped_renstra'
  } catch {
    return 'not_found'
  }
  try {
    await $fetch('/api/indikator-strategis', { method: 'DELETE', body: { id: indikatorStrategisId } })
    return 'deleted'
  } catch (err: unknown) {
    const code = strategisPkApiStatus(err) ?? (err as { statusCode?: number })?.statusCode
    if (code === 409 || code === 400) return 'skipped_renstra'
    if (code === 404) return 'not_found'
    throw err
  }
}

export async function apiApproveStrategisPk(payload: {
  indikatorStrategisId: number
  unitKerjaId: number
  tahun: number
  targetDisetujui?: number | null
}) {
  return fetchStrategisPk<StrategisPkUsulanApiRow>(`${STRATEGIS_PK_USULAN_API}/approve`, {
    method: 'POST',
    body: payload,
  })
}

export async function apiRejectStrategisPk(payload: {
  indikatorStrategisId: number
  unitKerjaId: number
  tahun: number
  catatan: string
}) {
  return fetchStrategisPk<StrategisPkUsulanApiRow>(`${STRATEGIS_PK_USULAN_API}/reject`, {
    method: 'POST',
    body: {
      indikatorStrategisId: payload.indikatorStrategisId,
      unitKerjaId: payload.unitKerjaId,
      tahun: payload.tahun,
      catatan: payload.catatan.trim(),
    },
  })
}

export function isStrategisPkApiError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  if ('statusCode' in err) return true
  const name = String((err as { name?: string }).name ?? '')
  if (name === 'FetchError') return true
  return false
}

export function strategisPkApiStatus(err: unknown): number | null {
  if (!isStrategisPkApiError(err)) return null
  const code = Number((err as { statusCode?: number }).statusCode)
  return Number.isFinite(code) ? code : null
}

export function strategisPkApiMessage(err: unknown): string {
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

export function resolveStrategisIndikatorIdForApi(
  recordId: number | string,
  indikatorStrategisId?: number | null,
): number | null {
  if (indikatorStrategisId != null && Number.isFinite(indikatorStrategisId) && indikatorStrategisId > 0) {
    return indikatorStrategisId
  }
  if (typeof recordId === 'number' && Number.isFinite(recordId) && recordId > 0) return recordId
  const n = Number(recordId)
  return Number.isFinite(n) && n > 0 ? n : null
}
