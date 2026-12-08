import type { LevelPkUsulanRecord } from '@/utils/kinerjaIntegrationStore'
import { getLevelPkUsulan, mergeLevelPkUsulanBatch } from '@/utils/kinerjaIntegrationStore'
import { pkUsulanStoreRecordId } from '@/utils/kinerjaPkRecordId'
import { programIntegrationRowKey } from '@/utils/kinerjaProgramRecordId'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'

export const PROGRAM_PK_USULAN_API = '/api/perencanaan/program/pk-usulan'

const PK_USULAN_TIMEOUT_MS = 20_000

async function fetchProgramPk<T>(url: string, options: Record<string, unknown> = {}): Promise<T> {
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

export type ProgramPkUsulanApiRow = {
  id?: number
  pkUsulanId?: number
  indikatorProgramId?: number | null
  indikatorId?: number | null
  namaIkuUsulan?: string | null
  satuanUsulan?: string | null
  indikatorUsulanBaru?: boolean
  spId?: number
  unitKerjaId?: number
  tahun?: number
  baselineNilai?: number | null
  baselineReferensiUrl?: string
  baselineLinkReferensi?: string
  targetUsulan?: number | null
  targetDisetujui?: number | null
  linkReferensi?: string
  catatanVerifikator?: string | null
  status?: PkUsulanStatus
  unitKerja?: string
  kodeSp?: string
  kodeIku?: string
  recordId?: number | string
}

function num(v: unknown): number | null {
  if (v == null || v === '') return null
  const n = Number(typeof v === 'string' ? v.trim() : v)
  return Number.isFinite(n) ? n : null
}

export function mapApiRowToLevelRecord(row: ProgramPkUsulanApiRow): LevelPkUsulanRecord {
  const pkId = Number(row.pkUsulanId ?? row.id ?? 0)
  const indId = Number(row.indikatorProgramId ?? row.indikatorId ?? 0)
  const recordId =
    Number.isFinite(indId) && indId > 0
      ? indId
      : pkId > 0
        ? `pk-${pkId}`
        : (row.recordId ?? 0)
  const tahun = Number(row.tahun ?? 0)
  const uk = Number(row.unitKerjaId ?? 0)
  const storeId = pkUsulanStoreRecordId('program', recordId, uk > 0 ? uk : null)
  return {
    level: 'program',
    recordId: storeId,
    rowKey: programIntegrationRowKey(storeId),
    tahun,
    unitKerja: String(row.unitKerja ?? ''),
    baselineNilai: num(row.baselineNilai),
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

export function resolveProgramPkUsulanFromStore(
  recordId: number | string,
  unitKerjaId: number | null | undefined,
  tahun: number,
): LevelPkUsulanRecord | null {
  const scopedId = pkUsulanStoreRecordId('program', recordId, unitKerjaId)
  return getLevelPkUsulan('program', scopedId, tahun) ?? getLevelPkUsulan('program', recordId, tahun)
}

export async function hydrateProgramPkFromApi(options: {
  tahun: number
  unitKerjaId?: number | null
  status?: string
}): Promise<{ count: number; rows: ProgramPkUsulanApiRow[] }> {
  const q: Record<string, string | number> = { tahun: options.tahun }
  if (options.unitKerjaId != null) q.unit_kerja_id = options.unitKerjaId
  if (options.status) q.status = options.status

  const rows = await fetchProgramPk<ProgramPkUsulanApiRow[]>(PROGRAM_PK_USULAN_API, { query: q })
  const list = rows ?? []
  const mapped = list.map((row) => mapApiRowToLevelRecord(row))
  if (mapped.length) mergeLevelPkUsulanBatch(mapped)
  return { count: mapped.length, rows: list }
}

export type SaveProgramPkPayload = {
  indikatorProgramId?: number | string | null
  pkUsulanId?: number
  namaIkuUsulan?: string
  satuanUsulan?: string | null
  spId: number
  unitKerjaId: number
  tahun: number
  baselineNilai?: number | null
  baselineReferensiUrl?: string
  baselineLinkReferensi?: string
  targetUsulan?: number | null
  linkReferensi?: string
}

export function buildProgramPkApiBody(
  card: {
    spId: number
    unitKerjaId: number | null
    recordId: number | string
    indikatorProgramId?: number | null
    pkUsulanId?: number | null
  },
  tahun: number,
  fields: {
    baselineNilai?: number | null
    baselineReferensiUrl?: string
  baselineLinkReferensi?: string
    targetUsulan?: number | null
    linkReferensi?: string
    namaIkuUsulan?: string
    satuanUsulan?: string | null
  },
): SaveProgramPkPayload | null {
  const uk = card.unitKerjaId
  if (uk == null || card.spId <= 0 || !Number.isFinite(tahun)) return null
  const indikatorId = resolveProgramIndikatorIdForApi(card.recordId, card.indikatorProgramId)
  const pkUsulanId =
    card.pkUsulanId ??
    (typeof card.recordId === 'string' && card.recordId.startsWith('pk-')
      ? Number(card.recordId.slice(3))
      : null)
  if (indikatorId == null && (!pkUsulanId || !Number.isFinite(pkUsulanId))) return null
  return {
    spId: card.spId,
    unitKerjaId: uk,
    tahun,
    ...fields,
    ...(indikatorId != null ? { indikatorProgramId: indikatorId } : {}),
    ...(indikatorId == null && pkUsulanId ? { pkUsulanId } : {}),
    ...(indikatorId == null && fields.namaIkuUsulan ? { namaIkuUsulan: fields.namaIkuUsulan } : {}),
    ...(indikatorId == null && fields.satuanUsulan != null ? { satuanUsulan: fields.satuanUsulan } : {}),
  }
}

export async function apiSaveProgramPkDraft(payload: SaveProgramPkPayload) {
  return fetchProgramPk<ProgramPkUsulanApiRow>(PROGRAM_PK_USULAN_API, {
    method: 'PUT',
    body: payload,
  })
}

/** Super Admin: simpan usulan beserta status (draft/diusulkan/disetujui/ditolak). */
export async function apiAdminSaveProgramPk(
  payload: SaveProgramPkPayload & {
    status?: string
    targetDisetujui?: number | null
  },
) {
  return fetchProgramPk<ProgramPkUsulanApiRow>(`${PROGRAM_PK_USULAN_API}/admin`, {
    method: 'PUT',
    body: payload,
  })
}

export async function apiSubmitProgramPk(payload: SaveProgramPkPayload) {
  return fetchProgramPk<ProgramPkUsulanApiRow>(`${PROGRAM_PK_USULAN_API}/submit`, {
    method: 'POST',
    body: payload,
  })
}

export async function apiApproveProgramPk(payload: {
  indikatorProgramId?: number | string | null
  pkUsulanId?: number
  unitKerjaId: number
  tahun: number
  targetDisetujui?: number | null
}) {
  return fetchProgramPk<ProgramPkUsulanApiRow>(`${PROGRAM_PK_USULAN_API}/approve`, {
    method: 'POST',
    body: payload,
  })
}

export async function apiRejectProgramPk(payload: {
  indikatorProgramId?: number | string | null
  pkUsulanId?: number
  unitKerjaId: number
  tahun: number
  catatan: string
}) {
  return fetchProgramPk<ProgramPkUsulanApiRow>(`${PROGRAM_PK_USULAN_API}/reject`, {
    method: 'POST',
    body: payload,
  })
}

export function upsertProgramPkApiRow(
  bucket: ProgramPkUsulanApiRow[],
  row: ProgramPkUsulanApiRow,
): ProgramPkUsulanApiRow[] {
  const ind = Number(row.indikatorProgramId ?? row.indikatorId ?? 0)
  const uk = Number(row.unitKerjaId ?? 0)
  const y = Number(row.tahun ?? 0)
  if (!(ind > 0 && uk > 0 && y > 0)) return bucket
  const key = `${ind}@${uk}@${y}`
  const next = [...bucket]
  const idx = next.findIndex((r) => {
    const i = Number(r.indikatorProgramId ?? r.indikatorId ?? 0)
    const u = Number(r.unitKerjaId ?? 0)
    const t = Number(r.tahun ?? 0)
    return `${i}@${u}@${t}` === key
  })
  if (idx >= 0) next[idx] = { ...next[idx], ...row }
  else next.push(row)
  return next
}

export async function apiListProgramPk(options: {
  tahun: number
  unitKerjaId?: number | null
  status?: string
}) {
  const q: Record<string, string | number> = { tahun: options.tahun }
  if (options.unitKerjaId != null) q.unit_kerja_id = options.unitKerjaId
  if (options.status) q.status = options.status
  return fetchProgramPk<ProgramPkUsulanApiRow[]>(PROGRAM_PK_USULAN_API, { query: q })
}

export async function apiDeleteProgramPk(payload: {
  indikatorProgramId?: number
  pkUsulanId?: number
  unitKerjaId: number
  tahun: number
}) {
  return fetchProgramPk<void>(PROGRAM_PK_USULAN_API, {
    method: 'DELETE',
    body: payload,
  })
}

/** Unit boleh mengeluarkan indikator dari daftar perencanaan (hapus usulan PK), bukan saat sudah diajukan/disetujui. */
export function canUnitRemoveProgramPkFromPlanning(status?: string | null): boolean {
  if (!status || status === 'empty') return true
  return status === 'draft'
}

/**
 * Hapus baris indikator program hanya jika usulan unit (belum punya target Renstra di master).
 * Indikator Renstra (impor LAN) tidak dihapus — tetap di dropdown.
 */
export async function apiDeleteIndikatorProgramUsulanUnit(
  indikatorProgramId: number,
): Promise<'deleted' | 'skipped_renstra' | 'not_found'> {
  try {
    const targets = await $fetch<unknown[]>('/api/target-indikator-program', {
      query: { indikatorId: indikatorProgramId },
    })
    if (Array.isArray(targets) && targets.length > 0) return 'skipped_renstra'
  } catch {
    return 'not_found'
  }
  try {
    await $fetch('/api/indikator-program', { method: 'DELETE', body: { id: indikatorProgramId } })
    return 'deleted'
  } catch (err: unknown) {
    const code = programPkApiStatus(err) ?? (err as { statusCode?: number })?.statusCode
    if (code === 409 || code === 400) return 'skipped_renstra'
    if (code === 404) return 'not_found'
    throw err
  }
}

export function isProgramPkApiError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  if ('statusCode' in err) return true
  const name = String((err as { name?: string }).name ?? '')
  if (name === 'FetchError') return true
  return false
}

export function programPkApiStatus(err: unknown): number | null {
  if (!isProgramPkApiError(err)) return null
  const code = Number((err as { statusCode?: number }).statusCode)
  return Number.isFinite(code) ? code : null
}

export function programPkApiMessage(err: unknown): string {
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

export function resolveProgramIndikatorIdForApi(
  recordId: number | string,
  indikatorProgramId?: number | null,
): number | null {
  if (indikatorProgramId != null && Number.isFinite(indikatorProgramId) && indikatorProgramId > 0) {
    return indikatorProgramId
  }
  if (typeof recordId === 'number' && Number.isFinite(recordId) && recordId > 0) return recordId
  const n = Number(recordId)
  return Number.isFinite(n) && n > 0 ? n : null
}
