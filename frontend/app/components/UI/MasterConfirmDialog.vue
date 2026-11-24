<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="master-confirm-root"
      role="alertdialog"
      aria-modal="true"
      :aria-labelledby="titleId"
      @click.self="onCancel"
    >
      <div class="master-confirm-panel">
        <header class="master-confirm-header" :class="variant === 'danger' ? 'is-danger' : 'is-neutral'">
          <div class="min-w-0">
            <p class="master-confirm-eyebrow">{{ eyebrow || 'Konfirmasi' }}</p>
            <h2 :id="titleId" class="master-confirm-title">{{ title }}</h2>
          </div>
          <button
            type="button"
            class="master-confirm-close"
            aria-label="Tutup"
            :disabled="loading"
            @click="onCancel"
          >
            <IconX :size="20" stroke-width="2" />
          </button>
        </header>
        <div class="master-confirm-body">
          <slot>
            <p v-if="message" class="text-sm text-slate-700 leading-relaxed">{{ message }}</p>
          </slot>
          <p v-if="hint" class="master-confirm-hint">{{ hint }}</p>
        </div>
        <footer class="master-confirm-footer">
          <button type="button" class="btn-secondary" :disabled="loading" @click="onCancel">
            {{ cancelText }}
          </button>
          <button
            type="button"
            :class="variant === 'danger' ? 'btn-danger' : 'btn-page-primary'"
            :disabled="loading"
            @click="$emit('confirm')"
          >
            {{ loading ? loadingText : confirmText }}
          </button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { IconX } from '@tabler/icons-vue'

const titleId = 'master-confirm-dialog-title'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message?: string
    hint?: string
    eyebrow?: string
    confirmText?: string
    cancelText?: string
    loadingText?: string
    loading?: boolean
    variant?: 'danger' | 'primary'
  }>(),
  {
    message: '',
    hint: '',
    eyebrow: 'Konfirmasi',
    confirmText: 'Ya, lanjutkan',
    cancelText: 'Batal',
    loadingText: 'Memproses…',
    loading: false,
    variant: 'danger',
  },
)

const emit = defineEmits<{ confirm: []; cancel: []; 'update:open': [boolean] }>()

function onCancel() {
  if (props.loading) return
  emit('update:open', false)
  emit('cancel')
}
</script>

<style scoped>
.master-confirm-root {
  position: fixed;
  inset: 0;
  z-index: 3000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgb(15 23 42 / 0.35);
  backdrop-filter: blur(3px);
}

.master-confirm-panel {
  width: 100%;
  max-width: 28rem;
  background: #fff;
  border-radius: 0.625rem;
  border: 1px solid #cbd5e1;
  box-shadow: 0 20px 40px rgb(15 23 42 / 0.12);
  overflow: hidden;
}

.master-confirm-header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  color: #f8fafc;
}

.master-confirm-header.is-danger {
  background: linear-gradient(180deg, #b91c1c 0%, #991b1b 100%);
}

.master-confirm-header.is-neutral {
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, #164a7a 100%);
}

.master-confirm-eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(248 250 252 / 0.78);
}

.master-confirm-title {
  margin: 0.25rem 0 0;
  font-size: 1.0625rem;
  font-weight: 600;
  line-height: 1.35;
}

.master-confirm-close {
  width: 2rem;
  height: 2rem;
  border-radius: 0.375rem;
  border: 1px solid rgb(255 255 255 / 0.22);
  background: rgb(255 255 255 / 0.1);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  flex-shrink: 0;
}

.master-confirm-close:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.master-confirm-body {
  padding: 1.125rem 1.25rem;
}

.master-confirm-hint {
  margin: 0.75rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
  line-height: 1.45;
}

.master-confirm-footer {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.875rem 1.25rem;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
}
</style>
