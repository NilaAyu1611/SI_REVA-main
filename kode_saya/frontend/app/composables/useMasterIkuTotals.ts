import { computed } from 'vue'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'
import {
  computeMasterIkuTotalsFromApi,
  type MasterIkuTotals,
} from '@/utils/masterIkuTotals'
import { normalizeFlatSasaranList } from '@/utils/sasaranStrategisApi'
import { parseSasaranProgramApiList } from '@/utils/masterSasaranProgramRows'
import { parseSasaranKegiatanApiList } from '@/utils/masterSasaranKegiatanRows'
import { enrichSasaranKegiatanRow } from '@/utils/apiSasaranRowEnrich'
import { normalizeUnitList } from '@/utils/sasaranUnitFilter'

const emptyTotals = (): MasterIkuTotals => ({
  strategis: 0,
  program: 0,
  kegiatan: 0,
  total: 0,
  sumber: 'master_ui_parity',
})

/** Total IKU persis seperti kartu di tiga halaman master (SS, SP, SK). */
export function useMasterIkuTotals() {
  const { filterMasterSasaranRows } = useRenstraPeriodScope()

  const { data: ssData, pending: ssPending, refresh: refreshSs } = useFetch('/api/sasaran-strategis', {
    lazy: true,
    server: false,
    default: () => [],
    getCachedData: () => undefined,
  })

  const { data: spData, pending: spPending, refresh: refreshSp } = useFetch('/api/sasaran-program', {
    lazy: true,
    server: false,
    default: () => [],
    getCachedData: () => undefined,
  })

  const { data: skData, pending: skPending, refresh: refreshSk } = useFetch('/api/sasaran-kegiatan', {
    lazy: true,
    server: false,
    default: () => [],
    getCachedData: () => undefined,
  })

  const { data: unitData, pending: unitPending, refresh: refreshUnits } = useFetch('/api/unit-kerja', {
    lazy: true,
    server: false,
    default: () => [],
    getCachedData: () => undefined,
  })

  const totals = computed((): MasterIkuTotals => {
    const units = normalizeUnitList(unitData.value)
    if (!units.length && unitPending.value) return emptyTotals()

  // Selaras kartu master: SP/SK tidak memfilter periode Renstra (hanya scope Eselon di util).
    const ssFiltered = filterMasterSasaranRows(
      normalizeFlatSasaranList(ssData.value) as Record<string, unknown>[],
    )
    const spRaw = parseSasaranProgramApiList(spData.value)
    const skEnriched = parseSasaranKegiatanApiList(skData.value).map((item) =>
      enrichSasaranKegiatanRow(item as Record<string, unknown>, units),
    )

    return computeMasterIkuTotalsFromApi(ssFiltered, spRaw, skEnriched, units)
  })

  const pending = computed(
    () => ssPending.value || spPending.value || skPending.value || unitPending.value,
  )

  async function refresh() {
    await Promise.all([refreshSs(), refreshSp(), refreshSk(), refreshUnits()])
  }

  return { totals, pending, refresh }
}