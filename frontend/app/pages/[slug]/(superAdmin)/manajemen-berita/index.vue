<template>
  <div class="w-full min-w-0 max-w-full space-y-5">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Manajemen Berita</h1>
        <p class="text-sm text-slate-500 mt-1">
          Berita yang disimpan di sini langsung tampil di beranda (3 terbaru) dan halaman
          <NuxtLink to="/berita" target="_blank" class="text-blue-700 hover:underline">Berita</NuxtLink>.
        </p>
      </div>
      <button
        type="button"
        class="btn-page-primary rounded-lg px-4 py-2 inline-flex items-center gap-2 text-sm shrink-0"
        @click="openModal()"
      >
        <IconPlus :size="18" :stroke="'2'" />
        Tambah berita
      </button>
    </div>

    <div class="bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <div class="px-3 py-2.5 border-b border-slate-200/80 bg-slate-50/50">
        <div class="relative">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari judul berita..."
            class="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[var(--sv-brand-700)] bg-white"
          />
          <IconSearch :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
      </div>

      <div class="overflow-x-auto">
        <table class="min-w-full text-sm">
          <thead class="bg-slate-50 text-left text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th class="px-4 py-3 font-semibold">Berita</th>
              <th class="px-4 py-3 font-semibold whitespace-nowrap">Tgl. tayang</th>
              <th class="px-4 py-3 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="3" class="px-4 py-10 text-center text-slate-500">Memuat berita...</td>
            </tr>
            <tr v-else-if="errorMessage">
              <td colspan="3" class="px-4 py-10 text-center text-red-600">{{ errorMessage }}</td>
            </tr>
            <tr v-else-if="!pagedRows.length">
              <td colspan="3" class="px-4 py-10 text-center text-slate-500">
                {{ rows.length ? 'Tidak ada berita yang cocok dengan pencarian.' : 'Belum ada berita. Klik "Tambah berita" untuk memulai.' }}
              </td>
            </tr>
            <tr v-for="row in pagedRows" :key="row.id" class="hover:bg-slate-50/60 align-top">
              <td class="px-4 py-3 min-w-[18rem]">
                <div class="flex gap-3">
                  <img
                    v-if="row.gambarUrl"
                    :src="row.gambarUrl"
                    alt=""
                    referrerpolicy="no-referrer"
                    class="h-14 w-20 shrink-0 rounded-md object-cover bg-slate-100"
                    @error="($event.target as HTMLImageElement).style.display = 'none'"
                  />
                  <div v-else class="flex h-14 w-20 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-400">
                    <IconPhoto :size="22" />
                  </div>
                  <div class="min-w-0">
                    <p class="font-medium text-slate-900 line-clamp-2">{{ row.judul }}</p>
                    <p v-if="row.tag" class="text-xs text-[#2B3A8C] mt-0.5">{{ row.tag }}</p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 whitespace-nowrap text-slate-600">{{ formatTanggalLengkap(row.tanggalTerbit) || '—' }}</td>
              <td class="px-4 py-3">
                <div class="flex justify-end gap-1.5">
                  <a :href="`/berita/${row.id}`" target="_blank" rel="noopener noreferrer" class="icon-action" title="Lihat di halaman publik">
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
        <div class="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-xl bg-white shadow-2xl">
          <header class="flex items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
            <div>
              <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">Manajemen Berita</p>
              <h2 class="text-lg font-semibold text-slate-900">{{ isEdit ? 'Ubah berita' : 'Tambah berita' }}</h2>
            </div>
            <button type="button" class="text-slate-400 hover:text-slate-700" aria-label="Tutup" :disabled="isSaving" @click="closeModal">
              <IconX :size="20" />
            </button>
          </header>

          <div v-if="isLoadingDetail" class="px-5 py-16 text-center text-slate-500 text-sm">Memuat data berita...</div>

          <form v-else class="px-5 py-4 space-y-4" @submit.prevent="saveBerita">
            <div>
              <label class="form-label" for="brt-judul">Judul <span class="text-red-500">*</span></label>
              <input id="brt-judul" v-model="form.judul" type="text" maxlength="255" class="form-control" :class="{ 'border-red-400': errors.judul }" />
              <p v-if="errors.judul" class="text-xs text-red-600 mt-1">{{ errors.judul }}</p>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="form-label" for="brt-tanggal">Tanggal tayang <span class="text-red-500">*</span></label>
                <input id="brt-tanggal" v-model="form.tanggalTerbit" type="date" class="form-control" :class="{ 'border-red-400': errors.tanggalTerbit }" />
                <p v-if="errors.tanggalTerbit" class="text-xs text-red-600 mt-1">{{ errors.tanggalTerbit }}</p>
              </div>
              <div>
                <label class="form-label" for="brt-tag">Tag</label>
                <input id="brt-tag" v-model="form.tag" type="text" maxlength="255" placeholder="mis. Kinerja, Evaluasi" class="form-control" />
                <p class="text-xs text-slate-500 mt-1">Pisahkan dengan koma.</p>
              </div>
            </div>

            <div>
              <label class="form-label" for="brt-gambar">Link gambar</label>
              <input
                id="brt-gambar"
                v-model="form.gambarUrl"
                type="url"
                inputmode="url"
                placeholder="https://.../gambar.jpg"
                class="form-control"
                :class="{ 'border-red-400': errors.gambarUrl }"
                autocomplete="off"
                @input="previewFailed = false"
              />
              <p v-if="errors.gambarUrl" class="text-xs text-red-600 mt-1">{{ errors.gambarUrl }}</p>
              <p v-else class="text-xs text-slate-500 mt-1">
                Gunakan link langsung ke file gambar (.jpg, .png, .webp). Link halaman Google Drive biasanya tidak bisa ditampilkan sebagai gambar.
              </p>
              <img
                v-if="form.gambarUrl.trim() && isValidHttpUrl(form.gambarUrl.trim()) && !previewFailed"
                :src="form.gambarUrl.trim()"
                alt="Pratinjau gambar"
                referrerpolicy="no-referrer"
                class="mt-2 h-40 w-full rounded-lg object-cover bg-slate-100"
                @error="previewFailed = true"
              />
              <p v-else-if="previewFailed" class="text-xs text-amber-600 mt-1">Gambar tidak bisa dimuat dari link ini.</p>
            </div>

            <div>
              <div class="flex items-center justify-between">
                <label class="form-label" for="brt-ringkasan">Ringkasan (tampil di kartu) <span class="text-red-500">*</span></label>
                <span class="text-xs text-slate-400">{{ form.ringkasan.length }}/500</span>
              </div>
              <textarea id="brt-ringkasan" v-model="form.ringkasan" rows="3" maxlength="500" class="form-control" :class="{ 'border-red-400': errors.ringkasan }" />
              <p v-if="errors.ringkasan" class="text-xs text-red-600 mt-1">{{ errors.ringkasan }}</p>
            </div>

            <div>
              <label class="form-label" for="brt-isi">Isi berita <span class="text-red-500">*</span></label>
              <textarea id="brt-isi" v-model="form.isi" rows="10" class="form-control" :class="{ 'border-red-400': errors.isi }" />
              <p v-if="errors.isi" class="text-xs text-red-600 mt-1">{{ errors.isi }}</p>
              <p v-else class="text-xs text-slate-500 mt-1">Teks biasa. Tekan Enter untuk paragraf baru; format HTML tidak diproses.</p>
            </div>

            <div>
              <label class="form-label" for="brt-link">Link berita eksternal (opsional)</label>
              <input
                id="brt-link"
                v-model="form.linkEksternal"
                type="url"
                inputmode="url"
                placeholder="https://..."
                class="form-control"
                :class="{ 'border-red-400': errors.linkEksternal }"
                autocomplete="off"
              />
              <p v-if="errors.linkEksternal" class="text-xs text-red-600 mt-1">{{ errors.linkEksternal }}</p>
              <p v-else class="text-xs text-slate-500 mt-1">Jika diisi, muncul tombol "Buka sumber berita" di halaman detail.</p>
            </div>

            <footer class="flex justify-end gap-2 pt-2">
              <button type="button" class="btn-secondary px-4 py-2 text-sm" :disabled="isSaving" @click="closeModal">Batal</button>
              <button type="submit" class="btn-page-primary rounded-lg px-4 py-2 text-sm" :disabled="isSaving">
                {{ isSaving ? 'Menyimpan...' : isEdit ? 'Simpan perubahan' : 'Simpan berita' }}
              </button>
            </footer>
          </form>
        </div>
      </div>
    </Teleport>

    <MasterConfirmDialog
      v-model:open="deleteDialog.open"
      title="Hapus berita?"
      :message="deleteDialog.message"
      hint="Berita akan hilang dari beranda dan halaman Berita."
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
  IconPhoto,
  IconPlus,
  IconSearch,
  IconTrash,
  IconX,
} from '@tabler/icons-vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { formatTanggalLengkap, type BeritaItem } from '@/utils/berita'

definePageMeta({ layout: 'dashboard' })

const toast = useToast()

const { data, pending, error, refresh } = useFetch<BeritaItem[]>('/api/berita', {
  key: 'manage-berita',
  lazy: true,
  default: () => [],
})
const rows = computed(() => (Array.isArray(data.value) ? data.value : []))
const loading = computed(() => pending.value && !rows.value.length)
const errorMessage = computed(() => (error.value ? 'Gagal memuat berita.' : ''))

// Pencarian + pagination
const searchQuery = ref('')
const currentPage = ref(1)
const pageSize = 10
const filteredRows = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return q ? rows.value.filter((r) => r.judul.toLowerCase().includes(q)) : rows.value
})
const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize)))
const pageStart = computed(() => (currentPage.value - 1) * pageSize)
const pagedRows = computed(() => filteredRows.value.slice(pageStart.value, pageStart.value + pageSize))
watch(searchQuery, () => { currentPage.value = 1 })
watch(totalPages, (n) => { if (currentPage.value > n) currentPage.value = n })

// Form modal
const showModal = ref(false)
const isSaving = ref(false)
const isLoadingDetail = ref(false)
const previewFailed = ref(false)
const editId = ref<number | null>(null)
const isEdit = computed(() => editId.value != null)
const form = reactive({
  judul: '',
  tanggalTerbit: '',
  tag: '',
  gambarUrl: '',
  ringkasan: '',
  isi: '',
  linkEksternal: '',
})
const errors = reactive({
  judul: '',
  tanggalTerbit: '',
  gambarUrl: '',
  ringkasan: '',
  isi: '',
  linkEksternal: '',
})

function todayIso() {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

function resetErrors() {
  for (const k of Object.keys(errors) as (keyof typeof errors)[]) errors[k] = ''
}

function fillForm(b?: BeritaItem | null) {
  form.judul = b?.judul ?? ''
  form.tanggalTerbit = b?.tanggalTerbit ?? todayIso()
  form.tag = b?.tag ?? ''
  form.gambarUrl = b?.gambarUrl ?? ''
  form.ringkasan = b?.ringkasan ?? ''
  form.isi = b?.isi ?? ''
  form.linkEksternal = b?.linkEksternal ?? ''
}

function errorText(err: any, fallback: string) {
  return err?.data?.message || err?.data?.statusMessage || err?.statusMessage || err?.message || fallback
}

async function openModal(row?: BeritaItem) {
  resetErrors()
  previewFailed.value = false
  editId.value = row?.id ?? null
  fillForm(row ? null : undefined)
  showModal.value = true
  if (!row) return
  // Daftar tidak membawa isi artikel, jadi ambil detail lengkap saat ubah.
  isLoadingDetail.value = true
  try {
    const detail = await $fetch<BeritaItem>(`/api/berita/${row.id}`)
    fillForm(detail)
  } catch (err) {
    showModal.value = false
    toast.error('Gagal memuat berita', errorText(err, 'Data berita tidak bisa dimuat.'))
  } finally {
    isLoadingDetail.value = false
  }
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
  if (!form.judul.trim()) errors.judul = 'Judul wajib diisi.'
  if (!form.tanggalTerbit) errors.tanggalTerbit = 'Tanggal tayang wajib diisi.'
  if (form.gambarUrl.trim() && !isValidHttpUrl(form.gambarUrl.trim())) errors.gambarUrl = 'Link harus diawali http:// atau https://.'
  if (!form.ringkasan.trim()) errors.ringkasan = 'Ringkasan wajib diisi.'
  if (!form.isi.trim()) errors.isi = 'Isi berita wajib diisi.'
  if (form.linkEksternal.trim() && !isValidHttpUrl(form.linkEksternal.trim())) errors.linkEksternal = 'Link harus diawali http:// atau https://.'
  return Object.values(errors).every((v) => !v)
}

async function saveBerita() {
  if (isSaving.value || !validate()) return
  isSaving.value = true
  const editing = isEdit.value
  try {
    await $fetch(editing ? `/api/berita/${editId.value}` : '/api/berita', {
      method: editing ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
      body: {
        judul: form.judul.trim(),
        tanggalTerbit: form.tanggalTerbit,
        tag: form.tag.trim() || null,
        gambarUrl: form.gambarUrl.trim() || null,
        ringkasan: form.ringkasan.trim(),
        isi: form.isi.trim(),
        linkEksternal: form.linkEksternal.trim() || null,
      },
    })
    showModal.value = false
    await refresh()
    await refreshNuxtData(['home-berita', 'list-berita'])
    toast.success(editing ? 'Berita diperbarui' : 'Berita ditambahkan', 'Perubahan sudah tampil di beranda dan halaman Berita.')
  } catch (err) {
    toast.error('Gagal menyimpan berita', errorText(err, 'Terjadi kesalahan saat menyimpan data.'))
  } finally {
    isSaving.value = false
  }
}

// Hapus
const deleteDialog = reactive({ open: false, id: null as number | null, message: '', loading: false })

function requestDelete(row: BeritaItem) {
  deleteDialog.id = row.id
  deleteDialog.message = `Berita "${row.judul}" akan dihapus.`
  deleteDialog.open = true
}

async function confirmDelete() {
  if (deleteDialog.id == null || deleteDialog.loading) return
  deleteDialog.loading = true
  try {
    await $fetch(`/api/berita/${deleteDialog.id}`, {
      method: 'DELETE',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    })
    deleteDialog.open = false
    await refresh()
    await refreshNuxtData(['home-berita', 'list-berita'])
    toast.success('Berita dihapus')
  } catch (err) {
    toast.error('Gagal menghapus berita', errorText(err, 'Terjadi kesalahan saat menghapus data.'))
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
