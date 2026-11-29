import { computed, ref, watch, type Ref } from 'vue'
import { parsePemantauanApiList } from '@/utils/pemantauanDisplay'
import { usePlanningBaselineManualOverrides } from '@/composables/usePlanningBaselineManualOverrides'
import {
  capaianMapFromPemantauanRows,
  resolvePlanningBaselineNilai,
  type PlanningBaselineOverrideKey,
  type PlanningBaselineSumber,
} from '@/utils/planningBaselineResolve'

/** Baseline perencanaan SS: override manual → pemantauan T−1 → 0 */
export function usePerencanaanSsPlanningBaseline(
  planningYear: Ref<string>,
  unitKerjaId: Ref<number | null>,
  unitName: Ref<string>,
) {
  const pemantauanRaw = ref<Record<string, unknown>[]>([])
  const { manualByKey, manualByIndikatorForUnit, refreshPlanningBaselineOverrides } =
    usePlanningBaselineManualOverrides(planningYear, 'strategis', unitKerjaId)

  const acuanYear = computed(() => {
    const y = Number(planningYear.value)
    return Number.isFinite(y) ? y - 1 : null
  })

  function rowMatchesUnit(row: Record<string, unknown>): boolean {
    const uid = unitKerjaId.value
    const rowUkId = row.unitKerjaId ?? row.unit_kerja_id
    if (uid != null && rowUkId != null && Number(rowUkId) === uid) return true
    const ids = row.unit_kerja_ids ?? row.unitKerjaIds
    if (uid != null && Array.isArray(ids) && ids.some((id) => Number(id) === uid)) return true
    const uName = unitName.value.trim().toLowerCase()
    if (!uName) return true
    const uk = String(row.unitKerjaNama ?? row.unit_kerja ?? row.unit_kerja_nama ?? '')
      .trim()
      .toLowerCase()
    if (!uk) return true
    return uk === uName || uk.includes(uName) || uName.includes(uk)
  }

  async function refresh() {
    const y = acuanYear.value
    if (y == null) {
      pemantauanRaw.value = []
    } else {
      try {
        const raw = await $fetch<unknown>(`/api/pemantauan-sasaran-strategis?tahun=${y}`)
        pemantauanRaw.value = parsePemantauanApiList(raw).filter(rowMatchesUnit)
      } catch {
        pemantauanRaw.value = []
      }
    }
    await refreshPlanningBaselineOverrides()
  }

  watch([planningYear, unitKerjaId, unitName], () => refresh(), { immediate: true })

  const capaianByIndikatorId = computed(() => capaianMapFromPemantauanRows(pemantauanRaw.value))

  return {
    acuanYear,
    capaianByIndikatorId,
    manualByKey,
    manualByIndikatorForUnit,
    refreshPemantauanBaseline: refresh,
  }
}

export function resolveSsPlanningBaselineNilai(
  indikatorId: number | null | undefined,
  _masterBaseline: unknown,
  capaianByIndikatorId: Map<number, number>,
  opts?: {
    unitKerjaId?: number | null
    manualByKey?: Map<PlanningBaselineOverrideKey, number>
    manualByIndikatorId?: Map<number, number>
    pkBaselineNilai?: number | null
    pkBaselineReferensiUrl?: string | null
  },
): { nilai: number | null; display: string; fromPemantauan: boolean; sumber: PlanningBaselineSumber } {
  const resolved = resolvePlanningBaselineNilai(
    indikatorId,
    opts?.unitKerjaId ?? null,
    opts?.manualByKey,
    capaianByIndikatorId,
    opts?.manualByIndikatorId,
    opts?.pkBaselineNilai,
    opts?.pkBaselineReferensiUrl,
  )
  return {
    nilai: resolved.nilai,
    display: resolved.display,
    fromPemantauan: resolved.fromPemantauan,
    sumber: resolved.sumber,
  }
}