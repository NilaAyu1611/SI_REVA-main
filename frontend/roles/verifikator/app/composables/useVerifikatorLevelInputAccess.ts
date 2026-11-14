import { computed, ref, watch } from 'vue'
import type { Ref } from 'vue'
import {
  getVerifikatorInputAccess,
  saveVerifikatorInputAccess,
} from '@/utils/kinerjaIntegrationStore'
import {
  confirmVerifikatorInputToggle,
  indicatorInputAccessKey,
  unitInputAccessKey,
} from '@/utils/verifikatorInputAccessKeys'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'

export const VERIFIKATOR_LEVEL_INPUT_ACCESS_API =
  '/api/perencanaan/kegiatan/pk-usulan/input-access' as string | null

/**
 * Hierarki kunci input: global (eselon I) → unit → indikator.
 * `rowOpen` menyimpan override `false`/`true` untuk kunci unit-id / unit: / ik: / row:.
 */
export function useVerifikatorLevelInputAccess(scopeKey: Ref<string>) {
  const globalInputOpen = ref(true)
  const rowInputOpen = ref<Record<string, boolean>>({})

  async function loadFromStore() {
    const key = scopeKey.value
    if (VERIFIKATOR_LEVEL_INPUT_ACCESS_API && key.startsWith('kegiatan-')) {
      try {
        const remote = await $fetch<{
          globalOpen?: boolean
          rowOpen?: Record<string, boolean> | string
        }>(VERIFIKATOR_LEVEL_INPUT_ACCESS_API, { query: { scope: key } })
        globalInputOpen.value = remote.globalOpen !== false
        const ro = remote.rowOpen
        if (typeof ro === 'string') {
          try {
            rowInputOpen.value = JSON.parse(ro) as Record<string, boolean>
          } catch {
            rowInputOpen.value = {}
          }
        } else if (ro && typeof ro === 'object') {
          rowInputOpen.value = { ...ro }
        } else {
          rowInputOpen.value = {}
        }
        saveVerifikatorInputAccess(key, {
          globalOpen: globalInputOpen.value,
          rowOpen: rowInputOpen.value,
        })
        return
      } catch {
        /* fallback cache lokal */
      }
    }
    const st = getVerifikatorInputAccess(key)
    globalInputOpen.value = st.globalOpen
    rowInputOpen.value = { ...st.rowOpen }
  }

  function persistStore() {
    saveVerifikatorInputAccess(scopeKey.value, {
      globalOpen: globalInputOpen.value,
      rowOpen: { ...rowInputOpen.value },
    })
  }

  async function pushRemoteIfKegiatan() {
    if (!VERIFIKATOR_LEVEL_INPUT_ACCESS_API) return
    const key = scopeKey.value
    if (!key.startsWith('kegiatan-')) return
    try {
      await $fetch(VERIFIKATOR_LEVEL_INPUT_ACCESS_API, {
        method: 'PUT',
        body: {
          scopeKey: key,
          globalOpen: globalInputOpen.value,
          rowOpen: rowInputOpen.value,
        },
      })
    } catch {
      /* cache lokal sudah tersimpan */
    }
  }

  watch(scopeKey, () => {
    void loadFromStore()
  }, { immediate: true })

  useKinerjaIntegrationSync(() => {
    void loadFromStore()
  })

  /** Kunci global (semua unit & indikator pada scope/tahun/level). */
  const allRowsOpen = computed(() => globalInputOpen.value)

  function normalizeUnitKey(unitKey: string): string {
    return unitKey.startsWith('unit-id:') || unitKey.startsWith('unit:')
      ? unitKey
      : unitInputAccessKey(null, unitKey)
  }

  function isUnitInputOpen(unitKey: string): boolean {
    if (!globalInputOpen.value) return false
    const k = normalizeUnitKey(unitKey)
    if (k in rowInputOpen.value) return rowInputOpen.value[k]
    return true
  }

  function isIndikatorInputOpen(
    unitKerjaId: number | null | undefined,
    unitLabel: string,
    recordId: number | string,
    rowKey: string,
  ): boolean {
    if (!globalInputOpen.value) return false
    const uk = unitInputAccessKey(unitKerjaId, unitLabel)
    if (uk in rowInputOpen.value && rowInputOpen.value[uk] === false) return false
    const ik = indicatorInputAccessKey(recordId, rowKey)
    if (ik in rowInputOpen.value) return rowInputOpen.value[ik]
    const legacy = rowKey in rowInputOpen.value ? rowInputOpen.value[rowKey] : undefined
    if (legacy !== undefined) return legacy
    return true
  }

  /** Alias: unitKey opsional untuk kompatibilitas. */
  function isRowInputOpen(
    rowKey: string,
    unitKerjaId?: number | null,
    unitLabel?: string,
    recordId?: number | string,
  ): boolean {
    if (unitLabel !== undefined || unitKerjaId !== undefined || recordId !== undefined) {
      return isIndikatorInputOpen(
        unitKerjaId ?? null,
        unitLabel ?? '',
        recordId ?? '',
        rowKey,
      )
    }
    if (!globalInputOpen.value) return false
    const ik = indicatorInputAccessKey('', rowKey)
    if (ik in rowInputOpen.value) return rowInputOpen.value[ik]
    if (rowKey in rowInputOpen.value) return rowInputOpen.value[rowKey]
    return true
  }

  async function setUnitInputOpen(
    unitKey: string,
    open: boolean,
    options?: { confirm?: boolean; unitLabel?: string },
  ): Promise<boolean> {
    if (options?.confirm !== false) {
      const label =
        options?.unitLabel ?? (unitKey.startsWith('unit:') ? unitKey.slice(5) : undefined)
      if (!(await confirmVerifikatorInputToggle(open, 'unit', label))) return false
    }
    const k = normalizeUnitKey(unitKey)
    rowInputOpen.value = { ...rowInputOpen.value, [k]: open }
    persistStore()
    void pushRemoteIfKegiatan()
    return true
  }

  async function setIndikatorInputOpen(
    recordId: number | string,
    rowKey: string,
    open: boolean,
    options?: { confirm?: boolean; indikatorLabel?: string },
  ): Promise<boolean> {
    if (options?.confirm !== false) {
      if (!(await confirmVerifikatorInputToggle(open, 'indikator', options?.indikatorLabel))) return false
    }
    const ik = indicatorInputAccessKey(recordId, rowKey)
    rowInputOpen.value = { ...rowInputOpen.value, [ik]: open }
    persistStore()
    void pushRemoteIfKegiatan()
    return true
  }

  function setRowInputOpen(rowKey: string, open: boolean, recordId?: number | string) {
    void setIndikatorInputOpen(recordId ?? '', rowKey, open, { confirm: false })
    return true
  }

  function closeAllUnitInput() {
    globalInputOpen.value = false
    persistStore()
    void pushRemoteIfKegiatan()
  }

  function openAllUnitInput() {
    globalInputOpen.value = true
    rowInputOpen.value = {}
    persistStore()
    void pushRemoteIfKegiatan()
  }

  async function persistGlobalAccess(open: boolean, options?: { confirm?: boolean }) {
    if (options?.confirm !== false && !(await confirmVerifikatorInputToggle(open, 'global'))) return false
    globalInputOpen.value = open
    persistStore()
    await pushRemoteIfKegiatan()
    return true
  }

  async function persistIndikatorAccess(
    recordId: number | string,
    rowKey: string,
    open: boolean,
    options?: { confirm?: boolean; indikatorLabel?: string },
  ) {
    if (!(await setIndikatorInputOpen(recordId, rowKey, open, options))) return
  }

  /** @deprecated gunakan persistIndikatorAccess */
  async function persistRowAccess(rowKey: string, open: boolean, recordId?: number | string) {
    await persistIndikatorAccess(recordId ?? '', rowKey, open, { confirm: true })
  }

  return {
    allRowsOpen,
    isUnitInputOpen,
    isIndikatorInputOpen,
    isRowInputOpen,
    setUnitInputOpen,
    setIndikatorInputOpen,
    setRowInputOpen,
    closeAllUnitInput,
    openAllUnitInput,
    persistGlobalAccess,
    persistIndikatorAccess,
    persistRowAccess,
    reloadInputAccess: loadFromStore,
  }
}
