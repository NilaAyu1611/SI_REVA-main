import { computed, type ComputedRef, ref } from 'vue'
import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'

export type LaporanServerSyncState = 'idle' | 'syncing' | 'synced' | 'error'

const syncByKey = ref(new Map<string, LaporanServerSyncState>())

export function laporanSyncKey(
  level: KinerjaIntegrationLevel,
  recordId: number | string,
  tahun: number,
  triwulan: LaporanTriwulan,
): string {
  return `${level}:${String(recordId)}:${tahun}:${triwulan}`
}

export function getLaporanSyncState(key: string): LaporanServerSyncState {
  if (!key) return 'idle'
  return syncByKey.value.get(key) ?? 'idle'
}

export function setLaporanSyncState(key: string, state: LaporanServerSyncState): void {
  if (!key) return
  const next = new Map(syncByKey.value)
  next.set(key, state)
  syncByKey.value = next
}

export function useLaporanSyncState(key: ComputedRef<string>): ComputedRef<LaporanServerSyncState> {
  return computed(() => getLaporanSyncState(key.value))
}