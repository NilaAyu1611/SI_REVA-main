<template>
  <VerifikatorPemantauanPageShell active="strategis" class="vk-pemantauan-page pb-12">
    <VerifikatorLaporanLevelWorkbench variant="strategis" />
  </VerifikatorPemantauanPageShell>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard-fluid', contentFluid: true })
import VerifikatorLaporanLevelWorkbench from '@/components/verifikator/VerifikatorLaporanLevelWorkbench.vue'
import VerifikatorPemantauanPageShell from '@/components/verifikator/VerifikatorPemantauanPageShell.vue'
import { useVerifikatorVerifyPage } from '~/composables/useVerifikatorVerifyPage'
useVerifikatorVerifyPage()
</script>

<style scoped>
.vk-pemantauan-page {
  width: 100%;
  max-width: none;
  min-width: 0;
}
</style>