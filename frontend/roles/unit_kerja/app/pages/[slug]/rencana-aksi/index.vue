<template>
  <div v-if="isSuperAdmin" class="pb-10 px-1">
    <SuperAdminRencanaAksiManage />
  </div>
  <RencanaAksiListPage v-else scope="master" />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed } from 'vue'
import SuperAdminRencanaAksiManage from '@/components/superadmin/SuperAdminRencanaAksiManage.vue'
import RencanaAksiListPage from '@/components/kinerja/RencanaAksiListPage.vue'
import { useAuthUser } from '@/composables/useAuthUser'
import { resolveRoleSlug } from '@/utils/roles'

const { authUser } = useAuthUser()
const isSuperAdmin = computed(() => resolveRoleSlug(authUser.value) === 'super_admin')
</script>