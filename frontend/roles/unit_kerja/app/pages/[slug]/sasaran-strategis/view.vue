<template>
  <div class="max-w-5xl mx-auto pb-20 space-y-6 px-2">
    <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
      <div class="flex items-start gap-4">
        <div class="p-3 bg-blue-100 rounded-2xl text-[#2663A3]">
          <IconTarget :size="28" stroke-width="2.5" />
        </div>
        <div>
          <h1 class="text-2xl font-bold text-slate-900 tracking-tight">Detail perencanaan SS</h1>
          <p class="text-slate-500 text-sm mt-0.5">
            Referensi master, baseline acuan, Target Renstra {{ tahun }}, dan status usulan PK.
          </p>
        </div>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          class="btn-ghost"
          @click="router.push(`/${route.params.slug}/sasaran-strategis`)"
        >
          <IconArrowLeft :size="18" />
          Kembali
        </button>
        <button
          v-if="showVerifikasi && focusIndId"
          type="button"
          class="btn-primary"
          @click="goUsulanForm"
        >
          <IconPencil :size="18" />
          Verifikasi usulan
        </button>
      </div>
    </div>

    <KinerjaModuleNav mode="perencanaan" active="strategis" />

    <div v-if="loading" class="panel p-12 text-center text-sm text-slate-500">Memuat data…</div>
    <div v-else-if="loadError" class="panel p-8 text-center space-y-3">
      <p class="text-red-700 font-semibold text-sm">{{ loadError }}</p>
      <button type="button" class="btn-ghost mx-auto" @click="loadView">Coba lagi</button>
    </div>

    <template v-else>
      <div class="panel overflow-hidden">
        <div class="panel-head">Informasi sasaran (master)</div>
        <div class="panel-body grid gap-4 md:grid-cols-4">
          <div class="md:col-span-3">
            <p class="label-xs">Sasaran strategis</p>
            <p class="text-lg font-bold text-slate-900 leading-snug">{{ sasaranText }}</p>
          </div>
          <div>
            <p class="label-xs">Kode</p>
            <span class="kode-badge">{{ kodeSs }}</span>
          </div>
        </div>
      </div>

      <div v-if="!indikators.length" class="panel p-10 text-center text-slate-500 text-sm">
        Belum ada indikator kinerja pada sasaran ini. Kelola indikator di
        <NuxtLink :to="masterLink" class="text-link">Master Sasaran Strategis</NuxtLink>.
      </div>

      <article v-for="(ind, idx) in indikators" :key="ind.id ?? idx" class="panel overflow-hidden">
        <div class="panel-head flex flex-wrap items-center justify-between gap-2">
          <span>{{ ind.kodeIk }} · Indikator {{ idx + 1 }}</span>
          <span class="status-pill" :class="statusClass(ind.id)">{{ statusLabel(ind.id) }}</span>
        </div>
        <div class="panel-body space-y-4">
          <p class="text-base font-semibold text-slate-800">{{ ind.nama }}</p>
          <div class="metrics-grid">
            <div class="metric-box">
              <p class="label-xs">Baseline (acuan)</p>
              <KinerjaTargetMetric
                variant="baseline"
                :display-value="baselineUi(ind).displayValue"
                :unit-label="baselineUi(ind).unitLabel"
                :hint="baselineUi(ind).hint"
                :empty="baselineUi(ind).empty"
              />
            </div>
            <div class="metric-box">
              <p class="label-xs">Target Renstra {{ tahun }}</p>
              <KinerjaTargetMetric
                variant="renstra"
                :display-value="renstraUi(ind).displayValue"
                :unit-label="renstraUi(ind).unitLabel"
                :empty="renstraUi(ind).empty"
              />
            </div>
            <div class="metric-box">
              <p class="label-xs">Target PK (usulan / resmi)</p>
              <KinerjaTargetMetric
                variant="pk"
                :display-value="pkUi(ind).displayValue"
                :unit-label="pkUi(ind).unitLabel"
                :hint="pkUi(ind).hint"
                :empty="pkUi(ind).empty"
              />
            </div>
          </div>
          <div v-if="access.canVerifyPk && ind.id && pkUi(ind).pkStatus === 'proposed'" class="flex gap-2">
            <button type="button" class="btn-approve-sm" @click="goVerifyInd(ind.id!)">Setujui / tolak</button>
          </div>
        </div>
      </article>
    </template>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { IconArrowLeft, IconPencil, IconTarget } from '@tabler/icons-vue'
import KinerjaModuleNav from '@/components/kinerja/KinerjaModuleNav.vue'
import KinerjaTargetMetric from '@/components/kinerja/KinerjaTargetMetric.vue'
import { usePerencanaanSsAccess } from '~/composables/usePerencanaanSsAccess'
import { usePerencanaanSsBaseline } from '~/composables/usePerencanaanSsBaseline'
import { usePerencanaanSsPkTargets } from '~/composables/usePerencanaanSsPkTargets'
import { RENSTRA_DEFAULT_YEAR, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'
import { fetchMasterSsFormPayload } from '@/utils/sasaranStrategisApi'
import { displayRenstraIndikatorKode } from '@/utils/renstraIndikatorKode'
import { normalizeSatuanPresentaseNilai } from '@/utils/indikatorSatuan'
import { officialSsTitle, canonicalLanSsGroupKey } from '@/utils/renstraLanOfficial'
import {
  formatBaselineMetric,
  formatPkTargetMetric,
  formatRenstraTargetMetric,
  perencanaanPkStatusUi,
} from '@/utils/kinerjaTargetDisplay'

const router = useRouter()
const route = useRoute()
const { access } = usePerencanaanSsAccess()

const ssId = computed(() => {
  const n = Number(route.query.id)
  return Number.isFinite(n) && n > 0 ? n : null
})

const focusIndId = computed(() => {
  if (route.query.indId == null) return null
  const n = Number(route.query.indId)
  return Number.isFinite(n) && n > 0 ? n : null
})

const tahun = computed(() => String(route.query.tahun ?? RENSTRA_DEFAULT_YEAR))
const tahunRef = computed(() => tahun.value)

const { baselineByIndikatorId } = usePerencanaanSsBaseline(tahunRef)
const { pkByIndikatorId } = usePerencanaanSsPkTargets(tahunRef)

const loading = ref(true)
const loadError = ref('')
const kodeSs = ref('—')
const sasaranText = ref('—')
const indikators = ref<
  { id?: number; kodeIk: string; nama: string; satuanKind: 'PRESENTASE' | 'NILAI'; targets: string[] }[]
>([])

const showVerifikasi = computed(() => access.value.canVerifyPk)
const masterLink = computed(() => `/${route.params.slug}/master-sasaran-strategis`)

function satuanKindFor(ind: { nama: string; satuanKind: 'PRESENTASE' | 'NILAI' }) {
  return ind.satuanKind
}

function renstraUi(ind: { targets: string[]; satuanKind: 'PRESENTASE' | 'NILAI' }) {
  const yearIdx = RENSTRA_YEARS.indexOf(tahun.value as (typeof RENSTRA_YEARS)[number])
  const raw = yearIdx >= 0 ? ind.targets[yearIdx] : ''
  const n = raw !== '' && raw != null ? Number(raw) : NaN
  return formatRenstraTargetMetric(Number.isFinite(n) ? n : null, ind.satuanKind)
}

function baselineUi(ind: { id?: number; satuanKind: 'PRESENTASE' | 'NILAI' }) {
  const bl = ind.id ? baselineByIndikatorId.value.get(ind.id) ?? null : null
  return formatBaselineMetric(bl, ind.satuanKind)
}

function pkUi(ind: { id?: number; satuanKind: 'PRESENTASE' | 'NILAI' }) {
  const pk = ind.id ? pkByIndikatorId.value.get(ind.id) ?? null : null
  return formatPkTargetMetric(pk, ind.satuanKind)
}

function statusLabel(indId?: number) {
  if (!indId) return '—'
  return perencanaanPkStatusUi(pkByIndikatorId.value.get(indId) ?? null).label
}

function statusClass(indId?: number) {
  const tone = indId
    ? perencanaanPkStatusUi(pkByIndikatorId.value.get(indId) ?? null).tone
    : 'neutral'
  return {
    'st-neutral': tone === 'neutral',
    'st-draft': tone === 'draft',
    'st-proposed': tone === 'proposed',
    'st-approved': tone === 'approved',
    'st-rejected': tone === 'rejected',
  }
}

function goUsulanForm() {
  if (!ssId.value) return
  const q = new URLSearchParams({ id: String(ssId.value), tahun: tahun.value })
  if (focusIndId.value) q.set('indId', String(focusIndId.value))
  router.push(`/${route.params.slug}/sasaran-strategis/edit?${q.toString()}`)
}

function goVerifyInd(indId: number) {
  if (!ssId.value) return
  const q = new URLSearchParams({
    id: String(ssId.value),
    indId: String(indId),
    tahun: tahun.value,
  })
  router.push(`/${route.params.slug}/sasaran-strategis/edit?${q.toString()}`)
}

async function loadView() {
  if (!ssId.value) {
    loadError.value = 'ID sasaran tidak valid.'
    loading.value = false
    router.push(`/${route.params.slug}/sasaran-strategis`)
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    const payload = await fetchMasterSsFormPayload(ssId.value, focusIndId.value)
    if (payload.error && !payload.indikatorList.length) {
      loadError.value = payload.error
      return
    }
    kodeSs.value = payload.kode || '—'
    sasaranText.value = payload.sasaranText || '—'
    const groupKey = canonicalLanSsGroupKey({ kodeSs: payload.kode, sasaranText: payload.sasaranText })
    const official = officialSsTitle(groupKey)
    if (official) sasaranText.value = official
    if (groupKey.startsWith('SS-')) kodeSs.value = groupKey

    indikators.value = payload.indikatorList.map((row, idx) => ({
      id: row.id,
      kodeIk: displayRenstraIndikatorKode('SS', row.kode, idx + 1),
      nama: row.nama,
      satuanKind: normalizeSatuanPresentaseNilai(row.nama, row.satuan),
      targets: row.targets,
    }))
  } catch {
    loadError.value = 'Gagal memuat detail. Pastikan backend berjalan.'
  } finally {
    loading.value = false
  }
}

watch([ssId, focusIndId, tahun], () => loadView(), { immediate: true })
</script>

<style scoped>
.panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
}
.panel-head {
  padding: 0.65rem 1rem;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
  background: #f1f5f9;
  border-bottom: 1px solid #e2e8f0;
}
.panel-body {
  padding: 1rem 1.25rem;
}
.label-xs {
  margin: 0 0 0.25rem;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #94a3b8;
}
.kode-badge {
  display: inline-block;
  font-weight: 700;
  font-family: ui-monospace, monospace;
  font-size: 0.875rem;
  color: #2663a3;
  background: #eff6ff;
  padding: 0.25rem 0.5rem;
  border-radius: 0.35rem;
}
.metrics-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.75rem;
}
@media (max-width: 768px) {
  .metrics-grid {
    grid-template-columns: 1fr;
  }
}
.metric-box {
  padding: 0.75rem;
  border: 1px dashed #e2e8f0;
  border-radius: 0.5rem;
  text-align: center;
}
.btn-ghost,
.btn-primary,
.btn-approve-sm {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.8125rem;
  font-weight: 600;
  padding: 0.5rem 0.85rem;
  border-radius: 0.5rem;
  cursor: pointer;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
}
.btn-primary {
  background: #2663a3;
  color: #fff;
  border-color: transparent;
}
.btn-approve-sm {
  font-size: 0.75rem;
  color: #047857;
  background: #ecfdf5;
  border-color: #a7f3d0;
}
.text-link {
  color: #2663a3;
  font-weight: 600;
  text-decoration: underline;
}
.status-pill {
  font-size: 0.625rem;
  font-weight: 600;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
}
.st-neutral {
  background: #f1f5f9;
  color: #64748b;
}
.st-proposed {
  background: #fffbeb;
  color: #b45309;
}
.st-approved {
  background: #ecfdf5;
  color: #047857;
}
.st-draft {
  background: #f8fafc;
  color: #475569;
}
.st-rejected {
  background: #fef2f2;
  color: #b91c1c;
}
</style>
