<template>
  <section class="uk-tw-chart" aria-labelledby="uk-tw-chart-title">
    <header class="uk-tw-chart__head">
      <IconChartBar :size="20" stroke-width="2.2" />
      <div>
        <h2 id="uk-tw-chart-title" class="uk-tw-chart__title">Progres laporan triwulan</h2>
        <p class="uk-tw-chart__sub">
          Tahun {{ tahun }} · empat triwulan · TW berjalan juga di panel Deadline · klik baris untuk buka pemantauan
        </p>
      </div>
    </header>

    <p v-if="loading" class="uk-tw-chart__loading">Memuat progres…</p>

    <template v-else>
      <div v-if="chartCards.length" class="uk-tw-chart__canvas">
        <ClientOnly>
          <apexchart
            type="bar"
            height="200"
            :series="series"
            :options="chartOptions"
          />
        </ClientOnly>
      </div>

      <ul class="uk-tw-chart__steps" role="list">
        <li v-for="card in chartCards" :key="card.tw">
          <button
            type="button"
            class="uk-tw-chart__row"
            :class="[
              `uk-tw-chart__row--${card.tone}`,
              card.isFocusRealtime ? 'uk-tw-chart__row--focus' : '',
            ]"
            @mouseenter="warmTwRoute(card)"
            @focus="warmTwRoute(card)"
            @click="goTw(card)"
          >
            <span class="uk-tw-chart__row-tw">
              TW {{ card.tw }}
              <span v-if="card.isFocusRealtime" class="uk-tw-chart__row-focus-tag">Berjalan</span>
            </span>
            <span class="uk-tw-chart__row-track" aria-hidden="true">
              <span
                class="uk-tw-chart__row-fill"
                :style="{ width: `${card.progressPercent}%` }"
              />
            </span>
            <span class="uk-tw-chart__row-pct">
              <template v-if="card.indikatorTotal > 0">
                {{ card.progressPercent }}%
                <span class="uk-tw-chart__row-count">({{ card.indikatorTerisi }}/{{ card.indikatorTotal }})</span>
              </template>
              <template v-else>—</template>
            </span>
            <span class="uk-tw-chart__row-badge" :class="twRowBadgeClass(card)">
              {{ twRowBadgeLabel(card) }}
            </span>
            <IconChevronRight :size="16" class="uk-tw-chart__row-chevron" />
          </button>
        </li>
      </ul>
    </template>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconChartBar, IconChevronRight } from '@tabler/icons-vue'
import type { UnitTwDashboardCard } from '@/utils/unitDashboardTwCards'
import {
  twRowBadgeClass,
  twRowBadgeLabel,
  useUnitTwDashboardContext,
} from '@/composables/useUnitTwDashboardContext'

const props = defineProps<{
  tahun: number
  slugBase: string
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

function warmTwRoute(card: UnitTwDashboardCard) {
  void preloadRouteComponents(card.actionTo)
}

function goTw(card: UnitTwDashboardCard) {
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
      return `<div class="uk-tw-apex-tip"><strong>TW ${c.tw}</strong><br/>${c.laporanRingkas}<br/><span>Klik untuk buka</span></div>`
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
  cursor: pointer;
}

.uk-tw-chart__steps {
  margin: 0.85rem 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.45rem;
}

.uk-tw-chart__row {
  display: grid;
  grid-template-columns: auto 1fr auto auto auto;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem 0.55rem;
  border-radius: 0.55rem;
  border: 1px solid #e8ecf1;
  background: #fafafa;
  cursor: pointer;
  text-align: left;
  font: inherit;
  transition:
    background 0.15s,
    border-color 0.15s,
    box-shadow 0.15s;
}

.uk-tw-chart__row:hover {
  background: #f1f5f9;
  border-color: #cbd5e1;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.06);
}

.uk-tw-chart__row--success {
  border-color: #bbf7d0;
  background: #f0fdf4;
}

.uk-tw-chart__row-tw {
  display: inline-flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.15rem;
  font-size: 0.75rem;
  font-weight: 900;
  color: #334155;
  min-width: 2.25rem;
}

.uk-tw-chart__row-focus-tag {
  font-size: 0.5625rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #1d4ed8;
}

.uk-tw-chart__row--focus {
  border-color: #93c5fd;
  background: #eff6ff;
}

.uk-tw-chart__row-track {
  height: 0.4rem;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
}

.uk-tw-chart__row-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #2563eb 0%, #1d4ed8 100%);
  transition: width 0.35s ease;
}

.uk-tw-chart__row--success .uk-tw-chart__row-fill {
  background: linear-gradient(90deg, #22c55e 0%, #16a34a 100%);
}

.uk-tw-chart__row-pct {
  font-size: 0.6875rem;
  font-weight: 800;
  color: #0f172a;
  white-space: nowrap;
}

.uk-tw-chart__row-count {
  font-weight: 600;
  color: #64748b;
}

.uk-tw-chart__row-badge {
  font-size: 0.4375rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  padding: 0.12rem 0.35rem;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
}

.uk-tw-chart__row-chevron {
  color: #94a3b8;
}

@media (max-width: 640px) {
  .uk-tw-chart__row {
    grid-template-columns: auto 1fr auto;
    grid-template-rows: auto auto;
  }

  .uk-tw-chart__row-track {
    grid-column: 1 / -1;
  }

  .uk-tw-chart__row-badge {
    display: none;
  }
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