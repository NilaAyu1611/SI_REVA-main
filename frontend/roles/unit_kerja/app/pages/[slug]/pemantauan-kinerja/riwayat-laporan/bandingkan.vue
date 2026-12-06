<template>
  <div class="pb-12">
    <header class="mb-4 flex flex-wrap items-center justify-between gap-2">
      <NuxtLink
        :to="hubPath"
        class="text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        ← Riwayat laporan
      </NuxtLink>
    </header>
  <div class="bg-white border border-slate-200 rounded-2xl p-4">
    <p v-if="!leftId || !rightId" class="text-sm text-slate-500">
      Pilih dua versi dari halaman riwayat (tombol Bandingkan), atau buka dengan parameter
      <code class="text-xs">?left=…&amp;right=…</code>.
    </p>
    <PemantauanLaporanVersiDiff
      v-else
      :left-id="leftId"
      :right-id="rightId"
    />
  </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed } from 'vue'
import { useRoute } from 'vue-router'
import PemantauanLaporanVersiDiff from '@/components/pemantauan/PemantauanLaporanVersiDiff.vue'

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))
const hubPath = computed(() => `/${slug.value}/pemantauan-kinerja/riwayat-laporan`)

const leftId = computed(() => {
  const n = Number(route.query.left ?? route.query.leftId)
  return Number.isFinite(n) && n > 0 ? n : 0
})
const rightId = computed(() => {
  const n = Number(route.query.right ?? route.query.rightId)
  return Number.isFinite(n) && n > 0 ? n : 0
})
</script>