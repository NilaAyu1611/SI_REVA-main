<template>
  <div class="tw-cal-page w-full min-w-0 space-y-5">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Kalender Triwulan (Pemantauan)</h1>
        <p class="text-xs text-slate-500 mt-1 mb-0 max-w-xl">
          Atur periode pengisian laporan pemantauan untuk setiap triwulan. Pastikan jadwal pengisian tidak saling tumpang tindih antartriwulan.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <span class="font-semibold">Tahun laporan</span>
          <select v-model.number="tahun" class="field-input py-1.5 px-2 w-[6.5rem]">
            <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
          </select>
        </label>
      </div>
    </div>

    <div v-if="loadError" class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      {{ loadError }} Data tetap bisa disimpan (cache lokal) bila backend belum siap.
    </div>

    <div class="bg-white rounded-lg border border-slate-200 shadow-sm overflow-hidden">
      <div class="overflow-x-auto">
        <table class="tw-cal-table w-full text-sm border-collapse min-w-[720px]">
          <thead class="sv-admin-table-head">
            <tr>
              <th class="th-tw">Triwulan</th>
              <th>Capaian (bulan)</th>
              <th>Pengisian mulai</th>
              <th>Pengisian akhir</th>
              <th>Pratinjau</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tw in twOrder" :key="tw" class="border-b border-slate-100">
              <td class="tw-cal-cell tw-cal-cell-label">{{ twLabel[tw] }}</td>
              <td class="tw-cal-cell">
                <div class="tw-cal-controls flex items-center gap-2">
                  <select v-model.number="form[tw].capaianBulanMulai" class="cell-select">
                    <option v-for="m in 12" :key="`cm${tw}${m}`" :value="m">{{ monthName(m) }}</option>
                  </select>
                  <span class="text-slate-400">–</span>
                  <select v-model.number="form[tw].capaianBulanAkhir" class="cell-select">
                    <option v-for="m in 12" :key="`ca${tw}${m}`" :value="m">{{ monthName(m) }}</option>
                  </select>
                </div>
              </td>
              <td class="tw-cal-cell">
                <div class="tw-cal-controls flex items-center gap-2">
                  <input
                    v-model.number="form[tw].pengisianHariMulai"
                    type="number"
                    min="1"
                    :max="daysInMonth(tahun, form[tw].pengisianBulanMulai)"
                    class="cell-day"
                  />
                  <select v-model.number="form[tw].pengisianBulanMulai" class="cell-select">
                    <option v-for="m in 12" :key="`pm${tw}${m}`" :value="m">{{ monthName(m) }}</option>
                  </select>
                </div>
              </td>
              <td class="tw-cal-cell">
                <div class="tw-cal-controls flex items-center gap-2">
                  <input
                    v-model.number="form[tw].pengisianHariAkhir"
                    type="number"
                    min="1"
                    :max="daysInMonth(tahun, form[tw].pengisianBulanAkhir)"
                    class="cell-day"
                  />
                  <select v-model.number="form[tw].pengisianBulanAkhir" class="cell-select">
                    <option v-for="m in 12" :key="`pa${tw}${m}`" :value="m">{{ monthName(m) }}</option>
                  </select>
                </div>
              </td>
              <td class="tw-cal-cell tw-cal-cell-preview text-xs text-slate-600 leading-snug">
                {{ previewCapaian(tw) }}<br />
                Isi: {{ previewPengisian(tw) }}
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>

    <div class="flex flex-wrap gap-2">
      <button type="button" class="btn-page-primary rounded-lg px-4 py-2 text-sm" :disabled="saving" @click="save">
        {{ saving ? 'Menyimpan…' : 'Simpan kalender' }}
      </button>
      <button type="button" class="btn-outline-page rounded-lg px-4 py-2 text-sm" :disabled="saving" @click="applyDefault">
        Reset ke pola standar
      </button>
      <button type="button" class="btn-outline-page rounded-lg px-4 py-2 text-sm" :disabled="saving || !copyFromYear" @click="copyFrom">
        Salin dari tahun {{ copyFromYear }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useToast } from '#imports'
import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { PEMANTAUAN_TW_LABEL, PEMANTAUAN_TW_ORDER } from '@/utils/unitPemantauanTriwulan'
import {
  defaultPemantauanTwCalendarYear,
  formatCapaianBulanRange,
  formatPengisianRange,
  normalizeTwCalendarYear,
  validateTwCalendarYear,
  type PemantauanTwCalendarYear,
} from '@/utils/pemantauanTwCalendar'
import {
  getPemantauanTwCalendarCached,
  loadPemantauanTwCalendar,
  savePemantauanTwCalendar,
} from '@/utils/pemantauanTwCalendarStore'
import { useRenstraPeriode } from '@/composables/useRenstraPeriode'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'

definePageMeta({ layout: 'dashboard' })

const toast = useToast()

const twOrder = PEMANTAUAN_TW_ORDER
const twLabel = PEMANTAUAN_TW_LABEL

const { allPeriodes, renstraYearsNumeric, refreshPeriodes } = useRenstraPeriode()
const tahun = ref(getRenstraDefaultYear())
const saving = ref(false)
const loading = ref(false)
const loadError = ref('')
const formError = ref('')

const form = reactive<PemantauanTwCalendarYear>(defaultPemantauanTwCalendarYear())

const yearOptions = computed(() => {
  if (renstraYearsNumeric.value.length) return [...renstraYearsNumeric.value]
  const years = new Set<number>()
  for (const p of allPeriodes.value) {
    for (let y = p.tahunMulai; y <= p.tahunSelesai; y++) years.add(y)
  }
  if (!years.size) {
    const y = new Date().getFullYear()
    for (let i = -1; i <= 3; i++) years.add(y + i)
  }
  return [...years].sort((a, b) => a - b)
})

const copyFromYear = computed(() => {
  const prev = yearOptions.value.filter((y) => y < tahun.value).pop()
  return prev ?? null
})

const MONTH_ID = [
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

function monthName(m: number) {
  return MONTH_ID[Math.max(1, Math.min(12, m)) - 1] ?? String(m)
}

function daysInMonth(year: number, month1to12: number) {
  return new Date(year, month1to12, 0).getDate()
}

function assignForm(data: PemantauanTwCalendarYear) {
  const norm = normalizeTwCalendarYear(data, tahun.value)
  for (const tw of twOrder) {
    Object.assign(form[tw], norm[tw])
  }
}

async function loadYear(y: number) {
  loading.value = true
  loadError.value = ''
  try {
    await loadPemantauanTwCalendar(y)
    assignForm(getPemantauanTwCalendarCached(y))
  } catch {
    loadError.value = 'Gagal memuat dari server.'
    assignForm(getPemantauanTwCalendarCached(y))
  } finally {
    loading.value = false
  }
}

function previewCapaian(tw: LaporanTriwulan) {
  return `Capaian: ${formatCapaianBulanRange(form[tw])}`
}

function previewPengisian(tw: LaporanTriwulan) {
  return formatPengisianRange(form[tw], tahun.value)
}

async function save() {
  formError.value = ''
  const payload = normalizeTwCalendarYear(form, tahun.value)
  const err = validateTwCalendarYear(payload, tahun.value)
  if (err) {
    formError.value = err
    return
  }
  saving.value = true
  try {
    await savePemantauanTwCalendar(tahun.value, payload)
    assignForm(payload)
    toast.success('Kalender disimpan', `Tahun ${tahun.value}`)
  } catch {
    toast.error('Gagal menyimpan', 'Periksa koneksi atau jalankan migrasi database.')
  } finally {
    saving.value = false
  }
}

function applyDefault() {
  assignForm(defaultPemantauanTwCalendarYear())
  formError.value = ''
}

async function copyFrom() {
  const src = copyFromYear.value
  if (src == null) return
  await loadPemantauanTwCalendar(src)
  assignForm(getPemantauanTwCalendarCached(src))
  toast.success('Disalin', `Dari tahun ${src}. Simpan untuk menerapkan ke ${tahun.value}.`)
}

watch(tahun, (y) => {
  if (Number.isFinite(y)) void loadYear(y)
})

onMounted(() => {
  void refreshPeriodes()
  void loadYear(tahun.value)
})
</script>

<style scoped>
.tw-cal-page {
  --sv-brand-700: #2c78c8;
  --sv-brand-800: #1d5691;
  padding-bottom: 2rem;
}
.btn-page-primary {
  border: 1px solid var(--sv-brand-800);
  background: var(--sv-brand-700);
  color: #fff;
  font-weight: 600;
}
.btn-page-primary:disabled {
  opacity: 0.6;
}
.btn-outline-page {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
  font-weight: 600;
}
.field-input,
.cell-select {
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  background: #fff;
  font-size: 0.8125rem;
}
.cell-select {
  padding: 0.35rem 0.4rem;
  min-width: 7.5rem;
}
.cell-day {
  width: 3rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.35rem 0.25rem;
  text-align: center;
  font-size: 0.8125rem;
}
.tw-cal-table :deep(.sv-admin-table-head th) {
  text-align: center;
}
.tw-cal-cell {
  padding: 0.625rem 0.875rem;
  vertical-align: middle;
  box-sizing: border-box;
}
.tw-cal-cell-label {
  font-weight: 600;
  color: #1e293b;
  text-align: center;
}
.tw-cal-cell-preview {
  text-align: center;
}
.tw-cal-controls {
  justify-content: center;
}
.th-tw {
  width: 7rem;
}
</style>