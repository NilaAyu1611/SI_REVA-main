import type { PlanningBaselineLevel } from '@/utils/planningBaselineResolve'

export type PlanningBaselineOverrideRow = {
  id?: number
  tahunPerencanaan?: number
  level?: PlanningBaselineLevel
  indikatorId?: number
  unitKerjaId?: number
  nilai?: number | string
  sumber?: string
  catatan?: string
  unitKerjaNama?: string
  indikatorNama?: string
  createdAt?: string
  updatedAt?: string
}

export async function apiListPlanningBaselineOverrides(params: {
  tahunPerencanaan: number
  level?: PlanningBaselineLevel
  unitKerjaId?: number | null
}): Promise<PlanningBaselineOverrideRow[]> {
  const q: Record<string, string | number> = { tahunPerencanaan: params.tahunPerencanaan }
  if (params.level) q.level = params.level
  if (params.unitKerjaId != null && params.unitKerjaId > 0) q.unitKerjaId = params.unitKerjaId
  const raw = await $fetch<unknown>('/api/planning-baseline/overrides', { query: q })
  return Array.isArray(raw) ? (raw as PlanningBaselineOverrideRow[]) : []
}

export async function apiUpsertPlanningBaselineOverride(body: {
  tahunPerencanaan: number
  level: PlanningBaselineLevel
  indikatorId: number
  unitKerjaId: number
  nilai: number
  catatan?: string
  confirmLockBypass?: boolean
}): Promise<void> {
  const confirm = body.confirmLockBypass ? { confirm_lock_bypass: 'true' } : undefined
  await $fetch('/api/planning-baseline', {
    method: 'PUT',
    body: {
      tahunPerencanaan: body.tahunPerencanaan,
      level: body.level,
      indikatorId: body.indikatorId,
      unitKerjaId: body.unitKerjaId,
      nilai: body.nilai,
      catatan: body.catatan ?? '',
    },
    query: confirm,
  })
}

export async function apiDeletePlanningBaselineOverride(body: {
  tahunPerencanaan: number
  level: PlanningBaselineLevel
  indikatorId: number
  unitKerjaId: number
  catatan?: string
  confirmLockBypass?: boolean
}): Promise<void> {
  const confirm = body.confirmLockBypass ? { confirm_lock_bypass: 'true' } : undefined
  await $fetch('/api/planning-baseline', {
    method: 'DELETE',
    body: {
      tahunPerencanaan: body.tahunPerencanaan,
      level: body.level,
      indikatorId: body.indikatorId,
      unitKerjaId: body.unitKerjaId,
      catatan: body.catatan ?? '',
    },
    query: confirm,
  })
}

export async function apiGetPlanningBaselineLock(
  tahunPerencanaan: number,
  level: PlanningBaselineLevel,
): Promise<{ locked?: boolean }> {
  return $fetch('/api/planning-baseline/lock', {
    query: { tahun_perencanaan: tahunPerencanaan, level },
  })
}

export async function apiSetPlanningBaselineLock(
  tahunPerencanaan: number,
  level: PlanningBaselineLevel,
  locked: boolean,
): Promise<void> {
  await $fetch('/api/planning-baseline/lock', {
    method: 'PUT',
    body: { tahunPerencanaan, level, locked },
  })
}

export type PlanningBaselineResolveResult = {
  nilai?: number | string
  sumber?: string
  fromPemantauan?: boolean
  tahunAcuan?: number
}

export type PlanningBaselineRiwayatRow = {
  id?: number
  eventType?: string
  event_type?: string
  tahunPerencanaan?: number
  level?: string
  indikatorId?: number
  unitKerjaId?: number
  nilaiLama?: number | string
  nilaiBaru?: number | string
  catatan?: string
  createdAt?: string
}

export async function apiListPlanningBaselineRiwayat(params: {
  tahunPerencanaan: number
  level?: PlanningBaselineLevel
  unitKerjaId?: number | null
}): Promise<PlanningBaselineRiwayatRow[]> {
  const q: Record<string, string | number> = { tahunPerencanaan: params.tahunPerencanaan }
  if (params.level) q.level = params.level
  if (params.unitKerjaId != null && params.unitKerjaId > 0) q.unitKerjaId = params.unitKerjaId
  const raw = await $fetch<unknown>('/api/planning-baseline/riwayat', { query: q })
  return Array.isArray(raw) ? (raw as PlanningBaselineRiwayatRow[]) : []
}

export async function apiResolvePlanningBaseline(params: {
  tahunPerencanaan: number
  level: PlanningBaselineLevel
  indikatorId: number
  unitKerjaId: number
}): Promise<PlanningBaselineResolveResult> {
  return $fetch('/api/planning-baseline/resolve', {
    query: {
      tahun_perencanaan: params.tahunPerencanaan,
      level: params.level,
      indikator_id: params.indikatorId,
      unit_kerja_id: params.unitKerjaId,
    },
  })
}