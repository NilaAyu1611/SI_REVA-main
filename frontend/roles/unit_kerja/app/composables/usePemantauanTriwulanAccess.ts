import { computed, onMounted, ref, watch } from 'vue'
import type { Ref } from 'vue'
import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import type { PkUsulanStatus } from '@/utils/kinerjaTargetDisplay'
import {
  dashboardFocusTriwulan,
  resolvePemantauanTwUnitAccess,
  type PemantauanTwUnitAccess,
} from '@/utils/unitPemantauanTriwulan'
import { getPemantauanTwAccess, loadPemantauanTwAccess } from '@/utils/pemantauanTwAccessStore'
import { loadPemantauanTwCalendar } from '@/utils/pemantauanTwCalendarStore'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'

export function usePemantauanTriwulanAccess(
  level: KinerjaIntegrationLevel,
  tahun: Ref<string | number>,
) {
  const rev = ref(0)

  useKinerjaIntegrationSync(() => {
    const y = Number(tahun.value)
    if (Number.isFinite(y)) {
      void loadPemantauanTwAccess(level, y).then(() => {
        rev.value++
      })
    } else {
      rev.value++
    }
  })

  const accessState = computed(() => {
    void rev.value
    const y = Number(tahun.value)
    return Number.isFinite(y) ? getPemantauanTwAccess(level, y) : getPemantauanTwAccess(level, 0)
  })

  const activeTw = computed((): LaporanTriwulan | null => {
    const y = Number(tahun.value)
    if (!Number.isFinite(y)) return null
    return dashboardFocusTriwulan(new Date(), y)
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

  watch(tahun, (y) => {
    rev.value++
    const n = Number(y)
    if (!Number.isFinite(n)) return
    void Promise.all([loadPemantauanTwCalendar(n), loadPemantauanTwAccess(level, n)]).then(() => {
      rev.value++
    })
  })

  onMounted(() => {
    const n = Number(tahun.value)
    if (!Number.isFinite(n)) return
    void Promise.all([loadPemantauanTwCalendar(n), loadPemantauanTwAccess(level, n)]).then(() => {
      rev.value++
    })
  })

  return { accessState, activeTw, twAccess, refreshTwAccess: () => rev.value++ }
}