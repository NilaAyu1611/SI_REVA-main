<template>
  <div class="super-admin-ra-manage w-full min-w-0 max-w-full space-y-4">
    <div class="flex flex-wrap gap-2">
      <button type="button" class="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-semibold" @click="showAllActivities = !showAllActivities">
        {{ showAllActivities ? 'Kembali ke daftar per unit' : 'Lihat seluruh aktivitas, termasuk data lama' }}
      </button>
    </div>
    <template v-if="showAllActivities">
      <p class="rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
        Daftar ini mencakup aktivitas lama yang mungkin belum memiliki tahun. Pengubahan dilakukan dari daftar per unit jika konteks dan statusnya jelas.
      </p>
      <RencanaAksiListPage scope="master" super-admin-manage />
    </template>
    <VerifikatorPerencanaanLevelWorkbench v-else level="rencana-aksi" audience="super_admin" />
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import RencanaAksiListPage from '@/components/kinerja/RencanaAksiListPage.vue'
import VerifikatorPerencanaanLevelWorkbench from '@/components/verifikator/VerifikatorPerencanaanLevelWorkbench.vue'

const showAllActivities = ref(false)
</script>