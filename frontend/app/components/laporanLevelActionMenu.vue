<template>
  <div class="vk-action-menu">
    <!-- Gear Icon Button -->
    <button
      type="button"
      class="vk-action-btn"
      :aria-label="`Kelola laporan ${rowData.kegiatan}`"
      :title="isSuperAdmin ? 'Kelola data' : 'Hanya Super Admin yang bisa mengubah'"
      :disabled="!isSuperAdmin"
      @click="toggleMenu"
    >
      ⚙️
    </button>

    <!-- Dropdown Menu -->
    <transition name="fade">
      <div v-if="isOpen && isSuperAdmin" class="vk-action-dropdown">
        <button type="button" class="vk-action-item" @click="handleView">
          <span class="vk-action-icon">👁️</span>
          <span class="vk-action-text">Lihat Detail</span>
        </button>

        <button
          v-if="canEdit(rowData)"
          type="button"
          class="vk-action-item vk-action-item--edit"
          @click="handleEdit"
        >
          <span class="vk-action-icon">✏️</span>
          <span class="vk-action-text">Edit</span>
        </button>

        <button
          v-if="!canEdit(rowData)"
          type="button"
          class="vk-action-item vk-action-item--disabled"
          disabled
          :title="`Data tidak bisa diedit (> 7 hari dari approval)`"
        >
          <span class="vk-action-icon">✏️</span>
          <span class="vk-action-text">Edit (Terkunci)</span>
        </button>

        <button
          type="button"
          class="vk-action-item vk-action-item--danger"
          @click="handleDelete"
        >
          <span class="vk-action-icon">🗑️</span>
          <span class="vk-action-text">Hapus</span>
        </button>

        <div class="vk-action-divider"></div>

        <button type="button" class="vk-action-item vk-action-item--info" @click="handleHistory">
          <span class="vk-action-icon">📋</span>
          <span class="vk-action-text">Lihat History</span>
        </button>
      </div>
    </transition>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import type { LaporanActionRow } from '~/composables/useLaporanActions'
import { useLaporanActions } from '~/composables/useLaporanActions'

interface Props {
  rowData: LaporanActionRow
}

const props = defineProps<Props>()
const emit = defineEmits<{
  view: [row: LaporanActionRow]
  edit: [row: LaporanActionRow]
  delete: [row: LaporanActionRow]
  history: [row: LaporanActionRow]
}>()

const isOpen = ref(false)
const { isSuperAdmin, canEdit, canDelete } = useLaporanActions()

function toggleMenu() {
  isOpen.value = !isOpen.value
}

function closeMenu() {
  isOpen.value = false
}

function handleView() {
  closeMenu()
  emit('view', props.rowData)
}

function handleEdit() {
  closeMenu()
  emit('edit', props.rowData)
}

function handleDelete() {
  closeMenu()
  emit('delete', props.rowData)
}

function handleHistory() {
  closeMenu()
  emit('history', props.rowData)
}

// Close menu when clicking outside
onClickOutside(ref(), closeMenu)
</script>

<style scoped>
.vk-action-menu {
  position: relative;
  display: inline-block;
}

.vk-action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  padding: 0;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  background: #f8fafc;
  cursor: pointer;
  font-size: 1rem;
  transition: all 0.2s ease;
}

.vk-action-btn:hover:not(:disabled) {
  border-color: #cbd5e1;
  background: #f1f5f9;
}

.vk-action-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.vk-action-dropdown {
  position: absolute;
  top: 100%;
  right: 0;
  margin-top: 0.5rem;
  min-width: 160px;
  background: white;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
  z-index: 10;
  overflow: hidden;
}

.vk-action-item {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  width: 100%;
  padding: 0.5rem 0.75rem;
  border: none;
  background: none;
  color: #334155;
  font-size: 0.875rem;
  text-align: left;
  cursor: pointer;
  transition: all 0.2s ease;
}

.vk-action-item:hover:not(:disabled) {
  background: #f1f5f9;
}

.vk-action-item:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  background: #f8fafc;
}

.vk-action-item--edit:hover {
  background: #dbeafe;
  color: #1e40af;
}

.vk-action-item--danger:hover {
  background: #fee2e2;
  color: #991b1b;
}

.vk-action-item--info:hover {
  background: #f0fdf4;
  color: #166534;
}

.vk-action-item--disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.vk-action-icon {
  display: inline-block;
  min-width: 1.25rem;
  text-align: center;
}

.vk-action-text {
  flex: 1;
}

.vk-action-divider {
  height: 1px;
  background: #e2e8f0;
  margin: 0.25rem 0;
}

/* Transitions */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
