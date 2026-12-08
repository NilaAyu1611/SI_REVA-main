<template>
  <button
    type="button"
    class="vk-lock"
    :class="{ 'vk-lock--closed': !open, 'vk-lock--open': open }"
    :title="titleText"
    :aria-label="titleText"
    @click.stop="onClick"
  >
    <IconLockOpen v-if="open" :size="iconSize" stroke-width="2" />
    <IconLock v-else :size="iconSize" stroke-width="2" />
    <span v-if="showLabel" class="vk-lock-label">{{ displayLabel }}</span>
  </button>
</template>

<script setup lang="ts">
import { IconLock, IconLockOpen } from '@tabler/icons-vue'
import {
  confirmVerifikatorInputToggle,
  type VerifikatorInputLockScope,
} from '@/utils/verifikatorInputAccessKeys'
import { computed } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    unitLabel?: string
    /** global = eselon I / semua unit; unit; indikator */
    lockScope?: VerifikatorInputLockScope
    iconSize?: number
    showLabel?: boolean
    skipConfirm?: boolean
  }>(),
  { iconSize: 18, showLabel: false, skipConfirm: false, lockScope: 'unit' },
)

const titleText = computed(() => {
  if (props.lockScope === 'global') {
    return props.open
      ? 'Kunci global terbuka — klik untuk kunci semua unit & indikator'
      : 'Kunci global aktif — klik untuk buka semua'
  }
  if (props.lockScope === 'indikator') {
    return props.open ? 'Indikator terbuka — klik untuk kunci' : 'Indikator terkunci — klik untuk buka'
  }
  return props.open ? 'Unit terbuka — klik untuk kunci' : 'Unit terkunci — klik untuk buka'
})

const displayLabel = computed(() => {
  if (!props.showLabel) return ''
  if (props.lockScope === 'global') return props.open ? 'Semua unit terbuka' : 'Semua unit dikunci'
  if (props.lockScope === 'indikator') return props.open ? 'Terbuka' : 'Terkunci'
  return props.open ? 'Terbuka' : 'Terkunci'
})

const emit = defineEmits<{
  'update:open': [open: boolean]
}>()

async function onClick() {
  const next = !props.open
  const scope = props.lockScope
  const label = scope === 'global' ? undefined : props.unitLabel
  if (!props.skipConfirm) {
    const ok = await confirmVerifikatorInputToggle(next, scope, label)
    if (!ok) return
  }
  emit('update:open', next)
}
</script>

<style scoped>
.vk-lock {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.35rem 0.45rem;
  border-radius: 0.45rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #047857;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}
.vk-lock:hover {
  background: #f8fafc;
  border-color: #cbd5e1;
}
.vk-lock--closed {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fef2f2;
}
.vk-lock-label {
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
</style>
