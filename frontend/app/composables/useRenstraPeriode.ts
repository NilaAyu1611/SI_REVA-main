import { computed, readonly, ref, watch } from 'vue'
import {
  defaultYearForPeriode,
  FALLBACK_PERIODE,
  LS_ACTIVE_PERIODE_ID,
  mapApiPeriodeRow,
  periodeLabel,
  type RenstraPeriodeRow,
  yearStringsInPeriode,
  yearsInPeriode,
} from '@/utils/renstraPeriode'

const allPeriodes = ref<RenstraPeriodeRow[]>([])
const activePeriodeId = ref<number | null>(null)
const loaded = ref(false)
const loadError = ref<string | null>(null)

function readStoredPeriodeId(): number | null {
  if (!import.meta.client) return null
  try {
    const n = Number(localStorage.getItem(LS_ACTIVE_PERIODE_ID) ?? '')
    return Number.isFinite(n) && n > 0 ? n : null
  } catch {
    return null
  }
}

function persistPeriodeId(id: number) {
  if (!import.meta.client) return
  try {
    localStorage.setItem(LS_ACTIVE_PERIODE_ID, String(id))
  } catch {
    /* ignore */
  }
}

function pickDefaultPeriodeId(list: RenstraPeriodeRow[]): number {
  const active = list.find((p) => p.isActive)
  if (active) return active.id
  const stored = readStoredPeriodeId()
  if (stored != null && list.some((p) => p.id === stored)) return stored
  if (list.length) return list[list.length - 1].id
  return FALLBACK_PERIODE.id
}

export function useRenstraPeriode() {
  const activePeriode = computed((): RenstraPeriodeRow => {
    const id = activePeriodeId.value
    const hit = allPeriodes.value.find((p) => p.id === id)
    return hit ?? allPeriodes.value[0] ?? FALLBACK_PERIODE
  })

  const renstraYears = computed(() => yearStringsInPeriode(activePeriode.value))
  const renstraYearsNumeric = computed(() => yearsInPeriode(activePeriode.value))
  const periodLabel = computed(() => periodeLabel(activePeriode.value))
  const defaultYear = computed(() => defaultYearForPeriode(activePeriode.value))

  async function refreshPeriodes() {
    loadError.value = null
    try {
      const raw = await $fetch<unknown>('/api/periode')
      const rows = Array.isArray(raw) ? raw : []
      const mapped = rows
        .map((r) => mapApiPeriodeRow(r as Record<string, unknown>))
        .filter((p): p is RenstraPeriodeRow => p != null)
      allPeriodes.value = mapped.length ? mapped.sort((a, b) => a.tahunMulai - b.tahunMulai) : [FALLBACK_PERIODE]
    } catch {
      allPeriodes.value = [FALLBACK_PERIODE]
      loadError.value = 'Daftar periode belum dapat dimuat — memakai Renstra 2025–2029.'
    } finally {
      loaded.value = true
      if (activePeriodeId.value == null) {
        activePeriodeId.value = pickDefaultPeriodeId(allPeriodes.value)
      }
    }
  }

  function setActivePeriodeId(id: number) {
    if (!allPeriodes.value.some((p) => p.id === id)) return
    activePeriodeId.value = id
    persistPeriodeId(id)
    if (import.meta.client) {
      window.dispatchEvent(new CustomEvent('sireva:periode-changed', { detail: { id } }))
    }
  }

  watch(activePeriodeId, (id) => {
    if (id != null) persistPeriodeId(id)
  })

  return {
    allPeriodes: readonly(allPeriodes),
    activePeriodeId: readonly(activePeriodeId),
    activePeriode,
    renstraYears,
    renstraYearsNumeric,
    periodLabel,
    defaultYear,
    loaded: readonly(loaded),
    loadError: readonly(loadError),
    refreshPeriodes,
    setActivePeriodeId,
  }
}

/** Inisialisasi sekali per sesi (plugin / layout). */
let initPromise: Promise<void> | null = null
export function ensureRenstraPeriodeLoaded(): Promise<void> {
  if (!initPromise) {
    const api = useRenstraPeriode()
    initPromise = api.refreshPeriodes()
  }
  return initPromise
}