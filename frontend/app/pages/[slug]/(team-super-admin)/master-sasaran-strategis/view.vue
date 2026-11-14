<template>
  <div class="master-ss-form-page max-w-4xl mx-auto pb-16 space-y-6">
    <div class="form-page-hero flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Master data</p>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight mt-1">Detail indikator kinerja</h1>
        <p class="text-sm text-slate-600 mt-1">Sasaran strategis dan target Renstra indikator terpilih.</p>
      </div>
      <div class="flex flex-wrap gap-2 shrink-0">
        <NuxtLink
          v-if="ssId && !loadError"
          :to="editHref"
          class="btn-page-primary rounded-lg px-4 py-2 text-sm font-semibold inline-flex items-center gap-2"
        >
          <IconPencil :size="16" /> Ubah
        </NuxtLink>
        <button
          type="button"
          class="btn-brand-soft rounded-xl px-4 py-2.5 text-sm"
          @click="router.push(`/${route.params.slug}/master-sasaran-strategis`)"
        >
          Kembali ke daftar
        </button>
      </div>
    </div>

    <div v-if="!ssId" class="form-panel p-10 text-center text-slate-600 text-sm">
      Parameter tidak valid. Buka halaman dari daftar master.
    </div>

    <div v-else-if="loading" class="form-panel p-16 text-center">
      <div class="w-10 h-10 mx-auto rounded-full border-4 border-slate-100 border-t-[var(--sv-brand-700,#2c78c8)] animate-spin" />
      <p class="mt-4 text-sm text-slate-500">Memuat detail…</p>
    </div>

    <div v-else-if="loadError" class="form-panel p-10 text-center text-red-700 text-sm">
      {{ loadError }}
      <p class="mt-2 text-xs text-slate-500">
        ID sasaran: {{ ssId }}<span v-if="indId"> · ID indikator: {{ indId }}</span>
      </p>
    </div>

    <div v-else class="space-y-5">
      <div class="form-panel overflow-hidden">
        <div class="form-panel-head flex items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-slate-800">Sasaran strategis</h2>
          <span class="text-[10px] font-mono text-slate-400">SS #{{ ssId }}</span>
        </div>
        <div class="p-5 grid grid-cols-1 sm:grid-cols-[7.5rem_1fr] gap-4">
          <div>
            <p class="field-label">Kode SS</p>
            <p class="mt-1 font-mono font-bold text-[var(--sv-brand-900,#0e3359)]">{{ kodeSs }}</p>
          </div>
          <div>
            <p class="field-label">Teks sasaran</p>
            <p class="mt-1 text-sm font-semibold text-slate-800 leading-relaxed">{{ sasaranText }}</p>
          </div>
        </div>
      </div>

      <div
        v-for="(ind, idx) in indikators"
        :key="ind.id ?? idx"
        class="form-panel overflow-hidden"
      >
        <div class="form-panel-head flex flex-wrap items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-slate-800">{{ ind.kodeIk }}</h2>
          <span v-if="ind.id" class="text-[10px] font-mono text-slate-400">Indikator #{{ ind.id }}</span>
        </div>
        <div class="p-5 space-y-5">
          <div>
            <p class="field-label">Indikator kinerja</p>
            <p class="mt-1 text-sm text-slate-700 leading-relaxed">{{ ind.nama }}</p>
          </div>
          <div class="max-w-xs">
            <p class="field-label">Satuan</p>
            <p class="mt-1 text-sm font-semibold text-slate-800">{{ ind.satuanDisplay }}</p>
          </div>
          <div>
            <p class="field-label mb-2">Target Renstra (2025–2029)</p>
            <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
              <div
                v-for="(t, ti) in ind.targets"
                :key="ti"
                class="rounded-lg border border-slate-200 bg-slate-50/80 py-3 text-center"
              >
                <p class="text-[10px] font-semibold text-slate-400">{{ 2025 + ti }}</p>
                <p class="text-lg font-bold tabular-nums text-[var(--sv-brand-800,#1d5691)]">{{ t }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { IconPencil } from '@tabler/icons-vue'
import { fetchMasterSsFormPayload } from '@/utils/sasaranStrategisApi'
import { displaySatuanIndikator } from '@/utils/indikatorSatuan'
import { displaySsIndikatorKode } from '@/utils/renstraIndikatorKode'
import { officialSsTitle, canonicalLanSsGroupKey } from '@/utils/renstraLanOfficial'
import { formatKodeTampilan } from '@/utils/renstraKodeStandar'

const router = useRouter()
const route = useRoute()

const ssId = computed(() => {
  const n = Number(route.query.id)
  return Number.isFinite(n) && n > 0 ? n : null
})

const indId = computed(() => {
  if (!route.query.indId) return null
  const n = Number(route.query.indId)
  return Number.isFinite(n) && n > 0 ? n : null
})

const loading = ref(true)
const loadError = ref('')
const kodeSs = ref('—')
const sasaranText = ref('—')
const indikators = ref<
  {
    id?: number
    kodeIk: string
    nama: string
    satuanDisplay: string
    targets: string[]
  }[]
>([])

const editHref = computed(() => {
  if (!ssId.value) return `/${route.params.slug}/master-sasaran-strategis`
  const q = new URLSearchParams({ id: String(ssId.value) })
  if (indId.value) q.set('indId', String(indId.value))
  return `/${route.params.slug}/master-sasaran-strategis/edit?${q.toString()}`
})

async function loadView() {
  if (!ssId.value) {
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = ''
  indikators.value = []

  try {
    const payload = await fetchMasterSsFormPayload(ssId.value, indId.value)
    if (payload.error && !payload.indikatorList.length) {
      loadError.value = payload.error
      return
    }

    kodeSs.value = formatKodeTampilan(payload.kode || '—')
    sasaranText.value = payload.sasaranText || '—'
    const groupKey = canonicalLanSsGroupKey({ kodeSs: payload.kode, sasaranText: payload.sasaranText })
    const official = officialSsTitle(groupKey)
    if (official) sasaranText.value = official
    kodeSs.value = formatKodeTampilan(groupKey || kodeSs.value)

    indikators.value = payload.indikatorList.map((row, idx) => ({
      id: row.id,
      kodeIk: formatKodeTampilan(
        displaySsIndikatorKode(kodeSs.value, row.kode, idx + 1),
      ),
      nama: row.nama,
      satuanDisplay: displaySatuanIndikator(row.nama, row.satuan),
      targets: row.targets,
    }))
  } catch {
    loadError.value = 'Gagal memuat detail. Periksa koneksi atau muat ulang halaman.'
  } finally {
    loading.value = false
  }
}

watch([ssId, indId], () => loadView(), { immediate: true })
</script>

<style scoped>
.master-ss-form-page {
  min-height: 40vh;
}

.form-page-hero {
  padding: 1rem 1.125rem;
  background: linear-gradient(135deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 55%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.form-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.form-panel-head {
  padding: 0.75rem 1.25rem;
  border-bottom: 1px solid #e8edf2;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
}

.field-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
}
</style>
