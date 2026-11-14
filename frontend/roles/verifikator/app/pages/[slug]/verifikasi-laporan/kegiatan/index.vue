<template>
  <VerifikatorPemantauanPageShell active="kegiatan" class="px-1 pb-12">
    <VerifikatorLaporanLevelWorkbench variant="kegiatan" />
  </VerifikatorPemantauanPageShell>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })
import VerifikatorLaporanLevelWorkbench from '@/components/verifikator/VerifikatorLaporanLevelWorkbench.vue'
import VerifikatorPemantauanPageShell from '@/components/verifikator/VerifikatorPemantauanPageShell.vue'
import { useVerifikatorVerifyPage } from '~/composables/useVerifikatorVerifyPage'
useVerifikatorVerifyPage()
</script>
