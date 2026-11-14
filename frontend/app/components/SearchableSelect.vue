<template>
  <div ref="rootRef" class="searchable-select" :class="{ 'is-open': open, 'is-disabled': disabled }">
    <label v-if="label" class="searchable-label" :for="inputId">{{ label }}</label>
    <div class="searchable-control">
      <component :is="icon" v-if="icon" :size="17" class="searchable-icon" aria-hidden="true" />
      <button
        v-if="!open && selectedOption"
        :id="inputId"
        type="button"
        class="searchable-selected-btn"
        :disabled="disabled"
        :title="closedDisplayText"
        @click="onFocus"
      >
        {{ closedDisplayText }}
      </button>
      <input
        v-else
        :id="inputId"
        ref="inputRef"
        v-model="query"
        type="text"
        class="searchable-input"
        :placeholder="placeholder"
        :disabled="disabled"
        autocomplete="off"
        role="combobox"
        :aria-expanded="open"
        aria-autocomplete="list"
        @focus="onFocus"
        @keydown.down.prevent="moveHighlight(1)"
        @keydown.up.prevent="moveHighlight(-1)"
        @keydown.enter.prevent="commitHighlight"
        @keydown.escape.prevent="closeList"
      />
      <button
        v-if="modelValue != null && modelValue !== '' && clearable"
        type="button"
        class="searchable-clear"
        aria-label="Hapus pilihan"
        @mousedown.prevent
        @click="clearSelection"
      >
        ×
      </button>
      <button
        type="button"
        class="searchable-chevron"
        :disabled="disabled"
        aria-label="Buka daftar"
        @mousedown.prevent
        @click="toggleOpen"
      >
        <IconChevronDown :size="16" :class="{ 'rotate-180': open }" />
      </button>
    </div>
    <div v-if="open" class="searchable-list" role="listbox">
      <p v-if="filteredOptions.length === 0" class="searchable-empty">Tidak ada hasil.</p>
      <button
        v-for="(opt, idx) in filteredOptions"
        :key="String(opt.value)"
        type="button"
        role="option"
        class="searchable-option"
        :class="{
          'is-selected': opt.value === modelValue,
          'is-highlighted': idx === highlightIndex,
        }"
        :aria-selected="opt.value === modelValue"
        @mousedown.prevent
        @click="selectOption(opt)"
        @mouseenter="highlightIndex = idx"
      >
        <span class="searchable-option-main">
          <span class="searchable-option-label">{{ opt.label }}</span>
          <span v-if="opt.hint && opt.hint !== opt.label" class="searchable-option-hint">{{ opt.hint }}</span>
        </span>
        <span v-if="opt.count != null" class="searchable-option-count">{{ opt.count }}</span>
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { IconChevronDown } from '@tabler/icons-vue'

export type SearchableOption = {
  value: string | number | null
  label: string
  hint?: string
  count?: number
}

const props = withDefaults(
  defineProps<{
    modelValue: string | number | null
    options: SearchableOption[]
    placeholder?: string
    label?: string
    icon?: object
    disabled?: boolean
    clearable?: boolean
  }>(),
  {
    placeholder: 'Pilih…',
    disabled: false,
    clearable: true,
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: string | number | null] }>()

const inputId = `searchable-${Math.random().toString(36).slice(2, 9)}`
const rootRef = ref<HTMLElement | null>(null)
const inputRef = ref<HTMLInputElement | null>(null)
const open = ref(false)
const query = ref('')
const highlightIndex = ref(0)

const selectedOption = computed(() =>
  props.options.find((o) => o.value === props.modelValue),
)

/** Teks di tombol saat tertutup — selalu label (nama penuh), hint hanya di dropdown. */
const closedDisplayText = computed(() => {
  const o = selectedOption.value
  if (!o) return ''
  return String(o.label ?? o.hint ?? '').trim()
})

watch(
  () => props.modelValue,
  () => {
    if (!open.value) syncQueryFromSelection()
  },
)

function syncQueryFromSelection() {
  query.value = closedDisplayText.value
}

const filteredOptions = computed(() => {
  if (!open.value) return props.options
  const q = query.value.trim().toLowerCase()
  if (!q) return props.options
  return props.options.filter((opt) => {
    const label = opt.label.toLowerCase()
    const hint = (opt.hint || '').toLowerCase()
    const valueStr = String(opt.value ?? '').toLowerCase()
    return label.includes(q) || hint.includes(q) || valueStr.includes(q)
  })
})

watch(open, (isOpen) => {
  if (isOpen) {
    highlightIndex.value = Math.max(
      0,
      filteredOptions.value.findIndex((o) => o.value === props.modelValue),
    )
    nextTick(() => {
      if (open.value) {
        query.value = ''
        inputRef.value?.select()
      }
    })
  } else {
    syncQueryFromSelection()
  }
})

function onFocus() {
  if (props.disabled) return
  open.value = true
  query.value = ''
}

function toggleOpen() {
  if (props.disabled) return
  open.value = !open.value
  if (open.value) nextTick(() => inputRef.value?.focus())
}

function closeList() {
  open.value = false
}

function selectOption(opt: SearchableOption) {
  emit('update:modelValue', opt.value)
  open.value = false
  syncQueryFromSelection()
}

function clearSelection() {
  emit('update:modelValue', null)
  query.value = ''
  open.value = false
}

function moveHighlight(delta: number) {
  if (!open.value) open.value = true
  const len = filteredOptions.value.length
  if (!len) return
  highlightIndex.value = (highlightIndex.value + delta + len) % len
}

function commitHighlight() {
  const opt = filteredOptions.value[highlightIndex.value]
  if (opt) selectOption(opt)
}

function onClickOutside(e: MouseEvent) {
  if (rootRef.value && !rootRef.value.contains(e.target as Node)) {
    open.value = false
  }
}

onMounted(() => {
  syncQueryFromSelection()
  document.addEventListener('mousedown', onClickOutside)
})

onUnmounted(() => {
  document.removeEventListener('mousedown', onClickOutside)
})
</script>

<style scoped>
.searchable-select {
  position: relative;
  min-width: 0;
}

.searchable-label {
  display: block;
  margin-bottom: 0.35rem;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--sv-brand-800, #1d5691);
}

.searchable-control {
  display: flex;
  align-items: center;
  gap: 0.25rem;
  min-height: 2.375rem;
  padding: 0 0.5rem 0 0.625rem;
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.searchable-select.is-open .searchable-control,
.searchable-control:focus-within {
  border-color: var(--sv-brand-700, #2c78c8);
  box-shadow: 0 0 0 3px rgb(44 120 200 / 0.12);
}

.searchable-select.is-disabled .searchable-control {
  background: #f8fafc;
  opacity: 0.85;
}

.searchable-icon {
  flex-shrink: 0;
  color: #94a3b8;
}

.searchable-selected-btn {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  padding: 0.35rem 0;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.35;
  text-align: left;
  color: var(--sv-brand-900, #0e3359);
  cursor: pointer;
  word-break: break-word;
}

.searchable-input {
  flex: 1;
  min-width: 0;
  border: 0;
  background: transparent;
  padding: 0.45rem 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #0f172a;
  outline: none;
}

.searchable-input::placeholder {
  color: #64748b;
  font-weight: 500;
}

.searchable-clear {
  flex-shrink: 0;
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 999px;
  font-size: 1rem;
  line-height: 1;
  color: #64748b;
}

.searchable-clear:hover {
  background: #f1f5f9;
  color: #0f172a;
}

.searchable-chevron {
  flex-shrink: 0;
  color: #94a3b8;
  padding: 0.15rem;
}

.searchable-chevron .rotate-180 {
  transform: rotate(180deg);
}

.searchable-list {
  position: absolute;
  left: 0;
  right: 0;
  top: calc(100% + 4px);
  z-index: 50;
  max-height: 16rem;
  overflow-y: auto;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  box-shadow: 0 8px 24px rgb(15 23 42 / 0.12);
  padding: 0.25rem;
}

.searchable-empty {
  margin: 0;
  padding: 0.75rem 0.5rem;
  font-size: 0.8125rem;
  color: #94a3b8;
  text-align: center;
}

.searchable-option {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  width: 100%;
  text-align: left;
  padding: 0.5rem 0.625rem;
  border-radius: 0.375rem;
  border: none;
  background: transparent;
}

.searchable-option:hover,
.searchable-option.is-highlighted {
  background: #f8fafc;
}

.searchable-option.is-selected {
  background: var(--sv-brand-50, #f3f8fc);
}

.searchable-option-main {
  min-width: 0;
  flex: 1;
}

.searchable-option-label {
  display: block;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.35;
  color: #0f172a;
  white-space: normal;
  word-break: break-word;
}

.searchable-option-hint {
  display: block;
  margin-top: 0.125rem;
  font-size: 0.6875rem;
  line-height: 1.35;
  color: #64748b;
}

.searchable-option-count {
  flex-shrink: 0;
  font-size: 0.625rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  padding: 0.15rem 0.4rem;
  border-radius: 999px;
  background: #e2e8f0;
  color: #475569;
}

.searchable-option.is-selected .searchable-option-count {
  background: #fff;
  color: var(--sv-brand-800, #1d5691);
}
</style>
