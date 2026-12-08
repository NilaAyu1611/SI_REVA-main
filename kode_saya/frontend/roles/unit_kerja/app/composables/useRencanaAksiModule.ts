import { computed } from 'vue'
import { useRoute } from 'vue-router'
import {
  detectKinerjaScopeFromPath,
  rencanaAksiModuleCopy,
  rencanaAksiRoutes,
  type KinerjaModuleScope,
} from '@/constants/kinerjaModules'

/** Konfigurasi modul rencana aksi untuk halaman master / perencanaan / pemantauan. */
export function useRencanaAksiModule(explicitScope?: KinerjaModuleScope) {
  const route = useRoute()
  const slug = computed(() => String(route.params.slug ?? ''))

  const scope = computed((): KinerjaModuleScope => {
    if (explicitScope) return explicitScope
    const detected = detectKinerjaScopeFromPath(route.path, 'rencana-aksi')
    return detected ?? 'master'
  })

  const copy = computed(() => rencanaAksiModuleCopy(scope.value))
  const routes = computed(() => rencanaAksiRoutes(slug.value, scope.value))

  const isMaster = computed(() => scope.value === 'master')
  const isPerencanaan = computed(() => scope.value === 'perencanaan')
  const isPemantauan = computed(() => scope.value === 'pemantauan')

  return {
    scope,
    copy,
    routes,
    isMaster,
    isPerencanaan,
    isPemantauan,
  }
}
