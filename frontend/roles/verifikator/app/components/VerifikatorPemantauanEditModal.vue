<template>
  <div v-if="isOpen" class="vr-modal-overlay" @click.self="close">
    <div class="vr-modal">
      <header class="vr-modal-header">
        <h2 class="vr-modal-title">Edit Laporan</h2>
        <button type="button" class="vr-modal-close" aria-label="Tutup" @click="close">×</button>
      </header>

      <div class="vr-modal-body">
        <div class="vr-form-section">
          <label class="vr-label">Realisasi</label>
          <input
            v-model.number="form.realisasi"
            type="number"
            step="0.01"
            class="vr-input"
            placeholder="Masukkan nilai realisasi"
          />
        </div>

        <div class="vr-form-section">
          <label class="vr-label">Link Referensi / Bukti</label>
          <input
            v-model="form.linkReferensi"
            type="url"
            class="vr-input"
            placeholder="https://example.com"
          />
        </div>

        <template v-if="row.triwulan !== 'IV'">
          <div class="vr-form-section">
            <label class="vr-label">Pencapaian (TW {{ row.triwulan }})</label>
            <textarea
              v-model="form.analisaPencapaian"
              rows="3"
              class="vr-input"
              placeholder="Deskripsi pencapaian..."
            />
          </div>

          <div class="vr-form-section">
            <label class="vr-label">Permasalahan (TW {{ row.triwulan }})</label>
            <textarea
              v-model="form.analisaPermasalahan"
              rows="3"
              class="vr-input"
              placeholder="Deskripsi permasalahan..."
            />
          </div>

          <div class="vr-form-section">
            <label class="vr-label">Rencana Tindak Lanjut (TW {{ row.triwulan }})</label>
            <textarea
              v-model="form.rencanaTindakLanjut"
              rows="3"
              class="vr-input"
              placeholder="Rencana tindak lanjut..."
            />
          </div>
        </template>

        <template v-else>
          <div v-for="(text, i) in tw4Labels" :key="i" class="vr-form-section">
            <label class="vr-label">{{ text }}</label>
            <textarea
              v-model="form.analisisCapaianKinerja[i]"
              rows="3"
              class="vr-input"
              :placeholder="`${i + 1}. ${text}...`"
            />
          </div>

          <div class="vr-form-section">
            <label class="vr-label">Usulan Target Tahun Depan</label>
            <input
              v-model.number="form.usulanTargetTahunDepan"
              type="number"
              step="0.01"
              class="vr-input"
              placeholder="Masukkan target usulan"
            />
          </div>

          <div class="vr-form-section">
            <label class="vr-label">Alasan Usulan Target</label>
            <textarea
              v-model="form.usulanTargetAlasan"
              rows="2"
              class="vr-input"
              placeholder="Alasan perubahan target..."
            />
          </div>
        </template>

        <div class="vr-form-section">
          <label class="vr-label">Realisasi Rencana Aksi</label>
          <div v-if="form.capaianAksi.length" class="vr-aksi-list">
            <div v-for="(line, i) in form.capaianAksi" :key="i" class="vr-aksi-item">
              <div class="vr-aksi-uraian">{{ line.uraian }}</div>
              <input
                v-model="line.capaian"
                type="text"
                class="vr-input vr-input-sm"
                placeholder="Realisasi..."
              />
            </div>
          </div>
          <p v-else class="vr-muted">Tidak ada realisasi aktivitas.</p>
        </div>
      </div>

      <footer class="vr-modal-footer">
        <button
          type="button"
          class="vr-btn vr-btn--secondary"
          :disabled="isSaving"
          @click="close"
        >
          Batal
        </button>
        <button
          type="button"
          class="vr-btn vr-btn--ok"
          :disabled="isSaving"
          @click="save"
        >
          {{ isSaving ? 'Menyimpan...' : 'Simpan Perubahan' }}
        </button>
      </footer>
    </div>
  </div>

</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { PEMANTAUAN_ANALISIS_TW4_LABELS } from '@/utils/pemantauanAnalisisTw4'
import {
  getLevelLaporan,
  saveLevelLaporan,
  syncLevelLaporanToBackendAsync,
  type KinerjaIntegrationLevel,
  type LaporanTriwulan,
  type LevelLaporanRecord,
} from '@/utils/kinerjaIntegrationStore'
import { useToast } from '#imports'
import type { VerifikatorLaporanRow } from '@/utils/verifikatorLaporanRows'

const props = withDefaults(
  defineProps<{
    isOpen?: boolean
    row: VerifikatorLaporanRow
    tahun: string | number
    level: KinerjaIntegrationLevel
    laporan: LevelLaporanRecord | null
  }>(),
  { isOpen: false },
)

const emit = defineEmits<{
  close: []
  save: [data: LevelLaporanRecord]
}>()

const toast = useToast()
const isSaving = ref(false)

const tw4Labels = PEMANTAUAN_ANALISIS_TW4_LABELS

const form = ref<LevelLaporanRecord>({
  level: props.level,
  recordId: props.row.recordId,
  rowKey: props.row.rowKey,
  tahun: Number(props.tahun),
  triwulan: props.row.triwulan as LaporanTriwulan,
  unitKerja: props.row.unitLabel,
  targetPkDisetujui: null,
  realisasi: null,
  linkReferensi: '',
  analisa: '',
  analisaPencapaian: '',
  analisaPermasalahan: '',
  rencanaTindakLanjut: '',
  analisisCapaianKinerja: [],
  usulanTargetTahunDepan: null,
  usulanTargetAlasan: '',
  capaianAksi: [],
  status: 'proposed',
  updatedAt: new Date().toISOString(),
})

watch(
  () => props.laporan,
  (laporan) => {
    if (laporan) {
      form.value = {
        ...laporan,
        analisisCapaianKinerja: laporan.analisisCapaianKinerja || [],
      }
    }
  },
  { immediate: true },
)

function close() {
  emit('close')
}

async function save() {
  isSaving.value = true
  try {
    if (!await syncLevelLaporanToBackendAsync(form.value)) {
      toast.error('Gagal', 'Server belum mengonfirmasi penyimpanan laporan. Silakan coba lagi.')
      return
    }
    saveLevelLaporan(form.value, { sync: false })

    emit('save', form.value)

    toast.success('Berhasil', 'Laporan telah diperbarui dan tersinkron')
    close()
  } catch (error) {
    console.error('Error saving laporan:', error)
    toast.error('Gagal', 'Gagal menyimpan laporan. Silakan coba lagi.')
  } finally {
    isSaving.value = false
  }
}
</script>

<style scoped>
.vr-modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 1rem;
}

.vr-modal {
  background: white;
  border-radius: 0.5rem;
  box-shadow: 0 10px 40px rgba(0, 0, 0, 0.2);
  display: flex;
  flex-direction: column;
  max-height: 90vh;
  max-width: 600px;
  width: 100%;
}

.vr-modal-header {
  padding: 1.5rem;
  border-bottom: 1px solid #e2e8f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.vr-modal-title {
  margin: 0;
  font-size: 1.25rem;
  font-weight: 600;
  color: #1e293b;
}

.vr-modal-close {
  background: none;
  border: none;
  font-size: 1.5rem;
  cursor: pointer;
  color: #64748b;
  padding: 0;
  width: 2rem;
  height: 2rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.vr-modal-close:hover {
  color: #1e293b;
}

.vr-modal-body {
  flex: 1;
  overflow-y: auto;
  padding: 1.5rem;
}

.vr-form-section {
  margin-bottom: 1.5rem;
}

.vr-label {
  display: block;
  margin-bottom: 0.5rem;
  font-size: 0.875rem;
  font-weight: 500;
  color: #334155;
}

.vr-input {
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  font-family: inherit;
  color: #1e293b;
}

.vr-input:focus {
  outline: none;
  border-color: #1e4f83;
  box-shadow: 0 0 0 3px rgba(30, 79, 131, 0.1);
}

.vr-input-sm {
  font-size: 0.8125rem;
  padding: 0.4rem 0.6rem;
}

.vr-aksi-list {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
}

.vr-aksi-item {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 0.75rem;
  align-items: start;
  padding: 0.75rem;
  background: #f8fafc;
  border-radius: 0.375rem;
}

.vr-aksi-uraian {
  font-size: 0.8125rem;
  color: #475569;
  word-break: break-word;
}

.vr-muted {
  font-size: 0.875rem;
  color: #94a3b8;
  margin: 0;
}

.vr-modal-footer {
  padding: 1.5rem;
  border-top: 1px solid #e2e8f0;
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
}

.vr-btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 0.375rem;
  font-size: 0.875rem;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.2s;
}

.vr-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.vr-btn--ok {
  background: #16a34a;
  color: white;
}

.vr-btn--ok:hover:not(:disabled) {
  background: #15803d;
}

.vr-btn--secondary {
  background: #e2e8f0;
  color: #334155;
}

.vr-btn--secondary:hover:not(:disabled) {
  background: #cbd5e1;
}
</style>
