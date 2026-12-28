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

    <div class="bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden">
      <!-- Toolbar: cari + jumlah + baris per halaman -->
      <div class="px-4 py-3 border-b border-slate-200/80 bg-gradient-to-b from-slate-50 to-white flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div class="relative flex-1 min-w-0 max-w-xl">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari judul, ringkasan, atau tag..."
            class="w-full pl-9 pr-3 py-2.5 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[var(--sv-brand-700)] focus:ring-2 focus:ring-blue-100 bg-white"
          />
          <IconSearch :size="16" class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        </div>
        <div class="flex flex-wrap items-center gap-3 text-sm text-slate-600">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 font-medium text-slate-700">
            Total
            <span class="tabular-nums text-[#2B3A8C]">{{ rows.length }}</span>
            berita
          </span>
          <label class="inline-flex items-center gap-2">
            <span class="text-slate-500 whitespace-nowrap">Baris per halaman</span>
            <select
              v-model.number="pageSize"
              class="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm focus:outline-none focus:border-[var(--sv-brand-700)]"
            >
              <option v-for="n in pageSizeOptions" :key="n" :value="n">{{ n }}</option>
            </select>
          </label>
        </div>
      </div>

      <!-- Daftar berita (scroll dalam kartu agar rapi saat banyak data) -->
      <div class="berita-table-scroll overflow-auto">
        <table class="min-w-full text-sm berita-table">
          <thead class="berita-table-head">
            <tr>
              <th class="berita-th berita-th--center w-14">No.</th>
              <th class="berita-th min-w-[14rem]">Judul berita</th>
              <th class="berita-th w-40 whitespace-nowrap">Tanggal tayang</th>
              <th class="berita-th w-28 whitespace-nowrap">Jam tayang</th>
              <th class="berita-th berita-th--center w-36">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="loading">
              <td colspan="5" class="px-4 py-14 text-center text-slate-500">Memuat berita...</td>
            </tr>
            <tr v-else-if="errorMessage">
              <td colspan="5" class="px-4 py-14 text-center text-red-600">{{ errorMessage }}</td>
            </tr>
            <tr v-else-if="!pagedRows.length">
              <td colspan="5" class="px-4 py-14 text-center text-slate-500">
                {{ rows.length ? 'Tidak ada berita yang cocok dengan pencarian.' : 'Belum ada berita. Klik "Tambah berita" untuk memulai.' }}
              </td>
            </tr>
            <tr
              v-for="(row, index) in pagedRows"
              :key="row.id"
              class="align-top transition-colors hover:bg-blue-50/40 even:bg-slate-50/50"
            >
              <td class="px-3 py-3.5 text-center text-slate-500 tabular-nums font-medium">
                {{ rowNumber(index) }}
              </td>
              <td class="px-4 py-3.5 min-w-[16rem]">
                <div class="flex gap-3">
                  <img
                    v-if="row.gambarUrl"
                    :src="beritaGambarSrc(row.gambarUrl)"
                    alt=""
                    referrerpolicy="no-referrer"
                    class="h-16 w-[4.5rem] shrink-0 rounded-lg object-cover bg-slate-100 ring-1 ring-slate-200/80"
                    @error="($event.target as HTMLImageElement).style.display = 'none'"
                  />
                  <div v-else class="flex h-16 w-[4.5rem] shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-400 ring-1 ring-slate-200/80">
                    <IconPhoto :size="24" stroke="1.5" />
                  </div>
                  <div class="min-w-0 flex-1">
                    <p class="font-semibold text-slate-900 leading-snug line-clamp-2">{{ row.judul }}</p>
                    <p v-if="row.ringkasan" class="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">{{ row.ringkasan }}</p>
                    <p v-if="row.tag" class="text-xs font-medium text-[#2B3A8C] mt-1.5">
                      <span class="text-slate-400 font-normal">Tag:</span> {{ row.tag }}
                    </p>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3.5 whitespace-nowrap text-slate-800">
                {{ formatTanggalLengkap(row.tanggalTerbit) || '—' }}
              </td>
              <td class="px-4 py-3.5 whitespace-nowrap">
                <span v-if="formatJamTerbit(row.waktuTerbit)" class="inline-flex tabular-nums rounded-md bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                  {{ formatJamTerbit(row.waktuTerbit) }}
                  <span class="text-slate-400 font-normal ml-1">WIB</span>
                </span>
                <span v-else class="text-slate-400">—</span>
              </td>
              <td class="px-4 py-3.5">
                <div class="flex justify-center gap-1.5">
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
        v-if="filteredRows.length > 0 && !loading"
        class="px-4 py-3 border-t border-slate-200/80 bg-slate-50/60 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between text-sm text-slate-600"
      >
        <p>
          Menampilkan
          <span class="font-semibold text-[#2B3A8C] tabular-nums">{{ pageRangeLabel }}</span>
          berita
          <span class="text-slate-500">({{ pageSize }} per halaman)</span>
          <span v-if="searchQuery.trim()" class="text-slate-500">· hasil pencarian</span>
        </p>
        <div class="flex flex-wrap items-center gap-2">
          <button
            type="button"
            class="btn-secondary px-3 py-1.5 text-sm"
            :disabled="currentPage <= 1"
            @click="currentPage = 1"
          >
            Awal
          </button>
          <button type="button" class="btn-secondary px-3 py-1.5 text-sm" :disabled="currentPage <= 1" @click="currentPage--">
            Sebelumnya
          </button>
          <span class="px-2 tabular-nums font-medium text-slate-800">Halaman {{ currentPage }} / {{ totalPages }}</span>
          <button type="button" class="btn-secondary px-3 py-1.5 text-sm" :disabled="currentPage >= totalPages" @click="currentPage++">
            Berikutnya
          </button>
          <button
            type="button"
            class="btn-secondary px-3 py-1.5 text-sm"
            :disabled="currentPage >= totalPages"
            @click="currentPage = totalPages"
          >
            Akhir
          </button>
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

            <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label class="form-label" for="brt-tanggal">Tanggal tayang <span class="text-red-500">*</span></label>
                <input id="brt-tanggal" v-model="form.tanggalTerbit" type="date" class="form-control" :class="{ 'border-red-400': errors.tanggalTerbit }" />
                <p v-if="errors.tanggalTerbit" class="text-xs text-red-600 mt-1">{{ errors.tanggalTerbit }}</p>
              </div>
              <div>
                <label class="form-label" for="brt-jam">Jam tayang <span class="text-red-500">*</span></label>
                <input
                  id="brt-jam"
                  v-model="form.waktuTerbit"
                  type="time"
                  step="60"
                  class="form-control"
                  :class="{ 'border-red-400': errors.waktuTerbit }"
                />
                <p v-if="errors.waktuTerbit" class="text-xs text-red-600 mt-1">{{ errors.waktuTerbit }}</p>
                <p v-else class="text-xs text-slate-500 mt-1">Waktu lokal (WIB). Saat tambah baru, otomatis jam sekarang.</p>
              </div>
              <div>
                <label class="form-label" for="brt-tag">Tag</label>
                <input id="brt-tag" v-model="form.tag" type="text" maxlength="255" placeholder="mis. Kinerja, Evaluasi" class="form-control" />
                <p class="text-xs text-slate-500 mt-1">Pisahkan dengan koma.</p>
              </div>
            </div>

            <div>
              <label class="form-label">Gambar sampul (opsional)</label>
              <p class="text-xs text-slate-500 mb-2">
                Dipakai sebagai cover di beranda dan kartu berita. Pilih unggah dari perangkat atau tempel link langsung ke file gambar.
              </p>
              <div
                class="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-sm"
                role="tablist"
                aria-label="Sumber gambar sampul"
              >
                <button
                  type="button"
                  role="tab"
                  class="rounded-md px-3 py-1.5 font-medium transition"
                  :class="coverMode === 'device' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
                  :disabled="coverUploading || isSaving"
                  @click="setCoverMode('device')"
                >
                  Dari perangkat
                </button>
                <button
                  type="button"
                  role="tab"
                  class="rounded-md px-3 py-1.5 font-medium transition"
                  :class="coverMode === 'link' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'"
                  :disabled="coverUploading || isSaving"
                  @click="setCoverMode('link')"
                >
                  Dari link
                </button>
              </div>
              <div v-if="coverPreviewSrc && !previewFailed" class="mt-3 relative">
                <img
                  :src="coverPreviewSrc"
                  alt="Pratinjau gambar sampul"
                  class="h-40 w-full rounded-lg object-cover bg-slate-100 border border-slate-200"
                  @error="previewFailed = true"
                />
                <button
                  type="button"
                  class="absolute top-2 right-2 rounded-lg bg-white/95 px-2 py-1 text-xs font-medium text-slate-700 shadow border border-slate-200 hover:bg-white"
                  :disabled="coverUploading || isSaving"
                  @click="clearCover"
                >
                  Hapus gambar
                </button>
              </div>
              <p v-else-if="previewFailed" class="text-xs text-amber-600 mt-2">Gambar tidak bisa ditampilkan. Coba link lain atau unggah dari perangkat.</p>
              <div v-if="coverMode === 'device'" class="flex flex-wrap items-center gap-2 mt-3">
                <label
                  class="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                  :class="{ 'opacity-60 pointer-events-none': coverUploading || isSaving }"
                >
                  <IconPhoto :size="18" />
                  {{ coverUploading ? 'Mengunggah...' : form.gambarUrl ? 'Ganti gambar' : 'Pilih dari perangkat' }}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    class="sr-only"
                    :disabled="coverUploading || isSaving"
                    @change="onCoverFileSelected"
                  />
                </label>
                <span class="text-xs text-slate-500">JPG, PNG, WebP, atau GIF — maks. 3 MB.</span>
              </div>
              <div v-else class="mt-3 space-y-1">
                <input
                  id="brt-gambar-link"
                  v-model="form.gambarUrl"
                  type="url"
                  inputmode="url"
                  placeholder="https://.../gambar.jpg"
                  class="form-control"
                  :class="{ 'border-red-400': errors.gambarUrl }"
                  autocomplete="off"
                  :disabled="coverUploading || isSaving"
                  @input="onCoverLinkInput"
                />
                <p class="text-xs text-slate-500">
                  Gunakan link langsung ke file gambar (.jpg, .png, .webp). Link halaman Google Drive biasanya tidak bisa ditampilkan sebagai gambar.
                </p>
              </div>
              <p v-if="errors.gambarUrl" class="text-xs text-red-600 mt-1">{{ errors.gambarUrl }}</p>
            </div>

            <div>
              <div class="flex items-center justify-between">
                <label class="form-label" for="brt-ringkasan">Ringkasan (tampil di kartu) <span class="text-red-500">*</span></label>
                <span class="text-xs text-slate-400">{{ form.ringkasan.length }}/500</span>
              </div>
              <textarea
                id="brt-ringkasan"
                v-model="form.ringkasan"
                rows="3"
                maxlength="500"
                class="form-control font-semibold text-slate-800"
                :class="{ 'border-red-400': errors.ringkasan }"
                placeholder="2–4 kalimat singkat: inti berita untuk kartu dan kotak ringkasan di atas artikel."
              />
              <p v-if="errors.ringkasan" class="text-xs text-red-600 mt-1">{{ errors.ringkasan }}</p>
              <p v-else class="text-xs text-slate-500 mt-1">
                Jangan salin isi artikel panjang di sini. Ringkasan tampil <strong>lebih tebal</strong> dan dalam kotak biru di halaman detail; isi berita di bawahnya bergaya artikel biasa.
              </p>
            </div>

            <div>
              <label class="form-label" for="brt-isi">Isi berita <span class="text-red-500">*</span></label>
              <BeritaIsiEditor v-model="form.isi" :invalid="!!errors.isi" :disabled="isSaving || coverUploading" />
              <p v-if="errors.isi" class="text-xs text-red-600 mt-1">{{ errors.isi }}</p>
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
              <button type="submit" class="btn-page-primary rounded-lg px-4 py-2 text-sm" :disabled="isSaving || coverUploading">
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
import BeritaIsiEditor from '@/components/BeritaIsiEditor.vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { beritaGambarSrc, formatJamTerbit, formatTanggalLengkap, type BeritaItem } from '@/utils/berita'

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
const pageSizeOptions = [5, 10, 25, 50, 100]
const pageSize = ref(5)
const filteredRows = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return rows.value
  return rows.value.filter((r) => {
    const hay = [r.judul, r.ringkasan, r.tag].filter(Boolean).join(' ').toLowerCase()
    return hay.includes(q)
  })
})
const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize.value)))
const pageStart = computed(() => (currentPage.value - 1) * pageSize.value)
const pagedRows = computed(() => filteredRows.value.slice(pageStart.value, pageStart.value + pageSize.value))
const pageRangeLabel = computed(() => {
  const total = filteredRows.value.length
  if (!total) return '0'
  const from = pageStart.value + 1
  const to = Math.min(pageStart.value + pageSize.value, total)
  return `${from}–${to} dari ${total}`
})
function rowNumber(index: number) {
  return pageStart.value + index + 1
}
watch(searchQuery, () => { currentPage.value = 1 })
watch(pageSize, () => { currentPage.value = 1 })
watch(totalPages, (n) => { if (currentPage.value > n) currentPage.value = n })

// Form modal
const showModal = ref(false)
const isSaving = ref(false)
const isLoadingDetail = ref(false)
const previewFailed = ref(false)
const coverMode = ref<'device' | 'link'>('device')
const coverUploading = ref(false)
const localPreviewUrl = ref<string | null>(null)
let localPreviewObjectUrl: string | null = null
const editId = ref<number | null>(null)
const isEdit = computed(() => editId.value != null)
const form = reactive({
  judul: '',
  tanggalTerbit: '',
  waktuTerbit: '',
  tag: '',
  gambarUrl: '',
  ringkasan: '',
  isi: '',
  linkEksternal: '',
})
const errors = reactive({
  judul: '',
  tanggalTerbit: '',
  waktuTerbit: '',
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

function nowTimeLocal() {
  const d = new Date()
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
}

function waktuToInput(waktu: string | null | undefined) {
  return formatJamTerbit(waktu) || nowTimeLocal()
}

function resetErrors() {
  for (const k of Object.keys(errors) as (keyof typeof errors)[]) errors[k] = ''
}

function revokeLocalPreview() {
  if (localPreviewObjectUrl) {
    URL.revokeObjectURL(localPreviewObjectUrl)
    localPreviewObjectUrl = null
  }
  localPreviewUrl.value = null
}

const coverPreviewSrc = computed(() => {
  if (localPreviewUrl.value) return localPreviewUrl.value
  const saved = form.gambarUrl.trim()
  return saved ? beritaGambarSrc(saved) : ''
})

function inferCoverMode(gambarUrl: string): 'device' | 'link' {
  const t = gambarUrl.trim()
  if (!t) return 'device'
  if (t.startsWith('/api/berita/gambar/files/')) return 'device'
  return 'link'
}

function setCoverMode(mode: 'device' | 'link') {
  if (coverMode.value === mode) return
  coverMode.value = mode
  errors.gambarUrl = ''
  previewFailed.value = false
}

function onCoverLinkInput() {
  errors.gambarUrl = ''
  previewFailed.value = false
}

function fillForm(b?: BeritaItem | null) {
  form.judul = b?.judul ?? ''
  form.tanggalTerbit = b?.tanggalTerbit ?? todayIso()
  form.waktuTerbit = b ? waktuToInput(b.waktuTerbit) : nowTimeLocal()
  form.tag = b?.tag ?? ''
  form.gambarUrl = b?.gambarUrl ?? ''
  form.ringkasan = b?.ringkasan ?? ''
  form.isi = b?.isi ?? ''
  form.linkEksternal = b?.linkEksternal ?? ''
  coverMode.value = inferCoverMode(form.gambarUrl)
}

function errorText(err: any, fallback: string) {
  const apiMsg = err?.data?.message || err?.data?.statusMessage
  if (apiMsg) return String(apiMsg)
  const status = err?.status ?? err?.statusCode ?? err?.response?.status
  if (status === 404) {
    return 'API upload tidak ditemukan. Jalankan ulang backend terbaru (npm run backend:run di folder proyek).'
  }
  if (status === 401 || status === 403) {
    return 'Sesi habis atau tidak punya akses. Muat ulang halaman dan login lagi sebagai Super Admin.'
  }
  return err?.statusMessage || err?.message || fallback
}

function clearCover() {
  revokeLocalPreview()
  form.gambarUrl = ''
  previewFailed.value = false
}

async function onCoverFileSelected(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  if (file.size > 3 * 1024 * 1024) {
    errors.gambarUrl = 'Ukuran gambar maksimal 3 MB.'
    return
  }
  const okType = /^image\/(jpeg|png|webp|gif)$/i.test(file.type)
  if (!okType) {
    errors.gambarUrl = 'Gunakan JPG, PNG, WebP, atau GIF.'
    return
  }
  errors.gambarUrl = ''
  coverMode.value = 'device'
  revokeLocalPreview()
  localPreviewObjectUrl = URL.createObjectURL(file)
  localPreviewUrl.value = localPreviewObjectUrl
  previewFailed.value = false
  coverUploading.value = true
  try {
    const body = new FormData()
    body.append('file', file)
    const res = await $fetch<{ url: string }>('/api/berita/gambar/upload', {
      method: 'POST',
      body,
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
      credentials: 'include',
    })
    form.gambarUrl = res.url
    revokeLocalPreview()
  } catch (err) {
    revokeLocalPreview()
    form.gambarUrl = ''
    toast.error('Gagal mengunggah gambar', errorText(err, 'Gambar tidak bisa disimpan.'))
  } finally {
    coverUploading.value = false
  }
}

async function openModal(row?: BeritaItem) {
  resetErrors()
  revokeLocalPreview()
  previewFailed.value = false
  coverMode.value = 'device'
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
  revokeLocalPreview()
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

function isValidGambarUrl(value: string) {
  const t = value.trim()
  if (!t) return true
  if (t.startsWith('/api/berita/gambar/files/')) return true
  return isValidHttpUrl(t)
}

function validate() {
  resetErrors()
  if (!form.judul.trim()) errors.judul = 'Judul wajib diisi.'
  if (!form.tanggalTerbit) errors.tanggalTerbit = 'Tanggal tayang wajib diisi.'
  if (!form.waktuTerbit.trim()) errors.waktuTerbit = 'Jam tayang wajib diisi.'
  else if (!/^\d{1,2}:\d{2}$/.test(form.waktuTerbit.trim())) errors.waktuTerbit = 'Format jam tidak valid (HH:mm).'
  if (form.gambarUrl.trim() && !isValidGambarUrl(form.gambarUrl.trim())) {
    errors.gambarUrl =
      coverMode.value === 'link'
        ? 'Link gambar harus diawali http:// atau https://.'
        : 'Gambar belum terunggah dengan benar.'
  }
  if (coverUploading.value) errors.gambarUrl = 'Tunggu hingga unggahan gambar selesai.'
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
        waktuTerbit: form.waktuTerbit.trim(),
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
.berita-table-scroll {
  max-height: min(70vh, 42rem);
}
.berita-table-head {
  position: sticky;
  top: 0;
  z-index: 10;
}
.berita-th {
  padding: 0.75rem 1rem;
  text-align: left;
  font-size: 0.8125rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: #fff;
  background: linear-gradient(135deg, #2b3a8c 0%, #2663a3 55%, #1f4f85 100%);
  border-bottom: 2px solid rgba(255, 255, 255, 0.12);
  box-shadow: 0 2px 8px rgba(43, 58, 140, 0.25);
}
.berita-table-head tr th:first-child {
  padding-left: 0.75rem;
}
.berita-table-head tr th:last-child {
  padding-right: 1rem;
}
.berita-th--center {
  text-align: center;
}
.berita-th--right {
  text-align: right;
}
</style>
