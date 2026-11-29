import { computed, ref, type Ref } from 'vue'
import type { PlanningBaselineLevel, PlanningBaselineOverrideKey } from '@/utils/planningBaselineResolve'

/**
 * Injek manual via Manajemen Baseline sudah dihapus — baseline hanya lewat usulan PK di perencanaan.
 * Composable tetap ada agar impor lama tidak pecah; selalu map kosong.
 */
export function usePlanningBaselineManualOverrides(
  _planningYear: Ref<string>,
  _level: PlanningBaselineLevel,
  _unitKerjaId?: Ref<number | null>,
) {
  const manualByKey = computed(() => new Map<PlanningBaselineOverrideKey, number>())
  const loading = ref(false)

  async function refreshPlanningBaselineOverrides() {
    loading.value = false
  }

  const manualByIndikatorForUnit = computed(() => new Map<number, number>())
  return { manualByKey, manualByIndikatorForUnit, refreshPlanningBaselineOverrides, loading }
}

export function usePlanningBaselineManualOverridesAllUnits(
  _planningYear: Ref<string>,
  _level: PlanningBaselineLevel,
) {
  const manualByKey = computed(() => new Map<PlanningBaselineOverrideKey, number>())
  const loading = ref(false)

  async function refreshPlanningBaselineOverrides() {
    loading.value = false
  }

  return { manualByKey, refreshPlanningBaselineOverrides, loading }
}