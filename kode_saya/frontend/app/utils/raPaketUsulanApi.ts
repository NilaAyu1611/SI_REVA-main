import type { LevelPkUsulanRecord } from '@/utils/kinerjaIntegrationStore'
import {
  getLevelPkUsulan,
  listLevelPkUsulan,
  mergeLevelPkUsulanBatch,
  patchLevelPkStatus,
  saveLevelPkUsulan,
} from '@/utils/kinerjaIntegrationStore'
import { raPaketStoreRecordId } from '@/utils/raPaketRecordId'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'

export const RA_PAKET_USULAN_API = '/api/perencanaan/rencana-aksi/paket-usulan'

export type RaPlanningLevel = 'strategis' | 'program' | 'kegiatan'

export type RaPaketUsulanApiRow = {
  id?: number
  raPaketUsulanId?: number
  planningLevel?: RaPlanningLevel
  indikatorStrategisId?: number | null
  indikatorProgramId?: number | null
  indikatorKinerjaId?: number | null
  anchorIndikatorId?: number | null
  unitKerjaId?: number
  tahun?: number
  aktivitasCount?: number
  status?: PkUsulanStatus
  catatanVerifikator?: string | null
  unitKerja?: string
  indikatorKode?: string
  indikatorNama?: string
}

export function raPaketAnchorIndikatorId(row: RaPaketUsulanApiRow): number {
  const a = Number(
    row.anchorIndikatorId ??
      row.indikatorStrategisId ??
      row.indikatorProgramId ??
      row.indikatorKinerjaId ??
      0,
  )
  return Number.isFinite(a) ? a : 0
}

export function mapRaPaketApiRowToLevelRecord(row: RaPaketUsulanApiRow): LevelPkUsulanRecord {
  const indId = raPaketAnchorIndikatorId(row)
  const level: RaPlanningLevel = row.planningLevel ?? 'kegiatan'
  const uk = Number(row.unitKerjaId ?? 0)
  const recordId = raPaketStoreRecordId(level, indId, uk > 0 ? uk : null)
  const tahun = Number(row.tahun ?? 0)
  const existing = getLevelPkUsulan('rencana-aksi', recordId, tahun)
  const preservedAksi = existing?.rencanaAksi?.length ? existing.rencanaAksi : []
  return {
    level: 'rencana-aksi',
    recordId,
    rowKey: `ra-paket:${recordId}`,
    tahun,
    unitKerja: String(row.unitKerja ?? existing?.unitKerja ?? ''),
    baselineNilai: null,
    targetUsulan: null,
    targetDisetujui: null,
    linkReferensi: '',
    catatanVerifikator: String(row.catatanVerifikator ?? '').trim() || null,
    rencanaAksi: preservedAksi,
    status: (row.status ?? existing?.status ?? 'draft') as PkUsulanStatus,
    updatedAt: new Date().toISOString(),
  }
}

function reconcileRaPaketStoreFromApi(
  tahun: number,
  apiRows: RaPaketUsulanApiRow[],
  options?: { pruneMissingFromApi?: boolean; unitKerjaId?: number | null },
) {
  const byStoreKey = new Map<string, RaPaketUsulanApiRow>()
  for (const row of apiRows) {
    const indId = raPaketAnchorIndikatorId(row)
    if (indId <= 0) continue
    const level: RaPlanningLevel = row.planningLevel ?? 'kegiatan'
    const uk = Number(row.unitKerjaId ?? 0)
    const key = raPaketStoreRecordId(level, indId, uk > 0 ? uk : null)
    byStoreKey.set(key, row)
  }
  for (const local of listLevelPkUsulan()) {
    if (local.level !== 'rencana-aksi' || local.tahun !== tahun) continue
    const storeKey = String(local.recordId)
    const api = byStoreKey.get(storeKey)
    if (api) {
      saveLevelPkUsulan(mapRaPaketApiRowToLevelRecord(api))
    } else if (
      options?.pruneMissingFromApi &&
      (options.unitKerjaId == null || storeKey.endsWith(`@${options.unitKerjaId}`)) &&
      (local.status === 'proposed' || local.status === 'approved' || local.status === 'rejected')
    ) {
      patchLevelPkStatus('rencana-aksi', local.recordId, tahun, {
        status: 'draft',
        rencanaAksi: [],
        catatanVerifikator: null,
      })
    }
  }
}

export async function hydrateRaPaketFromApi(options: {
  tahun: number
  unitKerjaId?: number | null
  status?: string
}): Promise<RaPaketUsulanApiRow[]> {
  const q: Record<string, string | number> = { tahun: options.tahun }
  if (options.unitKerjaId != null) q.unit_kerja_id = options.unitKerjaId
  if (options.status) q.status = options.status
  const rows = await $fetch<RaPaketUsulanApiRow[]>(RA_PAKET_USULAN_API, { query: q })
  const list = rows ?? []
  const mapped = list.map((row) => mapRaPaketApiRowToLevelRecord(row))
  if (mapped.length) mergeLevelPkUsulanBatch(mapped)
  reconcileRaPaketStoreFromApi(options.tahun, list, {
    pruneMissingFromApi: !options.status,
    unitKerjaId: options.unitKerjaId,
  })
  return list
}

export type SubmitRaPaketPayload = {
  planningLevel: RaPlanningLevel
  indikatorStrategisId?: number
  indikatorProgramId?: number
  indikatorKinerjaId?: number
  recordId?: number | string
  unitKerjaId: number
  tahun: number
  ssId?: number
  spId?: number
  skId?: number
}

export async function apiSubmitRaPaket(payload: SubmitRaPaketPayload) {
  const body: Record<string, unknown> = {
    planningLevel: payload.planningLevel,
    unitKerjaId: payload.unitKerjaId,
    tahun: payload.tahun,
  }
  if (payload.ssId) body.ssId = payload.ssId
  if (payload.spId) body.spId = payload.spId
  if (payload.skId) body.skId = payload.skId
  if (payload.planningLevel === 'strategis') {
    body.indikatorStrategisId = Number(payload.indikatorStrategisId ?? payload.recordId)
  } else if (payload.planningLevel === 'program') {
    body.indikatorProgramId = Number(payload.indikatorProgramId ?? payload.recordId)
  } else {
    body.indikatorKinerjaId = Number(payload.indikatorKinerjaId ?? payload.recordId)
  }
  const row = await $fetch<RaPaketUsulanApiRow>(`${RA_PAKET_USULAN_API}/submit`, {
    method: 'POST',
    body,
  })
  saveLevelPkUsulan(mapRaPaketApiRowToLevelRecord(row))
  return row
}

export type DecideRaPaketPayload = {
  planningLevel: RaPlanningLevel
  unitKerjaId: number
  tahun: number
  indikatorStrategisId?: number
  indikatorProgramId?: number
  indikatorKinerjaId?: number
  recordId?: number | string
  catatan?: string
}

export async function apiApproveRaPaket(payload: DecideRaPaketPayload) {
  return $fetch<RaPaketUsulanApiRow>(`${RA_PAKET_USULAN_API}/approve`, {
    method: 'POST',
    body: buildDecideBody(payload),
  })
}

export async function apiRejectRaPaket(payload: DecideRaPaketPayload) {
  return $fetch<RaPaketUsulanApiRow>(`${RA_PAKET_USULAN_API}/reject`, {
    method: 'POST',
    body: buildDecideBody(payload),
  })
}

/** Jika usulan hanya pernah di browser lama, kirim ulang ke DB lalu setuju/tolak. */
export async function apiDecideRaPaketWithBackfill(
  payload: DecideRaPaketPayload & { sasaranRecordId?: number },
  action: 'approve' | 'reject',
): Promise<RaPaketUsulanApiRow> {
  const decide = action === 'approve' ? apiApproveRaPaket : apiRejectRaPaket
  try {
    return await decide(payload)
  } catch (err) {
    const msg = raPaketApiMessage(err).toLowerCase()
    if (!msg.includes('tidak ditemukan')) throw err
    if (!payload.unitKerjaId || payload.unitKerjaId <= 0) {
      throw err
    }
    await apiSubmitRaPaket({
      planningLevel: payload.planningLevel,
      recordId: payload.recordId,
      unitKerjaId: payload.unitKerjaId,
      tahun: payload.tahun,
      ...(payload.planningLevel === 'strategis'
        ? { indikatorStrategisId: Number(payload.recordId), ssId: payload.sasaranRecordId }
        : payload.planningLevel === 'program'
          ? { indikatorProgramId: Number(payload.recordId), spId: payload.sasaranRecordId }
          : { indikatorKinerjaId: Number(payload.recordId), skId: payload.sasaranRecordId }),
    })
    return await decide(payload)
  }
}

function buildDecideBody(payload: DecideRaPaketPayload): Record<string, unknown> {
  const body: Record<string, unknown> = {
    planningLevel: payload.planningLevel,
    unitKerjaId: payload.unitKerjaId,
    tahun: payload.tahun,
  }
  if (payload.planningLevel === 'strategis') {
    body.indikatorStrategisId = Number(payload.indikatorStrategisId ?? payload.recordId)
  } else if (payload.planningLevel === 'program') {
    body.indikatorProgramId = Number(payload.indikatorProgramId ?? payload.recordId)
  } else {
    body.indikatorKinerjaId = Number(payload.indikatorKinerjaId ?? payload.recordId)
  }
  if (payload.catatan) body.catatan = payload.catatan
  return body
}

export function raPaketApiMessage(err: unknown): string {
  const e = err as { data?: { message?: string }; message?: string; statusMessage?: string }
  return (
    e?.data?.message ??
    e?.statusMessage ??
    e?.message ??
    'Permintaan ke server gagal. Pastikan backend berjalan.'
  )
}