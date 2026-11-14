<template>
  <div class="max-w-4xl mx-auto pb-20 space-y-6">
    <KinerjaModuleNav mode="pemantauan" active="strategis" />
    <header class="px-2 flex justify-between items-start">
      <h1 class="text-2xl font-black text-slate-900">Detail pemantauan SS</h1>
      <div class="flex gap-2">
        <NuxtLink :to="editPath" class="px-4 py-2 rounded-xl bg-[#2663A3] text-white text-sm font-bold">Ubah</NuxtLink>
        <NuxtLink :to="listPath" class="px-4 py-2 rounded-xl border border-slate-200 text-sm font-bold text-slate-600">Kembali</NuxtLink>
      </div>
    </header>
    <div v-if="loading" class="py-16 text-center text-slate-500">Memuat…</div>
    <dl v-else class="bg-white rounded-2xl border border-slate-200 divide-y text-sm">
      <div class="p-4 grid sm:grid-cols-3 gap-2"><dt class="font-bold text-slate-500">Sasaran</dt><dd class="sm:col-span-2">{{ row.sasaranText }}</dd></div>
      <div class="p-4 grid sm:grid-cols-3 gap-2"><dt class="font-bold text-slate-500">Indikator</dt><dd class="sm:col-span-2">{{ row.indikatorNama }}</dd></div>
      <div class="p-4 grid sm:grid-cols-3 gap-2"><dt class="font-bold text-slate-500">Target</dt><dd class="sm:col-span-2">{{ row.targetValue ?? '—' }}</dd></div>
      <div class="p-4 grid sm:grid-cols-3 gap-2"><dt class="font-bold text-slate-500">Capaian</dt><dd class="sm:col-span-2 font-bold text-[#2663A3]">{{ row.capaian }}</dd></div>
      <div class="p-4 grid sm:grid-cols-3 gap-2"><dt class="font-bold text-slate-500">Analisa capaian</dt><dd class="sm:col-span-2 whitespace-pre-wrap">{{ row.analisaCapaian }}</dd></div>
      <div class="p-4 grid sm:grid-cols-3 gap-2"><dt class="font-bold text-slate-500">Permasalahan</dt><dd class="sm:col-span-2 whitespace-pre-wrap">{{ row.analisaPermasalahan }}</dd></div>
      <div class="p-4 grid sm:grid-cols-3 gap-2"><dt class="font-bold text-slate-500">Keterangan</dt><dd class="sm:col-span-2 whitespace-pre-wrap">{{ row.keteranganRencanaAksi || '—' }}</dd></div>
    </dl>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed } from 'vue'
import { useRoute } from 'vue-router'
import KinerjaModuleNav from '@/components/kinerja/KinerjaModuleNav.vue'
import { defaultRenstraMonitoringYear } from '@/utils/pemantauanCascadeForm'

const route = useRoute()
const slug = computed(() => String(route.params.slug ?? ''))
const id = computed(() => Number(route.query.id))
const listPath = computed(() => `/${slug.value}/pemantauan-kinerja/sasaran-strategis`)
const editPath = computed(() => `${listPath.value}/edit?id=${id.value}`)
const tahun = defaultRenstraMonitoringYear()

const apiUrl = computed(() =>
  id.value ? `/api/pemantauan-sasaran-strategis?id=${id.value}&tahun=${tahun}` : '',
)
const { data, pending: loading } = await useFetch<Record<string, unknown>>(() => apiUrl.value, {
  lazy: true,
  watch: [apiUrl],
})

const row = computed(() => {
  const r = data.value
  if (!r || Array.isArray(r)) return {}
  return {
    sasaranText: r.sasaranText ?? r.sasaran_text,
    indikatorNama: r.indikatorNama ?? r.indikator_nama,
    targetValue: r.targetValue ?? r.target_value,
    capaian: r.capaian,
    analisaCapaian: r.analisaCapaian ?? r.analisa_capaian,
    analisaPermasalahan: r.analisaPermasalahan ?? r.analisa_permasalahan,
    keteranganRencanaAksi: r.keteranganRencanaAksi ?? r.keterangan_rencana_aksi,
  }
})
</script>
