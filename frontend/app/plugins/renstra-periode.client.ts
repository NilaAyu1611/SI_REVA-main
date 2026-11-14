import { ensureRenstraPeriodeLoaded, useRenstraPeriode } from '@/composables/useRenstraPeriode'

export default defineNuxtPlugin(() => {
  void ensureRenstraPeriodeLoaded()
  if (import.meta.client) {
    window.addEventListener('sireva:periode-list-changed', () => {
      void useRenstraPeriode().refreshPeriodes()
    })
  }
})