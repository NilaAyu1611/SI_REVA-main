import { computed, ref, watch, type Ref } from 'vue'
import { parsePemantauanApiList } from '@/utils/pemantauanDisplay'

/** Baseline perencanaan SS = capaian laporan pemantauan strategis tahun sebelumnya. */
export function usePerencanaanSsPlanningBaseline(
  planningYear: Ref<string>,
  unitKerjaId: Ref<number | null>,
  unitName: Ref<string>,
) {
  const pemantauanRaw = ref<Record<string, unknown>[]>([])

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
      return
    }
    try {
      const raw = await $fetch<unknown>(`/api/pemantauan-sasaran-strategis?tahun=${y}`)
      pemantauanRaw.value = parsePemantauanApiList(raw).filter(rowMatchesUnit)
    } catch {
      pemantauanRaw.value = []
    }
  }

  watch([planningYear, unitKerjaId, unitName], () => refresh(), { immediate: true })

  const capaianByIndikatorId = computed(() => {
    const map = new Map<number, number>()
    for (const row of pemantauanRaw.value) {
      const indId = Number(row.indikator_id ?? row.indikatorId ?? 0)
      if (!Number.isFinite(indId) || indId <= 0) continue
      const rawVal = row.realisasi ?? row.realisasi_kik ?? row.realisasiKik
      if (rawVal == null || rawVal === '') continue
      const n = Number(typeof rawVal === 'string' ? rawVal.trim().replace(',', '.') : rawVal)
      if (!Number.isFinite(n)) continue
      map.set(indId, n)
    }
    return map
  })

  return {
    acuanYear,
    capaianByIndikatorId,
    refreshPemantauanBaseline: refresh,
  }
}

export function resolveSsPlanningBaselineNilai(
  indikatorId: number | null | undefined,
  masterBaseline: unknown,
  capaianByIndikatorId: Map<number, number>,
): { nilai: number; display: string; fromPemantauan: boolean } {
  if (indikatorId != null && Number.isFinite(indikatorId) && indikatorId > 0) {
    const fromPm = capaianByIndikatorId.get(indikatorId)
    if (fromPm != null && Number.isFinite(fromPm)) {
      return { nilai: fromPm, display: String(fromPm), fromPemantauan: true }
    }
  }
  const masterStr =
    masterBaseline == null || masterBaseline === '' || masterBaseline === '[baseline]'
      ? ''
      : String(masterBaseline).trim()
  if (masterStr) {
    const n = Number(masterStr.replace(',', '.'))
    if (Number.isFinite(n)) {
      return { nilai: n, display: masterStr, fromPemantauan: false }
    }
  }
  return { nilai: 0, display: '0', fromPemantauan: false }
}
