<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="dash-unit-series-backdrop"
      role="dialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      @click.self="emit('close')"
    >
      <div class="dash-unit-series-card dash-unit-series-card--wide">
        <header class="dash-unit-series-card__head">
          <div class="dash-unit-series-card__titles">
            <h2 :id="titleId" class="dash-unit-series-card__title">{{ unitName }}</h2>
            <p class="dash-unit-series-card__sub">
              Sasaran &amp; indikator · Renstra (abu), PK (hijau), realisasi (oranye) · pemantauan disetujui
            </p>
          </div>
          <div class="dash-unit-series-card__tools">
            <label class="dash-unit-series-card__mode">
              <span class="sr-only">Rentang waktu</span>
              <select v-model="mode" class="dash-unit-series-card__select">
                <option value="triwulan">Per triwulan</option>
                <option value="tahun">Per tahun (Renstra)</option>
              </select>
            </label>
            <button type="button" class="dash-unit-series-card__close" @click="emit('close')">
              Tutup
            </button>
          </div>
        </header>

        <div v-if="ringkasan && !pending" class="dash-unit-ringkasan">
          <div class="dash-unit-ringkasan__chip dash-unit-ringkasan__chip--pk">
            <span class="dash-unit-ringkasan__val">{{ fmtPct(ringkasan.rataCapaianPkPct) }}</span>
            <span class="dash-unit-ringkasan__lbl">Rata-rata terhadap target PK</span>
          </div>
          <div class="dash-unit-ringkasan__chip dash-unit-ringkasan__chip--renstra">
            <span class="dash-unit-ringkasan__val">{{ fmtPct(ringkasan.rataCapaianRenstraPct) }}</span>
            <span class="dash-unit-ringkasan__lbl">Rata-rata terhadap target Renstra</span>
          </div>
          <div class="dash-unit-ringkasan__chip dash-unit-ringkasan__chip--neutral">
            <span class="dash-unit-ringkasan__val">
              {{ ringkasan.laporDisetujui }}/{{ ringkasan.totalIndikator }}
            </span>
            <span class="dash-unit-ringkasan__lbl">Indikator sudah lapor &amp; disetujui</span>
          </div>
        </div>

        <p class="dash-unit-series-card__hint">
          <template v-if="mode === 'triwulan'">
            Tahun {{ tahun }} · hanya IKU dengan PK atau pemantauan diajukan/disetujui · realisasi &amp; PK TW
            dari laporan disetujui
          </template>
          <template v-else>
            Periode Renstra {{ periodeLabel }} · target Renstra dari master · PK &amp; realisasi per tahun dari
            laporan <strong>TW IV</strong> yang disetujui
          </template>
        </p>

        <ul class="dash-unit-series-legend dash-unit-series-legend--top" aria-hidden="true">
          <li v-for="row in legendRows" :key="row.key">
            <span
              class="dash-unit-series-legend__swatch"
              :class="{
                'dash-unit-series-legend__swatch--thick': row.thick,
                'dash-unit-series-legend__swatch--dashed': row.dashed,
                'dash-unit-series-legend__swatch--fill': row.fill,
              }"
              :style="{ '--swatch-color': row.color }"
            />
            <span class="dash-unit-series-legend__label">{{ row.label }}</span>
          </li>
        </ul>

        <div class="dash-unit-drill__body">
          <div v-if="pending" class="dash-unit-series-card__state">Memuat indikator unit…</div>
          <p v-else-if="loadError" class="dash-unit-series-card__state dash-unit-series-card__state--error">
            Gagal memuat data unit dari server. Pastikan backend (8081) aktif, lalu coba lagi.
          </p>
          <p v-else-if="!sasaranList.length" class="dash-unit-series-card__state">
            Belum ada indikator yang diajukan atau disetujui pada tahun {{ tahun }}.
          </p>
          <template v-else>
            <section
              v-for="(sas, si) in sasaranList"
              :key="`${sas.level}-${sas.kode}-${si}`"
              class="dash-unit-sasaran"
            >
              <header class="dash-unit-sasaran__head">
                <span class="dash-unit-sasaran__kode">{{ sas.kode }}</span>
                <h3 class="dash-unit-sasaran__nama">{{ sas.nama }}</h3>
              </header>
              <div class="dash-unit-iku-grid">
                <article
                  v-for="ind in sas.indikator"
                  :key="`${ind.level}-${ind.id}`"
                  class="dash-unit-iku-card"
                  :data-iku-id="ind.id"
                  :ref="(el) => registerIkuEl(el as Element | null, ind.id)"
                >
                  <div class="dash-unit-iku-card__top">
                    <span class="dash-unit-iku-card__kode">{{ ind.kode }}</span>
                    <span
                      class="dash-unit-iku-card__badge"
                      :class="
                        ind.statusLaporan === 'disetujui'
                          ? 'dash-unit-iku-card__badge--ok'
                          : 'dash-unit-iku-card__badge--proposed'
                      "
                    >
                      {{ ind.statusLaporan === 'disetujui' ? 'Disetujui' : 'Diajukan' }}
                    </span>
                  </div>
                  <p class="dash-unit-iku-card__nama">{{ ind.nama }}</p>
                  <DashboardUnitIkuSparkline
                    :labels="labels"
                    :target-renstra="ind.targetRenstra"
                    :target-pk="ind.targetPk"
                    :realisasi="ind.realisasi"
                    :visible="visibleIkuIds.has(ind.id)"
                  />
                  <div class="dash-unit-iku-card__foot">
                    <span v-if="ind.capaianPkPct > 0" class="dash-unit-iku-pill dash-unit-iku-pill--pk">
                      {{ fmtPct(ind.capaianPkPct) }} PK
                    </span>
                    <span
                      v-if="ind.capaianRenstraPct > 0"
                      class="dash-unit-iku-pill dash-unit-iku-pill--renstra"
                    >
                      {{ fmtPct(ind.capaianRenstraPct) }} Renstra
                    </span>
                  </div>
                </article>
              </div>
            </section>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import DashboardUnitIkuSparkline from '@/components/UI/DashboardUnitIkuSparkline.vue'

const props = defineProps<{
  open: boolean
  unitName: string
  tahun: number
}>()

const emit = defineEmits<{ close: [] }>()

const titleId = useId()
const mode = shallowRef<'tahun' | 'triwulan'>('triwulan')

type IndikatorRow = {
  id: number
  level: string
  kode: string
  nama: string
  statusLaporan: string
  targetRenstra: number[]
  targetPk: number[]
  realisasi: number[]
  capaianPkPct: number
  capaianRenstraPct: number
}

type SasaranGroup = {
  level: string
  kode: string
  nama: string
  urut: number
  indikator: IndikatorRow[]
}

type DrilldownPayload = {
  error?: string
  labels?: string[]
  sasaran?: SasaranGroup[]
  ringkasan?: {
    rataCapaianPkPct?: number
    rataCapaianRenstraPct?: number
    laporDisetujui?: number
    totalIndikator?: number
  }
  periodeRenstra?: string
  tahun?: number
}

const payload = ref<DrilldownPayload | null>(null)
const pending = ref(false)
const loadError = ref(false)

async function loadDrilldown() {
  if (!props.open || !props.unitName.trim()) return
  pending.value = true
  loadError.value = false
  payload.value = null
  try {
    const data = await $fetch<DrilldownPayload>('/api/dashboard/unit-indicators', {
      query: {
        unitKerja: props.unitName.trim(),
        mode: mode.value,
        tahun: props.tahun,
      },
      timeout: 45_000,
    })
    if (data.error) {
      loadError.value = true
      payload.value = { sasaran: [], labels: [], ringkasan: { totalIndikator: 0, laporDisetujui: 0 } }
    } else {
      payload.value = data
    }
  } catch {
    loadError.value = true
    payload.value = { sasaran: [], labels: [], ringkasan: { totalIndikator: 0, laporDisetujui: 0 } }
  } finally {
    pending.value = false
    setupObserver()
  }
}

const labels = computed(() => payload.value?.labels ?? [])
const sasaranList = computed(() => payload.value?.sasaran ?? [])
const ringkasan = computed(() => payload.value?.ringkasan)

watch(
  () => [props.open, props.unitName, props.tahun, mode.value] as const,
  ([open]) => {
    if (open) void loadDrilldown()
  },
)

watch(sasaranList, () => {
  if (props.open) setupObserver()
})

const periodeLabel = computed(() => payload.value?.periodeRenstra ?? '2025–2029')

const legendRows = [
  { key: 'renstra', label: 'Target Renstra', color: '#64748b', thick: false, dashed: true, fill: false },
  { key: 'pk', label: 'Target PK', color: '#059669', thick: false, dashed: true, fill: true },
  { key: 'real', label: 'Realisasi', color: '#ea580c', thick: true, dashed: false, fill: false },
]

function fmtPct(n?: number) {
  const v = Number(n)
  if (!Number.isFinite(v) || v <= 0) return '—'
  const rounded = Math.round(v * 10) / 10
  return `${rounded}%`
}

const visibleIkuIds = ref(new Set<number>())
let observer: IntersectionObserver | null = null
const ikuEls = new Map<number, Element>()

function registerIkuEl(el: Element | null, id: number) {
  if (!el) {
    ikuEls.delete(id)
    return
  }
  ikuEls.set(id, el)
}

function setupObserver() {
  observer?.disconnect()
  const eager = new Set<number>()
  let n = 0
  for (const s of sasaranList.value) {
    for (const i of s.indikator) {
      if (n++ < 8) eager.add(i.id)
    }
  }
  visibleIkuIds.value = eager
  if (typeof IntersectionObserver === 'undefined') {
    sasaranList.value.forEach((s) => s.indikator.forEach((i) => visibleIkuIds.value.add(i.id)))
    return
  }
  observer = new IntersectionObserver(
    (entries) => {
      const next = new Set(visibleIkuIds.value)
      for (const entry of entries) {
        const id = Number((entry.target as HTMLElement).dataset.ikuId)
        if (!Number.isFinite(id)) continue
        if (entry.isIntersecting) next.add(id)
      }
      visibleIkuIds.value = next
    },
    { root: document.querySelector('.dash-unit-drill__body'), rootMargin: '80px', threshold: 0.05 },
  )
  requestAnimationFrame(() => {
    ikuEls.forEach((el) => observer?.observe(el))
  })
}

onMounted(() => {
  if (props.open) void loadDrilldown()
})

onBeforeUnmount(() => {
  observer?.disconnect()
})
</script>

<style scoped>
.dash-unit-series-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0.75rem;
  background: rgba(15, 23, 42, 0.48);
}

.dash-unit-series-card {
  width: min(1120px, 100%);
  max-height: min(92vh, 900px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  border-radius: 14px;
  background: #fff;
  box-shadow:
    0 24px 48px rgba(15, 23, 42, 0.18),
    0 0 0 1px rgba(148, 163, 184, 0.22);
}

.dash-unit-series-card--wide {
  width: min(1180px, 100%);
}

.dash-unit-series-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  padding: 1rem 1.25rem 0.5rem;
  border-bottom: 1px solid #f1f5f9;
}

.dash-unit-series-card__title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 700;
  color: #0f172a;
}

.dash-unit-series-card__sub {
  margin: 0.2rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
}

.dash-unit-series-card__tools {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.dash-unit-series-card__select {
  font-size: 0.8125rem;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  padding: 0.35rem 0.6rem;
  color: #334155;
}

.dash-unit-series-card__close {
  font-size: 0.8125rem;
  font-weight: 600;
  border-radius: 8px;
  border: 1px solid #e2e8f0;
  padding: 0.35rem 0.75rem;
  background: #fff;
  color: #475569;
  cursor: pointer;
}

.dash-unit-series-card__close:hover {
  background: #f8fafc;
}

.dash-unit-ringkasan {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.75rem 1.25rem 0;
}

.dash-unit-ringkasan__chip {
  flex: 1 1 160px;
  border-radius: 10px;
  padding: 0.5rem 0.75rem;
  border: 1px solid #e2e8f0;
}

.dash-unit-ringkasan__chip--pk {
  background: linear-gradient(135deg, #ecfdf5 0%, #f0fdf4 100%);
  border-color: #bbf7d0;
}

.dash-unit-ringkasan__chip--renstra {
  background: linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%);
}

.dash-unit-ringkasan__chip--neutral {
  background: #fff;
}

.dash-unit-ringkasan__val {
  display: block;
  font-size: 1.05rem;
  font-weight: 700;
  color: #0f172a;
}

.dash-unit-ringkasan__lbl {
  display: block;
  font-size: 0.68rem;
  color: #64748b;
  line-height: 1.35;
}

.dash-unit-series-card__hint {
  margin: 0.5rem 1.25rem 0;
  font-size: 0.75rem;
  color: #94a3b8;
}

.dash-unit-series-legend--top {
  padding: 0.35rem 1.25rem 0.5rem;
  margin: 0;
  border-bottom: none;
}

.dash-unit-series-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.65rem 1.25rem;
  list-style: none;
  border-bottom: 1px solid #f1f5f9;
}

.dash-unit-series-legend li {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.72rem;
  color: #64748b;
}

.dash-unit-series-legend__swatch {
  width: 22px;
  height: 0;
  border-top: 2px solid var(--swatch-color, #64748b);
}

.dash-unit-series-legend__swatch--thick {
  border-top-width: 3px;
}

.dash-unit-series-legend__swatch--dashed {
  border-top-style: dashed;
}

.dash-unit-series-legend__swatch--fill {
  width: 28px;
  height: 12px;
  border: none;
  border-top: 2px dashed var(--swatch-color, #059669);
  background: linear-gradient(
    180deg,
    rgb(16 185 129 / 0.16) 0%,
    rgb(110 231 183 / 0) 100%
  );
  border-radius: 3px;
}

.dash-unit-drill__body {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  padding: 0.85rem 1.25rem 1.25rem;
  -webkit-overflow-scrolling: touch;
}

.dash-unit-series-card__state {
  padding: 2rem 0.5rem;
  text-align: center;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #64748b;
}

.dash-unit-series-card__state--error {
  color: #b91c1c;
}

.dash-iku-spark {
  width: 100%;
  min-height: 148px;
}

.dash-iku-spark :deep(.apexcharts-canvas),
.dash-iku-spark :deep(svg) {
  width: 100% !important;
  max-width: 100%;
}

.dash-unit-sasaran {
  margin-bottom: 1.25rem;
}

.dash-unit-sasaran__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.5rem;
  margin-bottom: 0.65rem;
}

.dash-unit-sasaran__kode {
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  color: #059669;
  background: #ecfdf5;
  border-radius: 6px;
  padding: 0.15rem 0.45rem;
}

.dash-unit-sasaran__nama {
  margin: 0;
  flex: 1;
  min-width: 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.35;
}

.dash-unit-iku-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
  gap: 0.75rem;
}

.dash-unit-iku-card {
  border: 1px solid #e8edf3;
  border-radius: 12px;
  padding: 0.65rem 0.75rem 0.5rem;
  background: #fff;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
  transition: box-shadow 0.15s ease;
}

.dash-unit-iku-card:hover {
  box-shadow: 0 4px 12px rgba(15, 23, 42, 0.07);
}

.dash-unit-iku-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.dash-unit-iku-card__kode {
  font-size: 0.7rem;
  font-weight: 700;
  color: #0f172a;
}

.dash-unit-iku-card__badge {
  font-size: 0.62rem;
  font-weight: 600;
  border-radius: 999px;
  padding: 0.12rem 0.45rem;
}

.dash-unit-iku-card__badge--ok {
  background: #dcfce7;
  color: #166534;
}

.dash-unit-iku-card__badge--proposed {
  background: #fff7ed;
  color: #c2410c;
}

.dash-unit-iku-card__nama {
  margin: 0.35rem 0 0.25rem;
  font-size: 0.78rem;
  line-height: 1.35;
  color: #334155;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.dash-unit-iku-card__foot {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.35rem;
}

.dash-unit-iku-pill {
  font-size: 0.65rem;
  font-weight: 600;
  border-radius: 6px;
  padding: 0.12rem 0.4rem;
}

.dash-unit-iku-pill--pk {
  background: #ecfdf5;
  color: #047857;
}

.dash-unit-iku-pill--renstra {
  background: #f8fafc;
  color: #475569;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>