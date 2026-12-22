<template>
  <div class="w-full min-w-0 max-w-full space-y-5">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Manajemen Dokumen</h1>
        <p class="text-sm text-slate-500 mt-1">
          Dokumen yang disimpan di sini langsung tampil di halaman publik
          <NuxtLink to="/dokumen" target="_blank" class="text-blue-700 hover:underline">Dokumen</NuxtLink>.
        </p>
      </div>
      <button
        type="button"
        class="btn-page-primary rounded-lg px-4 py-2 inline-flex items-center gap-2 text-sm shrink-0"
        @click="openModal()"
      >
        <IconPlus :size="18" :stroke="'2'" />
        Tambah dokumen
      </button>
    </div>

    <div class="bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <!-- Toolbar -->
      <div class="px-3 py-2.5 border-b border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
        <div class="relative flex-1 min-w-0">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari judul atau nomor dokumen..."
            class="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[var(--sv-brand-700)] bg-white"
          />
          <IconSearch :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
        <select
          v-model="categoryFilter"
          class="sm:w-52 px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-[var(--sv-brand-700)]"
        >
          <option value="all">Semua kategori</option>
          <option v-for="c in KATEGORI" :key="c" :value="c">{{ c }}</option>
        </select>
      </div>

      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="min-w-full text-sm">
          <thead class="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th class="px-4 py-3 font-semibold">Dokumen</th>
              <th class="px-4 py-3 font-semibold">Kategori</th>
              <th class="px-4 py-3 font-semibold whitespace-nowrap">Tgl. terbit</th>
              <th class="px-4 py-3 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="4" class="px-4 py-10 text-center text-slate-500">Memuat dokumen...</td>
            </tr>
            <tr v-else-if="errorMessage">
              <td colspan="4" class="px-4 py-10 text-center text-red-600">{{ errorMessage }}</td>
            </tr>
            <tr v-else-if="!pagedRows.length">
              <td colspan="4" class="px-4 py-10 text-center text-slate-500">
                {{ rows.length ? 'Tidak ada dokumen yang cocok dengan pencarian/filter.' : 'Belum ada dokumen. Klik "Tambah dokumen" untuk memulai.' }}
              </td>
            </tr>
            <tr v-for="row in pagedRows" :key="row.id" class="hover:bg-slate-50/60 align-top">
              <td class="px-4 py-3 min-w-[16rem]">
                <p class="font-medium text-slate-900">{{ row.judul }}</p>
                <p v-if="row.nomor" class="text-xs text-slate-500 italic mt-0.5">{{ row.nomor }}</p>
                <p v-if="row.linkUrl" class="text-xs text-slate-400 mt-0.5 truncate max-w-md" :title="row.linkUrl">{{ row.linkUrl }}</p>
                <p v-else class="text-xs text-amber-600 mt-0.5">Link belum diisi — klik ubah untuk menambahkan</p>
              </td>
              <td class="px-4 py-3 whitespace-nowrap">
                <span class="inline-block px-2.5 py-1 rounded-md text-xs font-semibold" :class="badgeClass(row.kategori)">
                  {{ row.kategori }}
                </span>
              </td>
              <td class="px-4 py-3 whitespace-nowrap text-slate-600">{{ row.tanggalTerbit ? formatDate(row.tanggalTerbit) : row.tahun || '—' }}</td>
              <td class="px-4 py-3">
                <div class="flex justify-end gap-1.5">
                  <a
                    v-if="row.linkUrl"
                    :href="row.linkUrl"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="icon-action"
                    title="Uji link (buka di tab baru)"
                  >
                    <IconExternalLink :size="17" />
                  </a>
                  <button type="button" class="icon-action" title="Ubah" @click="openModal(row)">
                    <IconPencil :size="17" />
                  </button>
                  <button type="button" class="icon-action icon-action-danger" title="Hapus" @click="requestDelete(row)">
                    <IconTrash :size="17" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div
        v-if="filteredRows.length > pageSize"
        class="px-4 py-3 border-t border-slate-200/80 flex items-center justify-between text-sm text-slate-600"
      >
        <span>{{ pageStart + 1 }}–{{ Math.min(pageStart + pageSize, filteredRows.length) }} dari {{ filteredRows.length }}</span>
        <div class="flex items-center gap-2">
          <button type="button" class="btn-secondary px-3 py-1.5 text-sm" :disabled="currentPage <= 1" @click="currentPage--">Sebelumnya</button>
          <span>{{ currentPage }} / {{ totalPages }}</span>
          <button type="button" class="btn-secondary px-3 py-1.5 text-sm" :disabled="currentPage >= totalPages" @click="currentPage++">Berikutnya</button>
        </div>
      </div>
    </div>

    <!-- Modal tambah / ubah -->
    <Teleport to="body">
      <div
        v-if="showModal"
        class="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/50 p-4"
        role="dialog"
        aria-modal="true"
        @click.self="closeModal"
      >
        <div class="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-xl bg-white shadow-2xl">
          <header class="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Manajemen Dokumen</p>
              <h2 class="text-lg font-semibold text-slate-900">{{ isEdit ? 'Ubah dokumen' : 'Tambah dokumen' }}</h2>
            </div>
            <button type="button" class="text-slate-400 hover:text-slate-700" aria-label="Tutup" :disabled="isSaving" @click="closeModal">
              <IconX :size="20" />
            </button>
          </header>

          <form class="px-5 py-4 space-y-4" @submit.prevent="saveDokumen">
            <div>
              <label class="form-label" for="dok-link">Link dokumen <span class="text-red-500">*</span></label>
              <input
                id="dok-link"
                v-model="form.linkUrl"
                type="url"
                inputmode="url"
                placeholder="https://drive.google.com/file/d/..."
                class="form-control"
                :class="{ 'border-red-400': errors.linkUrl }"
                autocomplete="off"
              />
              <p v-if="errors.linkUrl" class="text-xs text-red-600 mt-1">{{ errors.linkUrl }}</p>
              <p v-else class="text-xs text-slate-500 mt-1">
                Bisa dari Google Drive, OneDrive, situs resmi, dll. Untuk Google Drive, atur akses
                "Siapa saja yang memiliki link" agar bisa dibuka pengunjung.
              </p>
            </div>

            <div>
              <label class="form-label" for="dok-judul">Judul <span class="text-red-500">*</span></label>
              <input id="dok-judul" v-model="form.judul" type="text" maxlength="255" class="form-control" :class="{ 'border-red-400': errors.judul }" />
              <p v-if="errors.judul" class="text-xs text-red-600 mt-1">{{ errors.judul }}</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="form-label" for="dok-kategori">Kategori <span class="text-red-500">*</span></label>
                <select id="dok-kategori" v-model="form.kategori" class="form-control" :class="{ 'border-red-400': errors.kategori }">
                  <option value="" disabled>Pilih kategori</option>
                  <option v-for="c in KATEGORI" :key="c" :value="c">{{ c }}</option>
                </select>
                <p v-if="errors.kategori" class="text-xs text-red-600 mt-1">{{ errors.kategori }}</p>
              </div>
              <div>
                <label class="form-label" for="dok-tanggal">Tanggal terbit</label>
                <input id="dok-tanggal" v-model="form.tanggalTerbit" type="date" class="form-control" />
              </div>
            </div>

            <div>
              <label class="form-label" for="dok-nomor">Nomor dokumen</label>
              <input id="dok-nomor" v-model="form.nomor" type="text" maxlength="120" placeholder="mis. No. 29 Tahun 2014" class="form-control" />
            </div>

            <div>
              <label class="form-label" for="dok-deskripsi">Deskripsi singkat</label>
              <textarea id="dok-deskripsi" v-model="form.deskripsi" rows="3" class="form-control" />
            </div>

            <footer class="flex justify-end gap-2 pt-2">
              <button type="button" class="btn-secondary px-4 py-2 text-sm" :disabled="isSaving" @click="closeModal">Batal</button>
              <button type="submit" class="btn-page-primary rounded-lg px-4 py-2 text-sm" :disabled="isSaving">
                {{ isSaving ? 'Menyimpan...' : isEdit ? 'Simpan perubahan' : 'Simpan dokumen' }}
              </button>
            </footer>
          </form>
        </div>
      </div>
    </Teleport>

    <MasterConfirmDialog
      v-model:open="deleteDialog.open"
      title="Hapus dokumen?"
      :message="deleteDialog.message"
      hint="Dokumen akan hilang dari halaman publik. Link aslinya (mis. di Google Drive) tidak ikut terhapus."
      confirm-text="Ya, hapus"
      :loading="deleteDialog.loading"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import {
  IconExternalLink,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from '@tabler/icons-vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'

interface DokumenRow {
  id: number
  judul: string
  kategori: string
  nomor: string | null
  tanggalTerbit: string | null
  tahun: string | null
  deskripsi: string | null
  linkUrl: string | null
}

definePageMeta({ layout: 'dashboard' })

const toast = useToast()

const KATEGORI = ['Perpres', 'Permen PANRB', 'Pedoman', 'Lainnya'] as const
const BADGE: Record<string, string> = {
  Perpres: 'bg-indigo-100 text-indigo-700',
  'Permen PANRB': 'bg-emerald-100 text-emerald-700',
  Pedoman: 'bg-amber-100 text-amber-700',
  Lainnya: 'bg-rose-100 text-rose-700',
}
const badgeClass = (k: string) => BADGE[k] || 'bg-slate-100 text-slate-700'

const { data, pending, error, refresh } = useFetch<DokumenRow[]>('/api/dokumen', { lazy: true, default: () => [] })
const rows = computed(() => (Array.isArray(data.value) ? data.value : []))
const loading = computed(() => pending.value && !rows.value.length)
const errorMessage = computed(() => (error.value ? 'Gagal memuat dokumen.' : ''))

// Pencarian, filter, pagination
const searchQuery = ref('')
const categoryFilter = ref('all')
const currentPage = ref(1)
const pageSize = 10

const filteredRows = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return rows.value.filter((r) => {
    const okCat = categoryFilter.value === 'all' || r.kategori === categoryFilter.value
    const okQ = !q || r.judul.toLowerCase().includes(q) || (r.nomor || '').toLowerCase().includes(q)
    return okCat && okQ
  })
})
const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize)))
const pageStart = computed(() => (currentPage.value - 1) * pageSize)
const pagedRows = computed(() => filteredRows.value.slice(pageStart.value, pageStart.value + pageSize))
watch([searchQuery, categoryFilter], () => { currentPage.value = 1 })
watch(totalPages, (n) => { if (currentPage.value > n) currentPage.value = n })

function formatDate(iso: string) {
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
}

// Form modal
const showModal = ref(false)
const isSaving = ref(false)
const editId = ref<number | null>(null)
const isEdit = computed(() => editId.value != null)
const form = reactive({ judul: '', kategori: '', nomor: '', tanggalTerbit: '', deskripsi: '', linkUrl: '' })
const errors = reactive<{ judul: string; kategori: string; linkUrl: string }>({ judul: '', kategori: '', linkUrl: '' })

function resetErrors() {
  errors.judul = ''
  errors.kategori = ''
  errors.linkUrl = ''
}

function openModal(row?: DokumenRow) {
  resetErrors()
  editId.value = row?.id ?? null
  form.judul = row?.judul ?? ''
  form.kategori = row?.kategori ?? ''
  form.nomor = row?.nomor ?? ''
  form.tanggalTerbit = row?.tanggalTerbit ?? ''
  form.deskripsi = row?.deskripsi ?? ''
  form.linkUrl = row?.linkUrl ?? ''
  showModal.value = true
}

function closeModal() {
  if (isSaving.value) return
  showModal.value = false
}

function isValidHttpUrl(value: string) {
  try {
    const u = new URL(value)
    return u.protocol === 'http:' || u.protocol === 'https:'
  } catch {
    return false
  }
}

function validate() {
  resetErrors()
  if (!form.linkUrl.trim()) errors.linkUrl = 'Link dokumen wajib diisi.'
  else if (!isValidHttpUrl(form.linkUrl.trim())) errors.linkUrl = 'Link harus diawali http:// atau https://.'
  if (!form.judul.trim()) errors.judul = 'Judul wajib diisi.'
  if (!form.kategori) errors.kategori = 'Pilih kategori.'
  return !errors.linkUrl && !errors.judul && !errors.kategori
}

function errorText(err: any, fallback: string) {
  return err?.data?.message || err?.data?.statusMessage || err?.statusMessage || err?.message || fallback
}

async function saveDokumen() {
  if (isSaving.value || !validate()) return
  isSaving.value = true
  const editing = isEdit.value
  try {
    await $fetch(editing ? `/api/dokumen/${editId.value}` : '/api/dokumen', {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: {
        judul: form.judul.trim(),
        kategori: form.kategori,
        nomor: form.nomor.trim() || null,
        tanggalTerbit: form.tanggalTerbit || null,
        deskripsi: form.deskripsi.trim() || null,
        linkUrl: form.linkUrl.trim(),
      },
    })
    showModal.value = false
    await refresh()
    toast.success(editing ? 'Dokumen diperbarui' : 'Dokumen ditambahkan', 'Perubahan sudah tampil di halaman Dokumen.')
  } catch (err) {
    toast.error('Gagal menyimpan dokumen', errorText(err, 'Terjadi kesalahan saat menyimpan data.'))
  } finally {
    isSaving.value = false
  }
}

// Hapus
const deleteDialog = reactive({ open: false, id: null as number | null, message: '', loading: false })

function requestDelete(row: DokumenRow) {
  deleteDialog.id = row.id
  deleteDialog.message = `Dokumen "${row.judul}" akan dihapus.`
  deleteDialog.open = true
}

async function confirmDelete() {
  if (deleteDialog.id == null || deleteDialog.loading) return
  deleteDialog.loading = true
  try {
    await $fetch(`/api/dokumen/${deleteDialog.id}`, {
      method: 'DELETE',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    })
    deleteDialog.open = false
    await refresh()
    toast.success('Dokumen dihapus')
  } catch (err) {
    toast.error('Gagal menghapus dokumen', errorText(err, 'Terjadi kesalahan saat menghapus data.'))
  } finally {
    deleteDialog.loading = false
  }
}
</script>

<style scoped>
.form-label {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.8rem;
  font-weight: 600;
  color: rgb(51 65 85);
}
.form-control {
  width: 100%;
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  border: 1px solid rgb(226 232 240);
  border-radius: 0.5rem;
  background: #fff;
}
.form-control:focus {
  outline: none;
  border-color: var(--sv-brand-700);
}
.icon-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
  color: rgb(71 85 105);
  border: 1px solid rgb(226 232 240);
  background: #fff;
}
.icon-action:hover {
  background: rgb(241 245 249);
}
.icon-action-danger {
  color: rgb(185 28 28);
}
.icon-action-danger:hover {
  background: rgb(254 242 242);
}
</style>
