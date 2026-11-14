<template>
  <div
    v-if="banner"
    class="uil-banner"
    :class="banner.tone === 'global' ? 'uil-banner--global' : 'uil-banner--scope'"
    role="status"
    :title="banner.tooltip"
  >
    <IconLock :size="16" stroke-width="2" class="uil-banner-icon" aria-hidden="true" />
    <span class="uil-banner-text">{{ banner.tooltip }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, toRef } from 'vue'
import { IconLock } from '@tabler/icons-vue'
import { useVerifikatorLevelInputAccess } from '~/composables/useVerifikatorLevelInputAccess'
import { unitInputAccessKey } from '@/utils/verifikatorInputAccessKeys'
import {
  resolveUnitInputLockLevel,
  unitInputLockSimpleTooltip,
  type UnitInputLockContext,
  type UnitInputLockLevel,
} from '@/utils/unitInputLockDisplay'

const props = withDefaults(
  defineProps<{
    scopeKey: string
    unitKerjaId?: number | null
    unitLabel?: string
    indikatorKinerjaId?: number | null
    context?: UnitInputLockContext
  }>(),
  {
    unitKerjaId: null,
    unitLabel: '',
    indikatorKinerjaId: null,
    context: 'generic',
  },
)

const scopeRef = toRef(props, 'scopeKey')
const { allRowsOpen, isUnitInputOpen, isIndikatorInputOpen } = useVerifikatorLevelInputAccess(scopeRef)

const lockLevel = computed((): UnitInputLockLevel => {
  const unitKey = unitInputAccessKey(props.unitKerjaId, props.unitLabel)
  const unitOpen = isUnitInputOpen(unitKey)
  let indOpen = true
  const iku = props.indikatorKinerjaId
  if (iku != null && iku > 0) {
    indOpen = isIndikatorInputOpen(
      props.unitKerjaId,
      props.unitLabel,
      iku,
      `ik:${iku}`,
    )
  }
  return resolveUnitInputLockLevel({
    globalOpen: allRowsOpen.value,
    unitOpen,
    indikatorOpen: indOpen,
  })
})

const banner = computed(() => {
  const level = lockLevel.value
  /** Hanya banner halaman (global/unit); per indikator cukup ikon di daftar. */
  if (level === 'open' || level === 'indikator') return null
  return {
    tone: level === 'global' ? ('global' as const) : ('scope' as const),
    tooltip: unitInputLockSimpleTooltip(level),
  }
})

defineExpose({ lockLevel })
</script>

<style scoped>
.uil-banner {
  display: inline-flex;
  gap: 0.5rem;
  align-items: center;
  padding: 0.45rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #fcd34d;
  background: #fffbeb;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #92400e;
}
.uil-banner--global {
  border-color: #fca5a5;
  background: #fef2f2;
  color: #991b1b;
}
.uil-banner-icon {
  flex-shrink: 0;
  color: inherit;
}
.uil-banner-text {
  line-height: 1.3;
}
</style>