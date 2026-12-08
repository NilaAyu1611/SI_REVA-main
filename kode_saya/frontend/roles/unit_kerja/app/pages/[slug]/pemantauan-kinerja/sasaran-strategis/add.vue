<template>
  <SuperAdminPemantauanLaporanAdd v-if="isSuperAdmin" level="strategis" />
  <p v-else class="p-8 text-sm text-slate-500">Mengalihkan…</p>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, watch } from 'vue'
import SuperAdminPemantauanLaporanAdd from '@/components/superadmin/SuperAdminPemantauanLaporanAdd.vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { resolveRoleSlug } from '@/utils/roles'

const { authUser } = useAuthUser()
const isSuperAdmin = computed(() => resolveRoleSlug(authUser.value ?? null) === 'super_admin')
const route = useRoute()
watch(
  isSuperAdmin,
  (ok) => {
    if (authUser.value && !ok) {
      void navigateTo(`/${String(route.params.slug ?? '')}/pemantauan-kinerja/sasaran-strategis`, { replace: true })
    }
  },
  { immediate: true },
)
</script>