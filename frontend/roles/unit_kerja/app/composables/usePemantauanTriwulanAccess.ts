import { computed, ref, watch } from 'vue'
import type { Ref } from 'vue'
import type { KinerjaIntegrationLevel, LaporanTriwulan, PkUsulanStatus } from '@/utils/kinerjaIntegrationStore'
import {
  activeTriwulanForDate,
  resolvePemantauanTwUnitAccess,
  type PemantauanTwUnitAccess,
} from '@/utils/unitPemantauanTriwulan'
import { getPemantauanTwAccess } from '@/utils/pemantauanTwAccessStore'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'

export function usePemantauanTriwulanAccess(
  level: KinerjaIntegrationLevel,
  tahun: Ref<string | number>,
) {
  const rev = ref(0)

  useKinerjaIntegrationSync(() => {
    rev.value++
  })

  const accessState = computed(() => {
    void rev.value
    const y = Number(tahun.value)
    return Number.isFinite(y) ? getPemantauanTwAccess(level, y) : getPemantauanTwAccess(level, 0)
  })

  const activeTw = computed((): LaporanTriwulan | null => {
    const y = Number(tahun.value)
    if (!Number.isFinite(y)) return null
    return activeTriwulanForDate(new Date(), y)
  })

  function twAccess(tw: LaporanTriwulan, laporanStatus?: PkUsulanStatus | null): PemantauanTwUnitAccess {
    void rev.value
    const y = Number(tahun.value)
    return resolvePemantauanTwUnitAccess({
      tw,
      tahun: y,
      level,
      access: accessState.value,
      laporanStatus,
    })
  }

  watch(tahun, () => {
    rev.value++
  })

  return { accessState, activeTw, twAccess, refreshTwAccess: () => rev.value++ }
}