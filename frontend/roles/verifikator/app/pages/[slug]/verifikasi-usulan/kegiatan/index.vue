<template>
  <VerifikatorPerencanaanPageShell class="px-1 pb-12">
    <VerifikatorPerencanaanLevelWorkbench level="kegiatan" />
  </VerifikatorPerencanaanPageShell>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import VerifikatorPerencanaanPageShell from '@/components/verifikator/VerifikatorPerencanaanPageShell.vue'
import VerifikatorPerencanaanLevelWorkbench from '@/components/verifikator/VerifikatorPerencanaanLevelWorkbench.vue'
import { useVerifikatorVerifyPage } from '~/composables/useVerifikatorVerifyPage'

useVerifikatorVerifyPage()
</script>
