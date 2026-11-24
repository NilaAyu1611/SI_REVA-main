<template>
  <!-- Edit Modal -->
  <Teleport to="body">
    <Transition name="modal">
      <div
        v-if="showEditModal"
        class="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center"
        @click.self="showEditModal = false"
      >
        <div class="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
          <h2 class="text-lg font-bold mb-4">Edit Laporan</h2>
          <form @submit.prevent="submitEdit">
            <div class="space-y-4">
              <div>
                <label class="block text-sm font-medium mb-1">Ringkasan</label>
                <textarea
                  v-model="editData.uraian"
                  class="w-full p-2 border border-slate-300 rounded text-sm"
                  rows="4"
                />
              </div>
              <div>
                <label class="block text-sm font-medium mb-1">Catatan (opsional)</label>
                <textarea
                  v-model="editData.notes"
                  class="w-full p-2 border border-slate-300 rounded text-sm"
                  rows="2"
                  placeholder="Alasan perubahan..."
                />
              </div>
            </div>
            <div class="flex gap-2 mt-6">
              <button
                type="button"
                class="flex-1 px-4 py-2 border border-slate-300 rounded hover:bg-slate-50"
                @click="showEditModal = false"
              >
                Batal
              </button>
              <button
                type="submit"
                :disabled="editLoading"
                class="flex-1 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 disabled:opacity-50"
              >
                {{ editLoading ? 'Menyimpan…' : 'Simpan' }}
              </button>
            </div>
            <p v-if="editError" class="text-red-600 text-sm mt-2">{{ editError }}</p>
          </form>
        </div>
      </div>
    </Transition>

    <!-- Delete Confirmation Modal -->
    <Transition name="modal">
      <div
        v-if="showDeleteConfirm"
        class="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center"
        @click.self="showDeleteConfirm = false"
      >
        <div class="bg-white rounded-lg shadow-xl max-w-md w-full mx-4 p-6">
          <h2 class="text-lg font-bold mb-2 text-red-600">Hapus Laporan?</h2>
          <p class="text-sm text-slate-600 mb-4">
            Tindakan ini tidak bisa dibatalkan. Data akan ditandai sebagai dihapus dan tersimpan dalam audit trail.
          </p>
          <div class="space-y-3">
            <div>
              <label class="block text-sm font-medium mb-1">Alasan penghapusan</label>
              <textarea
                v-model="deleteData.notes"
                class="w-full p-2 border border-slate-300 rounded text-sm"
                rows="2"
                placeholder="Jelaskan alasan penghapusan..."
                required
              />
            </div>
          </div>
          <div class="flex gap-2 mt-6">
            <button
              type="button"
              class="flex-1 px-4 py-2 border border-slate-300 rounded hover:bg-slate-50"
              @click="showDeleteConfirm = false"
            >
              Batal
            </button>
            <button
              type="button"
              :disabled="deleteLoading || !deleteData.notes"
              class="flex-1 px-4 py-2 bg-red-600 text-white rounded hover:bg-red-700 disabled:opacity-50"
              @click="submitDelete"
            >
              {{ deleteLoading ? 'Menghapus…' : 'Hapus' }}
            </button>
          </div>
          <p v-if="deleteError" class="text-red-600 text-sm mt-2">{{ deleteError }}</p>
        </div>
      </div>
    </Transition>

    <!-- History Modal -->
    <Transition name="modal">
      <div
        v-if="showHistoryModal"
        class="fixed inset-0 z-50 bg-black bg-opacity-50 flex items-center justify-center"
        @click.self="showHistoryModal = false"
      >
        <div class="bg-white rounded-lg shadow-xl max-w-2xl w-full mx-4 p-6 max-h-96 overflow-y-auto">
          <h2 class="text-lg font-bold mb-4">Riwayat Audit</h2>
          <div v-if="historyLoading" class="text-center text-slate-500 py-4">Memuat…</div>
          <div v-else-if="auditTrail.length === 0" class="text-center text-slate-500 py-4">Belum ada riwayat.</div>
          <div v-else class="space-y-3">
            <div
              v-for="entry in auditTrail"
              :key="entry.id"
              class="border border-slate-200 rounded p-3 text-sm"
            >
              <div class="flex justify-between items-start mb-2">
                <span class="font-medium">{{ entry.action }}</span>
                <span class="text-xs text-slate-500">{{ formatTime(entry.timestamp) }}</span>
              </div>
              <p class="text-xs text-slate-600 mb-1">Oleh: <strong>{{ entry.performedBy }}</strong></p>
              <p v-if="entry.notes" class="text-xs text-slate-600">Catatan: {{ entry.notes }}</p>
              <details v-if="entry.changes" class="text-xs mt-2">
                <summary class="cursor-pointer text-slate-600 hover:text-slate-900">Perubahan detail</summary>
                <pre class="mt-1 p-2 bg-slate-100 rounded text-xs overflow-x-auto">{{ JSON.stringify(entry.changes, null, 2) }}</pre>
              </details>
            </div>
          </div>
          <button
            type="button"
            class="w-full mt-4 px-4 py-2 border border-slate-300 rounded hover:bg-slate-50"
            @click="showHistoryModal = false"
          >
            Tutup
          </button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { ref } from 'vue'

interface EditData {
  uraian: string
  notes: string
}

interface DeleteData {
  notes: string
}

interface AuditEntry {
  id: string
  action: string
  performedBy: string
  timestamp: string
  notes?: string
  changes?: Record<string, any>
}

const props = defineProps<{
  recordId: number | null
  isSuperAdmin?: boolean
}>()

const emit = defineEmits<{
  saved: []
  deleted: []
}>()

const showEditModal = ref(false)
const showDeleteConfirm = ref(false)
const showHistoryModal = ref(false)

const editData = ref<EditData>({
  uraian: '',
  notes: '',
})

const deleteData = ref<DeleteData>({
  notes: '',
})

const editLoading = ref(false)
const editError = ref('')
const deleteLoading = ref(false)
const deleteError = ref('')
const historyLoading = ref(false)
const auditTrail = ref<AuditEntry[]>([])

const openEditModal = () => {
  editError.value = ''
  editData.value = { uraian: '', notes: '' }
  showEditModal.value = true
}

const openDeleteConfirm = () => {
  deleteError.value = ''
  deleteData.value = { notes: '' }
  showDeleteConfirm.value = true
}

const openHistoryModal = async () => {
  showHistoryModal.value = true
  historyLoading.value = true
  try {
    if (props.recordId) {
      const res = await fetch(`/api/laporan-kinerja-triwulan/${props.recordId}/history`)
      if (res.ok) {
        auditTrail.value = await res.json()
      }
    }
  } catch (err) {
    console.error('Failed to load audit trail:', err)
  } finally {
    historyLoading.value = false
  }
}

const submitEdit = async () => {
  if (!props.recordId) return
  editLoading.value = true
  editError.value = ''

  try {
    const res = await fetch(`/api/laporan-kinerja-triwulan/${props.recordId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(editData.value),
    })

    if (!res.ok) {
      editError.value = 'Gagal menyimpan perubahan'
      return
    }

    showEditModal.value = false
    emit('saved')
  } catch (err) {
    editError.value = 'Terjadi kesalahan saat menyimpan'
  } finally {
    editLoading.value = false
  }
}

const submitDelete = async () => {
  if (!props.recordId) return
  deleteLoading.value = true
  deleteError.value = ''

  try {
    const res = await fetch(`/api/laporan-kinerja-triwulan/${props.recordId}`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(deleteData.value),
    })

    if (!res.ok) {
      deleteError.value = 'Gagal menghapus laporan'
      return
    }

    showDeleteConfirm.value = false
    emit('deleted')
  } catch (err) {
    deleteError.value = 'Terjadi kesalahan saat menghapus'
  } finally {
    deleteLoading.value = false
  }
}

const formatTime = (timestamp: string) => {
  return new Date(timestamp).toLocaleString('id-ID')
}

defineExpose({
  openEditModal,
  openDeleteConfirm,
  openHistoryModal,
  showEditModal,
  showDeleteConfirm,
  showHistoryModal,
})
</script>

<style scoped>
.modal-enter-active,
.modal-leave-active {
  transition: opacity 150ms ease;
}
.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
