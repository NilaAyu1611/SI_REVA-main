<template>
  <Teleport to="body">
    <!-- Edit Modal -->
    <Transition name="modal">
      <div v-if="showEditModal" class="modal-overlay" @click.self="closeEditModal">
        <div class="modal-content">
          <div class="modal-header">
            <h2 class="modal-title">Edit Laporan</h2>
            <button
              type="button"
              class="modal-close"
              aria-label="Tutup"
              @click="closeEditModal"
            >
              ✕
            </button>
          </div>

          <form class="modal-body" @submit.prevent="saveEdit">
            <div class="form-group">
              <label class="form-label">Uraian Kegiatan</label>
              <input
                v-model="editForm.uraian"
                type="text"
                class="form-input"
                required
                placeholder="Masukkan uraian kegiatan"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Capaian</label>
              <input
                v-model.number="editForm.capaian"
                type="number"
                class="form-input"
                required
                min="0"
                step="0.01"
                placeholder="Masukkan angka capaian"
              />
            </div>

            <div class="form-group">
              <label class="form-label">Alasan Perubahan *</label>
              <textarea
                v-model="editForm.notes"
                class="form-textarea"
                required
                rows="4"
                placeholder="Jelaskan mengapa data di-edit (wajib diisi untuk audit trail)"
              ></textarea>
            </div>

            <div class="form-hint">
              📝 Catatan: Semua perubahan akan tercatat di sistem untuk keperluan audit.
              Hanya Super Admin yang bisa melakukan perubahan ini.
            </div>

            <div class="modal-footer">
              <button
                type="button"
                class="btn btn-secondary"
                :disabled="isLoading"
                @click="closeEditModal"
              >
                Batal
              </button>
              <button
                type="submit"
                class="btn btn-primary"
                :disabled="isLoading"
              >
                {{ isLoading ? 'Menyimpan...' : 'Simpan Perubahan' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Transition>

    <!-- Delete Confirmation Modal -->
    <Transition name="modal">
      <div v-if="showDeleteConfirm" class="modal-overlay" @click.self="closeDeleteConfirm">
        <div class="modal-content modal-content--small">
          <div class="modal-header modal-header--danger">
            <h2 class="modal-title">Hapus Laporan</h2>
            <button
              type="button"
              class="modal-close"
              aria-label="Tutup"
              @click="closeDeleteConfirm"
            >
              ✕
            </button>
          </div>

          <div class="modal-body">
            <div class="danger-message">
              ⚠️ Apakah Anda yakin ingin menghapus laporan ini?
            </div>

            <p class="form-hint">
              <strong>Laporan:</strong> {{ editingRow?.kegiatan }}
            </p>

            <p class="form-hint">
              📝 Data akan ditandai sebagai "deleted" di sistem.
              Riwayat perubahan tetap tersimpan untuk keperluan audit.
            </p>

            <div class="modal-footer">
              <button
                type="button"
                class="btn btn-secondary"
                :disabled="isLoading"
                @click="closeDeleteConfirm"
              >
                Batal
              </button>
              <button
                type="button"
                class="btn btn-danger"
                :disabled="isLoading"
                @click="confirmDelete"
              >
                {{ isLoading ? 'Menghapus...' : 'Ya, Hapus Laporan' }}
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- History Modal -->
    <Transition name="modal">
      <div v-if="showHistoryModal" class="modal-overlay" @click.self="closeHistoryModal">
        <div class="modal-content modal-content--large">
          <div class="modal-header">
            <h2 class="modal-title">Riwayat Perubahan (Audit Trail)</h2>
            <button
              type="button"
              class="modal-close"
              aria-label="Tutup"
              @click="closeHistoryModal"
            >
              ✕
            </button>
          </div>

          <div class="modal-body">
            <p class="form-hint">
              <strong>Laporan:</strong> {{ editingRow?.kegiatan }}
            </p>

            <div v-if="isLoading" class="loading-state">
              <div class="spinner"></div>
              <p>Memuat riwayat...</p>
            </div>

            <div v-else-if="historyData.length === 0" class="empty-state">
              <p>Belum ada riwayat perubahan untuk laporan ini.</p>
            </div>

            <div v-else class="history-timeline">
              <div
                v-for="(entry, idx) in historyData"
                :key="idx"
                class="history-entry"
                :class="`history-entry--${entry.action.toLowerCase()}`"
              >
                <div class="history-badge">
                  {{ getActionBadge(entry.action) }}
                </div>

                <div class="history-content">
                  <div class="history-header">
                    <strong class="history-action">{{ formatAction(entry.action) }}</strong>
                    <span class="history-time">{{ formatDate(entry.performedAt) }}</span>
                  </div>

                  <p class="history-performer">
                    oleh: <strong>{{ entry.performedBy }}</strong>
                  </p>

                  <div v-if="entry.notes" class="history-notes">
                    <strong>Catatan:</strong> {{ entry.notes }}
                  </div>

                  <div v-if="entry.changes" class="history-changes">
                    <strong>Perubahan:</strong>
                    <ul>
                      <li v-for="(newVal, field) in entry.changes" :key="field">
                        {{ field }}: <code>{{ newVal }}</code>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button
                type="button"
                class="btn btn-secondary"
                @click="closeHistoryModal"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import type { LaporanActionRow, LaporanAuditEntry } from '~/composables/useLaporanActions'
import { useLaporanActions } from '~/composables/useLaporanActions'

defineProps<{
  show: boolean
}>()

const emit = defineEmits<{
  saved: []
  deleted: []
  closed: []
}>()

const {
  showEditModal,
  showDeleteConfirm,
  showHistoryModal,
  isLoading,
  editingRow,
  editForm,
  historyData,
  saveEdit: composableSave,
  confirmDelete: composableConfirm,
  closeEditModal,
  closeDeleteConfirm,
  closeHistoryModal,
} = useLaporanActions()

async function saveEdit() {
  try {
    await composableeSave()
    emit('saved')
  } catch (err) {
    // Error handled by composable toast
  }
}

async function confirmDelete() {
  try {
    await composableConfirm()
    emit('deleted')
  } catch (err) {
    // Error handled by composable toast
  }
}

function formatAction(action: string): string {
  const actions: Record<string, string> = {
    CREATE: 'Dibuat',
    UPDATE: 'Diubah',
    DELETE: 'Dihapus',
    APPROVE: 'Disetujui',
    REJECT: 'Ditolak',
  }
  return actions[action] || action
}

function getActionBadge(action: string): string {
  const badges: Record<string, string> = {
    CREATE: '✨',
    UPDATE: '✏️',
    DELETE: '🗑️',
    APPROVE: '✅',
    REJECT: '❌',
  }
  return badges[action] || '📝'
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr)
  return date.toLocaleString('id-ID', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.5);
  z-index: 1000;
  padding: 1rem;
}

.modal-content {
  position: relative;
  width: 100%;
  max-width: 500px;
  max-height: 90vh;
  overflow-y: auto;
  background: white;
  border-radius: 0.5rem;
  box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
}

.modal-content--small {
  max-width: 400px;
}

.modal-content--large {
  max-width: 700px;
}

.modal-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1.5rem;
  border-bottom: 1px solid #e2e8f0;
}

.modal-header--danger {
  background: #fef2f2;
  border-bottom-color: #fecaca;
}

.modal-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #1e293b;
}

.modal-close {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: none;
  background: none;
  color: #64748b;
  font-size: 1.25rem;
  cursor: pointer;
  transition: color 0.2s ease;
}

.modal-close:hover {
  color: #1e293b;
}

.modal-body {
  padding: 1.5rem;
}

.modal-footer {
  display: flex;
  gap: 0.75rem;
  padding: 1rem 1.5rem;
  border-top: 1px solid #e2e8f0;
  justify-content: flex-end;
}

.form-group {
  margin-bottom: 1.25rem;
}

.form-label {
  display: block;
  margin-bottom: 0.5rem;
  font-weight: 500;
  color: #334155;
  font-size: 0.875rem;
}

.form-input,
.form-textarea {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.375rem;
  font-family: inherit;
  font-size: 0.875rem;
  transition: border-color 0.2s ease;
}

.form-input:focus,
.form-textarea:focus {
  outline: none;
  border-color: #3b82f6;
  box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
}

.form-hint {
  margin: 1rem 0;
  padding: 0.75rem;
  background: #f0fdf4;
  border-left: 3px solid #22c55e;
  border-radius: 0.375rem;
  color: #166534;
  font-size: 0.875rem;
  line-height: 1.5;
}

.danger-message {
  padding: 1rem;
  background: #fee2e2;
  border-left: 3px solid #dc2626;
  border-radius: 0.375rem;
  color: #991b1b;
  font-weight: 500;
  margin-bottom: 1rem;
}

.btn {
  padding: 0.625rem 1rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.375rem;
  background: white;
  color: #334155;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s ease;
}

.btn:hover:not(:disabled) {
  border-color: #94a3b8;
  background: #f8fafc;
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  border-color: #3b82f6;
  background: #3b82f6;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  border-color: #2563eb;
  background: #2563eb;
}

.btn-secondary {
  border-color: #cbd5e1;
  background: white;
  color: #334155;
}

.btn-danger {
  border-color: #dc2626;
  background: #dc2626;
  color: white;
}

.btn-danger:hover:not(:disabled) {
  border-color: #b91c1c;
  background: #b91c1c;
}

/* History Timeline */
.history-timeline {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.history-entry {
  display: flex;
  gap: 1rem;
  padding: 1rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  background: #f8fafc;
}

.history-entry--create {
  border-left-color: #22c55e;
  background: #f0fdf4;
}

.history-entry--update {
  border-left-color: #3b82f6;
  background: #eff6ff;
}

.history-entry--delete {
  border-left-color: #dc2626;
  background: #fef2f2;
}

.history-entry--approve {
  border-left-color: #16a34a;
  background: #f0fdf4;
}

.history-badge {
  font-size: 1.5rem;
  min-width: 2rem;
  text-align: center;
}

.history-content {
  flex: 1;
  min-width: 0;
}

.history-header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 0.5rem;
}

.history-action {
  color: #1e293b;
}

.history-time {
  color: #64748b;
  font-size: 0.875rem;
  white-space: nowrap;
}

.history-performer {
  margin: 0 0 0.5rem 0;
  color: #475569;
  font-size: 0.875rem;
}

.history-notes {
  margin: 0.5rem 0;
  padding: 0.5rem;
  background: white;
  border-left: 2px solid #64748b;
  border-radius: 0.25rem;
  color: #334155;
  font-size: 0.875rem;
}

.history-changes {
  margin: 0.5rem 0;
  font-size: 0.875rem;
}

.history-changes ul {
  margin: 0.25rem 0 0 1.5rem;
  padding: 0;
  list-style: disc;
}

.history-changes li {
  color: #334155;
  margin-bottom: 0.25rem;
}

.history-changes code {
  background: rgba(0, 0, 0, 0.05);
  padding: 0.125rem 0.375rem;
  border-radius: 0.25rem;
  font-family: 'Courier New', monospace;
  font-size: 0.75rem;
}

.loading-state,
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 3rem 1rem;
  text-align: center;
  color: #64748b;
}

.spinner {
  width: 2rem;
  height: 2rem;
  border: 3px solid #e2e8f0;
  border-top-color: #3b82f6;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

/* Transitions */
.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.3s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-active .modal-content,
.modal-leave-active .modal-content {
  transition: transform 0.3s ease;
}

.modal-enter-from .modal-content,
.modal-leave-to .modal-content {
  transform: scale(0.95);
}
</style>
