<template>
  <div class="max-w-4xl mx-auto pb-20 space-y-6">
    <KinerjaModuleNav mode="pemantauan" active="strategis" />
    <header class="px-2 flex justify-between items-start gap-4">
      <div>
        <h1 class="text-2xl font-black text-slate-900">Ubah laporan SS</h1>
        <p class="text-sm text-slate-500 mt-1">ID {{ id }} · tahun {{ selectedYear }}</p>
      </div>
      <NuxtLink :to="listPath" class="text-sm font-bold text-[#2663A3]">← Kembali</NuxtLink>
    </header>

    <div v-if="loading" class="py-16 text-center text-slate-500">Memuat…</div>

    <form v-else class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" @submit.prevent="submit">
      <div class="p-6 space-y-4 text-sm">
        <p><span class="font-bold text-slate-600">SS:</span> {{ detail.sasaranText }}</p>
        <p><span class="font-bold text-slate-600">Indikator:</span> {{ detail.indikatorNama }}</p>
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Capaian *</label>
          <input v-model="form.capaian" required type="number" step="any" class="w-full border border-slate-200 rounded-xl px-3 py-2.5" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Analisa capaian *</label>
          <textarea v-model="form.analisaCapaian" required rows="3" class="w-full border border-slate-200 rounded-xl px-3 py-2.5" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Analisa permasalahan *</label>
          <textarea v-model="form.analisaPermasalahan" required rows="3" class="w-full border border-slate-200 rounded-xl px-3 py-2.5" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Keterangan</label>
          <textarea v-model="form.keterangan" rows="2" class="w-full border border-slate-200 rounded-xl px-3 py-2.5" />
        </div>
      </div>
      <div class="px-6 py-4 bg-slate-50 border-t flex justify-end gap-3">
        <button type="submit" :disabled="submitting" class="px-5 py-2.5 rounded-xl bg-[#2663A3] text-white text-sm font-bold disabled:opacity-50">Simpan</button>
      </div>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import KinerjaModuleNav from '@/components/kinerja/KinerjaModuleNav.vue'
import { useToast } from '#imports'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import { defaultRenstraMonitoringYear } from '@/utils/pemantauanCascadeForm'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const slug = computed(() => String(route.params.slug ?? ''))
const id = computed(() => Number(route.query.id))
const listPath = computed(() => `/${slug.value}/pemantauan-kinerja/sasaran-strategis`)
const selectedYear = ref(String(defaultRenstraMonitoringYear()))
const submitting = ref(false)
const detail = ref<Record<string, string>>({})

const apiUrl = computed(() =>
  id.value ? `/api/pemantauan-sasaran-strategis?id=${id.value}&tahun=${selectedYear.value}` : '',
)
const { data, pending: loading } = await useFetch<Record<string, unknown>>(() => apiUrl.value, {
  lazy: true,
  watch: [apiUrl],
})

const form = ref({
  capaian: '',
  analisaCapaian: '',
  analisaPermasalahan: '',
  keterangan: '',
})

watch(data, (row) => {
  if (!row || Array.isArray(row)) return
  detail.value = {
    sasaranText: String(row.sasaranText ?? row.sasaran_text ?? '—'),
    indikatorNama: String(row.indikatorNama ?? row.indikator_nama ?? '—'),
  }
  form.value.capaian = String(row.capaian ?? '')
  form.value.analisaCapaian = String(row.analisaCapaian ?? row.analisa_capaian ?? '')
  form.value.analisaPermasalahan = String(row.analisaPermasalahan ?? row.analisa_permasalahan ?? '')
  form.value.keterangan = String(row.keteranganRencanaAksi ?? row.keterangan_rencana_aksi ?? '')
}, { immediate: true })

async function submit() {
  submitting.value = true
  try {
    await $fetch('/api/pemantauan-sasaran-strategis', {
      method: 'PUT',
      body: {
        id: id.value,
        capaian: form.value.capaian,
        analisaCapaian: form.value.analisaCapaian,
        analisaPermasalahan: form.value.analisaPermasalahan,
        keteranganRencanaAksi: form.value.keterangan,
      },
    })
    toast.add({ title: 'Perubahan disimpan', color: 'green' })
    await router.push(listPath.value)
  } catch (e) {
    toast.add({ title: extractApiErrorMessage(e), color: 'red' })
  } finally {
    submitting.value = false
  }
}
</script>
