<template>
  <section class="unit-beranda" aria-label="Ringkasan unit">
    <UnitDashboardTwRiwayaPanel
      :tahun="tahun"
      :slug-base="slugBase"
      :read-only="readOnly"
      class="unit-beranda__riwaya"
    />
    <UnitDashboardPemantauanDeadlines
      :tahun="tahun"
      :slug-base="slugBase"
      :read-only="readOnly"
      compact
      solo-focus
      class="unit-beranda__deadline"
    />
  </section>
</template>

<script setup lang="ts">
import { toRef } from 'vue'
import UnitDashboardTwRiwayaPanel from '@/components/unit/UnitDashboardTwRiwayaPanel.vue'
import UnitDashboardPemantauanDeadlines from '@/components/unit/UnitDashboardPemantauanDeadlines.vue'
import { provideUnitTwDashboardContext } from '@/composables/useUnitTwDashboardContext'

const props = defineProps<{
  tahun: number
  slugBase: string
  readOnly?: boolean
}>()

provideUnitTwDashboardContext(toRef(props, 'tahun'), toRef(props, 'slugBase'))
</script>

<style scoped>
.unit-beranda {
  display: grid;
  gap: 1rem;
  width: 100%;
  align-items: stretch;
  grid-template-columns: minmax(0, 1fr);
}

@media (min-width: 768px) {
  .unit-beranda {
    grid-template-columns: minmax(0, 1fr) minmax(260px, 21.5rem);
    gap: 1.25rem;
  }
}

.unit-beranda__deadline {
  align-self: start;
}
</style>