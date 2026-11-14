<template>
  <div class="max-w-4xl mx-auto pb-20 space-y-6">
    <KinerjaModuleNav mode="pemantauan" active="strategis" />
    <header class="px-2">
      <h1 class="text-2xl font-black text-slate-900">Input capaian sasaran strategis</h1>
      <p class="text-sm text-slate-500 mt-1">Pemantauan capaian indikator SS · target Renstra tahun {{ selectedYear }}</p>
    </header>

    <form class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden" @submit.prevent="submit">
      <div class="p-6 space-y-5">
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Sasaran strategis *</label>
          <select v-model="form.sasaranId" required class="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm">
            <option :value="null" disabled>Pilih SS</option>
            <option v-for="s in sasaranList" :key="s.id" :value="s.id">{{ s.kodeSs }} — {{ s.namaSs }}</option>
          </select>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Indikator *</label>
          <select v-model="form.indikatorId" required :disabled="!form.sasaranId" class="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm disabled:bg-slate-50">
            <option :value="null" disabled>Pilih indikator</option>
            <option v-for="i in indikatorList" :key="i.id" :value="i.id">{{ i.namaIndikator }}</option>
          </select>
        </div>
        <div class="grid sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold text-slate-600 mb-1">Tahun Renstra</label>
            <select v-model="selectedYear" class="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm">
              <option v-for="y in renstraYears" :key="y" :value="String(y)">{{ y }}</option>
            </select>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-600 mb-1">Target (referensi)</label>
            <input :value="targetLabel" readonly class="w-full border border-slate-100 bg-slate-50 rounded-xl px-3 py-2.5 text-sm text-slate-600" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Nilai capaian / realisasi *</label>
          <input v-model="form.capaian" required type="number" step="any" class="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Analisa capaian *</label>
          <textarea v-model="form.analisaCapaian" required rows="3" class="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Analisa permasalahan *</label>
          <textarea v-model="form.analisaPermasalahan" required rows="3" class="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm" />
        </div>
        <div>
          <label class="block text-xs font-bold text-slate-600 mb-1">Keterangan / tindak lanjut</label>
          <textarea v-model="form.keterangan" rows="2" class="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm" />
        </div>
      </div>
      <div class="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
        <NuxtLink :to="listPath" class="px-5 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-600">Batal</NuxtLink>
        <button type="submit" :disabled="submitting" class="px-5 py-2.5 rounded-xl bg-[#2663A3] text-white text-sm font-bold disabled:opacity-50">
          Simpan
        </button>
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
import { RENSTRA_MONITORING_YEARS, defaultRenstraMonitoringYear } from '@/utils/pemantauanCascadeForm'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const slug = computed(() => String(route.params.slug ?? ''))
const listPath = computed(() => `/${slug.value}/pemantauan-kinerja/sasaran-strategis`)
const renstraYears = RENSTRA_MONITORING_YEARS
const selectedYear = ref(String(defaultRenstraMonitoringYear()))
const submitting = ref(false)

const form = ref({
  sasaranId: null as number | null,
  indikatorId: null as number | null,
  capaian: '',
  analisaCapaian: '',
  analisaPermasalahan: '',
  keterangan: '',
})

const { data: sasaranRaw } = await useFetch<any[]>('/api/sasaran-strategis', { default: () => [] })
const sasaranList = computed(() => (Array.isArray(sasaranRaw.value) ? sasaranRaw.value : []).filter((s) => !s.deletedAt))

const indikatorUrl = computed(() =>
  form.value.sasaranId ? `/api/indikator-sasaran-strategis?ssId=${form.value.sasaranId}` : null,
)
const { data: indikatorRaw } = await useFetch<any[]>(() => indikatorUrl.value ?? '', {
  lazy: true,
  default: () => [],
  watch: [indikatorUrl],
})
const indikatorList = computed(() => (Array.isArray(indikatorRaw.value) ? indikatorRaw.value : []))

watch(() => form.value.sasaranId, () => {
  form.value.indikatorId = null
})

const selectedIndikator = computed(() =>
  indikatorList.value.find((i) => Number(i.id) === Number(form.value.indikatorId)),
)

const targetLabel = computed(() => {
  const ind = selectedIndikator.value
  if (!ind) return '—'
  const y = Number(selectedYear.value)
  const idx = renstraYears.indexOf(y as (typeof renstraYears)[number])
  const fields = ['target1', 'target2', 'target3', 'target4', 'target5'] as const
  const key = idx >= 0 ? fields[idx] : 'target1'
  const v = ind[key]
  return v != null && v !== '' ? String(v) : '—'
})

async function submit() {
  submitting.value = true
  try {
    await $fetch('/api/pemantauan-sasaran-strategis', {
      method: 'POST',
      body: {
        sasaranId: form.value.sasaranId,
        indikatorId: form.value.indikatorId,
        capaian: form.value.capaian,
        analisaCapaian: form.value.analisaCapaian,
        analisaPermasalahan: form.value.analisaPermasalahan,
        keteranganRencanaAksi: form.value.keterangan,
      },
    })
    toast.add({ title: 'Laporan SS tersimpan', color: 'green' })
    await router.push(listPath.value)
  } catch (e) {
    toast.add({ title: extractApiErrorMessage(e), color: 'red' })
  } finally {
    submitting.value = false
  }
}
</script>
