import { computed, onMounted, onUnmounted, type Ref } from 'vue'
import { useRenstraPeriode } from '@/composables/useRenstraPeriode'
import { FALLBACK_PERIODE, type RenstraPeriodeRow } from '@/utils/renstraPeriode'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'

/** Data & filter UI mengikuti periode Renstra yang dipilih di header. */
export function useRenstraPeriodScope() {
  const periodeApi = useRenstraPeriode()

  const yearOptions = computed(() => [...periodeApi.renstraYears.value])
  const yearOptionsNumeric = computed(() => [...periodeApi.renstraYearsNumeric.value])

  const yearSet = computed(() => new Set(periodeApi.renstraYearsNumeric.value))

  const legacyPeriodeId = computed(() => {
    const list = periodeApi.allPeriodes.value
    if (!list.length) return FALLBACK_PERIODE.id
    return list.reduce((a, b) => (a.tahunMulai <= b.tahunMulai ? a : b)).id
  })

  function resolveRowPeriodeId(periodeId: number | null | undefined): number {
    if (periodeId != null && Number.isFinite(periodeId) && periodeId > 0) return periodeId
    return legacyPeriodeId.value
  }

  function belongsToActivePeriode(periodeId: number | null | undefined): boolean {
    const active = periodeApi.activePeriodeId.value
    if (active == null) return true
    return resolveRowPeriodeId(periodeId) === active
  }

  function isYearInActivePeriode(year: number | string | null | undefined): boolean {
    const y = Number(year)
    if (!Number.isFinite(y)) return false
    return yearSet.value.has(y)
  }

  function filterMasterSasaranRows<T extends Record<string, unknown>>(rows: T[]): T[] {
    if (!yearSet.value.size) return rows
    return rows.filter((item) => {
      if (isYearInActivePeriode(item.tahun as string | number)) return true
      const targets = item.targets as { tahun?: number }[] | undefined
      return Array.isArray(targets) && targets.some((t) => isYearInActivePeriode(t.tahun))
    })
  }

  function syncSelectedYear(selectedYear: Ref<string>) {
    selectedYear.value = getRenstraDefaultYear()
  }

  function onPeriodeChanged(handler: () => void) {
    if (import.meta.server) return
    const listener = () => handler()
    onMounted(() => window.addEventListener('sireva:periode-changed', listener))
    onUnmounted(() => window.removeEventListener('sireva:periode-changed', listener))
  }

  return {
    ...periodeApi,
    yearOptions,
    yearOptionsNumeric,
    yearSet,
    legacyPeriodeId,
    belongsToActivePeriode,
    isYearInActivePeriode,
    filterMasterSasaranRows,
    syncSelectedYear,
    onPeriodeChanged,
    activePeriodeLabel: periodeApi.periodLabel,
  }
}

export type { RenstraPeriodeRow }