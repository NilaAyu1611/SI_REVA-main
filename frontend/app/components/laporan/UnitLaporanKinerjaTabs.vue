<template>
  <nav class="unit-laporan-tabs" aria-label="Pilih jenis laporan kinerja">
    <NuxtLink
      :to="triwulanHref"
      class="unit-laporan-tabs__item"
      :class="{ 'unit-laporan-tabs__item--active': mode === 'triwulan' }"
    >
      Triwulan I–III
    </NuxtLink>
    <NuxtLink
      :to="tahunanHref"
      class="unit-laporan-tabs__item"
      :class="{ 'unit-laporan-tabs__item--active': mode === 'tahunan' }"
    >
      Laporan tahunan
    </NuxtLink>
  </nav>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthUser } from '@/composables/useAuthUser'
import { resolveRoleSlug } from '@/utils/roles'

const props = defineProps<{
  mode: 'triwulan' | 'tahunan'
}>()

const route = useRoute()
const { role } = useAuthUser()

const roleSlug = computed(() => {
  const fromRoute = String(route.params.slug ?? '').trim().toLowerCase()
  if (fromRoute) return fromRoute
  return resolveRoleSlug({ role_kode: role.value })
})

const triwulanHref = computed(() => `/${roleSlug.value}/laporan/kinerja-triwulan`)
const tahunanHref = computed(() => `/${roleSlug.value}/laporan/kinerja-tahunan`)
</script>