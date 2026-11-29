<template>
  <div class="kelola-tahun-page w-full min-w-0 max-w-full space-y-5">
    <div class="flex flex-col gap-2">
      <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Kelola tahunan</h1>
      <p class="text-sm text-slate-600 mt-0 mb-0 max-w-3xl leading-relaxed">
        Atur tahun yang otomatis dipakai saat pengguna masuk atau membuka modul.
      </p>
    </div>

    <div class="bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <div v-if="loading" class="p-10 text-sm text-slate-500 text-center">Memuat data…</div>
      <div v-else-if="errorMessage" class="p-10 text-sm text-red-600 text-center">{{ errorMessage }}</div>
      <div v-else class="overflow-x-auto">
        <table class="periode-table w-full text-[13px] border-collapse min-w-[720px]">
          <thead class="sv-admin-table-head">
            <tr>
              <th class="th-no">No</th>
              <th class="th-nama">Nama periode</th>
              <th class="th-rentang">Rentang tahun</th>
              <th class="th-status">Status</th>
              <th class="th-default">Tahun default</th>
              <th class="th-action">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!rows.length">
              <td colspan="6" class="px-3 py-8 text-center text-slate-500 text-sm">
                Belum ada periode Renstra. Atur terlebih dahulu di Kelola Periode.
              </td>
            </tr>
            <tr v-for="(row, idx) in rows" :key="row.id" class="periode-table-row">
              <td class="td-no">{{ idx + 1 }}</td>
              <td class="td-nama">
                <span class="font-medium text-slate-800">{{ displayTitle(row) }}</span>
              </td>
              <td class="td-rentang">{{ row.tahunMulai }}–{{ row.tahunSelesai }}</td>
              <td class="td-status">
                <span v-if="row.isActive" class="status-pill status-pill-active">Periode aktif</span>
                <span v-else class="status-pill status-pill-idle">Tersimpan</span>
              </td>
              <td class="td-default">
                <template v-if="hasDefaultYear(row)">
                  <span class="tahun-default-value">{{ row.defaultTahunFilter }}</span>
                </template>
                <template v-else>
                  <span class="tahun-default-auto">Otomatis</span>
                  <span class="tahun-default-note">Mengikuti tahun kalender</span>
                </template>
              </td>
              <td class="td-action">
                <button type="button" class="btn-atur-tahun" @click="openModal(row)">Atur tahun</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="modal.open">
        <div class="modal-backdrop" @click.self="closeModal">
          <div class="modal-panel" role="dialog" aria-modal="true" :aria-labelledby="modalTitleId">
            <h2 :id="modalTitleId" class="modal-title">Tahun default — {{ modal.label }}</h2>
            <p class="text-sm text-slate-600 mb-4">
              Rentang periode {{ modal.tahunMulai }}–{{ modal.tahunSelesai }}. Berlaku untuk semua peran saat filter
              tahun pertama kali dimuat.
            </p>
            <form class="modal-form space-y-4" @submit.prevent="submitForm">
              <label class="field">
                <span class="field-label">Tahun filter default</span>
                <select v-model.number="modal.tahun" class="field-input" required>
                  <option v-for="y in modal.yearOptions" :key="y" :value="y">{{ y }}</option>
                </select>
              </label>
              <p v-if="modal.error" class="text-sm text-red-600">{{ modal.error }}</p>
              <div class="modal-actions">
                <button
                  type="button"
                  class="btn-outline-page rounded-lg px-4 py-2 text-sm"
                  :disabled="modal.saving"
                  @click="closeModal"
                >
                  Batal
                </button>
                <button type="submit" class="btn-page-primary rounded-lg px-4 py-2 text-sm" :disabled="modal.saving">
                  {{ modal.saving ? 'Menyimpan…' : 'Simpan' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useToast } from '#imports'
import { useRenstraPeriode } from '@/composables/useRenstraPeriode'
import {
  cleanPeriodeNama,
  mapApiPeriodeRow,
  periodeDisplayName,
  yearsInPeriode,
  type RenstraPeriodeRow,
} from '@/utils/renstraPeriode'

const toast = useToast()
const { refreshPeriodes } = useRenstraPeriode()

const loading = ref(true)
const errorMessage = ref('')
const rows = ref<RenstraPeriodeRow[]>([])

const modalTitleId = 'kelola-tahun-default-modal-title'

const modal = reactive({
  open: false,
  periodeId: null as number | null,
  label: '',
  tahunMulai: 0,
  tahunSelesai: 0,
  tahun: 0,
  yearOptions: [] as number[],
  saving: false,
  error: '',
})

function displayTitle(row: RenstraPeriodeRow): string {
  const cleaned = cleanPeriodeNama(row.nama, row.tahunMulai, row.tahunSelesai)
  return cleaned || periodeDisplayName(row)
}

function hasDefaultYear(row: RenstraPeriodeRow): boolean {
  return row.defaultTahunFilter != null && Number.isFinite(row.defaultTahunFilter)
}

function openModal(row: RenstraPeriodeRow) {
  modal.error = ''
  modal.periodeId = row.id
  modal.label = displayTitle(row)
  modal.tahunMulai = row.tahunMulai
  modal.tahunSelesai = row.tahunSelesai
  modal.yearOptions = yearsInPeriode(row)
  const current =
    row.defaultTahunFilter != null && modal.yearOptions.includes(row.defaultTahunFilter)
      ? row.defaultTahunFilter
      : modal.yearOptions[0] ?? row.tahunMulai
  modal.tahun = current
  modal.open = true
}

function closeModal() {
  if (modal.saving) return
  modal.open = false
}

async function loadRows() {
  loading.value = true
  errorMessage.value = ''
  try {
    const raw = await $fetch<unknown>('/api/periode')
    const list = Array.isArray(raw) ? raw : []
    rows.value = list
      .map((r) => mapApiPeriodeRow(r as Record<string, unknown>))
      .filter((p): p is RenstraPeriodeRow => p != null)
      .sort((a, b) => a.tahunMulai - b.tahunMulai)
  } catch {
    errorMessage.value = 'Gagal memuat daftar periode.'
    rows.value = []
  } finally {
    loading.value = false
  }
}

async function submitForm() {
  modal.error = ''
  if (modal.periodeId == null) return
  if (!modal.yearOptions.includes(modal.tahun)) {
    modal.error = 'Tahun harus dalam rentang periode.'
    return
  }
  modal.saving = true
  try {
    await $fetch('/api/periode/default-tahun-filter', {
      method: 'PUT',
      body: { periodeId: modal.periodeId, tahun: modal.tahun },
    })
    modal.open = false
    await loadRows()
    await refreshPeriodes()
    if (import.meta.client) {
      window.dispatchEvent(new CustomEvent('sireva:periode-list-changed'))
    }
    toast.success('Tahun default disimpan', `Filter tahun ${modal.tahun} untuk semua pengguna.`)
  } catch (err: unknown) {
    const msg =
      err && typeof err === 'object' && 'data' in err
        ? String((err as { data?: { message?: string } }).data?.message ?? '')
        : ''
    modal.error = msg || 'Gagal menyimpan. Periksa koneksi backend atau jalankan migrasi tahun default.'
  } finally {
    modal.saving = false
  }
}

onMounted(() => {
  void loadRows()
})

definePageMeta({ layout: 'dashboard' })
</script>

<style scoped>
.kelola-tahun-page {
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

.periode-table {
  width: 100%;
  table-layout: fixed;
}

.periode-table :deep(.sv-admin-table-head th) {
  text-align: center;
  vertical-align: middle;
}

.th-no {
  width: 4%;
}
.th-nama {
  width: 22%;
}
.th-rentang {
  width: 14%;
}
.th-status {
  width: 14%;
}
.th-default {
  width: 28%;
}
.th-action {
  width: 18%;
}

.periode-table th,
.periode-table-row td {
  padding: 0.75rem 0.875rem;
  vertical-align: middle;
  text-align: center;
  box-sizing: border-box;
  border-bottom: 1px solid #e2e8f0;
}

.td-nama {
  text-align: left;
}

.td-default {
  line-height: 1.35;
}

.tahun-default-value {
  font-size: 1.0625rem;
  font-weight: 700;
  color: var(--sv-brand-800);
}

.tahun-default-auto {
  display: block;
  font-weight: 600;
  color: #475569;
}

.tahun-default-note {
  display: block;
  margin-top: 0.15rem;
  font-size: 0.6875rem;
  color: #64748b;
}

.status-pill {
  display: inline-flex;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
  white-space: nowrap;
}
.status-pill-active {
  background: #dcfce7;
  color: #166534;
}
.status-pill-idle {
  background: #f1f5f9;
  color: #475569;
}

.btn-atur-tahun {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 6.5rem;
  padding: 0.35rem 0.75rem;
  border-radius: 0.45rem;
  border: 1px solid var(--sv-brand-100);
  background: var(--sv-brand-50);
  color: var(--sv-brand-800);
  font-size: 0.75rem;
  font-weight: 600;
  line-height: 1.25;
}
.btn-atur-tahun:hover {
  background: #e8f1f9;
}

.modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgb(15 23 42 / 0.45);
}
.modal-panel {
  width: 100%;
  max-width: 28rem;
  background: #fff;
  border-radius: 0.75rem;
  padding: 1.25rem 1.5rem;
  box-shadow: 0 20px 40px rgb(15 23 42 / 0.15);
}
.modal-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 0.5rem;
}
.field-label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
  margin-bottom: 0.35rem;
}
.field-input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.5rem 0.65rem;
  font-size: 0.875rem;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding-top: 0.25rem;
}
</style>