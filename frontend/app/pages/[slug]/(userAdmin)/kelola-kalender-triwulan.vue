<template>
  <div class="tw-cal-page w-full min-w-0 max-w-full space-y-5">
    <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
      <div class="min-w-0">
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Kalender Triwulan (Pemantauan)</h1>
        <p class="text-sm text-slate-600 mt-2 mb-0 max-w-3xl leading-relaxed">
          Atur jendela pengisian laporan per triwulan dengan tanggal lengkap. Capaian adalah bulan kinerja yang
          dilaporkan, sedangkan pengisian Triwulan IV boleh jatuh di tahun berikutnya. Setelah batas akhir pengisian,
          unit tidak dapat mengedit. Revisi dibuka verifikator lewat tombol Revisi (tanpa batas hari di kalender ini).
          Untuk memperpanjang, ubah tanggal Pengisian akhir.
        </p>
      </div>
      <label class="tw-year-pick shrink-0 flex items-center gap-2 text-sm text-slate-700">
        <span class="font-semibold whitespace-nowrap">Tahun laporan</span>
        <select v-model.number="tahun" class="field-input py-1.5 px-2 w-[6.5rem]" :disabled="loading">
          <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
        </select>
      </label>
    </div>

    <div v-if="loadError" class="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      {{ loadError }}
    </div>

    <div class="bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <div v-if="loading" class="p-10 text-sm text-slate-500 text-center">Memuat kalender…</div>
      <div v-else class="overflow-x-auto">
        <table class="tw-cal-table w-full text-[13px] border-collapse min-w-[800px]">
          <thead class="sv-admin-table-head">
            <tr>
              <th class="col-tw">Triwulan</th>
              <th class="col-capaian">Capaian (bulan)</th>
              <th class="col-date">Pengisian mulai</th>
              <th class="col-date">Pengisian akhir</th>
              <th class="col-preview">Pratinjau</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="tw in twOrder" :key="tw" class="tw-cal-row">
              <td class="col-tw">
                <span class="font-semibold text-slate-800">{{ twLabel[tw] }}</span>
                <p v-if="tw === 'IV'" class="tw-iv-hint">Pengisian boleh tahun berikutnya</p>
              </td>
              <td class="col-capaian text-slate-700">{{ previewCapaian(tw) }}</td>
              <td class="col-date">
                <input v-model="form[tw].pengisianMulai" type="date" class="cell-date" required />
              </td>
              <td class="col-date">
                <input v-model="form[tw].pengisianAkhir" type="date" class="cell-date" required />
              </td>
              <td class="col-preview text-slate-600 leading-snug">
                <span class="block">{{ previewCapaian(tw) }}</span>
                <span class="block text-slate-500">Isi: {{ previewPengisian(tw) }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <p v-if="formError" class="text-sm text-red-600">{{ formError }}</p>

    <div class="flex flex-wrap gap-2">
      <button type="button" class="btn-page-primary rounded-lg px-4 py-2 text-sm" :disabled="saving || loading" @click="save">
        {{ saving ? 'Menyimpan…' : 'Simpan kalender' }}
      </button>
      <button type="button" class="btn-outline-page rounded-lg px-4 py-2 text-sm" :disabled="saving || loading" @click="applyDefault">
        Reset ke pola standar
      </button>
      <button
        type="button"
        class="btn-outline-page rounded-lg px-4 py-2 text-sm"
        :disabled="saving || loading || !copyFromYear"
        @click="copyFrom"
      >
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
const tahun = ref(Number(getRenstraDefaultYear()))
const saving = ref(false)
const loading = ref(false)
const loadError = ref('')
const formError = ref('')

const form = reactive<PemantauanTwCalendarYear>(defaultPemantauanTwCalendarYear(tahun.value))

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

function assignForm(data: PemantauanTwCalendarYear) {
  const norm = normalizeTwCalendarYear(data, tahun.value)
  for (const tw of twOrder) {
    const row = norm[tw]
    form[tw].capaianBulanMulai = row.capaianBulanMulai
    form[tw].capaianBulanAkhir = row.capaianBulanAkhir
    form[tw].pengisianMulai = row.pengisianMulai
    form[tw].pengisianAkhir = row.pengisianAkhir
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
  return formatCapaianBulanRange(form[tw], tahun.value)
}

function previewPengisian(tw: LaporanTriwulan) {
  return formatPengisianRange(form[tw])
}

async function save() {
  formError.value = ''
  const draft = {} as PemantauanTwCalendarYear
  for (const tw of twOrder) {
    draft[tw] = {
      capaianBulanMulai: form[tw].capaianBulanMulai,
      capaianBulanAkhir: form[tw].capaianBulanAkhir,
      pengisianMulai: form[tw].pengisianMulai,
      pengisianAkhir: form[tw].pengisianAkhir,
      revisiAkhir: null,
    }
  }
  const payload = normalizeTwCalendarYear(draft, tahun.value)
  const err = validateTwCalendarYear(payload, tahun.value)
  if (err) {
    formError.value = err
    return
  }
  saving.value = true
  try {
    const saved = await savePemantauanTwCalendar(tahun.value, payload)
    assignForm(saved)
    await loadPemantauanTwCalendar(tahun.value)
    assignForm(getPemantauanTwCalendarCached(tahun.value))
    toast.success('Kalender disimpan', `Tahun laporan ${tahun.value} tersimpan di server.`)
  } catch (e) {
    const message = e instanceof Error ? e.message : 'Periksa koneksi atau jalankan migrasi database.'
    toast.error('Gagal menyimpan ke server', message)
    formError.value = message
  } finally {
    saving.value = false
  }
}

function applyDefault() {
  assignForm(defaultPemantauanTwCalendarYear(tahun.value))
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
  assignForm(defaultPemantauanTwCalendarYear(tahun.value))
  void loadYear(tahun.value)
})
</script>

<style scoped>
.tw-cal-page {
  --sv-brand-800: #1d5691;
  --sv-brand-700: #2c78c8;
  --sv-brand-100: #cbdeec;
  --sv-brand-50: #f3f8fc;
}

.btn-page-primary {
  border: 1px solid var(--sv-brand-800);
  background: var(--sv-brand-700);
  color: #fff;
  font-weight: 600;
}
.btn-page-primary:hover:not(:disabled) {
  background: var(--sv-brand-800);
}
.btn-page-primary:disabled {
  opacity: 0.65;
}

.btn-outline-page {
  border: 1px solid var(--sv-brand-100);
  background: #fff;
  color: var(--sv-brand-800);
  font-weight: 600;
}
.btn-outline-page:hover:not(:disabled) {
  background: var(--sv-brand-50);
}
.btn-outline-page:disabled {
  opacity: 0.6;
}

.field-input {
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  background: #fff;
  font-size: 0.875rem;
}

.tw-cal-table {
  width: 100%;
  table-layout: fixed;
}

.tw-cal-table :deep(.sv-admin-table-head th) {
  text-align: center;
  vertical-align: middle;
}

.tw-cal-table th,
.tw-cal-row td {
  padding: 0.75rem 0.875rem;
  vertical-align: middle;
  text-align: center;
  border-bottom: 1px solid #e2e8f0;
  box-sizing: border-box;
}

.col-tw {
  width: 13%;
}

.col-capaian {
  width: 24%;
}

.col-date {
  width: 19%;
}

.col-preview {
  width: 25%;
}

.tw-iv-hint {
  margin: 0.25rem 0 0;
  font-size: 0.65rem;
  font-weight: 400;
  color: #64748b;
  line-height: 1.25;
}

.cell-date {
  width: 9.25rem;
  max-width: 100%;
  margin: 0 auto;
  display: inline-block;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.4rem 0.45rem;
  font-size: 0.8125rem;
  text-align: center;
  background: #fff;
}

.cell-date:focus {
  outline: 2px solid var(--sv-brand-100);
  border-color: var(--sv-brand-700);
}
</style>