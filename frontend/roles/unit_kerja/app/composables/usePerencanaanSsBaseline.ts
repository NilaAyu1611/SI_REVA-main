import { computed, ref, watch, type Ref } from 'vue'
import type { BaselineAcuan } from '@/utils/kinerjaTargetDisplay'
import { indexBaselineByIndikatorStrategis } from '@/utils/kinerjaTargetDisplay'

/** Aktifkan saat endpoint baseline SS tersedia (capaian acuan, bukan target). */
export const PERENCANAAN_SS_BASELINE_API = null as string | null
// contoh: '/api/perencanaan/sasaran-strategis/baseline'

/**
 * Baseline capaian acuan per indikator_strategis.id — harus sudah ada sebelum usulan PK.
 * Capaian tahun berjalan: modul Pemantauan (terpisah).
 */
export function usePerencanaanSsBaseline(selectedYear: Ref<string>) {
  const baselineRaw = ref<BaselineAcuan[]>([])

  async function refreshBaseline() {
    const base = PERENCANAAN_SS_BASELINE_API
    if (!base) {
      baselineRaw.value = []
      return
    }
    const y = Number(selectedYear.value)
    if (!Number.isFinite(y)) return
    try {
      const rows = await $fetch<BaselineAcuan[]>(`${base}?tahun=${y}`)
      baselineRaw.value = Array.isArray(rows) ? rows : []
    } catch {
      baselineRaw.value = []
    }
  }

  watch(selectedYear, () => refreshBaseline(), { immediate: true })

  const baselineByIndikatorId = computed(() =>
    indexBaselineByIndikatorStrategis(baselineRaw.value),
  )

  /** Tahun acuan baseline (tampilan header): tahun sebelum perencanaan. */
  const baselineAcuanYearLabel = computed(() => {
    const y = Number(selectedYear.value)
    if (!Number.isFinite(y)) return 'Acuan'
    return `Acuan · < ${y}`
  })

  return {
    baselineByIndikatorId,
    refreshBaseline,
    baselineAcuanYearLabel,
  }
}
