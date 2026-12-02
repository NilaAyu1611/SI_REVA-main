<template>
  <div class="dash-charts" aria-live="polite">
    <div class="dash-charts__grid">
      <article class="dash-charts__card dash-charts__card--full dash-charts__card--distribution">
        <header class="dash-charts__head dash-charts__head--tight">
          <h3 class="dash-charts__title">Distribusi Capaian Indikator Kinerja</h3>
          <p class="dash-charts__sub dash-charts__sub--meta">
            {{ ikuChartSubtitle }}
          </p>
        </header>
        <div class="dash-charts__split dash-charts__split--donut">
          <div class="dash-charts__viz dash-charts__viz--donut">
            <apexchart
              v-if="ikuChartReady"
              type="donut"
              height="240"
              :series="ikuDonutSeries"
              :options="ikuDonutOptions"
              @click="onIkuDonutChartClick"
            />
            <div v-else class="dash-charts__placeholder dash-charts__placeholder--sm">Memuat…</div>
          </div>
          <div v-if="ikuChartReady" class="dash-charts__donut-side">
            <ul class="dash-iku-legend" aria-label="Legenda distribusi capaian">
              <li v-for="row in ikuLegendRows" :key="row.key">
                <button
                  type="button"
                  class="dash-iku-legend__btn"
                  :class="{
                    'dash-iku-legend__btn--active': row.key === 'ok' && tercapaiPanelOpen,
                  }"
                  :aria-expanded="row.key === 'ok' ? tercapaiPanelOpen : undefined"
                  :disabled="row.key === 'ok' && row.count <= 0"
                  @click="onIkuLegendClick(row.key)"
                >
                  <span class="dash-iku-legend__dot" :style="{ background: row.color }" />
                  <span class="dash-iku-legend__text">{{ row.label }}</span>
                  <span class="dash-iku-legend__nums">{{ row.count }} · {{ row.pct }}</span>
                </button>
              </li>
            </ul>
            <div
              v-if="tercapaiPanelOpen && ikuTercapaiLegendCount > 0"
              class="dash-iku-tercapai-src"
              aria-label="Daftar indikator tercapai"
            >
              <div class="dash-iku-tercapai-src__head">
                <p class="dash-iku-tercapai-src__title">
                  Indikator tercapai ({{ ikuTercapaiList.length }})
                </p>
                <button type="button" class="dash-iku-tercapai-src__close" @click="tercapaiPanelOpen = false">
                  Tutup
                </button>
              </div>
              <ul
                v-if="ikuTercapaiList.length"
                class="dash-iku-tercapai-src__list"
                :class="{ 'dash-iku-tercapai-src__list--scroll': ikuTercapaiList.length > TERCAPAI_SCROLL_THRESHOLD }"
              >
                <li v-for="(row, idx) in ikuTercapaiList" :key="`${row.iku}-${idx}`">
                  <span class="dash-iku-tercapai-src__name">{{ row.iku }}</span>
                  <span class="dash-iku-tercapai-src__meta">
                    <span
                      class="dash-iku-tercapai-src__pct"
                      :style="{ color: IKU_STATUS_COLORS.tercapai }"
                    >{{ row.capaian }}</span>
                    · {{ row.unitLabel }}
                  </span>
                </li>
              </ul>
              <p v-else class="dash-iku-tercapai-src__empty">
                Rincian indikator belum tersedia. Gunakan tabel di bawah untuk daftar lengkap.
              </p>
            </div>
          </div>
        </div>
      </article>

      <div class="dash-charts__unit-toolbar">
        <span class="dash-charts__unit-toolbar-label">Urutan unit kerja</span>
        <div class="dash-charts__unit-sort-wrap">
          <select
            :value="unitSort"
            class="dash-charts__unit-sort"
            aria-label="Urutan capaian unit kerja"
            @change="onUnitSortChange"
          >
            <option value="tertinggi">Capaian tertinggi</option>
            <option value="terendah">Capaian terendah</option>
          </select>
          <IconChevronDown class="dash-charts__unit-sort-chevron" :size="14" aria-hidden="true" />
        </div>
      </div>

      <!-- Capaian unit kerja -->
      <article class="dash-charts__card dash-charts__card--full dash-charts__card--bar">
        <header class="dash-charts__head dash-charts__head--tight">
          <h3 class="dash-charts__title">Capaian per unit kerja</h3>
          <p class="dash-charts__sub dash-charts__sub--meta">
            <span class="dash-charts__click-hint">Klik progres pada setiap unit untuk melihat detailnya.</span>
            <span v-if="showAllUnits && unitPreview.length > 6"> Geser ke bawah untuk melihat semua unit.</span>
          </p>
        </header>
        <div class="dash-charts__canvas dash-charts__canvas--bar" :class="{ 'dash-charts__canvas--scroll': showAllUnits }">
          <template v-if="unitChartReady && unitPreview.length">
            <ul class="dash-unit-bars dash-unit-bars--mobile" aria-label="Capaian unit kerja">
              <li
                v-for="u in unitPreview"
                :key="u.name"
                class="dash-unit-bars__row"
                role="button"
                tabindex="0"
                :aria-label="`Buka grafik tren ${u.name}, capaian ${formatUnitPct(u.value)}`"
                @click="emit('openUnitSeries', u)"
                @keydown.enter.prevent="emit('openUnitSeries', u)"
              >
                <p class="dash-unit-bars__name">{{ u.name }}</p>
                <div class="dash-unit-bars__track" aria-hidden="true">
                  <div
                    class="dash-unit-bars__fill"
                    :style="unitBarFillStyle(u.value)"
                  />
                </div>
                <p class="dash-unit-bars__pct">{{ formatUnitPct(u.value) }}</p>
              </li>
            </ul>
            <div class="dash-unit-bars--desktop">
              <apexchart
                type="bar"
                :height="unitChartHeight"
                :series="unitSeries"
                :options="unitOptions"
                @click="onUnitBarChartClick"
              />
            </div>
          </template>
          <div v-else-if="!unitChartReady" class="dash-charts__placeholder">
            Memuat grafik…
          </div>
          <p v-else class="dash-charts__empty">
            Belum ada data capaian per unit untuk tahun {{ tahun }}.
          </p>
        </div>
      </article>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, shallowRef, watch } from 'vue'
import { IconChevronDown } from '@tabler/icons-vue'
import {
  capaianPctStatusColor,
  capaianPctStatusLabel,
  IKU_STATUS_COLORS,
  ikuStatusBreakdown,
} from '@/utils/dashboardIkuStatus'

const emit = defineEmits<{
  openUnitSeries: [UnitRow]
  'update:unitSort': ['tertinggi' | 'terendah']
  /** Gulir ke tabel IKU prioritas di halaman yang sama (tanpa filter duplikat). */
  scrollToIkuPrioritas: []
}>()

const TERCAPAI_SCROLL_THRESHOLD = 6
const tercapaiPanelOpen = ref(false)

type IkuLegendKey = 'ok' | 'warn' | 'bad'

type UnitRow = { name: string; value: number }
const props = withDefaults(
  defineProps<{
    stats: Record<string, unknown> | null | undefined
    tahun: number
    showSs?: boolean
    showSp?: boolean
    showSk?: boolean
    showAllUnits?: boolean
    unitPreviewLimit?: number
    unitSort?: 'tertinggi' | 'terendah'
  }>(),
  {
    showSs: true,
    showSp: true,
    showSk: true,
    unitPreviewLimit: 3,
    unitSort: 'tertinggi',
  },
)

const apexReady = shallowRef(false)

onMounted(() => {
  apexReady.value = typeof window !== 'undefined'
})

function onUnitSortChange(e: Event) {
  const v = (e.target as HTMLSelectElement).value
  if (v === 'tertinggi' || v === 'terendah') emit('update:unitSort', v)
}

const ikuChartReady = computed(() => apexReady.value && !!props.stats)
const unitChartReady = ikuChartReady

const num = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

/** Donat distribusi capaian IKU (sumber sama tabel IKU prioritas). */
const ikuBreakdown = computed(() => ikuStatusBreakdown(props.stats ?? null))

const ikuChartSubtitle = computed(() => {
  const th = props.tahun
  const { total } = ikuBreakdown.value
  if (total <= 0) {
    return `Tahun ${th} — belum ada indikator terlapor.`
  }
  return `Tahun ${th} — ${total} indikator kinerja`
})

type IkuTercapaiApiRow = {
  iku?: string
  unit?: string
  level?: string
  capaian?: string
}

const ikuTercapaiList = computed(() => {
  const list = (props.stats?.ikuTercapai as IkuTercapaiApiRow[] | undefined) ?? []
  return list.map((r) => ({
    iku: String(r.iku ?? '—').trim(),
    unitLabel: String(r.unit ?? '—').trim(),
    capaian: String(r.capaian ?? '').trim() || '—',
  }))
})

const ikuTercapaiLegendCount = computed(() => ikuBreakdown.value.tercapai)

let lastChartNavAt = 0
function chartNavGuard(): boolean {
  const now = Date.now()
  if (now - lastChartNavAt < 380) return false
  lastChartNavAt = now
  return true
}

function onIkuLegendClick(key: IkuLegendKey) {
  if (key === 'ok') {
    if (ikuTercapaiLegendCount.value <= 0) return
    tercapaiPanelOpen.value = !tercapaiPanelOpen.value
    return
  }
  if (key === 'warn' || key === 'bad') {
    tercapaiPanelOpen.value = false
    emit('scrollToIkuPrioritas')
  }
}

function resolvePieSliceIndex(config: {
  dataPointIndex?: number
  seriesIndex?: number
}): number | null {
  const direct = config?.dataPointIndex
  if (direct != null && direct >= 0 && direct <= 2) return direct
  const series = config?.seriesIndex
  if (series != null && series >= 0 && series <= 2) return series
  return null
}

function handleDonutSliceNavigation(idx: number | null) {
  if (idx == null || idx < 0 || idx > 2) return
  if (!chartNavGuard()) return
  const keys: IkuLegendKey[] = ['ok', 'warn', 'bad']
  onIkuLegendClick(keys[idx])
}

function onIkuDonutChartClick(
  _e: unknown,
  _ctx: unknown,
  config: { dataPointIndex?: number; seriesIndex?: number },
) {
  handleDonutSliceNavigation(resolvePieSliceIndex(config))
}

function onUnitBarChartClick(
  _e: unknown,
  _ctx: unknown,
  config: { dataPointIndex?: number },
) {
  if (!chartNavGuard()) return
  const idx = config?.dataPointIndex
  if (idx == null || idx < 0) return
  const row = unitPreview.value[idx]
  if (row) emit('openUnitSeries', row)
}

function donutSlicePercent(slice: number, sum: number): string {
  if (sum <= 0) return '0%'
  return `${Math.round((slice / sum) * 100)}%`
}

const ikuDonutSeries = computed(() => {
  const { tercapai, belum, perlu } = ikuBreakdown.value
  return [tercapai, perlu, belum]
})

const ikuLegendRows = computed(() => {
  const { tercapai, belum, perlu } = ikuBreakdown.value
  const sum = tercapai + perlu + belum || 1
  return [
    {
      key: 'ok',
      label: 'Tercapai',
      range: '≥100%',
      count: tercapai,
      pct: donutSlicePercent(tercapai, sum),
      color: IKU_STATUS_COLORS.tercapai,
    },
    {
      key: 'warn',
      label: 'Perlu Akselerasi',
      range: '80,1–99,99%',
      count: perlu,
      pct: donutSlicePercent(perlu, sum),
      color: IKU_STATUS_COLORS.perlu,
    },
    {
      key: 'bad',
      label: 'Belum Tercapai',
      range: '≤80%',
      count: belum,
      pct: donutSlicePercent(belum, sum),
      color: IKU_STATUS_COLORS.belum,
    },
  ]
})

const ikuDonutCenterCount = computed(() => ikuBreakdown.value.total)

function buildIkuDonutOptions(center: number) {
  return {
    chart: {
      fontFamily: 'inherit, system-ui, sans-serif',
      animations: { speed: 400 },
      selection: { enabled: false },
      toolbar: { show: false },
      events: {
        click: (
          _e: unknown,
          _ctx: unknown,
          config: { dataPointIndex?: number; seriesIndex?: number },
        ) => {
          handleDonutSliceNavigation(resolvePieSliceIndex(config))
        },
      },
    },
    labels: ['Tercapai', 'Perlu Akselerasi', 'Belum Tercapai'],
    colors: [IKU_STATUS_COLORS.tercapai, IKU_STATUS_COLORS.perlu, IKU_STATUS_COLORS.belum],
    stroke: { show: true, width: 2, colors: ['#fff'] },
    states: {
      active: { filter: { type: 'none' } },
      hover: { filter: { type: 'lighten', value: 0.06 } },
    },
    plotOptions: {
      pie: {
        expandOnClick: false,
        customScale: 1,
        donut: {
          size: '72%',
          labels: {
            show: true,
            name: { show: false },
            value: { show: false },
            total: {
              show: true,
              showAlways: true,
              label: 'IKU',
              fontSize: '9px',
              fontWeight: 600,
              color: '#94a3b8',
              formatter: () => String(center),
            },
          },
        },
      },
    },
    dataLabels: { enabled: false },
    legend: { show: false },
    tooltip: {
      enabled: true,
      intersect: false,
      shared: false,
      followCursor: false,
      hideEmptySeries: true,
      y: {
        title: {
          formatter: () => '',
        },
        formatter: (_v: number, opts: { seriesIndex: number }) => {
          const row = ikuLegendRows.value[opts.seriesIndex]
          if (!row) return ''
          return `${row.label}: ${row.count} IKU · ${row.pct}`
        },
      },
    },
  }
}

const ikuDonutOptions = shallowRef(buildIkuDonutOptions(0))

watch(
  ikuDonutCenterCount,
  (center) => {
    ikuDonutOptions.value = buildIkuDonutOptions(center)
  },
  { immediate: true },
)

const allUnitsRaw = computed(() => (props.stats?.capaianUnit as UnitRow[] | undefined) ?? [])

/** Semua unit dalam kelompok (termasuk induk & baris 0%), urutan dari API. */
const sortedUnitsAll = computed(() => {
  const copy = [...allUnitsRaw.value]
  copy.sort((a, b) =>
    props.unitSort === 'tertinggi' ? b.value - a.value : a.value - b.value,
  )
  return copy
})

const unitPreview = computed(() =>
  props.showAllUnits ? sortedUnitsAll.value : sortedUnitsAll.value.slice(0, props.unitPreviewLimit),
)

const unitChartMax = computed(() => {
  const max = unitPreview.value.reduce((highest, unit) => {
    const value = Number(unit.value)
    return Number.isFinite(value) ? Math.max(highest, value) : highest
  }, 100)
  return Math.ceil(max / 20) * 20
})

function formatUnitPct(v: number): string {
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return `${Math.round(n * 100) / 100}%`
}

function unitBarWidth(v: number) {
  const value = Number(v)
  const n = Number.isFinite(value) ? Math.max(0, value) / unitChartMax.value * 100 : 0
  if (n <= 0) return '4%'
  return `${n}%`
}

function unitBarFillStyle(v: number) {
  return {
    width: unitBarWidth(v),
    backgroundColor: capaianPctStatusColor(v),
  }
}

const unitChartHeight = computed(() => Math.max(152, unitPreview.value.length * 54 + 56))

const unitSeries = computed(() => [
  {
    name: 'Capaian',
    data: unitPreview.value.map((u) => {
      const value = Number(u.value)
      return Number.isFinite(value) ? Math.max(0, value) : 0
    }),
  },
])

function buildUnitOptions() {
  const labels = unitPreview.value.map((u) => u.name)
  return {
    chart: {
      type: 'bar',
      toolbar: { show: false },
      fontFamily: 'inherit, system-ui, sans-serif',
      animations: { speed: 350 },
      parentHeightOffset: 0,
      selection: { enabled: false },
      events: {
        click: (
          _e: unknown,
          _ctx: unknown,
          config: { dataPointIndex?: number },
        ) => {
          onUnitBarChartClick(_e, _ctx, config)
        },
      },
    },
    states: {
      active: { filter: { type: 'none' } },
      hover: { filter: { type: 'lighten', value: 0.05 } },
    },
    plotOptions: {
      bar: {
        horizontal: true,
        borderRadius: 5,
        barHeight: '44%',
        distributed: true,
        dataLabels: { position: 'center' },
      },
    },
    colors: unitPreview.value.map((u) => capaianPctStatusColor(u.value)),
    dataLabels: {
      enabled: true,
      formatter: (_val: number, opts: { dataPointIndex: number }) =>
        formatUnitPct(unitPreview.value[opts.dataPointIndex]?.value ?? 0),
      style: {
        fontSize: '11px',
        fontWeight: 700,
        colors: ['#fff'],
      },
      dropShadow: { enabled: false },
    },
    xaxis: {
      categories: labels,
      min: 0,
      max: unitChartMax.value,
      tickAmount: 10,
      labels: {
        style: { fontSize: '10px', fontWeight: 600, colors: '#64748b' },
        formatter: (v: string) => {
          const n = Number(v)
          return Number.isFinite(n) ? `${Math.round(n)}%` : String(v)
        },
      },
      axisBorder: { show: true, color: '#e2e8f0' },
      axisTicks: { show: true, color: '#e2e8f0' },
    },
    yaxis: {
      labels: {
        align: 'right',
        maxWidth: 268,
        offsetX: -20,
        style: {
          fontSize: '11px',
          fontWeight: 600,
          colors: ['#334155'],
          cssClass: 'dash-unit-y-label',
        },
      },
      axisBorder: { show: false },
      axisTicks: { show: false },
    },
    grid: {
      borderColor: '#eef2f6',
      strokeDashArray: 4,
      padding: { left: 20, right: 12, top: 8, bottom: 4 },
      xaxis: { lines: { show: true } },
      yaxis: { lines: { show: false } },
    },
    responsive: [
      {
        breakpoint: 900,
        options: {
          plotOptions: {
            bar: {
              barHeight: '52%',
            },
          },
          yaxis: {
            labels: {
              maxWidth: 200,
              style: { fontSize: '10px' },
            },
          },
          grid: {
            padding: { left: 12, right: 10 },
          },
        },
      },
    ],
    tooltip: {
      custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
        const esc = (s: string) =>
          s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        const name = esc(labels[dataPointIndex] ?? 'Unit')
        const raw = unitPreview.value[dataPointIndex]?.value ?? 0
        const status = capaianPctStatusLabel(raw)
        const dot = capaianPctStatusColor(raw)
        return `<div style="padding:6px 8px;font-size:11px;line-height:1.45;color:#334155"><strong style="font-weight:700;color:#1e293b">${name}</strong><br/><span style="display:inline-block;width:7px;height:7px;border-radius:50%;background:${dot};margin-right:5px;vertical-align:middle"></span>Capaian: ${formatUnitPct(raw)} · ${status}</div>`
      },
    },
    legend: { show: false },
  }
}

const unitOptions = shallowRef(buildUnitOptions())

watch(
  unitPreview,
  () => {
    unitOptions.value = buildUnitOptions()
  },
  { deep: true },
)

</script>

<style scoped>
.dash-charts__grid {
  display: grid;
  gap: 1rem;
}

.dash-charts__pair {
  grid-column: 1 / -1;
  display: grid;
  grid-template-columns: 1fr;
  background: #fff;
  border: 1px solid #e8edf2;
  border-radius: 0.5rem;
  overflow: hidden;
}

@media (min-width: 960px) {
  .dash-charts__pair {
    grid-template-columns: 1fr 1fr;
  }
}

.dash-charts__pair .dash-charts__card--inset {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.dash-charts__pair .dash-charts__split {
  flex: 1;
}

.dash-charts__card {
  background: #fff;
  border: 1px solid #e8edf2;
  border-radius: 0.5rem;
  padding: 0.85rem 0.9rem 0.75rem;
  box-shadow: none;
}

.dash-charts__card--inset {
  border: none;
  border-radius: 0;
  padding: 0.85rem 0.85rem 0.75rem;
}

.dash-charts__pair .dash-charts__card--inset + .dash-charts__card--inset {
  border-top: 1px solid #f1f5f9;
}

@media (min-width: 960px) {
  .dash-charts__pair .dash-charts__card--inset + .dash-charts__card--inset {
    border-top: none;
    border-left: 1px solid #f1f5f9;
  }
}

.dash-charts__card--full {
  grid-column: 1 / -1;
}

.dash-charts__card--bar {
  padding: 0.9rem 0.95rem 0.85rem;
}

.dash-charts__card--distribution {
  padding: 0.95rem 1rem 0.9rem;
}

.dash-charts__sub--ambang {
  margin-top: 0.35rem;
  max-width: 42rem;
  line-height: 1.5;
}

.dash-charts__donut-side {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  flex: 1 1 14rem;
  width: min(100%, 22rem);
}

.dash-iku-legend__btn {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.35rem 0.5rem;
  width: 100%;
  padding: 0.35rem 0.4rem;
  margin: -0.15rem 0;
  border: 1px solid transparent;
  border-radius: 0.4rem;
  background: transparent;
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}

.dash-iku-legend__btn:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #e2e8f0;
}

.dash-iku-legend__btn--active {
  background: #f0fdf4;
  border-color: #bbf7d0;
}

.dash-iku-legend__btn:disabled {
  opacity: 0.45;
  cursor: default;
}

.dash-iku-tercapai-src {
  padding: 0.55rem 0.65rem;
  border-radius: 0.45rem;
  border: 1px solid #bbf7d0;
  background: #f0fdf4;
}

.dash-iku-tercapai-src__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.4rem;
}

.dash-iku-tercapai-src__title {
  margin: 0;
  flex: 1;
  font-size: 0.625rem;
  font-weight: 700;
  line-height: 1.45;
  color: #166534;
}

.dash-iku-tercapai-src__close {
  flex-shrink: 0;
  border: none;
  background: transparent;
  font-size: 0.625rem;
  font-weight: 700;
  color: #15803d;
  cursor: pointer;
  text-decoration: underline;
  padding: 0;
}

.dash-iku-tercapai-src__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.dash-iku-tercapai-src__list--scroll {
  max-height: 11.5rem;
  overflow-y: auto;
  padding-right: 0.25rem;
  scrollbar-width: thin;
}

.dash-iku-tercapai-src__pct {
  font-weight: 700;
}

.dash-iku-tercapai-src__empty {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 500;
  line-height: 1.45;
  color: #166534;
}

.dash-charts__viz--donut :deep(.apexcharts-pie-series path),
.dash-charts__canvas--bar :deep(.apexcharts-bar-area) {
  cursor: pointer;
}

.dash-iku-tercapai-src__list li {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
}

.dash-iku-tercapai-src__name {
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.35;
  color: #14532d;
}

.dash-iku-tercapai-src__meta {
  font-size: 0.625rem;
  font-weight: 500;
  color: #15803d;
}


.dash-charts__split--donut {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 1.25rem 2rem;
}

@media (min-width: 720px) {
  .dash-charts__split--donut {
    justify-content: flex-start;
    padding-left: 0.25rem;
  }
}

.dash-charts__unit-toolbar {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem 0.75rem;
  margin: 0.35rem 0 0.15rem;
  padding: 0.25rem 0.15rem;
}

@media (max-width: 639px) {
  .dash-charts__unit-toolbar {
    flex-direction: column;
    align-items: stretch;
    justify-content: flex-start;
  }

  .dash-charts__unit-sort-wrap {
    width: 100%;
    min-width: 0;
  }
}

.dash-charts__unit-toolbar-label {
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #64748b;
}

.dash-charts__unit-sort-wrap {
  position: relative;
  min-width: 11.5rem;
}

.dash-charts__unit-sort {
  appearance: none;
  width: 100%;
  padding: 0.45rem 2rem 0.45rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
  cursor: pointer;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.05);
}

.dash-charts__unit-sort:focus {
  outline: none;
  border-color: #2c78c8;
  box-shadow: 0 0 0 2px rgba(44, 120, 200, 0.2);
}

.dash-charts__unit-sort-chevron {
  position: absolute;
  right: 0.5rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  pointer-events: none;
}

.dash-charts__head {
  margin-bottom: 0.65rem;
}

.dash-charts__head--tight {
  margin-bottom: 0.6rem;
}

.dash-charts__head--row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
}

.dash-charts__title {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #1e293b;
  letter-spacing: 0.01em;
}

.dash-charts__sub {
  margin-top: 0.4rem;
  font-size: 0.6875rem;
  font-weight: 500;
  color: #64748b;
  line-height: 1.5;
}

.dash-charts__link {
  display: inline-block;
  margin-top: 0.35rem;
  padding: 0;
  border: none;
  background: none;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #1d5691;
  cursor: pointer;
  text-align: left;
}

.dash-charts__link:hover {
  text-decoration: underline;
}

.dash-charts__sub--highlight {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #334155;
}

.dash-charts__sub--meta {
  margin-top: 0.5rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #94a3b8;
  line-height: 1.45;
}

.dash-charts__em {
  font-weight: 800;
  color: #334155;
}

.dash-charts__split {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.65rem;
  padding: 0.35rem 0 0.4rem;
}

@media (min-width: 480px) {
  .dash-charts__split {
    flex-direction: row;
    align-items: center;
    justify-content: center;
    gap: 0.85rem 1rem;
  }
}

.dash-charts__viz {
  flex: 0 0 auto;
  width: 260px;
  max-width: 100%;
  line-height: 0;
}

.dash-charts__viz--donut {
  width: 228px;
}

.dash-charts__viz :deep(.apexcharts-canvas),
.dash-charts__viz :deep(svg) {
  margin: 0 auto;
}

.dash-charts__canvas {
  min-height: 0;
}

.dash-charts__click-hint {
  font-weight: 600;
  color: #1d5691;
}

.dash-charts__canvas--bar {
  padding: 0.35rem 0.15rem 0.25rem;
  min-height: 7.5rem;
}

.dash-charts__canvas--scroll {
  max-height: 26rem;
  overflow-y: auto;
}

.dash-charts__canvas--bar :deep(.dash-unit-y-label) {
  text-anchor: end;
}

.dash-unit-bars {
  list-style: none;
  margin: 0;
  padding: 0;
}

.dash-unit-bars--mobile {
  display: flex;
  flex-direction: column;
  gap: 0;
}

.dash-unit-bars--desktop {
  display: none;
  width: 100%;
  cursor: pointer;
}

@media (min-width: 640px) {
  .dash-unit-bars--mobile {
    display: none;
  }

  .dash-unit-bars--desktop {
    display: block;
  }
}

.dash-unit-bars__row {
  padding: 0.7rem 0.15rem;
  border-bottom: 1px solid #f1f5f9;
  cursor: pointer;
  border-radius: 0.35rem;
  transition: background 0.15s ease;
}

.dash-unit-bars__row:last-child {
  border-bottom: none;
}

.dash-unit-bars__row:active,
.dash-unit-bars__row:focus-visible {
  outline: none;
  background: #f8fafc;
}

.dash-unit-bars__name {
  margin: 0 0 0.4rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #334155;
  line-height: 1.4;
  word-break: break-word;
}

.dash-unit-bars__track {
  height: 0.7rem;
  border-radius: 999px;
  background: #e8edf2;
  overflow: hidden;
}

.dash-unit-bars__fill {
  height: 100%;
  border-radius: 999px;
  min-width: 3px;
}

.dash-unit-bars__pct {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  font-weight: 800;
  color: #475569;
  font-variant-numeric: tabular-nums;
}

.dash-charts__canvas--bar :deep(.apexcharts-gridlines-horizontal line) {
  stroke: #eef2f6;
}

.dash-sasaran-legend,
.dash-iku-legend {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.dash-sasaran-legend {
  flex: 0 0 auto;
  width: min(100%, 12.5rem);
  padding: 0;
  border-top: none;
}

@media (max-width: 479px) {
  .dash-sasaran-legend {
    width: 100%;
    max-width: 16rem;
    padding-top: 0.35rem;
    border-top: 1px solid #f1f5f9;
  }
}

.dash-sasaran-legend li {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.35rem 0.5rem;
  font-size: 0.75rem;
  color: #334155;
}

.dash-iku-legend li {
  display: block;
  font-size: 0.75rem;
  color: #334155;
}

.dash-sasaran-legend__dot,
.dash-iku-legend__dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  flex-shrink: 0;
}

.dash-sasaran-legend__text {
  font-weight: 600;
  font-size: 0.6875rem;
  color: #475569;
}

.dash-iku-legend__text {
  font-weight: 600;
  font-size: 0.6875rem;
  color: #475569;
  min-width: 0;
}

.dash-iku-footnote {
  width: 100%;
  max-width: 320px;
  margin: 0;
  padding: 0.65rem 0.75rem;
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.45;
  color: #475569;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  text-align: left;
}

.dash-sasaran-legend__val {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}

.dash-iku-legend {
  flex: 0 0 auto;
  width: min(100%, 100%);
}

@media (max-width: 479px) {
  .dash-iku-legend {
    width: 100%;
    max-width: 16rem;
    padding-top: 0.35rem;
    border-top: 1px solid #f1f5f9;
  }
}

.dash-iku-legend__nums {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.dash-charts__viz--donut :deep(.apexcharts-tooltip) {
  pointer-events: none;
}

.dash-charts__canvas--donut :deep(.apexcharts-datalabel-label) {
  font-weight: 600 !important;
  fill: #64748b !important;
}

.dash-charts__canvas--donut :deep(.apexcharts-datalabel-value) {
  font-size: 1.0625rem !important;
  font-weight: 700 !important;
  fill: #1e293b !important;
}

.dash-charts__placeholder,
.dash-charts__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 140px;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #94a3b8;
  letter-spacing: 0.04em;
}

.dash-charts__placeholder--sm {
  min-height: 120px;
}
</style>