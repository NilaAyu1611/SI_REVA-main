<script setup lang="ts">
/** Rute lama — dialihkan ke pratinjau dokumen resmi. */
definePageMeta({ layout: 'dashboard' })

import { onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const route = useRoute()
const router = useRouter()
const id = String(route.query.id ?? '').trim()

onMounted(() => {
  if (!id) {
    void router.replace(`/${route.params.slug}/laporan/kinerja-triwulan`)
    return
  }
  void router.replace(`/${route.params.slug}/laporan/kinerja-triwulan/preview?id=${id}`)
})
</script>

<template>
  <p class="py-20 text-center text-slate-500 text-sm">Mengalihkan ke pratinjau dokumen…</p>
</template>