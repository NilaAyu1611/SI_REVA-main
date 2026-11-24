<template>
  <UnitPemantauanKegiatanWorkbench :level="level" />
</template>

<script setup lang="ts">
import UnitPemantauanKegiatanWorkbench from '@/components/unit/UnitPemantauanKegiatanWorkbench.vue'
import type { UnitPemantauanLevel } from '@/utils/unitPemantauanLevelConfig'

defineProps<{ level: UnitPemantauanLevel }>()
</script>