<template>
  <div
    class="dash-charts"
    :class="{ 'dash-charts--dim': loading }"
    aria-live="polite"
  >
    <div class="dash-charts__grid">
      <div class="dash-charts__pair">
        <!-- Capaian 3 sasaran — cincin radial -->
        <article class="dash-charts__card dash-charts__card--inset">
          <header class="dash-charts__head dash-charts__head--tight">
            <h3 class="dash-charts__title">Capaian sasaran</h3>
            <p class="dash-charts__sub">Capaian per tingkat sasaran SS · SP · SK.</p>
          </header>
          <div class="dash-charts__split dash-charts__split--radial">
            <div class="dash-charts__viz">
              <apexchart
                v-if="sasaranChartReady"
                type="radialBar"
                height="260"
                :series="sasaranRadialSeries"
                :options="sasaranRadialOptions"
              />
              <div v-else class="dash-charts__placeholder dash-charts__placeholder--sm">Memuat…</div>
            </div>
            <ul v-if="sasaranChartReady" class="dash-sasaran-legend" aria-hidden="true">
              <li v-for="item in sasaranLegendItems" :key="item.key">
                <span class="dash-sasaran-legend__dot" :style="{ background: item.color }" />
                <span class="dash-sasaran-legend__text">{{ item.label }}</span>
                <strong class="dash-sasaran-legend__val">{{ item.pctLabel }}</strong>
              </li>
            </ul>
          </div>
        </article>

        <!-- Status IKU -->
        <article class="dash-charts__card dash-charts__card--inset">
          <header class="dash-charts__head dash-charts__head--tight">
            <h3 class="dash-charts__title">Status indikator (SS · SP · SK)</h3>
            <p class="dash-charts__sub">{{ ikuStatusSubline }}</p>
          </header>
          <div class="dash-charts__split dash-charts__split--donut">
            <div class="dash-charts__viz dash-charts__viz--donut">
              <apexchart
                v-if="ikuChartReady"
                type="donut"
                height="228"
                :series="ikuDonutSeries"
                :options="ikuDonutOptions"
              />
              <div v-else class="dash-charts__placeholder dash-charts__placeholder--sm">Memuat…</div>
            </div>
            <ul v-if="ikuChartReady" class="dash-iku-legend">
              <li v-for="row in ikuLegendRows" :key="row.key">
                <span class="dash-iku-legend__dot" :style="{ background: row.color }" />
                <span class="dash-iku-legend__label">
                  <span class="dash-iku-legend__label-main">{{ row.label }}</span>
                </span>
                <span class="dash-iku-legend__nums">{{ row.count }} · {{ row.pct }}</span>
              </li>
            </ul>
          </div>
        </article>
      </div>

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
          <p class="dash-charts__sub">
            {{ unitCount }} unit dengan capaian terisi dari {{ unitTotalRegistered }} terdaftar
            <template v-if="unitCount > unitPreview.length">
              · pratinjau {{ unitPreview.length }} unit
            </template>
          </p>
          <p class="dash-charts__sub dash-charts__sub--meta">           
            <span class="dash-charts__click-hint">Klik progres pada setiap unit untuk melihat detailnya.</span>
          </p>
        </header>
        <div class="dash-charts__canvas dash-charts__canvas--bar">
          <template v-if="unitChartReady && unitPreview.length">
            <ul class="dash-unit-bars dash-unit-bars--mobile" aria-label="Pratinjau capaian unit kerja">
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
import { computed, onMounted, shallowRef } from 'vue'
import { IconChevronDown } from '@tabler/icons-vue'
import {
  capaianLevelRadialValue,
  formatLevelCapaianLegendBrief,
  type SasaranLevel,
} from '@/utils/dashboardCapaianTransparency'
import {
  capaianPctStatusColor,
  capaianPctStatusLabel,
  formatIkuStatusChartSub,
  IKU_STATUS_COLORS,
  ikuStatusBreakdown,
} from '@/utils/dashboardIkuStatus'

const emit = defineEmits<{
  openUnitSeries: [UnitRow]
  'update:unitSort': ['tertinggi' | 'terendah']
}>()

type UnitRow = { name: string; value: number }
const props = withDefaults(
  defineProps<{
    stats: Record<string, unknown> | null | undefined
    tahun: number
    loading?: boolean
    showSs?: boolean
    showSp?: boolean
    showSk?: boolean
    unitSort?: 'tertinggi' | 'terendah'
  }>(),
  {
    loading: false,
    showSs: true,
    showSp: true,
    showSk: true,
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

const sasaranChartReady = computed(() => apexReady.value && !!props.stats)
const ikuChartReady = sasaranChartReady
const unitChartReady = sasaranChartReady

const SASARAN_COLORS = ['#1F4F85', '#137333', '#c2410c'] as const

const num = (v: unknown) => {
  const n = Number(v)
  return Number.isFinite(n) ? n : 0
}

type SasaranKey = SasaranLevel

const sasaranRadialSeries = computed(() => {
  const s = props.stats ?? null
  const values: number[] = []
  if (props.showSs) values.push(capaianLevelRadialValue(s, 'ss'))
  if (props.showSp) values.push(capaianLevelRadialValue(s, 'sp'))
  if (props.showSk) values.push(capaianLevelRadialValue(s, 'sk'))
  return values.length ? values : [0]
})

const sasaranRadialLabels = computed(() => {
  const labels: string[] = []
  if (props.showSs) labels.push('SS')
  if (props.showSp) labels.push('SP')
  if (props.showSk) labels.push('SK')
  return labels.length ? labels : ['—']
})

const sasaranLegendItems = computed(() => {
  const items: {
    key: SasaranKey
    label: string
    value: number
    pctLabel: string
    color: string
  }[] = []
  let ci = 0
  if (props.showSs) {
    const value = capaianLevelRadialValue(props.stats ?? null, 'ss')
    items.push({
      key: 'ss',
      label: 'Strategis',
      value,
      pctLabel: formatLevelCapaianLegendBrief(props.stats ?? null, 'ss'),
      color: SASARAN_COLORS[ci++] ?? SASARAN_COLORS[0],
    })
  }
  if (props.showSp) {
    const value = capaianLevelRadialValue(props.stats ?? null, 'sp')
    items.push({
      key: 'sp',
      label: 'Program',
      value,
      pctLabel: formatLevelCapaianLegendBrief(props.stats ?? null, 'sp'),
      color: SASARAN_COLORS[ci++] ?? SASARAN_COLORS[1],
    })
  }
  if (props.showSk) {
    const value = capaianLevelRadialValue(props.stats ?? null, 'sk')
    items.push({
      key: 'sk',
      label: 'Kegiatan',
      value,
      pctLabel: formatLevelCapaianLegendBrief(props.stats ?? null, 'sk'),
      color: SASARAN_COLORS[ci++] ?? SASARAN_COLORS[2],
    })
  }
  return items
})

const sasaranRadialOptions = computed(() => ({
  chart: {
    type: 'radialBar',
    toolbar: { show: false },
    fontFamily: 'inherit, system-ui, sans-serif',
    parentHeightOffset: 0,
    offsetX: 0,
  },
  labels: sasaranRadialLabels.value,
  colors: SASARAN_COLORS.slice(0, sasaranRadialLabels.value.length),
  legend: { show: false },
  states: {
    hover: { filter: { type: 'none' } },
    active: { filter: { type: 'none' } },
  },
  plotOptions: {
    radialBar: {
      offsetY: -4,
      startAngle: 0,
      endAngle: 360,
      hollow: {
        margin: 0,
        size: '52%',
        background: '#f8fafc',
      },
      track: {
        background: '#eef2f6',
        strokeWidth: '100%',
        margin: 3,
      },
      dataLabels: {
        show: false,
      },
    },
  },
  fill: {
    type: 'solid',
    opacity: 1,
  },
  stroke: {
    lineCap: 'round' as const,
  },
  tooltip: {
    enabled: true,
    y: {
      formatter: (v: number, opts: { dataPointIndex: number }) => {
        const item = sasaranLegendItems.value[opts.dataPointIndex]
        return item ? `${item.label}: ${Math.round(v)}%` : `${Math.round(v)}%`
      },
    },
  },
}))

/** Donat kanan: status IKU program/kegiatan (sumber sama tabel IKU prioritas). */
const ikuBreakdown = computed(() => ikuStatusBreakdown(props.stats ?? null))

const ikuStatusSubline = computed(() =>
  formatIkuStatusChartSub(props.stats ?? null, props.tahun),
)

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
      count: tercapai,
      pct: donutSlicePercent(tercapai, sum),
      color: IKU_STATUS_COLORS.tercapai,
    },
    {
      key: 'warn',
      label: 'Perlu perhatian',
      count: perlu,
      pct: donutSlicePercent(perlu, sum),
      color: IKU_STATUS_COLORS.perlu,
    },
    {
      key: 'bad',
      label: 'Belum tercapai',
      count: belum,
      pct: donutSlicePercent(belum, sum),
      color: IKU_STATUS_COLORS.belum,
    },
  ]
})

const ikuDonutCenterCount = computed(() => ikuBreakdown.value.total)

const ikuDonutOptions = computed(() => {
  const center = ikuDonutCenterCount.value
  return {
    chart: {
      fontFamily: 'inherit, system-ui, sans-serif',
      animations: { speed: 400 },
    },
    labels: ['Tercapai', 'Perlu perhatian', 'Belum tercapai'],
    colors: [IKU_STATUS_COLORS.tercapai, IKU_STATUS_COLORS.perlu, IKU_STATUS_COLORS.belum],
    stroke: { show: true, width: 2, colors: ['#fff'] },
    plotOptions: {
      pie: {
        expandOnClick: false,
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
      y: {
        formatter: (_v: number, opts: { seriesIndex: number }) => {
          const row = ikuLegendRows.value[opts.seriesIndex]
          if (!row) return ''
          return `${row.count} IKU (${row.pct})`
        },
      },
    },
  }
})

const allUnitsRaw = computed(() => (props.stats?.capaianUnit as UnitRow[] | undefined) ?? [])

const UNIT_PREVIEW_LIMIT = 5

const sortedUnitsAll = computed(() => {
  const copy = allUnitsRaw.value.filter((u) => Number(u.value) > 0)
  copy.sort((a, b) =>
    props.unitSort === 'tertinggi' ? b.value - a.value : a.value - b.value,
  )
  return copy
})

const unitPreview = computed(() => sortedUnitsAll.value.slice(0, UNIT_PREVIEW_LIMIT))

const unitCount = computed(() => sortedUnitsAll.value.length)

const unitTotalRegistered = computed(() => allUnitsRaw.value.length)
function formatUnitPct(v: number): string {
  const n = Number(v)
  if (!Number.isFinite(n)) return '—'
  return `${Math.round(n * 100) / 100}%`
}

function unitBarFillStyle(v: number) {
  const pct = Math.min(100, Math.max(0, Number(v) || 0))
  return {
    width: `${pct}%`,
    backgroundColor: capaianPctStatusColor(v),
  }
}

const unitChartHeight = computed(() => Math.max(152, unitPreview.value.length * 54 + 56))

const unitSeries = computed(() => [
  {
    name: 'Capaian',
    data: unitPreview.value.map((u) => Math.min(100, Math.max(0, Number(u.value) || 0))),
  },
])

const unitOptions = computed(() => {
  const labels = unitPreview.value.map((u) => u.name)
  return {
    chart: {
      type: 'bar',
      toolbar: { show: false },
      fontFamily: 'inherit, system-ui, sans-serif',
      animations: { speed: 350 },
      parentHeightOffset: 0,
      events: {
        dataPointSelection: (
          _e: unknown,
          _ctx: unknown,
          config: { dataPointIndex?: number },
        ) => {
          const idx = config?.dataPointIndex
          if (idx == null || idx < 0) return
          const row = unitPreview.value[idx]
          if (row) emit('openUnitSeries', row)
        },
        click: (
          _e: unknown,
          _ctx: unknown,
          config: { dataPointIndex?: number },
        ) => {
          const idx = config?.dataPointIndex
          if (idx == null || idx < 0) return
          const row = unitPreview.value[idx]
          if (row) emit('openUnitSeries', row)
        },
      },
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
      max: 100,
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
})

</script>

<style scoped>
.dash-charts--dim {
  opacity: 0.55;
  pointer-events: none;
}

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

.dash-sasaran-legend li,
.dash-iku-legend li {
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 0.35rem 0.5rem;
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

.dash-iku-legend__label {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}

.dash-iku-legend__label-main {
  font-weight: 600;
  font-size: 0.6875rem;
  color: #475569;
}

.dash-iku-legend__hint {
  font-size: 0.6875rem;
  font-weight: 500;
  line-height: 1.35;
  color: #94a3b8;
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
  width: min(100%, 12.5rem);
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