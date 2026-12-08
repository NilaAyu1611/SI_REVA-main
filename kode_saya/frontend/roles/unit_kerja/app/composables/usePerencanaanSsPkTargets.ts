import { computed, ref, watch, type Ref } from 'vue'
import type { PkTargetUsulan, PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import { indexPkUsulanByIndikatorStrategis } from '@/utils/kinerjaTargetDisplay'
import { mergeLevelPkUsulanBatch } from '@/utils/kinerjaIntegrationStore'
import {
  apiApproveStrategisPk,
  apiRejectStrategisPk,
  mapApiRowToLevelRecord,
  strategisPkApiMessage,
  STRATEGIS_PK_USULAN_API,
} from '@/utils/strategisPkUsulanApi'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'

export const PERENCANAAN_SS_PK_USULAN_API = STRATEGIS_PK_USULAN_API

export const PERENCANAAN_SS_PK_SUBMIT_API = `${STRATEGIS_PK_USULAN_API}/submit`

export const PERENCANAAN_SS_PK_APPROVE_API = `${STRATEGIS_PK_USULAN_API}/approve`

export type SubmitPkUsulanBody = {
  indikatorStrategisId: number
  sasaranStrategisId: number
  tahun: number
  targetUsulan: number
  status: Extract<PkUsulanStatus, 'draft' | 'proposed'>
  unitKerja?: string
  unitKerjaId?: number
}

export function usePerencanaanSsPkTargets(selectedYear: Ref<string>) {
  const pkRaw = ref<PkTargetUsulan[]>([])
  const pkLoading = ref(false)

  async function refreshPk() {
    const y = Number(selectedYear.value)
    if (!Number.isFinite(y)) return
    pkLoading.value = true
    try {
      const rows = await $fetch<Record<string, unknown>[]>(`${STRATEGIS_PK_USULAN_API}?tahun=${y}`)
      const list = Array.isArray(rows) ? rows : []
      pkRaw.value = list.map((row) => ({
        indikatorStrategisId: Number(row.indikatorStrategisId ?? row.indikatorProgramId ?? row.indikatorId ?? 0),
        tahun: Number(row.tahun ?? y),
        targetUsulan: row.targetUsulan != null ? Number(row.targetUsulan) : null,
        targetDisetujui: row.targetDisetujui != null ? Number(row.targetDisetujui) : null,
        status: (row.status ?? 'draft') as PkUsulanStatus,
        unitKerja: String(row.unitKerja ?? ''),
        unitKerjaId:
          row.unitKerjaId != null && Number.isFinite(Number(row.unitKerjaId))
            ? Number(row.unitKerjaId)
            : undefined,
      }))
      mergeLevelPkUsulanBatch(
        list.map((row) => mapApiRowToLevelRecord(row as Parameters<typeof mapApiRowToLevelRecord>[0])),
      )
    } catch {
      pkRaw.value = []
    } finally {
      pkLoading.value = false
    }
  }

  watch(selectedYear, () => refreshPk(), { immediate: true })
  useKinerjaIntegrationSync(() => refreshPk())

  const pkByIndikatorId = computed(() => indexPkUsulanByIndikatorStrategis(pkRaw.value))

  async function submitPkUsulan(body: SubmitPkUsulanBody) {
    await $fetch(`${STRATEGIS_PK_USULAN_API}/submit`, {
      method: 'POST',
      body: {
        indikatorStrategisId: body.indikatorStrategisId,
        ssId: body.sasaranStrategisId,
        unitKerjaId: body.unitKerjaId,
        tahun: body.tahun,
        targetUsulan: body.targetUsulan,
      },
    })
    await refreshPk()
  }

  function requireUnitKerjaId(unitKerjaId: number | undefined | null): number {
    const id = Number(unitKerjaId)
    if (!Number.isFinite(id) || id <= 0) {
      throw new Error('unitKerjaId wajib untuk setujui/tolak usulan PK.')
    }
    return id
  }

  async function approvePkUsulan(
    indikatorStrategisId: number,
    tahun: number,
    unitKerjaId?: number | null,
    targetDisetujui?: number | null,
  ) {
    try {
      await apiApproveStrategisPk({
        indikatorStrategisId,
        unitKerjaId: requireUnitKerjaId(unitKerjaId),
        tahun,
        targetDisetujui,
      })
    } catch (e) {
      throw new Error(strategisPkApiMessage(e))
    }
    await refreshPk()
  }

  async function rejectPkUsulan(
    indikatorStrategisId: number,
    tahun: number,
    catatan: string,
    unitKerjaId?: number | null,
  ) {
    const note = catatan?.trim()
    if (!note) throw new Error('Catatan wajib saat menolak usulan.')
    try {
      await apiRejectStrategisPk({
        indikatorStrategisId,
        unitKerjaId: requireUnitKerjaId(unitKerjaId),
        tahun,
        catatan: note,
      })
    } catch (e) {
      throw new Error(strategisPkApiMessage(e))
    }
    await refreshPk()
  }

  return {
    pkByIndikatorId,
    refreshPk,
    pkLoading,
    submitPkUsulan,
    approvePkUsulan,
    rejectPkUsulan,
  }
}
