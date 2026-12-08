<template>
  <aside class="vk-review-panel">
    <div class="vk-review-head">
      <h2 class="text-sm font-bold text-slate-900">{{ title }}</h2>
      <p v-if="subtitle" class="text-xs text-slate-500 mt-1">{{ subtitle }}</p>
      <p v-if="recordId != null" class="text-xs font-mono text-slate-400 mt-0.5">ID: {{ recordId }}</p>
      <button type="button" class="vk-close" aria-label="Tutup" @click="$emit('close')">×</button>
    </div>
    <div class="vk-review-body space-y-4">
      <slot name="before-actions" />
      <div>
        <label class="field-label">Catatan (wajib saat menolak)</label>
        <textarea
          :value="catatan"
          rows="3"
          class="field-input"
          placeholder="Alasan penolakan atau catatan verifikator…"
          @input="$emit('update:catatan', ($event.target as HTMLTextAreaElement).value)"
        />
      </div>
      <div class="vk-actions">
        <button
          type="button"
          class="vk-btn-approve"
          :disabled="acting || approveDisabled"
          @click="$emit('approve')"
        >
          Setuju
        </button>
        <button
          type="button"
          class="vk-btn-reject"
          :disabled="acting || rejectDisabled"
          @click="$emit('reject')"
        >
          Tolak
        </button>
      </div>
      <p v-if="actionHint" class="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2 py-1.5">
        {{ actionHint }}
      </p>
      <p v-if="apiHint" class="text-xs text-slate-500">{{ apiHint }}</p>
    </div>
  </aside>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  subtitle?: string
  recordId?: number | string | null
  catatan: string
  acting?: boolean
  approveDisabled?: boolean
  rejectDisabled?: boolean
  actionHint?: string
  apiHint?: string
}>()

defineEmits<{
  close: []
  approve: []
  reject: []
  'update:catatan': [value: string]
}>()
</script>

<style scoped>
.vk-review-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  position: sticky;
  top: 1rem;
}
.vk-review-head {
  position: relative;
  padding: 1rem;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}
.vk-close {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  border: none;
  background: none;
  font-size: 1.25rem;
  cursor: pointer;
  color: #94a3b8;
}
.vk-review-body {
  padding: 1rem;
}
.field-label {
  display: block;
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 0.35rem;
}
.field-input {
  width: 100%;
  padding: 0.5rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vk-btn-approve,
.vk-btn-reject {
  font-size: 0.8125rem;
  font-weight: 600;
  padding: 0.5rem 0.85rem;
  border-radius: 0.5rem;
  cursor: pointer;
  border: 1px solid #e2e8f0;
}
.vk-btn-approve {
  background: #047857;
  color: #fff;
  border-color: transparent;
}
.vk-btn-reject {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fff;
}
.vk-btn-approve:disabled,
.vk-btn-reject:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.vk-actions {
  display: flex;
  gap: 0.5rem;
  padding-top: 0.5rem;
}
.vk-actions .vk-btn-approve,
.vk-actions .vk-btn-reject {
  flex: 1;
}
</style>
