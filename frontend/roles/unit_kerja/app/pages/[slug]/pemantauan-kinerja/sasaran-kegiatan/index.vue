<template>
  <div v-if="useUnitCardPemantauan" class="space-y-4 pb-10 px-1">
    <KinerjaModuleNav
      v-if="showMultiLevelNav"
      mode="pemantauan"
      active="kegiatan"
      class="px-1"
    />
    <UnitPemantauanKegiatanWorkbench />
  </div>
  <PemantauanKinerjaIndex v-else variant="kegiatan" :filter-rows="filterByUnit" />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed } from 'vue'
import KinerjaModuleNav from '@/components/kinerja/KinerjaModuleNav.vue'
import PemantauanKinerjaIndex from '@/components/pemantauan/PemantauanKinerjaIndex.vue'
import UnitPemantauanKegiatanWorkbench from '@/components/unit/UnitPemantauanKegiatanWorkbench.vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { resolveUnitKinerjaScope } from '@/utils/unitKinerjaScope'

const { authUser, role } = useAuthUser()
const normalizedRole = computed(() => String(role.value || '').toLowerCase().replace(/\s+/g, '_'))
const isSuperAdmin = computed(() => normalizedRole.value === 'super_admin')
const isUnitKerja = computed(() => normalizedRole.value === 'unit_kerja')
const useUnitCardPemantauan = computed(() => isUnitKerja.value)
const showMultiLevelNav = computed(() => resolveUnitKinerjaScope(authUser.value).level !== 2)
const loggedUnit = computed(() => String(authUser.value?.unit_kerja || '').trim())

function filterByUnit(rows: Record<string, unknown>[]) {
  if (isSuperAdmin.value || !loggedUnit.value) return rows
  const u = loggedUnit.value.toLowerCase()
  return rows.filter((r) => {
    const uk = String(r.unitKerjaNama ?? r.unit_kerja ?? r.pengampu ?? '').toLowerCase()
    return uk.includes(u)
  })
}
</script>
