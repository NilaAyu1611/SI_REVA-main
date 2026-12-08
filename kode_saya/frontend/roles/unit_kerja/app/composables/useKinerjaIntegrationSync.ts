import { onMounted, onUnmounted } from 'vue'

const INTEGRATION_EVENT = 'sireva-kinerja-integration'

/** Panggil refresh() saat data demo integrasi berubah (unit ↔ verifikator, tab lain). */
export function useKinerjaIntegrationSync(refresh: () => void) {
  if (import.meta.server) return
  const handler = () => refresh()
  onMounted(() => window.addEventListener(INTEGRATION_EVENT, handler))
  onUnmounted(() => window.removeEventListener(INTEGRATION_EVENT, handler))
}
