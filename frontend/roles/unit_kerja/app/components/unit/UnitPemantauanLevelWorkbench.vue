<template>
  <UnitPemantauanKegiatanWorkbench
    :level="level"
    :initial-tahun="initialTahun"
    :initial-triwulan="initialTriwulan"
  />
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import UnitPemantauanKegiatanWorkbench from '@/components/unit/UnitPemantauanKegiatanWorkbench.vue'
import type { UnitPemantauanLevel } from '@/utils/unitPemantauanLevelConfig'
import { triwulanLabelToRoman } from '@/utils/laporanTriwulanCompile'
import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'

defineProps<{ level: UnitPemantauanLevel }>()

const route = useRoute()

const initialTahun = computed(() => {
  const raw = route.query.tahun
  if (raw != null && String(raw).trim() !== '') {
    const n = Number(String(raw).trim())
    if (Number.isFinite(n) && n > 0) return n
  }
  return Number(getRenstraDefaultYear())
})

const initialTriwulan = computed((): LaporanTriwulan | null => {
  const raw = route.query.tw
  if (raw == null || String(raw).trim() === '') return null
  return triwulanLabelToRoman(decodeURIComponent(String(raw)))
})
</script>