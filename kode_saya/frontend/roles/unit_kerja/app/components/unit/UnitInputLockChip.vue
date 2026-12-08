<template>
  <span
    class="uil-chip"
    :class="[`uil-chip--${level}`, { 'uil-chip--icon': iconOnly }]"
    :title="tooltip"
    :aria-label="tooltip"
    role="img"
  >
    <IconLockOpen v-if="level === 'open'" :size="iconSize" stroke-width="2" aria-hidden="true" />
    <IconLock v-else :size="iconSize" stroke-width="2" aria-hidden="true" />
    <span v-if="!iconOnly" class="uil-chip-text">{{ label }}</span>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconLock, IconLockOpen } from '@tabler/icons-vue'
import {
  unitInputLockChipLabel,
  unitInputLockSimpleTooltip,
  unitInputLockTableLabel,
  type UnitInputLockContext,
  type UnitInputLockLevel,
} from '@/utils/unitInputLockDisplay'

const props = withDefaults(
  defineProps<{
    level: UnitInputLockLevel
    context?: UnitInputLockContext
    table?: boolean
    /** Ikon saja; teks hanya lewat tooltip (default). */
    iconOnly?: boolean
    hint?: string
    /** @deprecated gunakan iconOnly */
    compact?: boolean
  }>(),
  {
    context: 'generic',
    table: false,
    iconOnly: true,
    hint: '',
    compact: false,
  },
)

const iconSize = computed(() => (props.table ? 15 : 16))

const label = computed(() =>
  props.table ? unitInputLockTableLabel(props.level) : unitInputLockChipLabel(props.level),
)

const tooltip = computed(
  () => props.hint || unitInputLockSimpleTooltip(props.level),
)
</script>

<style scoped>
.uil-chip {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  max-width: 100%;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  font-size: 0.6875rem;
  font-weight: 700;
  line-height: 1.25;
  border: 1px solid transparent;
  white-space: nowrap;
  cursor: default;
}

.uil-chip--icon {
  padding: 0.2rem;
  border-radius: 0.375rem;
}

.uil-chip-text {
  overflow: hidden;
  text-overflow: ellipsis;
}

.uil-chip--open {
  color: #047857;
  background: #ecfdf5;
  border-color: #6ee7b7;
}

.uil-chip--indikator,
.uil-chip--unit,
.uil-chip--global {
  color: #b45309;
  background: #fffbeb;
  border-color: #fcd34d;
}
</style>