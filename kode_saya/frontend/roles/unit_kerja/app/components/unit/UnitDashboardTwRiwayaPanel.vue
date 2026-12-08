<template>
  <section class="uk-tw-chart" aria-labelledby="uk-tw-chart-title">
    <header class="uk-tw-chart__head">
      <IconChartBar :size="20" stroke-width="2.2" />
      <div>
        <h2 id="uk-tw-chart-title" class="uk-tw-chart__title">Progres laporan triwulan</h2>
        <p class="uk-tw-chart__sub">
          Tahun {{ tahun }} — capaian pengisian indikator per triwulan.<template v-if="!readOnly"> Klik grafik untuk membuka pemantauan.</template>
        </p>
      </div>
    </header>

    <p v-if="loading" class="uk-tw-chart__loading">Memuat progres…</p>

    <template v-else>
      <div v-if="chartCards.length" class="uk-tw-chart__canvas" :class="{ 'uk-tw-chart__canvas--interactive': !readOnly }">
        <ClientOnly>
          <apexchart
            type="bar"
            height="200"
            :series="series"
            :options="chartOptions"
          />
        </ClientOnly>
      </div>

    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconChartBar } from '@tabler/icons-vue'
import type { UnitTwDashboardCard } from '@/utils/unitDashboardTwCards'
import { useUnitTwDashboardContext } from '@/composables/useUnitTwDashboardContext'

const props = defineProps<{
  tahun: number
  slugBase: string
  readOnly?: boolean
}>()

const { loading, cards } = useUnitTwDashboardContext()

/** Keempat TW — TW berjalan ditandai (detail deadline tetap di panel kanan). */
const chartCards = computed(() => cards.value)

function toneColor(tone: UnitTwDashboardCard['tone']): string {
  switch (tone) {
    case 'success':
      return '#16a34a'
    case 'live':
      return '#2563eb'
    case 'warn':
      return '#ea580c'
    case 'locked':
      return '#94a3b8'
    default:
      return '#cbd5e1'
  }
}

function goTw(card: UnitTwDashboardCard) {
  if (props.readOnly) return
  void navigateTo(card.actionTo)
}

const series = computed(() => [
  {
    name: 'Capaian indikator',
    data: chartCards.value.map((c) => c.progressPercent),
  },
])

const chartOptions = computed(() => ({
  chart: {
    type: 'bar',
    toolbar: { show: false },
    fontFamily: 'inherit',
    animations: { enabled: true, speed: 400 },
    events: {
      click: (_e: unknown, _chart: unknown, config: { dataPointIndex?: number }) => {
        const idx = config?.dataPointIndex
        if (idx == null || idx < 0) return
        const card = chartCards.value[idx]
        if (card) goTw(card)
      },
    },
  },
  plotOptions: {
    bar: {
      horizontal: true,
      borderRadius: 6,
      barHeight: '62%',
      distributed: true,
    },
  },
  colors: chartCards.value.map((c) => toneColor(c.tone)),
  dataLabels: {
    enabled: true,
    offsetX: 24,
    style: { fontSize: '11px', fontWeight: 700, colors: ['#0f172a'] },
    formatter: (val: number, opts: { dataPointIndex: number }) => {
      const c = chartCards.value[opts.dataPointIndex]
      const pct = Number.isFinite(val) ? Math.round(val) : 0
      if (!c?.indikatorTotal) return `${pct}%`
      return `${pct}% (${c.indikatorTerisi}/${c.indikatorTotal})`
    },
  },
  xaxis: {
    categories: chartCards.value.map((c) => `Triwulan ${c.tw}`),
    max: 100,
    min: 0,
    tickAmount: 5,
    labels: {
      formatter: (val: string) => {
        const n = Number(val)
        return Number.isFinite(n) ? `${Math.round(n)}%` : ''
      },
      style: { fontSize: '10px' },
    },
  },
  yaxis: {
    labels: {
      style: { fontWeight: 700, fontSize: '11px' },
    },
  },
  grid: {
    borderColor: '#e2e8f0',
    xaxis: { lines: { show: true } },
  },
  tooltip: {
    custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
      const c = chartCards.value[dataPointIndex]
      if (!c) return ''
      return `<div class="uk-tw-apex-tip"><strong>TW ${c.tw}</strong><br/>${c.laporanRingkas}${props.readOnly ? '' : '<br/><span>Klik untuk buka</span>'}</div>`
    },
  },
  legend: { show: false },
  states: {
    hover: { filter: { type: 'darken', value: 0.08 } },
    active: { filter: { type: 'darken', value: 0.12 } },
  },
}))
</script>

<style scoped>
.uk-tw-chart {
  flex: 1 1 auto;
  min-width: 0;
  border-radius: 0.85rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  padding: 1rem 1.05rem 1.1rem;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.06);
}

.uk-tw-chart__head {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
  color: var(--sv-brand-800, #1d5691);
}

.uk-tw-chart__title {
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}

.uk-tw-chart__sub {
  margin-top: 0.1rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
  line-height: 1.35;
}

.uk-tw-chart__loading {
  margin-top: 1rem;
  font-size: 0.8125rem;
  color: #94a3b8;
}

.uk-tw-chart__canvas {
  margin-top: 0.75rem;
  min-height: 200px;
}

.uk-tw-chart__canvas--interactive {
  cursor: pointer;
}

</style>

<style>
.uk-tw-apex-tip {
  padding: 0.35rem 0.5rem;
  font-size: 12px;
  line-height: 1.4;
}

.uk-tw-apex-tip span {
  color: #2563eb;
  font-weight: 700;
}
</style>