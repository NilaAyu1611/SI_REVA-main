<template>
  <div class="pv-versi-page pb-16">
    <header class="print:hidden flex flex-wrap items-center justify-between gap-3 mb-4">
      <NuxtLink
        :to="hubPath"
        class="text-sm font-semibold text-slate-600 hover:text-slate-900"
      >
        ← Riwayat laporan
      </NuxtLink>
      <div v-if="detail" class="flex gap-2">
        <button
          type="button"
          class="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold"
          @click="printDoc"
        >
          Cetak
        </button>
        <button
          type="button"
          class="px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold"
          @click="printDoc"
        >
          PDF (cetak)
        </button>
      </div>
    </header>

    <p v-if="loading" class="text-sm text-slate-400">Memuat arsip versi…</p>
    <p v-else-if="error" class="text-sm text-red-700">{{ error }}</p>

    <div
      v-else-if="detail"
      class="max-w-4xl mx-auto bg-white shadow-md ring-1 ring-slate-200/60 rounded-xl overflow-hidden print:shadow-none"
    >
      <PemantauanLaporanVersiDocument
        :tahun="detail.tahun"
        :triwulan="detail.triwulan"
        :versi-no="detail.versiNo"
        :unit-label="unitLabel"
        :is-final="detail.isFinal"
        :captured-at="detail.snapshot?.capturedAt"
        :snapshot="detail.snapshot"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'
import PemantauanLaporanVersiDocument from '@/components/pemantauan/PemantauanLaporanVersiDocument.vue'
import { fetchPemantauanVersiDetail, type PemantauanVersiDetail } from '@/utils/pemantauanLaporanVersiApi'
import { printPemantauanVersiDocument } from '@/utils/pemantauanLaporanVersiPrint'

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))
const hubPath = computed(() => `/${slug.value}/pemantauan-kinerja/riwayat-laporan`)

const loading = ref(true)
const error = ref('')
const detail = ref<PemantauanVersiDetail | null>(null)

const unitLabel = computed(() => {
  const n = detail.value?.snapshot?.unitKerjaNama
  return n?.trim() || `Unit #${detail.value?.unitKerjaId ?? ''}`
})

function printDoc() {
  printPemantauanVersiDocument()
}

onMounted(async () => {
  const id = Number(route.params.id)
  if (!Number.isFinite(id)) {
    error.value = 'ID versi tidak valid.'
    loading.value = false
    return
  }
  try {
    detail.value = await fetchPemantauanVersiDetail(id)
    if (!detail.value) error.value = 'Versi tidak ditemukan.'
  } catch {
    error.value = 'Gagal memuat versi dari server.'
  } finally {
    loading.value = false
  }
})
</script>