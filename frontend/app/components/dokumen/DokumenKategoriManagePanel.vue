<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[1001] flex items-end sm:items-center justify-center bg-slate-900/40 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kat-manage-title"
      @click.self="emit('update:open', false)"
    >
      <div class="w-full max-w-lg max-h-[88vh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden">
        <header class="shrink-0 px-5 py-4 border-b border-slate-200">
          <div class="flex items-start justify-between gap-3">
            <div>
              <h2 id="kat-manage-title" class="text-lg font-semibold text-slate-900">Kategori dokumen</h2>
              <p class="text-xs text-slate-500 mt-1 leading-relaxed">
                Atur pilihan kategori yang digunakan pada formulir dokumen dan halaman publik.
              </p>
            </div>
            <button
              type="button"
              class="text-slate-400 hover:text-slate-700 p-1"
              aria-label="Tutup"
              @click="emit('update:open', false)"
            >
              <IconX :size="22" />
            </button>
          </div>
        </header>

        <div class="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div v-if="pending && !rows.length" class="text-sm text-slate-500 text-center py-6">Memuat...</div>
          <div v-else-if="loadError" class="text-sm text-red-600 text-center py-6 space-y-2">
            <p>{{ loadError }}</p>
            <button type="button" class="btn-secondary px-3 py-1.5 text-sm" @click="refresh()">Coba lagi</button>
          </div>

          <ul v-else class="space-y-2">
            <li
              v-for="row in displayRows"
              :key="row.id"
              class="flex items-center gap-3 rounded-lg border px-3 py-2.5"
              :class="row.aktif ? 'border-slate-200 bg-white' : 'border-slate-100 bg-slate-50/80 opacity-75'"
            >
              <span
                class="inline-block shrink-0 rounded-md px-2 py-0.5 text-xs font-semibold max-w-[10rem] truncate"
                :class="badgeClass(row.warna)"
                :title="row.nama"
              >
                {{ row.nama }}
              </span>
              <span v-if="!row.aktif" class="text-[10px] text-slate-500 shrink-0">tidak dipilih di form</span>
              <div class="ml-auto flex shrink-0 gap-1">
                <button type="button" class="icon-action" title="Ubah nama & warna" @click="openForm(row)">
                  <IconPencil :size="15" />
                </button>
                <button type="button" class="icon-action icon-action-danger" title="Hapus" @click="requestDelete(row)">
                  <IconTrash :size="15" />
                </button>
              </div>
            </li>
            <li v-if="!displayRows.length" class="text-sm text-slate-500 text-center py-4">
              Belum ada kategori. Tambahkan satu agar bisa menyimpan dokumen.
            </li>
          </ul>

          <div v-if="!formOpen" class="pt-1">
            <button
              type="button"
              class="w-full rounded-lg border border-dashed border-slate-300 py-2.5 text-sm font-medium text-slate-600 hover:border-blue-400 hover:text-blue-700 hover:bg-blue-50/40 transition-colors"
              @click="openForm()"
            >
              + Tambah kategori
            </button>
          </div>

          <form v-else class="rounded-xl border border-blue-200 bg-blue-50/30 p-4 space-y-3" @submit.prevent="save">
            <p class="text-sm font-semibold text-slate-800">{{ editId ? 'Ubah kategori' : 'Kategori baru' }}</p>
            <div>
              <label class="form-label" for="kat-nama">Nama kategori <span class="text-red-500">*</span></label>
              <input
                id="kat-nama"
                v-model="form.nama"
                type="text"
                maxlength="80"
                placeholder="mis. Peraturan Menteri"
                class="form-control"
                required
              />
            </div>
            <div>
              <p class="form-label mb-2">Warna label</p>
              <div class="swatch-row" role="radiogroup" aria-label="Warna label kategori">
                <button
                  v-for="c in DOKUMEN_KATEGORI_PALETTE"
                  :key="c"
                  type="button"
                  class="swatch"
                  :class="[
                    DOKUMEN_KATEGORI_SWATCH_BG[c],
                    form.warna === c ? 'swatch--on' : '',
                  ]"
                  :aria-label="c"
                  :aria-pressed="form.warna === c"
                  @click="form.warna = c"
                />
              </div>
              <p class="text-[11px] text-slate-500 mt-2">
                Contoh tampilan:
                <span
                  class="inline-block ml-1 rounded-md px-2 py-0.5 text-xs font-semibold"
                  :class="badgeClass(form.warna)"
                >
                  {{ form.nama.trim() || 'Nama kategori' }}
                </span>
              </p>
            </div>
            <label v-if="editId" class="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
              <input v-model="form.hidden" type="checkbox" class="mt-0.5 rounded border-slate-300" />
              <span>Kategori ini tidak akan muncul saat menambah dokumen baru.</span>
            </label>
            <footer class="flex justify-end gap-2 pt-1">
              <button type="button" class="btn-secondary px-3 py-1.5 text-sm" :disabled="saving" @click="cancelForm">
                Batal
              </button>
              <button type="submit" class="btn-page-primary rounded-lg px-3 py-1.5 text-sm" :disabled="saving">
                {{ saving ? 'Menyimpan...' : 'Simpan' }}
              </button>
            </footer>
          </form>
        </div>
      </div>
    </div>
  </Teleport>

  <MasterConfirmDialog
    v-model:open="deleteDialog.open"
    title="Hapus kategori?"
    :message="deleteDialog.message"
    hint="Hanya bisa dihapus jika tidak ada dokumen yang memakai kategori ini."
    confirm-text="Ya, hapus"
    :loading="deleteDialog.loading"
    @confirm="confirmDelete"
  />
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { IconPencil, IconTrash, IconX } from '@tabler/icons-vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import {
  DOKUMEN_KATEGORI_PALETTE,
  DOKUMEN_KATEGORI_SWATCH_BG,
  dokumenKategoriBadgeClass,
  normalizeDokumenKategoriWarna,
  suggestDokumenKategoriWarna,
  type DokumenKategoriWarna,
} from '@/utils/dokumenKategoriStyle'

export interface DokumenKategoriRow {
  id: number
  nama: string
  urutan: number
  warna: string
  aktif: boolean
}

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ 'update:open': [boolean]; changed: [] }>()

const toast = useToast()
const { data, pending, error, refresh } = useFetch<DokumenKategoriRow[]>('/api/dokumen/kategori/admin', {
  lazy: true,
  default: () => [],
  headers: { 'X-Requested-With': 'XMLHttpRequest' },
})

watch(
  () => props.open,
  (v) => {
    if (v) void refresh()
  },
)

const rows = computed(() => (Array.isArray(data.value) ? data.value : []))
const displayRows = computed(() =>
  rows.value.slice().sort((a, b) => a.urutan - b.urutan || a.nama.localeCompare(b.nama, 'id')),
)

const loadError = computed(() => {
  if (!error.value) return ''
  const e = error.value as { statusCode?: number; status?: number }
  const code = e.statusCode ?? e.status
  if (code === 404) return 'API belum tersedia. Restart backend (npm run backend:run).'
  if (code === 401 || code === 403) return 'Login ulang sebagai Super Admin.'
  return 'Gagal memuat kategori.'
})
const badgeClass = (w: string) => dokumenKategoriBadgeClass(w)

const formOpen = ref(false)
const saving = ref(false)
const editId = ref<number | null>(null)
const form = reactive({
  nama: '',
  warna: 'indigo' as DokumenKategoriWarna,
  hidden: false,
})

function openForm(row?: DokumenKategoriRow) {
  editId.value = row?.id ?? null
  form.nama = row?.nama ?? ''
  if (row) {
    form.warna = normalizeDokumenKategoriWarna(row.warna)
  } else {
    const used = rows.value.filter((r) => r.aktif).map((r) => r.warna)
    form.warna = suggestDokumenKategoriWarna(used)
  }
  form.hidden = row ? !row.aktif : false
  formOpen.value = true
}

function cancelForm() {
  if (saving.value) return
  formOpen.value = false
  editId.value = null
}

function errorText(err: unknown, fallback: string) {
  const e = err as { data?: { message?: string }; statusMessage?: string; message?: string }
  return e?.data?.message || e?.statusMessage || e?.message || fallback
}

async function save() {
  if (saving.value || !form.nama.trim()) return
  saving.value = true
  const body = {
    nama: form.nama.trim(),
    warna: form.warna,
    aktif: !form.hidden,
  }
  try {
    if (editId.value) {
      await $fetch(`/api/dokumen/kategori/${editId.value}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body,
      })
      toast.success('Kategori diperbarui')
    } else {
      await $fetch('/api/dokumen/kategori', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
        body,
      })
      toast.success('Kategori ditambahkan')
    }
    formOpen.value = false
    editId.value = null
    await refresh()
    emit('changed')
  } catch (err) {
    toast.error('Gagal menyimpan', errorText(err, 'Terjadi kesalahan.'))
  } finally {
    saving.value = false
  }
}

const deleteDialog = reactive({ open: false, id: null as number | null, message: '', loading: false })

function requestDelete(row: DokumenKategoriRow) {
  deleteDialog.id = row.id
  deleteDialog.message = `Hapus "${row.nama}"?`
  deleteDialog.open = true
}

async function confirmDelete() {
  if (deleteDialog.id == null || deleteDialog.loading) return
  deleteDialog.loading = true
  try {
    await $fetch(`/api/dokumen/kategori/${deleteDialog.id}`, {
      method: 'DELETE',
      headers: { 'X-Requested-With': 'XMLHttpRequest' },
    })
    deleteDialog.open = false
    toast.success('Kategori dihapus')
    await refresh()
    emit('changed')
  } catch (err) {
    toast.error('Gagal menghapus', errorText(err, 'Masih dipakai dokumen.'))
  } finally {
    deleteDialog.loading = false
  }
}

defineExpose({ refresh })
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
.swatch-row {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: 0.5rem;
  overflow-x: auto;
  padding: 0.15rem 0.1rem 0.35rem;
  scroll-snap-type: x proximity;
}
.swatch-row .swatch {
  scroll-snap-align: start;
}
.swatch {
  flex-shrink: 0;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 9999px;
  border: 2px solid transparent;
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.08);
  cursor: pointer;
  transition: transform 0.12s ease, box-shadow 0.12s ease;
}
.swatch:hover {
  transform: scale(1.08);
}
.swatch--on {
  border-color: #1e40af;
  box-shadow: 0 0 0 2px #fff, 0 0 0 4px #3b82f6;
}
.icon-action {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.45rem;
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
</style>