<template>
  <div class="max-w-3xl mx-auto pb-16 space-y-6 px-2">
    <div class="page-head flex flex-wrap items-start justify-between gap-3">
      <div>
        <h1 class="page-title">{{ pageTitle }}</h1>
        <p class="page-sub">Tahun perencanaan {{ tahun }}</p>
      </div>
      <button type="button" class="btn-back" @click="goList">Kembali ke daftar</button>
    </div>
    <KinerjaModuleNav mode="perencanaan" active="strategis" />
    <PerencanaanSsUsulanPkForm
      mode="edit"
      :tahun="tahun"
      :initial-ss-id="ssId"
      :initial-ind-id="indId"
      :force-read-only="access.isReadOnlyPlanning"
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

const route = useRoute()
const router = useRouter()
const { access } = usePerencanaanSsAccess()

const ssId = computed(() => Number(route.query.id) || null)
const indId = computed(() => (route.query.indId != null ? Number(route.query.indId) : null))
const tahun = computed(() => String(route.query.tahun ?? RENSTRA_DEFAULT_YEAR))

const pageTitle = computed(() => {
  if (access.value.canVerifyPk) return 'Verifikasi usulan Target PK'
  if (access.value.canSubmitPkUsulan) return 'Ubah usulan Target PK'
  return 'Detail usulan Target PK'
})

function goList() {
  router.push(`/${route.params.slug}/sasaran-strategis`)
}

onMounted(() => {
  if (!ssId.value || !indId.value) goList()
})
</script>

<style scoped>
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
.btn-back {
  font-size: 0.8125rem;
  font-weight: 600;
  padding: 0.45rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  cursor: pointer;
  color: #475569;
}
</style>
