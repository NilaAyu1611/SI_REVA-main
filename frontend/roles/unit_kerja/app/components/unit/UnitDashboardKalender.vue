<template>
  <div class="uk-dash-cal">
    <header class="uk-dash-cal__head">
      <button type="button" class="uk-dash-cal__nav" aria-label="Bulan sebelumnya" @click="shiftMonth(-1)">
        <IconChevronLeft :size="16" />
      </button>
      <div>
        <h2 class="uk-dash-cal__title">Kalender {{ tahun }}</h2>
        <p class="uk-dash-cal__month">{{ monthLabel }}</p>
      </div>
      <button type="button" class="uk-dash-cal__nav" aria-label="Bulan berikutnya" @click="shiftMonth(1)">
        <IconChevronRight :size="16" />
      </button>
    </header>

    <div class="uk-dash-cal__weekdays" aria-hidden="true">
      <span v-for="d in weekdays" :key="d">{{ d }}</span>
    </div>

    <div class="uk-dash-cal__grid" role="grid" :aria-label="`Kalender ${monthLabel}`">
      <span
        v-for="(cell, idx) in cells"
        :key="idx"
        class="uk-dash-cal__day"
        :class="{
          'uk-dash-cal__day--pad': !cell.inMonth,
          'uk-dash-cal__day--today': cell.isToday,
          'uk-dash-cal__day--window': cell.inWindow && cell.inMonth,
        }"
      >
        <template v-if="cell.inMonth">{{ cell.day }}</template>
      </span>
    </div>

    <ul class="uk-dash-cal__legend">
      <li><span class="uk-dash-cal__dot uk-dash-cal__dot--today" /> Hari ini</li>
      <li><span class="uk-dash-cal__dot uk-dash-cal__dot--window" /> Jendela pengisian TW</li>
    </ul>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { IconChevronLeft, IconChevronRight } from '@tabler/icons-vue'
import { PEMANTAUAN_TW_ORDER } from '@/utils/pemantauanTwCalendar'
import { getPemantauanTwCalendarCached, loadPemantauanTwCalendar } from '@/utils/pemantauanTwCalendarStore'

const props = defineProps<{ tahun: number }>()

const weekdays = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab']
const monthNames = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

const viewYear = ref(new Date().getFullYear())
const viewMonth = ref(new Date().getMonth())

const monthLabel = computed(() => `${monthNames[viewMonth.value]} ${viewYear.value}`)

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d, 12, 0, 0, 0)
}

function dayInAnyTwWindow(y: number, month0: number, day: number): boolean {
  const cal = getPemantauanTwCalendarCached(props.tahun)
  const point = new Date(y, month0, day, 12, 0, 0, 0)
  for (const tw of PEMANTAUAN_TW_ORDER) {
    const w = cal[tw]
    if (!w?.pengisianMulai || !w?.pengisianAkhir) continue
    const a = parseIso(w.pengisianMulai)
    const b = parseIso(w.pengisianAkhir)
    if (point >= a && point <= b) return true
  }
  return false
}

const cells = computed(() => {
  const y = viewYear.value
  const m = viewMonth.value
  const first = new Date(y, m, 1)
  const startPad = first.getDay()
  const daysInMonth = new Date(y, m + 1, 0).getDate()
  const today = new Date()
  const out: {
    day: number
    inMonth: boolean
    isToday: boolean
    inWindow: boolean
  }[] = []

  for (let i = 0; i < startPad; i++) {
    out.push({ day: 0, inMonth: false, isToday: false, inWindow: false })
  }
  for (let d = 1; d <= daysInMonth; d++) {
    const isToday =
      today.getFullYear() === y && today.getMonth() === m && today.getDate() === d
    out.push({
      day: d,
      inMonth: true,
      isToday,
      inWindow: dayInAnyTwWindow(y, m, d),
    })
  }
  return out
})

function shiftMonth(delta: number) {
  let m = viewMonth.value + delta
  let y = viewYear.value
  if (m < 0) {
    m = 11
    y--
  } else if (m > 11) {
    m = 0
    y++
  }
  viewMonth.value = m
  viewYear.value = y
}

onMounted(() => {
  void loadPemantauanTwCalendar(props.tahun)
  viewYear.value = new Date().getFullYear()
  viewMonth.value = new Date().getMonth()
})

watch(
  () => props.tahun,
  () => {
    void loadPemantauanTwCalendar(props.tahun)
  },
)
</script>

<style scoped>
.uk-dash-cal {
  height: 100%;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  padding: 0.75rem 0.85rem 0.8rem;
  box-shadow: 0 2px 8px rgba(15, 23, 42, 0.04);
}

.uk-dash-cal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}

.uk-dash-cal__title {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
  text-align: center;
}

.uk-dash-cal__month {
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
  text-align: center;
}

.uk-dash-cal__nav {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.4rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  color: #334155;
  cursor: pointer;
}

.uk-dash-cal__weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.15rem;
  margin-top: 0.55rem;
  font-size: 0.5625rem;
  font-weight: 800;
  text-transform: uppercase;
  color: #94a3b8;
  text-align: center;
}

.uk-dash-cal__grid {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 0.15rem;
  margin-top: 0.25rem;
}

.uk-dash-cal__day {
  aspect-ratio: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #334155;
  border-radius: 0.35rem;
}

.uk-dash-cal__day--pad {
  visibility: hidden;
}

.uk-dash-cal__day--window {
  background: #fef3c7;
  color: #92400e;
}

.uk-dash-cal__day--today {
  outline: 2px solid #2563eb;
  outline-offset: -2px;
  font-weight: 900;
}

.uk-dash-cal__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.85rem;
  margin-top: 0.55rem;
  padding: 0;
  list-style: none;
  font-size: 0.5625rem;
  font-weight: 700;
  color: #64748b;
}

.uk-dash-cal__legend li {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
}

.uk-dash-cal__dot {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 2px;
}

.uk-dash-cal__dot--today {
  outline: 2px solid #2563eb;
  background: #fff;
}

.uk-dash-cal__dot--window {
  background: #fef3c7;
}
</style>