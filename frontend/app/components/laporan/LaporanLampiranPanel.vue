<template>
  <div class="lap-lampiran print:hidden">
    <div
      class="unit-laporan-dropzone"
      :class="{ 'unit-laporan-dropzone--active': dragOver, 'is-busy': uploading }"
      @dragover.prevent="dragOver = true"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="onDrop"
    >
      <IconUpload :size="28" class="lap-lampiran__icon" aria-hidden="true" />
      <p class="lap-lampiran__title">Seret file ke sini atau pilih dari perangkat</p>
      <p class="lap-lampiran__meta">PNG, JPG, PDF · maks. 5 MB per berkas</p>
      <input
        ref="inputRef"
        type="file"
        multiple
        accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf,.pdf"
        class="hidden"
        @change="onPick"
      />
      <button
        type="button"
        class="unit-laporan-btn unit-laporan-btn--ghost"
        :disabled="uploading"
        @click="inputRef?.click()"
      >
        {{ uploading ? 'Mengunggah…' : 'Pilih file' }}
      </button>
    </div>

    <p class="lap-lampiran__note">
      Dokumen pendukung akan disertakan dalam laporan. Silakan buka pratinjau untuk melihat tampilannya.
    </p>

    <div v-if="modelValue.length > 0" class="lap-lampiran__list">
      <div
        v-for="(f, i) in modelValue"
        :key="i"
        class="lap-lampiran__item"
      >
        <div class="lap-lampiran__item-main">
          <IconFileText class="lap-lampiran__file-icon" :size="18" aria-hidden="true" />
          <span class="lap-lampiran__file-name">{{ f.name }}</span>
        </div>
        <button
          type="button"
          class="lap-lampiran__remove"
          title="Hapus lampiran"
          :disabled="uploading"
          @click="remove(i)"
        >
          <IconX :size="16" aria-hidden="true" />
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { IconFileText, IconUpload, IconX } from '@tabler/icons-vue'
import { useToast } from '#imports'
import { LAMPIRAN_MAX_BYTES, type LampiranFileRef } from '@/utils/laporanLampiran'
import { uploadLaporanLampiranFile } from '@/utils/laporanLampiranApi'

export type LampiranFile = LampiranFileRef

const modelValue = defineModel<LampiranFile[]>({ default: () => [] })
const inputRef = ref<HTMLInputElement | null>(null)
const uploading = ref(false)
const dragOver = ref(false)
const toast = useToast()

async function processFile(file: File) {
  if (file.size > LAMPIRAN_MAX_BYTES) {
    toast.error('Ukuran berkas', `"${file.name}" melebihi batas 5 MB.`)
    return
  }
  uploading.value = true
  try {
    const saved = await uploadLaporanLampiranFile(file)
    modelValue.value = [...modelValue.value, saved]
  } catch {
    toast.error('Gagal mengunggah', `Tidak dapat mengunggah "${file.name}". Periksa koneksi dan sesi login.`)
  } finally {
    uploading.value = false
  }
}

async function onDrop(e: DragEvent) {
  dragOver.value = false
  const files = e.dataTransfer?.files
  if (!files) return
  for (let i = 0; i < files.length; i++) {
    const f = files.item(i)
    if (f) await processFile(f)
  }
}

async function onPick(e: Event) {
  const input = e.target as HTMLInputElement
  const files = input.files
  if (!files) return
  for (let i = 0; i < files.length; i++) {
    const f = files.item(i)
    if (f) await processFile(f)
  }
  input.value = ''
}

function remove(i: number) {
  modelValue.value = modelValue.value.filter((_, idx) => idx !== i)
}
</script>

<style scoped>
.lap-lampiran {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}

.unit-laporan-dropzone {
  border: 2px dashed #cbd5e1;
  border-radius: 0.75rem;
  padding: 1.75rem 1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.55rem;
  background: #f8fafc;
  text-align: center;
  transition:
    border-color 0.15s ease,
    background 0.15s ease;
}

.unit-laporan-dropzone--active {
  border-color: #2663a3;
  background: #eff6ff;
}

.unit-laporan-dropzone.is-busy {
  opacity: 0.75;
  pointer-events: none;
}

.lap-lampiran__icon {
  color: #94a3b8;
}

.lap-lampiran__title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 700;
  color: #334155;
}

.lap-lampiran__meta {
  margin: 0;
  font-size: 0.75rem;
  color: #64748b;
}

.unit-laporan-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.05rem;
  padding: 0 0.85rem;
  margin-top: 0.15rem;
  border-radius: 0.45rem;
  font-size: 0.8125rem;
  font-weight: 700;
  cursor: pointer;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
}

.unit-laporan-btn--ghost:hover:not(:disabled) {
  border-color: #1e4f83;
  color: #1e4f83;
  background: #f8fafc;
}

.unit-laporan-btn:disabled {
  opacity: 0.6;
  cursor: wait;
}

.lap-lampiran__note {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.5;
  color: #64748b;
}

.lap-lampiran__list {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.5rem;
}

@media (min-width: 768px) {
  .lap-lampiran__list {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.lap-lampiran__item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.75rem 0.85rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #f8fafc;
}

.lap-lampiran__item-main {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
}

.lap-lampiran__file-icon {
  flex-shrink: 0;
  color: #1e4f83;
}

.lap-lampiran__file-name {
  font-size: 0.875rem;
  font-weight: 600;
  color: #334155;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.lap-lampiran__remove {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.25rem;
  border: none;
  background: transparent;
  color: #94a3b8;
  cursor: pointer;
  border-radius: 0.35rem;
}

.lap-lampiran__remove:hover:not(:disabled) {
  color: #b91c1c;
  background: #fef2f2;
}

.lap-lampiran__remove:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>