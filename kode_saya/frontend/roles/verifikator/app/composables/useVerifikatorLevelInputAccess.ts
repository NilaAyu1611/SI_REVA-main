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

export const VERIFIKATOR_LEVEL_INPUT_ACCESS_API = '/api/planning-input-access' as string | null

export const PLANNING_INPUT_ACCESS_API = '/api/planning-input-access'

function usesRemoteInputAccess(scope: string): boolean {
  return /^(kegiatan|program|strategis|laporan|rencana-aksi)-/.test(scope)
}

export function useVerifikatorLevelInputAccess(scopeKey: Ref<string>) {
  const globalInputOpen = ref(true)
  const rowInputOpen = ref<Record<string, boolean>>({})

  async function loadFromStore() {
    const key = scopeKey.value
    if (usesRemoteInputAccess(key)) {
      try {
        const remote = await $fetch<{
          globalOpen?: boolean
          rowOpen?: Record<string, boolean> | string
        }>(PLANNING_INPUT_ACCESS_API, { query: { scope: key } })
        globalInputOpen.value = remote.globalOpen !== false
        const ro = remote.rowOpen
        if (typeof ro === 'string') {
          const parsed: unknown = JSON.parse(ro)
          if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
            throw new Error('Data akses input dari server tidak valid.')
          }
          const entries = Object.entries(parsed)
          if (entries.some(([, value]) => typeof value !== 'boolean')) {
            throw new Error('Data akses input dari server tidak valid.')
          }
          rowInputOpen.value = Object.fromEntries(entries.map(([name, value]) => [name, value === true]))
        } else if (ro && typeof ro === 'object') {
          rowInputOpen.value = { ...ro }
        } else {
          rowInputOpen.value = {}
        }
        const cached = getVerifikatorInputAccess(key)
        if (cached.globalOpen !== globalInputOpen.value || JSON.stringify(cached.rowOpen) !== JSON.stringify(rowInputOpen.value)) {
          saveVerifikatorInputAccess(key, {
            globalOpen: globalInputOpen.value,
            rowOpen: rowInputOpen.value,
          })
        }
        return
      } catch (error) {
        console.error('[planning-input-access] Gagal memuat akses dari server; menggunakan cache lokal.', error)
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
    const key = scopeKey.value
    if (!usesRemoteInputAccess(key)) return
    try {
      await $fetch(PLANNING_INPUT_ACCESS_API, {
        method: 'PUT',
        body: {
          scopeKey: key,
          globalOpen: globalInputOpen.value,
          rowOpen: rowInputOpen.value,
        },
      })
    } catch (error) {
      if (key.startsWith('rencana-aksi-')) throw error
      console.error('[planning-input-access] Gagal menyimpan akses ke server.', error)
    }
  }

  watch(scopeKey, () => {
    void loadFromStore()
  }, { immediate: true })

  useKinerjaIntegrationSync(() => {
    void loadFromStore()
  })

  const allRowsOpen = computed(() => globalInputOpen.value)

  function normalizeUnitKey(unitKey: string): string {
    return unitKey.startsWith('unit-id:') || unitKey.startsWith('unit:')
      ? unitKey
      : unitInputAccessKey(null, unitKey)
  }

  function isUnitInputOpen(unitKey: string): boolean {
    if (!globalInputOpen.value) return false
    const k = normalizeUnitKey(unitKey)
    if (k in rowInputOpen.value) return rowInputOpen.value[k] === true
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
    if (ik in rowInputOpen.value) return rowInputOpen.value[ik] === true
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
    if (ik in rowInputOpen.value) return rowInputOpen.value[ik] === true
    if (rowKey in rowInputOpen.value) return rowInputOpen.value[rowKey] === true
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
    const previous = rowInputOpen.value
    rowInputOpen.value = { ...rowInputOpen.value, [k]: open }
    if (scopeKey.value.startsWith('rencana-aksi-')) {
      try {
        await pushRemoteIfKegiatan()
      } catch (error) {
        rowInputOpen.value = previous
        throw error
      }
      persistStore()
      return true
    }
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
    const previous = rowInputOpen.value
    rowInputOpen.value = { ...rowInputOpen.value, [ik]: open }
    if (scopeKey.value.startsWith('rencana-aksi-')) {
      try {
        await pushRemoteIfKegiatan()
      } catch (error) {
        rowInputOpen.value = previous
        throw error
      }
      persistStore()
      return true
    }
    persistStore()
    void pushRemoteIfKegiatan()
    return true
  }

  function setRowInputOpen(rowKey: string, open: boolean, recordId?: number | string) {
    void setIndikatorInputOpen(recordId ?? '', rowKey, open, { confirm: false })
    return true
  }

  async function closeAllUnitInput() {
    globalInputOpen.value = false
    if (scopeKey.value.startsWith('rencana-aksi-')) {
      await pushRemoteIfKegiatan()
      persistStore()
      return
    }
    persistStore()
    void pushRemoteIfKegiatan()
  }

  async function openAllUnitInput() {
    globalInputOpen.value = true
    rowInputOpen.value = {}
    if (scopeKey.value.startsWith('rencana-aksi-')) {
      await pushRemoteIfKegiatan()
      persistStore()
      return
    }
    persistStore()
    void pushRemoteIfKegiatan()
  }

  async function persistGlobalAccess(open: boolean, options?: { confirm?: boolean }) {
    if (options?.confirm !== false && !(await confirmVerifikatorInputToggle(open, 'global'))) return false
    const previous = globalInputOpen.value
    globalInputOpen.value = open
    if (scopeKey.value.startsWith('rencana-aksi-')) {
      try {
        await pushRemoteIfKegiatan()
      } catch (error) {
        globalInputOpen.value = previous
        throw error
      }
      persistStore()
      return true
    }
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
