<template>
  <div class="kelola-periode-page w-full min-w-0 max-w-full space-y-5">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Kelola periode Renstra</h1>
      <button
        type="button"
        class="btn-page-primary rounded-lg px-4 py-2 inline-flex items-center gap-2 text-sm shrink-0"
        @click="openModal()"
      >
        <IconPlus :size="18" :stroke="'2'" />
        Tambah periode
      </button>
    </div>

    <div class="bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <div v-if="loading" class="p-10 text-sm text-slate-500 text-center">Memuat data...</div>
      <div v-else-if="errorMessage" class="p-10 text-sm text-red-600 text-center">{{ errorMessage }}</div>
      <div v-else class="overflow-x-auto">
        <table class="periode-table w-full text-[13px] border-collapse min-w-[520px]">
          <thead class="sv-admin-table-head">
            <tr>
              <th class="th-no">No</th>
              <th class="th-nama">Nama periode</th>
              <th class="th-tahun">Rentang tahun</th>
              <th class="th-status">Status</th>
              <th class="th-action">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!rows.length">
              <td colspan="5" class="px-3 py-8 text-center text-slate-500 text-sm">Belum ada periode. Klik Tambah periode.</td>
            </tr>
            <tr v-for="(row, idx) in rows" :key="row.id" class="periode-table-row">
              <td class="td-no">{{ idx + 1 }}</td>
              <td class="td-nama">
                <span class="font-medium text-slate-800">{{ displayTitle(row) }}</span>
              </td>
              <td class="td-tahun">{{ row.tahunMulai }}–{{ row.tahunSelesai }}</td>
              <td class="td-status">
                <span v-if="row.isActive" class="status-pill status-pill-active">Periode aktif</span>
                <span v-else class="status-pill status-pill-idle">Tersimpan</span>
              </td>
              <td class="td-action">
                <div class="action-group">
                  <button type="button" class="action-btn action-btn-edit" title="Ubah" @click="openModal(row)">
                    <IconPencil :size="14" :stroke="'2'" />
                  </button>
                  <button
                    type="button"
                    class="action-btn action-btn-delete"
                    title="Hapus"
                    :disabled="row.isActive"
                    @click="requestDelete(row)"
                  >
                    <IconTrash :size="14" :stroke="'2'" />
                  </button>
                </div>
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
            <h2 :id="modalTitleId" class="modal-title">{{ modal.editId ? 'Ubah periode' : 'Tambah periode' }}</h2>
            <form class="modal-form space-y-4" @submit.prevent="submitForm">
              <label class="field">
                <span class="field-label">Nama periode</span>
                <input v-model="modal.nama" type="text" class="field-input" placeholder="Mis. Renstra II" required />
              </label>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label class="field">
                  <span class="field-label">Tahun mulai</span>
                  <input
                    v-model.number="modal.tahunMulai"
                    type="number"
                    class="field-input"
                    min="2000"
                    max="2100"
                    required
                    @input="syncTahunSelesai"
                  />
                </label>
                <label class="field">
                  <span class="field-label">Tahun selesai</span>
                  <input
                    v-model.number="modal.tahunSelesai"
                    type="number"
                    class="field-input bg-slate-50"
                    readonly
                    tabindex="-1"
                  />
                </label>
              </div>
              <label class="field-check">
                <input v-model="modal.isActive" type="checkbox" class="field-checkbox" />
                <span>Jadikan periode aktif sistem (default untuk pengguna baru)</span>
              </label>
              <p v-if="modal.error" class="text-sm text-red-600">{{ modal.error }}</p>
              <div class="modal-actions">
                <button type="button" class="btn-outline-page rounded-lg px-4 py-2 text-sm" :disabled="modal.saving" @click="closeModal">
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

      <div v-if="deleteModal.open">
        <div class="modal-backdrop" @click.self="closeDeleteModal">
          <div class="modal-panel modal-panel-sm" role="dialog" aria-modal="true">
            <h2 class="modal-title">Hapus periode?</h2>
            <p class="text-sm text-slate-600">
              Hapus periode <strong>{{ deleteModal.label }}</strong>?
            </p>
            <div class="modal-actions mt-5">
              <button type="button" class="btn-outline-page rounded-lg px-4 py-2 text-sm" :disabled="deleteModal.loading" @click="closeDeleteModal">
                Batal
              </button>
              <button
                type="button"
                class="rounded-lg px-4 py-2 text-sm font-semibold bg-red-600 text-white hover:bg-red-700 disabled:opacity-60"
                :disabled="deleteModal.loading"
                @click="confirmDelete"
              >
                {{ deleteModal.loading ? 'Menghapus…' : 'Hapus' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { IconPencil, IconPlus, IconTrash } from '@tabler/icons-vue'
import { useToast } from '#imports'
import { useRenstraPeriode } from '@/composables/useRenstraPeriode'
import {
  cleanPeriodeNama,
  isValidFiveYearPeriode,
  mapApiPeriodeRow,
  periodeDisplayName,
  RENSTRA_YEARS_PER_PERIODE,
  type RenstraPeriodeRow,
} from '@/utils/renstraPeriode'

const toast = useToast()
const { refreshPeriodes } = useRenstraPeriode()

const loading = ref(true)
const errorMessage = ref('')
const rows = ref<RenstraPeriodeRow[]>([])

const modalTitleId = 'kelola-periode-modal-title'

const modal = reactive({
  open: false,
  editId: null as number | null,
  nama: '',
  tahunMulai: new Date().getFullYear(),
  tahunSelesai: new Date().getFullYear() + RENSTRA_YEARS_PER_PERIODE - 1,
  isActive: false,
  saving: false,
  error: '',
})

const deleteModal = reactive({
  open: false,
  id: null as number | null,
  label: '',
  loading: false,
})

function displayTitle(row: RenstraPeriodeRow): string {
  const cleaned = cleanPeriodeNama(row.nama, row.tahunMulai, row.tahunSelesai)
  return cleaned || periodeDisplayName(row)
}

function suggestedTahunMulai(): number {
  if (!rows.value.length) return new Date().getFullYear()
  const last = rows.value[rows.value.length - 1]
  return last.tahunSelesai + 1
}

function syncTahunSelesai() {
  const start = Number(modal.tahunMulai)
  if (!Number.isFinite(start)) return
  modal.tahunSelesai = start + RENSTRA_YEARS_PER_PERIODE - 1
}

function openModal(row?: RenstraPeriodeRow) {
  modal.error = ''
  if (row) {
    modal.editId = row.id
    modal.nama = cleanPeriodeNama(row.nama, row.tahunMulai, row.tahunSelesai) || row.nama
    modal.tahunMulai = row.tahunMulai
    modal.tahunSelesai = row.tahunSelesai
    modal.isActive = Boolean(row.isActive)
  } else {
    modal.editId = null
    const start = suggestedTahunMulai()
    modal.tahunMulai = start
    modal.tahunSelesai = start + RENSTRA_YEARS_PER_PERIODE - 1
    modal.nama = `Renstra ${rows.value.length + 1}`
    modal.isActive = rows.value.length === 0
  }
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
  const nama = modal.nama.trim()
  if (!nama) {
    modal.error = 'Nama periode wajib diisi.'
    return
  }
  if (!isValidFiveYearPeriode(modal.tahunMulai, modal.tahunSelesai)) {
    modal.error = 'Rentang harus tepat 5 tahun (tahun selesai = tahun mulai + 4).'
    return
  }

  modal.saving = true
  const wasEdit = modal.editId != null
  try {
    const body = {
      id: modal.editId ?? undefined,
      nama,
      tahunMulai: modal.tahunMulai,
      tahunSelesai: modal.tahunSelesai,
      isActive: modal.isActive,
    }
    const method = wasEdit ? 'PUT' : 'POST'
    await $fetch('/api/periode', { method, body })
    modal.open = false
    await loadRows()
    await refreshPeriodes()
    if (import.meta.client) {
      window.dispatchEvent(new CustomEvent('sireva:periode-list-changed'))
    }
    toast.success(wasEdit ? 'Periode diperbarui' : 'Periode ditambahkan', nama)
  } catch (err: unknown) {
    const msg =
      err && typeof err === 'object' && 'data' in err
        ? String((err as { data?: { message?: string } }).data?.message ?? '')
        : ''
    modal.error = msg || 'Gagal menyimpan periode. Periksa tahun tidak bentrok.'
  } finally {
    modal.saving = false
  }
}

function requestDelete(row: RenstraPeriodeRow) {
  if (row.isActive) {
    toast.error('Tidak dapat dihapus', 'Ubah periode aktif ke periode lain terlebih dahulu.')
    return
  }
  deleteModal.id = row.id
  deleteModal.label = periodeDisplayName(row)
  deleteModal.open = true
  deleteModal.loading = false
}

function closeDeleteModal() {
  if (deleteModal.loading) return
  deleteModal.open = false
}

async function confirmDelete() {
  if (deleteModal.id == null || deleteModal.loading) return
  deleteModal.loading = true
  try {
    await $fetch('/api/periode', { method: 'DELETE', body: { id: deleteModal.id } })
    deleteModal.open = false
    await loadRows()
    await refreshPeriodes()
    if (import.meta.client) {
      window.dispatchEvent(new CustomEvent('sireva:periode-list-changed'))
    }
    toast.success('Periode dihapus')
  } catch {
    toast.error('Gagal menghapus', 'Periode mungkin masih dipakai data master.')
  } finally {
    deleteModal.loading = false
  }
}

onMounted(() => {
  void loadRows()
})

definePageMeta({ layout: 'dashboard' })
</script>

<style scoped>
.kelola-periode-page {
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

.periode-table :deep(.sv-admin-table-head .th-no),
.periode-table :deep(.sv-admin-table-head .th-status),
.periode-table :deep(.sv-admin-table-head .th-action) {
  text-align: center;
}
.th-no {
  width: 3rem;
}
.th-action {
  width: 6rem;
}
.periode-table th,
.periode-table-row td {
  padding: 0.625rem 0.875rem;
  vertical-align: middle;
  box-sizing: border-box;
}
.periode-table-row td {
  border-bottom: 1px solid #e2e8f0;
}
.td-no,
.td-status,
.td-action {
  text-align: center;
}
.td-nama,
.td-tahun {
  text-align: left;
}
.status-pill {
  display: inline-flex;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
}
.status-pill-active {
  background: #dcfce7;
  color: #166534;
}
.status-pill-idle {
  background: #f1f5f9;
  color: #475569;
}
.action-group {
  display: inline-flex;
  gap: 0.35rem;
  justify-content: center;
}
.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.45rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
}
.action-btn:hover:not(:disabled) {
  background: #f8fafc;
}
.action-btn-delete:hover:not(:disabled) {
  color: #dc2626;
  border-color: #fecaca;
}
.action-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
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
.modal-panel-sm {
  max-width: 24rem;
}
.modal-title {
  font-size: 1.125rem;
  font-weight: 600;
  color: #0f172a;
  margin-bottom: 1rem;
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
.field-check {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  font-size: 0.8125rem;
  color: #475569;
}
.field-checkbox {
  margin-top: 0.15rem;
}
.modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding-top: 0.25rem;
}
</style>