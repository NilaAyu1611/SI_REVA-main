<template>
  <div class="master-unit-page w-full min-w-0 max-w-full space-y-5">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Master unit kerja</h1>
      </div>
      <div class="flex flex-wrap gap-2 shrink-0">
        <button type="button" class="btn-page-primary rounded-lg px-4 py-2 inline-flex items-center gap-2 text-sm" @click="openModal()">
          <IconPlus :size="18" :stroke="'2'" />
          Tambah unit
        </button>
        <button
          type="button"
          class="btn-outline-page rounded-lg px-4 py-2 inline-flex items-center gap-2 text-sm"
          :disabled="printLoading"
          @click="handlePrintOrgChart"
        >
          <span v-if="printLoading" class="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
          <IconDownload v-else :size="18" :stroke="'2'" />
          Cetak / PDF
        </button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card stat-card-total">
        <div class="stat-icon-wrap stat-icon-total" aria-hidden="true">
          <IconBuilding :size="22" :stroke="'1.75'" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Total unit</p>
          <p class="stat-value">{{ summary.total }}</p>
          <p class="stat-meta">Struktur resmi organisasi</p>
        </div>
      </div>
      <div class="stat-card stat-card-l1">
        <div class="stat-icon-wrap stat-icon-l1" aria-hidden="true">
          <IconHierarchy2 :size="22" :stroke="'1.75'" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Eselon I</p>
          <p class="stat-value stat-value-l1">{{ summary.eselon1 }}</p>
          <p class="stat-meta">LAN, Setama &amp; Deputi</p>
        </div>
      </div>
      <div class="stat-card stat-card-l2">
        <div class="stat-icon-wrap stat-icon-l2" aria-hidden="true">
          <IconSitemap :size="22" :stroke="'1.75'" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Eselon II</p>
          <p class="stat-value stat-value-l2">{{ summary.eselon2 }}</p>
          <p class="stat-meta">Biro, direktorat, pusat</p>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <div class="px-3 py-2.5 border-b border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
        <div class="relative flex-1 min-w-0">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari nama unit kerja..."
            class="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[var(--sv-brand-700)] bg-white"
          />
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
        </div>
        <div class="toolbar-filters">
          <select v-model="eselonFilter" class="filter-select filter-select-wide" aria-label="Filter eselon">
            <option value="all">Semua eselon</option>
            <option value="eselon1">Eselon I</option>
            <option value="eselon2">Eselon II</option>
          </select>
        </div>
      </div>

      <div v-if="loading" class="p-10 text-sm text-slate-500 text-center">Memuat data...</div>
      <div v-else-if="errorMessage" class="p-10 text-sm text-red-600 text-center">{{ errorMessage }}</div>
      <div v-else class="min-w-0 overflow-hidden">
        <table class="unit-table w-full text-[12px] sm:text-[13px] border-collapse">
          <colgroup>
            <col class="col-no" />
            <col class="col-nama" />
            <col class="col-level" />
            <col class="col-action" />
          </colgroup>
          <thead class="unit-table-head">
            <tr>
              <th class="th-no">No</th>
              <th class="th-nama">Unit kerja</th>
              <th class="th-level">Level</th>
              <th class="th-action">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!paginatedRows.length">
              <td colspan="4" class="px-3 py-8 text-center text-slate-500">Tidak ada unit sesuai filter.</td>
            </tr>
            <tr v-for="(row, rowIndex) in paginatedRows" :key="row.id" class="unit-table-row">
              <td class="td-no"><span class="row-no">{{ displayRowNumber(rowIndex) }}</span></td>
              <td class="td-nama">
                <span class="td-clip" :title="row.nama">{{ row.nama }}</span>
              </td>
              <td class="td-level">
                <span
                  class="level-pill"
                  :class="levelPillClass(row.level, row.isPuncak)"
                  :title="row.levelTooltip"
                >{{ row.levelLabel }}</span>
              </td>
              <td class="td-action">
                <div class="td-center action-group">
                  <button type="button" class="action-btn action-btn-edit" title="Ubah" :aria-label="`Ubah ${row.nama}`" @click="openModal(row)">
                    <IconPencil :size="14" :stroke="'2'" />
                  </button>
                  <button type="button" class="action-btn action-btn-delete" title="Hapus" :aria-label="`Hapus ${row.nama}`" @click="requestDeleteUnit(row)">
                    <IconTrash :size="14" :stroke="'2'" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="px-3 py-2 border-t border-slate-200/80 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-600">
        <span>Menampilkan {{ pageRangeLabel }} dari {{ filteredRows.length }} data</span>
        <div class="flex items-center gap-2">
          <button type="button" class="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40" :disabled="currentPage <= 1" @click="currentPage--">Prev</button>
          <span class="tabular-nums">{{ currentPage }} / {{ totalPages }}</span>
          <button type="button" class="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40" :disabled="currentPage >= totalPages" @click="currentPage++">Next</button>
        </div>
      </div>
    </div>

    <Teleport to="body">
      <div v-if="showModal" class="unit-modal-root" role="dialog" aria-modal="true" @click.self="closeModal">
        <div class="unit-modal-panel unit-modal-panel-form">
          <header class="unit-modal-header">
            <div>
              <p class="unit-modal-eyebrow">Master unit kerja</p>
              <h2 class="unit-modal-title">{{ isEdit ? 'Ubah unit' : 'Tambah unit' }}</h2>
            </div>
            <button type="button" class="unit-modal-close" aria-label="Tutup" @click="closeModal">
              <IconX :size="20" :stroke="'2'" />
            </button>
          </header>
          <form class="unit-modal-form" @submit.prevent="saveUnitKerja">
            <div class="unit-modal-body">
              <div class="form-field">
                <label class="form-label">Level <span v-if="!isEdit" class="form-required">*</span></label>
                <select v-model="formData.level" class="form-control form-select">
                  <option :value="null">— Tidak dipilih —</option>
                  <option v-for="lvl in levelOptions" :key="lvl.value" :value="lvl.value">{{ lvl.label }}</option>
                </select>
                <p v-if="selectedLevelDesc" class="form-hint">{{ selectedLevelDesc }}</p>
              </div>
              <div class="form-field" :class="{ 'form-field-disabled': !levelChosenForAdd }">
                <label class="form-label">Unit induk <span v-if="!isEdit" class="form-required">*</span></label>
                <p v-if="!isEdit && !levelChosenForAdd" class="form-hint">Pilih level terlebih dahulu, lalu tentukan unit induk.</p>
                <template v-else>
                  <div class="relative mb-1">
                    <input
                      v-model="parentSearch"
                      type="text"
                      placeholder="Cari unit induk..."
                      class="form-control form-control-search"
                      :disabled="!isEdit && !levelChosenForAdd"
                    />
                    <button
                      v-if="parentSearch || parentIndukChosen"
                      type="button"
                      class="unit-clear-btn"
                      aria-label="Hapus filter / pilihan induk"
                      @mousedown.prevent
                      @click="clearParentSelection"
                    >
                      <IconX :size="16" :stroke="'2'" />
                    </button>
                  </div>
                  <div class="parent-picker" role="listbox" aria-label="Pilih unit induk">
                    <button
                      type="button"
                      role="option"
                      class="parent-option"
                      :class="{ 'parent-option-selected': parentIndukChosen && formData.parentId == null }"
                      :aria-selected="parentIndukChosen && formData.parentId == null"
                      @click="selectParentInduk(null)"
                    >
                      <span class="parent-option-name">(Tidak ada — unit level teratas)</span>
                    </button>
                    <button
                      v-for="u in filteredParentOptions"
                      :key="u.id"
                      type="button"
                      role="option"
                      class="parent-option"
                      :class="{ 'parent-option-selected': parentIndukChosen && Number(formData.parentId) === Number(u.id) }"
                      :aria-selected="parentIndukChosen && Number(formData.parentId) === Number(u.id)"
                      :disabled="u.id === formData.id"
                      :title="`${u.levelBadge} · ${u.nama}`"
                      @click="selectParentInduk(u.id)"
                    >
                      <span class="parent-option-badge">{{ u.levelBadge }}</span>
                      <span class="parent-option-name">{{ u.nama }}</span>
                    </button>
                    <p v-if="!filteredParentOptions.length" class="parent-picker-empty">Tidak ada unit induk sesuai filter.</p>
                  </div>
                  <p v-if="selectedParentSummary" class="form-hint form-hint-selected">
                    Terpilih: {{ selectedParentSummary }}
                  </p>
                  <p v-if="normalizeLevel(formData.level) === 2" class="form-hint text-amber-800">
                    Eselon II: induk Setama/Deputi [L1] atau LAN [L0] untuk satker langsung.
                  </p>
                </template>
              </div>
              <Transition name="unit-field-reveal">
                <div v-if="showNamaUnitField" class="form-field">
                  <label class="form-label">Nama unit kerja <span class="form-required">*</span></label>
                  <input
                    ref="namaInputRef"
                    v-model="formData.nama"
                    type="text"
                    required
                    class="form-control"
                    placeholder="Contoh: Biro Perencanaan"
                  />
                </div>
              </Transition>
            </div>
            <footer class="unit-modal-footer">
              <button type="button" class="btn-secondary" @click="closeModal">Batal</button>
              <button type="submit" class="btn-primary" :disabled="isSaving || !canSubmitUnitForm">
                {{ isSaving ? 'Menyimpan...' : 'Simpan' }}
              </button>
            </footer>
          </form>
        </div>
      </div>
    </Teleport>

    <Teleport to="body">
      <div
        v-if="deleteModal.open"
        class="unit-modal-root"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-unit-title"
        @click.self="closeDeleteModal"
      >
        <div class="unit-modal-panel unit-modal-panel-sm">
          <header class="unit-modal-header unit-modal-header-danger">
            <div>
              <p class="unit-modal-eyebrow">Konfirmasi</p>
              <h2 id="delete-unit-title" class="unit-modal-title">Hapus unit kerja?</h2>
            </div>
            <button type="button" class="unit-modal-close" aria-label="Tutup" @click="closeDeleteModal">
              <IconX :size="20" :stroke="'2'" />
            </button>
          </header>
          <div class="unit-modal-body">
            <p class="text-sm text-slate-700 leading-relaxed">
              Unit <strong>{{ deleteModal.nama }}</strong> akan dihapus permanen dari SI-REVA.
            </p>
            <p class="form-hint mt-2">
              Unit puncak LAN, unit yang masih punya anak organisasi, atau yang masih dipakai user tidak dapat dihapus.
            </p>
          </div>
          <footer class="unit-modal-footer">
            <button type="button" class="btn-secondary" :disabled="deleteModal.loading" @click="closeDeleteModal">
              Batal
            </button>
            <button type="button" class="btn-danger" :disabled="deleteModal.loading" @click="confirmDeleteUnit">
              {{ deleteModal.loading ? 'Menghapus...' : 'Ya, hapus' }}
            </button>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup>
import { useToast } from '#imports'
import { computed, nextTick, ref, reactive, watch } from 'vue'
import {
  IconPencil,
  IconTrash,
  IconPlus,
  IconDownload,
  IconX,
  IconBuilding,
  IconHierarchy2,
  IconSitemap,
} from '@tabler/icons-vue'
import { printOrgChart } from '~/utils/printOrgChart.js'
import {
  isEselonOne,
  isUnitPuncak,
  levelLabel,
  levelTooltip,
  sortUnitsDepthFirst,
} from '@/utils/sortOrgUnits'

definePageMeta({ layout: 'dashboard' })

const toast = useToast()

const printLoading = ref(false)
const searchQuery = ref('')
const eselonFilter = ref('all')
const currentPage = ref(1)
const pageSize = 10

const fetcher = (url) => fetch(url).then((r) => r.json())
const { data, error, pending, refresh } = useFetch('/api/unit-kerja', { lazy: true, default: () => [] })

const loading = computed(() => pending.value && !data.value)
const errorMessage = computed(() => {
  if (!error.value) return ''
  return error.value instanceof Error ? error.value.message : 'Gagal memuat data unit kerja.'
})

const units = computed(() => (Array.isArray(data.value) ? data.value : []))

const sortedUnits = computed(() => sortUnitsDepthFirst(units.value))

const summary = computed(() => {
  const list = sortedUnits.value
  return {
    total: list.length,
    eselon1: list.filter((u) => isEselonOne(u.level ?? null)).length,
    eselon2: list.filter((u) => u.level === 2).length,
  }
})

const tableRows = computed(() =>
  sortedUnits.value.map((item, index) => ({
    no: index + 1,
    id: item.id,
    nama: item.nama || '-',
    kode: item.kode || '',
    level: item.level ?? null,
    levelLabel: levelLabel(item.level, item.kode),
    levelTooltip: levelTooltip(item.level, item.kode),
    isPuncak: isUnitPuncak(item.level ?? null, item.kode),
    aksi: '',
  })),
)

function rowMatchesEselonFilter(level) {
  if (eselonFilter.value === 'eselon1') return isEselonOne(level)
  if (eselonFilter.value === 'eselon2') return level === 2
  return true
}

const filteredRows = computed(() => {
  let rows = tableRows.value.filter((r) => rowMatchesEselonFilter(r.level))
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return rows
  return rows.filter((r) => r.nama.toLowerCase().includes(q) || r.kode.toLowerCase().includes(q))
})

const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize)))
const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredRows.value.slice(start, start + pageSize)
})

const pageRangeLabel = computed(() => {
  if (!filteredRows.value.length) return '0'
  const start = (currentPage.value - 1) * pageSize + 1
  const end = Math.min(currentPage.value * pageSize, filteredRows.value.length)
  return `${start}-${end}`
})

function displayRowNumber(indexInPage) {
  return (currentPage.value - 1) * pageSize + indexInPage + 1
}

watch([searchQuery, eselonFilter], () => {
  currentPage.value = 1
})

function levelPillClass(level, isPuncak) {
  if (isPuncak || level === 0) return 'level-pill-l0'
  if (level === 1) return 'level-pill-l1'
  if (level === 2) return 'level-pill-l2'
  return 'level-pill-na'
}

function handlePrintOrgChart() {
  if (printLoading.value) return
  printLoading.value = true
  try {
    printOrgChart(units.value)
  } finally {
    printLoading.value = false
  }
}

const levelOptions = [
  { value: 0, label: '0 — Eselon I puncak (LAN)', desc: 'Kepala LAN; tidak punya induk. Sasaran strategis.' },
  { value: 1, label: '1 — Eselon I', desc: 'Setama/Deputi; induk LAN. Sasaran program.' },
  { value: 2, label: '2 — Eselon II', desc: 'Biro/Direktorat/Pusat; induk Eselon I atau LAN (satker). Sasaran kegiatan.' },
]

const deleteModal = reactive({
  open: false,
  id: null,
  nama: '',
  loading: false,
})

const selectedLevelDesc = computed(() => levelOptions.find((o) => o.value === formData.level)?.desc || '')

const rawUnitsById = computed(() => {
  const map = new Map()
  for (const item of units.value) {
    if (item.id != null) map.set(item.id, item)
  }
  return map
})

const showModal = ref(false)
const isEdit = ref(false)
const isSaving = ref(false)
const formData = reactive({ id: null, nama: '', level: null, parentId: null })
const parentSearch = ref('')
/** Hanya tambah: user sudah klik opsi unit induk (termasuk «tidak ada»). */
const parentIndukChosen = ref(false)
const namaInputRef = ref(null)

const levelChosenForAdd = computed(() => isEdit.value || normalizeLevel(formData.level) != null)

const showNamaUnitField = computed(
  () => isEdit.value || (levelChosenForAdd.value && parentIndukChosen.value),
)

const canSubmitUnitForm = computed(() => {
  if (isEdit.value) return String(formData.nama || '').trim().length > 0
  if (!levelChosenForAdd.value || !parentIndukChosen.value) return false
  return String(formData.nama || '').trim().length > 0
})

function normalizeLevel(value) {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) ? n : null
}

function isValidParent(candidate, childLevel, editingId) {
  const level = normalizeLevel(childLevel)
  if (editingId != null && Number(candidate.id) === Number(editingId)) return false
  if (level == null) return true
  if (level === 0) return false
  if (candidate.level == null) return false
  return Number(candidate.level) < level
}

function parentLevelBadge(level) {
  if (level === 0) return 'Puncak'
  if (level === 1) return 'Eselon I'
  if (level === 2) return 'Eselon II'
  return level != null ? `L${level}` : '—'
}

const filteredParentOptions = computed(() => {
  const q = parentSearch.value.trim().toLowerCase()
  return units.value
    .filter((u) => isValidParent(u, formData.level, formData.id))
    .filter((u) => !q || u.nama?.toLowerCase().includes(q))
    .map((u) => ({ ...u, levelBadge: parentLevelBadge(u.level ?? null) }))
    .sort((a, b) => {
      if ((a.level ?? 99) !== (b.level ?? 99)) return (a.level ?? 99) - (b.level ?? 99)
      return a.nama?.localeCompare(b.nama, 'id', { sensitivity: 'base' }) ?? 0
    })
})

const selectedParentSummary = computed(() => {
  if (!parentIndukChosen.value && !isEdit.value) return ''
  if (formData.parentId == null || formData.parentId === '') {
    return '(Tidak ada — unit level teratas)'
  }
  const u = rawUnitsById.value.get(Number(formData.parentId))
  if (!u) return ''
  return `${parentLevelBadge(u.level ?? null)} · ${u.nama || '—'}`
})

function selectParentInduk(parentId) {
  parentIndukChosen.value = true
  formData.parentId = parentId
}

function clearParentSelection() {
  parentSearch.value = ''
  formData.parentId = null
  parentIndukChosen.value = false
  if (!isEdit.value) formData.nama = ''
}

watch(
  () => formData.level,
  () => {
    if (!isEdit.value) {
      parentIndukChosen.value = false
      formData.parentId = null
      formData.nama = ''
    }
    if (formData.parentId == null) return
    const parent = rawUnitsById.value.get(Number(formData.parentId))
    if (!parent || !isValidParent(parent, formData.level, formData.id)) {
      formData.parentId = null
      if (!isEdit.value) parentIndukChosen.value = false
    }
  },
)

watch(showNamaUnitField, (visible) => {
  if (!visible || isEdit.value) return
  nextTick(() => namaInputRef.value?.focus())
})

function openModal(row) {
  isEdit.value = !!row
  parentSearch.value = ''
  parentIndukChosen.value = !!row
  if (row) {
    formData.id = row.id
    const originalItem = rawUnitsById.value.get(Number(row.id))
    if (originalItem) {
      formData.nama = originalItem.nama || ''
      formData.level = originalItem.level ?? null
      formData.parentId = originalItem.parentId ?? null
    } else {
      formData.nama = row.nama !== '-' ? row.nama : ''
      formData.level = row.level ?? null
      formData.parentId = null
    }
  } else {
    formData.id = null
    formData.nama = ''
    formData.level = null
    formData.parentId = null
  }
  showModal.value = true
}

function closeModal() {
  showModal.value = false
}

async function saveUnitKerja() {
  if (isSaving.value || !canSubmitUnitForm.value) return
  const editing = formData.id != null
  if (!editing && (!levelChosenForAdd.value || !parentIndukChosen.value)) {
    toast.error('Lengkapi data', 'Pilih level dan unit induk terlebih dahulu.')
    return
  }
  if (!String(formData.nama || '').trim()) {
    toast.error('Nama wajib', 'Isi nama unit kerja.')
    return
  }
  isSaving.value = true
  try {
    const response = await fetch('/api/unit-kerja', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: formData.id,
        nama: formData.nama,
        level: normalizeLevel(formData.level),
        parentId: formData.parentId != null && formData.parentId !== '' ? Number(formData.parentId) : null,
      }),
    })
    const result = await response.json().catch(() => ({}))
    if (!response.ok) {
      throw new Error(result.statusMessage || result.message || 'Gagal menyimpan data')
    }
    closeModal()
    await refresh()
    toast.success(
      editing ? 'Unit kerja diperbarui' : 'Unit kerja ditambahkan',
      editing ? 'Perubahan data unit berhasil disimpan.' : 'Unit baru berhasil ditambahkan.',
    )
  } catch (err) {
    toast.error('Gagal menyimpan unit', err.message || 'Terjadi kesalahan saat menyimpan data')
  } finally {
    isSaving.value = false
  }
}

function requestDeleteUnit(row) {
  deleteModal.id = row.id
  deleteModal.nama = row.nama
  deleteModal.open = true
}

function resetDeleteModal() {
  deleteModal.open = false
  deleteModal.id = null
  deleteModal.nama = ''
  deleteModal.loading = false
}

function closeDeleteModal() {
  if (deleteModal.loading) return
  resetDeleteModal()
}

async function confirmDeleteUnit() {
  if (deleteModal.id == null || deleteModal.loading) return
  deleteModal.loading = true
  try {
    const response = await fetch('/api/unit-kerja', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: deleteModal.id }),
    })
    if (!response.ok) {
      let message = 'Gagal menghapus unit'
      try {
        const result = await response.json()
        message = result.message || result.statusMessage || result.error || message
      } catch {
        /* ignore */
      }
      throw new Error(message)
    }
    const deletedName = deleteModal.nama
    resetDeleteModal()
    await refresh()
    toast.success('Unit kerja dihapus', deletedName ? `${deletedName} dihapus permanen.` : undefined)
  } catch (err) {
    toast.error('Gagal menghapus unit', err.message || 'Terjadi kesalahan saat menghapus data')
    deleteModal.loading = false
  }
}
</script>

<style scoped>
.master-unit-page {
  --sv-brand-900: #0e3359;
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
.btn-page-primary:hover { background: var(--sv-brand-800); }

.btn-outline-page {
  border: 1px solid var(--sv-brand-100);
  background: #fff;
  color: var(--sv-brand-800);
  font-weight: 600;
}
.btn-outline-page:hover:not(:disabled) { background: var(--sv-brand-50); }

/* Stat cards — selaras Kelola user (master-user.vue) */
.stats-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
}

@media (min-width: 640px) {
  .stats-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.stat-card {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  padding: 1rem 1.125rem;
  border-radius: 0.625rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.toolbar-filters {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.filter-select {
  appearance: none;
  height: 2.25rem;
  min-width: 9.75rem;
  padding: 0 2rem 0 0.625rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  background-color: #fff;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.5rem center;
  background-size: 1rem;
  font-size: 0.8125rem;
  line-height: 1.25rem;
  color: #334155;
  cursor: pointer;
}

.filter-select-wide {
  min-width: 10.75rem;
}

.filter-select:focus {
  outline: none;
  border-color: var(--sv-brand-700);
  box-shadow: 0 0 0 2px rgb(44 120 200 / 0.18);
}

.stat-card-total {
  border-left: 4px solid var(--sv-brand-700);
}

.stat-card-l1 {
  border-left: 4px solid #2563eb;
}

.stat-card-l2 {
  border-left: 4px solid #94a3b8;
}

.stat-icon-wrap {
  flex-shrink: 0;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon-total {
  color: var(--sv-brand-800);
  background: var(--sv-brand-50);
}

.stat-icon-l1 {
  color: #1d4ed8;
  background: #eff6ff;
}

.stat-icon-l2 {
  color: #64748b;
  background: #f1f5f9;
}

.stat-body {
  min-width: 0;
  flex: 1;
}

.stat-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
  margin: 0;
}

.stat-value {
  margin: 0.25rem 0 0;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
}

.stat-value-l1 {
  color: #1d4ed8;
}

.stat-value-l2 {
  color: #475569;
}

.stat-meta {
  margin: 0.375rem 0 0;
  font-size: 0.75rem;
  color: #94a3b8;
  line-height: 1.35;
}

.unit-table {
  table-layout: fixed;
  width: 100%;
}
.col-no { width: 2.75rem; }
.col-nama { width: auto; }
.col-level { width: 7.5rem; }
.col-action { width: 6.5rem; }

.unit-table th,
.unit-table td {
  padding: 0.5625rem 0.75rem;
  vertical-align: middle;
  box-sizing: border-box;
}

.unit-table-head tr {
  background: linear-gradient(180deg, var(--sv-brand-800) 0%, var(--sv-brand-900) 100%);
}
.unit-table-head th {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.045em;
  text-transform: uppercase;
  color: #f8fafc;
  border-bottom: 2px solid #163a61;
}
.th-no, .td-no { text-align: center; }
.th-level, .td-level { text-align: center; }
.th-action, .td-action { text-align: center; }

.row-no {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}

.td-clip {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.unit-kode {
  display: block;
  margin-top: 0.125rem;
  font-size: 0.625rem;
  color: #94a3b8;
  font-family: ui-monospace, monospace;
}
.unit-puncak-hint {
  display: block;
  margin-top: 0.125rem;
  font-size: 0.625rem;
  font-weight: 600;
  color: var(--sv-brand-800);
  letter-spacing: 0.02em;
}

.level-pill {
  display: inline-block;
  box-sizing: border-box;
  min-width: 4.5rem;
  padding: 0.125rem 0.375rem;
  border-radius: 0.25rem;
  font-size: 0.6875rem;
  font-weight: 600;
  text-align: center;
  white-space: nowrap;
  border: 1px solid transparent;
}
.level-pill-l0 { color: var(--sv-brand-900); background: var(--sv-brand-50); border-color: var(--sv-brand-100); }

.unit-modal-header-danger {
  background: linear-gradient(180deg, #991b1b 0%, #7f1d1d 100%);
}
.btn-danger {
  height: 2.375rem;
  padding: 0 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  border: 1px solid #7f1d1d;
  background: #b91c1c;
  color: #fff;
  cursor: pointer;
}
.btn-danger:hover:not(:disabled) { background: #991b1b; }
.btn-danger:disabled { opacity: 0.55; cursor: wait; }
.level-pill-l1 { color: #1e40af; background: #eff6ff; border-color: #bfdbfe; }
.level-pill-l2 { color: #334155; background: #f1f5f9; border-color: #cbd5e1; }
.level-pill-na { color: #64748b; background: #f8fafc; border-color: #e2e8f0; }

.unit-table-row:hover { background: #f4f8fc; }
.unit-table tbody td { border-bottom: 1px solid #e8edf2; }

.td-center { display: flex; align-items: center; justify-content: center; }
.action-group { display: inline-flex; gap: 0.25rem; }

.action-btn {
  height: 1.5rem;
  width: 1.5rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.action-btn-edit {
  color: var(--sv-brand-800);
  background: #fff;
  border-color: var(--sv-brand-100);
}
.action-btn-edit:hover {
  color: #fff;
  background: var(--sv-brand-700);
  border-color: var(--sv-brand-700);
}
.action-btn-delete {
  color: #991b1b;
  background: #fff;
  border-color: #fecaca;
}
.action-btn-delete:hover {
  color: #fff;
  background: #b91c1c;
  border-color: #b91c1c;
}

.unit-modal-root {
  --sv-brand-900: #0e3359;
  --sv-brand-800: #1d5691;
  --sv-brand-700: #2c78c8;
  --sv-brand-100: #cbdeec;
  --sv-brand-50: #f3f8fc;
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgb(15 23 42 / 0.35);
  backdrop-filter: blur(3px);
}

.unit-modal-panel-form {
  max-width: 36rem;
}

.unit-modal-panel {
  width: 100%;
  max-width: 32rem;
  max-height: min(90vh, 44rem);
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 0.625rem;
  border: 1px solid #cbd5e1;
  box-shadow: 0 20px 40px rgb(15 23 42 / 0.12);
  overflow: hidden;
}

.unit-modal-header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: linear-gradient(180deg, var(--sv-brand-800) 0%, var(--sv-brand-900) 100%);
  color: #f8fafc;
}
.unit-modal-eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(248 250 252 / 0.75);
}
.unit-modal-title { margin: 0.25rem 0 0; font-size: 1.125rem; font-weight: 600; }
.unit-modal-close {
  width: 2rem;
  height: 2rem;
  border-radius: 0.375rem;
  border: 1px solid rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.08);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.unit-modal-body {
  padding: 1.125rem 1.25rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}
.unit-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.875rem 1.25rem;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
}

.form-label {
  display: block;
  margin-bottom: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
}
.form-required { color: #dc2626; }
.form-control {
  width: 100%;
  min-height: 2.375rem;
  padding: 0 0.75rem;
  font-size: 0.875rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
}
.form-control:focus {
  outline: none;
  border-color: var(--sv-brand-700);
  box-shadow: 0 0 0 3px rgb(44 120 200 / 0.18);
}
.form-select {
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.625rem center;
  background-size: 1rem;
  padding-right: 2rem;
}
.form-hint { margin: 0.375rem 0 0; font-size: 0.75rem; color: #64748b; line-height: 1.45; }
.form-hint-selected {
  font-weight: 600;
  color: var(--sv-brand-800);
}

.form-field-disabled .form-label {
  color: #94a3b8;
}

.unit-field-reveal-enter-active,
.unit-field-reveal-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}
.unit-field-reveal-enter-from,
.unit-field-reveal-leave-to {
  opacity: 0;
  transform: translateY(-0.35rem);
}

.parent-picker {
  max-height: 12.5rem;
  overflow-y: auto;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  background: #fff;
}
.parent-picker-empty {
  margin: 0;
  padding: 0.75rem;
  font-size: 0.8125rem;
  color: #64748b;
  text-align: center;
}
.parent-option {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem 0.625rem;
  text-align: left;
  border: none;
  border-bottom: 1px solid #f1f5f9;
  background: transparent;
  cursor: pointer;
}
.parent-option:last-of-type {
  border-bottom: none;
}
.parent-option:hover:not(:disabled) {
  background: var(--sv-brand-50);
}
.parent-option-selected {
  background: #eff6ff;
  box-shadow: inset 3px 0 0 var(--sv-brand-700);
}
.parent-option:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.parent-option-badge {
  flex-shrink: 0;
  margin-top: 0.0625rem;
  font-size: 0.625rem;
  font-weight: 600;
  line-height: 1.2;
  padding: 0.1875rem 0.375rem;
  border-radius: 0.25rem;
  background: #f1f5f9;
  color: #475569;
  white-space: nowrap;
}
.parent-option-name {
  flex: 1;
  min-width: 0;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: #334155;
  word-break: break-word;
}

.unit-clear-btn {
  position: absolute;
  right: 0.375rem;
  top: 50%;
  transform: translateY(-50%);
  width: 1.75rem;
  height: 1.75rem;
  border: none;
  border-radius: 0.375rem;
  background: #e2e8f0;
  color: #475569;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
}

.btn-primary, .btn-secondary {
  height: 2.375rem;
  padding: 0 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  cursor: pointer;
}
.btn-primary {
  border: 1px solid var(--sv-brand-800);
  background: var(--sv-brand-700);
  color: #fff;
}
.btn-primary:hover:not(:disabled) { background: var(--sv-brand-800); }
.btn-primary:disabled { opacity: 0.55; }
.btn-secondary {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #475569;
}
</style>
