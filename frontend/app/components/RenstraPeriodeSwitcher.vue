<template>
  <div
    class="periode-switcher"
    :title="isArchiveView ? `${periodLabel} — mode arsip (baca saja)` : periodLabel"
  >
    <IconCalendarEvent :size="18" class="periode-icon" aria-hidden="true" />
    <label class="sr-only" for="renstra-periode-select">Periode Renstra</label>
    <select
      id="renstra-periode-select"
      class="periode-select"
      :class="{ 'periode-select--archive': isArchiveView }"
      :value="activePeriodeId ?? ''"
      :disabled="!allPeriodes.length || loading"
      @change="onChange"
    >
      <option v-for="p in allPeriodes" :key="p.id" :value="p.id">
        {{ optionLabel(p) }}
      </option>
    </select>
  </div>
</template>

<script setup lang="ts">
import { IconCalendarEvent } from '@tabler/icons-vue'
import { onMounted, ref } from 'vue'
import { ensureRenstraPeriodeLoaded, useRenstraPeriode } from '@/composables/useRenstraPeriode'
import { periodeDisplayName, type RenstraPeriodeRow } from '@/utils/renstraPeriode'

const loading = ref(true)
const {
  allPeriodes,
  activePeriodeId,
  isArchiveView,
  periodLabel,
  setActivePeriodeId,
} = useRenstraPeriode()

function optionLabel(p: RenstraPeriodeRow): string {
  return periodeDisplayName(p)
}

function onChange(e: Event) {
  const v = Number((e.target as HTMLSelectElement).value)
  if (Number.isFinite(v) && v > 0) setActivePeriodeId(v)
}

onMounted(async () => {
  await ensureRenstraPeriodeLoaded()
  loading.value = false
})
</script>

<style scoped>
.periode-switcher {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  margin-right: 0.25rem;
}
.periode-icon {
  color: #bfdbfe;
  flex-shrink: 0;
}
.periode-select {
  max-width: 15rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: #fff;
  background: rgba(15, 23, 42, 0.25);
  border: 1px solid rgba(191, 219, 254, 0.45);
  border-radius: 0.5rem;
  padding: 0.35rem 0.5rem;
  cursor: pointer;
}
.periode-select--archive {
  border-color: #fdba74;
  box-shadow: 0 0 0 1px rgba(251, 146, 60, 0.35);
}
.periode-select:disabled {
  opacity: 0.6;
  cursor: wait;
}
.periode-select option {
  color: #0f172a;
}
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>