<template>
  <div class="periode-switcher" :title="periodLabel">
    <IconCalendarEvent :size="18" class="periode-icon" aria-hidden="true" />
    <label class="sr-only" for="renstra-periode-select">Periode Renstra</label>
    <select
      id="renstra-periode-select"
      class="periode-select"
      :value="activePeriodeId ?? ''"
      :disabled="!allPeriodes.length || loading"
      @change="onChange"
    >
      <option v-for="p in allPeriodes" :key="p.id" :value="p.id">
        {{ shortLabel(p) }}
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
  periodLabel,
  setActivePeriodeId,
} = useRenstraPeriode()

function shortLabel(p: RenstraPeriodeRow): string {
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
  max-width: 13.5rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: #fff;
  background: rgba(15, 23, 42, 0.25);
  border: 1px solid rgba(191, 219, 254, 0.45);
  border-radius: 0.5rem;
  padding: 0.35rem 0.5rem;
  cursor: pointer;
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