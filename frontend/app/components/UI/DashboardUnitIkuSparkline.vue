<template>
  <div class="dash-iku-spark">
    <apexchart
      v-if="ready"
      :key="chartKey"
      type="line"
      height="148"
      :series="chartSeries"
      :options="chartOptions"
    />
    <div v-else class="dash-iku-spark__placeholder" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, shallowRef } from 'vue'

const props = defineProps<{
  labels: string[]
  targetRenstra: number[]
  targetPk: number[]
  realisasi: number[]
  visible: boolean
}>()

const apexReady = shallowRef(false)
const ready = computed(() => apexReady.value && props.visible)

onMounted(() => {
  apexReady.value = typeof window !== 'undefined'
})

function num(v: number) {
  return Number.isFinite(v) ? v : 0
}

const chartSeries = computed(() => [
  {
    name: 'Target PK',
    type: 'area',
    data: (props.targetPk ?? []).map(num),
    fill: {
      type: 'gradient',
      gradient: {
        type: 'vertical',
        shade: 'light',
        shadeIntensity: 0.15,
        inverseColors: false,
        opacityFrom: 0.16,
        opacityTo: 0,
        gradientToColors: ['#6ee7b7'],
        stops: [0, 95, 100],
      },
    },
  },
  {
    name: 'Target Renstra',
    type: 'line',
    data: (props.targetRenstra ?? []).map(num),
  },
  {
    name: 'Realisasi',
    type: 'line',
    data: (props.realisasi ?? []).map(num),
  },
])

const chartKey = computed(() =>
  [
    props.labels.join(','),
    ...(props.targetRenstra ?? []),
    ...(props.targetPk ?? []),
    ...(props.realisasi ?? []),
  ].join('|'),
)

const chartOptions = computed(() => ({
  chart: {
    type: 'line',
    sparkline: { enabled: false },
    toolbar: { show: false },
    zoom: { enabled: false },
    animations: { enabled: false },
    fontFamily: 'inherit, system-ui, sans-serif',
  },
  colors: ['#059669', '#64748b', '#ea580c'],
  plotOptions: {
    area: {
      fillTo: 'origin',
    },
  },
  stroke: {
    curve: 'smooth',
    width: [2, 1.75, 2.5],
    dashArray: [5, 6, 0],
    lineCap: 'round',
    colors: ['#059669', '#64748b', '#ea580c'],
  },
  markers: {
    size: [3, 0, 4],
    strokeWidth: 1.5,
    strokeColors: ['#059669', '#64748b', '#ea580c'],
    hover: { size: 5 },
  },
  dataLabels: { enabled: false },
  xaxis: {
    categories: props.labels,
    labels: { style: { fontSize: '9px', colors: '#94a3b8' } },
    axisBorder: { show: false },
    axisTicks: { show: false },
  },
  yaxis: {
    min: 0,
    forceNiceScale: true,
    labels: {
      formatter: (v: number) => (Number.isFinite(v) && v > 0 ? `${Math.round(v)}` : ''),
      style: { fontSize: '9px', colors: '#cbd5e1' },
    },
  },
  grid: {
    borderColor: '#f1f5f9',
    padding: { left: 4, right: 8, top: 4, bottom: 0 },
  },
  legend: { show: false },
  tooltip: {
    shared: true,
    intersect: false,
    theme: 'light',
    style: { fontSize: '10px' },
    y: {
      formatter: (v: number) =>
        v == null || !Number.isFinite(v) ? '—' : `${Math.round(v * 100) / 100}`,
    },
  },
}))
</script>

<style scoped>
.dash-iku-spark {
  width: 100%;
  min-height: 148px;
}

.dash-iku-spark__placeholder {
  height: 148px;
  border-radius: 8px;
  background: linear-gradient(90deg, #f8fafc 0%, #f1f5f9 50%, #f8fafc 100%);
  background-size: 200% 100%;
  animation: dash-iku-shimmer 1.2s ease-in-out infinite;
}

@keyframes dash-iku-shimmer {
  0% {
    background-position: 100% 0;
  }
  100% {
    background-position: -100% 0;
  }
}

/* Apex kadang merender area PK terlalu pekat — samakan dengan legenda gradasi */
.dash-iku-spark :deep(.apexcharts-series path.apexcharts-area) {
  filter: none;
}
.dash-iku-spark :deep(.apexcharts-series:nth-child(1) path.apexcharts-area) {
  fill-opacity: 0.14;
}
</style>