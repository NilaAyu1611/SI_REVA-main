<template>
  <div class="max-w-3xl mx-auto pb-16 space-y-6 px-2">
    <div class="page-head">
      <h1 class="page-title">Usulan Target PK</h1>
      <p class="page-sub">Tahun perencanaan {{ tahun }}</p>
    </div>
    <KinerjaModuleNav mode="perencanaan" active="strategis" />
    <PerencanaanSsUsulanPkForm
      mode="create"
      :tahun="tahun"
      :initial-ss-id="initialSsId"
      :initial-ind-id="initialIndId"
      @cancel="goList"
      @saved="goList"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import KinerjaModuleNav from '@/components/kinerja/KinerjaModuleNav.vue'
import PerencanaanSsUsulanPkForm from '@/components/kinerja/PerencanaanSsUsulanPkForm.vue'
import { RENSTRA_DEFAULT_YEAR } from '@/utils/masterSasaranDisplay'
import { usePerencanaanSsAccess } from '~/composables/usePerencanaanSsAccess'
import { useToast } from '#imports'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { access } = usePerencanaanSsAccess()

const tahun = computed(() => String(route.query.tahun ?? RENSTRA_DEFAULT_YEAR))
const initialSsId = computed(() => {
  const v = route.query.ssId
  return v != null ? Number(v) : null
})
const initialIndId = computed(() => {
  const v = route.query.indId
  return v != null ? Number(v) : null
})

function goList() {
  router.push(`/${route.params.slug}/sasaran-strategis`)
}

onMounted(() => {
  if (!access.value.canSubmitPkUsulan) {
    toast.error('Akses ditolak', 'Hanya unit kerja yang dapat mengajukan Target PK.')
    goList()
  }
})
</script>

<style scoped>
.page-head {
  padding-top: 0.25rem;
}
.page-title {
  margin: 0;
  font-size: 1.375rem;
  font-weight: 700;
  color: #0f172a;
}
.page-sub {
  margin: 0.25rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
}
</style>
