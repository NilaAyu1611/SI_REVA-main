<template>
  <SuperAdminPemantauanManage v-if="isSuperAdmin" level="strategis" />
  <div v-else-if="useUnitCardPemantauan" class="space-y-4 pb-10 px-1">
    <UnitPemantauanLevelWorkbench level="strategis" />
  </div>
  <VerifikatorPemantauanPageShell v-else>
    <VerifikatorLaporanLevelWorkbench variant="strategis" :read-only="true" />
  </VerifikatorPemantauanPageShell>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed } from 'vue'
import UnitPemantauanLevelWorkbench from '@/components/unit/UnitPemantauanLevelWorkbench.vue'
import SuperAdminPemantauanManage from '@/components/superadmin/SuperAdminPemantauanManage.vue'
import VerifikatorLaporanLevelWorkbench from '@/components/verifikator/VerifikatorLaporanLevelWorkbench.vue'
import VerifikatorPemantauanPageShell from '@/components/verifikator/VerifikatorPemantauanPageShell.vue'
import { useAuthUser } from '~/composables/useAuthUser'

const { role } = useAuthUser()
const normalizedRole = computed(() => String(role.value || '').toLowerCase().replace(/\s+/g, '_'))
const isSuperAdmin = computed(() => normalizedRole.value === 'super_admin')
const useUnitCardPemantauan = computed(() => {
  const r = normalizedRole.value
  return r === 'unit_kerja' || r === 'pimpinan'
})
</script>