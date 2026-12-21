<template>
  <footer class="ul-form-foot print:hidden">
    <div class="ul-form-foot__lead">
      <span class="ul-form-foot__icon" aria-hidden="true">
        <IconClipboardCheck :size="22" />
      </span>
      <div class="ul-form-foot__copy">
        <p class="ul-form-foot__title">Selesaikan laporan</p>
        <p class="ul-form-foot__hint">{{ hint }}</p>
      </div>
    </div>

    <div class="ul-form-foot__actions">
      <section v-if="isEditMode" class="ul-form-foot__block ul-form-foot__block--exit">
        <p class="ul-form-foot__block-label">Keluar</p>
        <button type="button" class="unit-laporan-btn ul-form-foot__btn-cancel" @click="emit('cancel')">
          <IconX :size="17" />
          Batal edit
        </button>
      </section>

      <section class="ul-form-foot__block ul-form-foot__block--primary">
        <p class="ul-form-foot__block-label">Tindakan</p>
        <div class="ul-form-foot__btn-row">
          <button type="button" class="unit-laporan-btn unit-laporan-btn--ghost" @click="emit('preview')">
            <IconEye :size="17" />
            Pratinjau
          </button>
          <button
            type="button"
            class="unit-laporan-btn unit-laporan-btn--outline"
            :disabled="submitting"
            @click="emit('saveDraft')"
          >
            <IconDeviceFloppy :size="17" />
            Simpan draft
          </button>
          <button
            type="submit"
            class="unit-laporan-btn unit-laporan-btn--brand ul-form-foot__btn-submit"
            :disabled="submitDisabled || submitting"
          >
            <span
              v-if="submitting"
              class="ul-form-foot__spin"
              aria-hidden="true"
            />
            <IconCheck v-else :size="17" />
            {{ submitting ? 'Menyimpan…' : 'Simpan laporan' }}
          </button>
        </div>
      </section>
    </div>
  </footer>
</template>

<script setup lang="ts">
import {
  IconCheck,
  IconClipboardCheck,
  IconDeviceFloppy,
  IconEye,
  IconX,
} from '@tabler/icons-vue'

withDefaults(
  defineProps<{
    hint: string
    isEditMode?: boolean
    submitting?: boolean
    submitDisabled?: boolean
  }>(),
  {
    isEditMode: false,
    submitting: false,
    submitDisabled: false,
  },
)

const emit = defineEmits<{
  cancel: []
  preview: []
  saveDraft: []
}>()
</script>

<style scoped>
.ul-form-foot {
  margin-top: 1.35rem;
  padding: 1.15rem 1.25rem;
  border-radius: 1rem;
  border: 1px solid #dbe4ef;
  background: linear-gradient(135deg, #f8fafc 0%, #fff 48%, #f0f7ff 100%);
  box-shadow:
    0 1px 2px rgb(15 23 42 / 0.04),
    0 8px 24px -12px rgb(30 79 131 / 0.18);
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
}

@media (min-width: 900px) {
  .ul-form-foot {
    flex-direction: row;
    align-items: stretch;
    justify-content: space-between;
    gap: 1.25rem;
  }
}

.ul-form-foot__lead {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  flex: 1 1 auto;
  min-width: 0;
}

.ul-form-foot__icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.75rem;
  background: #1e4f83;
  color: #fff;
  box-shadow: 0 4px 12px rgb(30 79 131 / 0.28);
}

.ul-form-foot__title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.01em;
}

.ul-form-foot__hint {
  margin: 0.25rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #64748b;
  max-width: 28rem;
}

.ul-form-foot__actions {
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  flex-shrink: 0;
}

@media (min-width: 640px) {
  .ul-form-foot__actions {
    flex-direction: row;
    align-items: flex-end;
    gap: 0;
  }
}

.ul-form-foot__block {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.4rem;
}

@media (min-width: 640px) {
  .ul-form-foot__block--exit {
    padding-right: 1rem;
    margin-right: 1rem;
    border-right: 1px solid #e2e8f0;
  }

  .ul-form-foot__block--primary {
    min-width: min(100%, 22rem);
  }
}

.ul-form-foot__block-label {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #94a3b8;
}

.ul-form-foot__btn-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
}

.ul-form-foot .unit-laporan-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: 2.55rem;
  padding: 0 1rem;
  border-radius: 0.55rem;
  font-size: 0.8125rem;
  font-weight: 700;
  white-space: nowrap;
  cursor: pointer;
  border: 1px solid transparent;
  transition: background 0.15s ease, border-color 0.15s ease, filter 0.15s ease;
}

.ul-form-foot .unit-laporan-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ul-form-foot .unit-laporan-btn--ghost {
  color: #475569;
  background: #fff;
  border-color: #e2e8f0;
}

.ul-form-foot .unit-laporan-btn--ghost:hover:not(:disabled) {
  border-color: #1e4f83;
  color: #1e4f83;
  background: #f8fafc;
}

.ul-form-foot__btn-cancel {
  border: 1px solid #fecaca;
  background: #fff;
  color: #b91c1c;
  min-height: 2.55rem;
  padding: 0 1rem;
  font-size: 0.8125rem;
  font-weight: 700;
  border-radius: 0.5rem;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  cursor: pointer;
  transition: background 0.15s ease;
}

.ul-form-foot__btn-cancel:hover {
  background: #fef2f2;
}

.ul-form-foot__btn-submit {
  min-width: 9.5rem;
  box-shadow: 0 4px 14px rgb(30 79 131 / 0.28);
}

.ul-form-foot .unit-laporan-btn--outline {
  border: 1px solid #93c5fd;
  background: #eff6ff;
  color: #1e4f83;
}

.ul-form-foot .unit-laporan-btn--outline:hover:not(:disabled) {
  background: #dbeafe;
}

.ul-form-foot .unit-laporan-btn--brand {
  color: #fff;
  background: linear-gradient(180deg, #2f6db0 0%, #1e4f83 100%);
  border-color: #17406b;
}

.ul-form-foot .unit-laporan-btn--brand:hover:not(:disabled) {
  filter: brightness(1.05);
}

.ul-form-foot__spin {
  width: 1rem;
  height: 1rem;
  border: 2px solid rgb(255 255 255 / 0.35);
  border-top-color: #fff;
  border-radius: 999px;
  animation: ul-form-foot-spin 0.7s linear infinite;
}

@keyframes ul-form-foot-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>