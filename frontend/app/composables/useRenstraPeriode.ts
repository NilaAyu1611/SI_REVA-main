import { computed, readonly, ref } from 'vue'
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

function readStoredArchivePeriodeId(): number | null {
  if (!import.meta.client) return null
  try {
    const n = Number(localStorage.getItem(LS_ACTIVE_PERIODE_ID) ?? '')
    return Number.isFinite(n) && n > 0 ? n : null
  } catch {
    return null
  }
}

function persistArchivePeriodeId(id: number | null) {
  if (!import.meta.client) return
  try {
    if (id == null) localStorage.removeItem(LS_ACTIVE_PERIODE_ID)
    else localStorage.setItem(LS_ACTIVE_PERIODE_ID, String(id))
  } catch {
    /* ignore */
  }
}

function operationalPeriodeIdFrom(list: RenstraPeriodeRow[]): number | null {
  const active = list.find((p) => p.isActive)
  if (active) return active.id
  if (list.length) return list[list.length - 1].id
  return FALLBACK_PERIODE.id
}

function syncViewPeriodeAfterLoad(list: RenstraPeriodeRow[]) {
  const operational = operationalPeriodeIdFrom(list)
  const archiveStored = readStoredArchivePeriodeId()
  const archiveValid =
    archiveStored != null &&
    archiveStored !== operational &&
    list.some((p) => p.id === archiveStored)

  const current = activePeriodeId.value
  if (current == null || !list.some((p) => p.id === current)) {
    activePeriodeId.value = archiveValid ? archiveStored! : operational
    return
  }

  const viewing = list.find((p) => p.id === current)
  if (!viewing) {
    activePeriodeId.value = operational
    persistArchivePeriodeId(null)
    return
  }

  // Ikuti periode operasional baru bila admin mengganti Renstra aktif.
  if (viewing.isActive) return
  if (!archiveValid && current !== operational) {
    activePeriodeId.value = operational
    persistArchivePeriodeId(null)
  }
}

export function useRenstraPeriode() {
  const operationalPeriodeId = computed((): number | null => {
    const list = allPeriodes.value
    if (!list.length) return null
    return operationalPeriodeIdFrom(list)
  })

  const operationalPeriode = computed((): RenstraPeriodeRow | null => {
    const id = operationalPeriodeId.value
    if (id == null) return null
    return allPeriodes.value.find((p) => p.id === id) ?? null
  })

  const activePeriode = computed((): RenstraPeriodeRow => {
    const id = activePeriodeId.value
    const hit = allPeriodes.value.find((p) => p.id === id)
    return hit ?? allPeriodes.value[0] ?? FALLBACK_PERIODE
  })

  const isArchiveView = computed(() => {
    const op = operationalPeriodeId.value
    const view = activePeriodeId.value
    if (op == null || view == null) return false
    return view !== op
  })

  const canMutateRenstraData = computed(() => !isArchiveView.value)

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
      syncViewPeriodeAfterLoad(allPeriodes.value)
    }
  }

  function setActivePeriodeId(id: number) {
    if (!allPeriodes.value.some((p) => p.id === id)) return
    activePeriodeId.value = id
    const op = operationalPeriodeId.value
    if (op != null && id === op) persistArchivePeriodeId(null)
    else persistArchivePeriodeId(id)
    if (import.meta.client) {
      window.dispatchEvent(new CustomEvent('sireva:periode-changed', { detail: { id } }))
    }
  }

  function returnToOperationalPeriode() {
    const op = operationalPeriodeId.value
    if (op != null) setActivePeriodeId(op)
  }

  return {
    allPeriodes: readonly(allPeriodes),
    activePeriodeId: readonly(activePeriodeId),
    operationalPeriodeId,
    operationalPeriode,
    activePeriode,
    isArchiveView,
    canMutateRenstraData,
    renstraYears,
    renstraYearsNumeric,
    periodLabel,
    defaultYear,
    loaded: readonly(loaded),
    loadError: readonly(loadError),
    refreshPeriodes,
    setActivePeriodeId,
    returnToOperationalPeriode,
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