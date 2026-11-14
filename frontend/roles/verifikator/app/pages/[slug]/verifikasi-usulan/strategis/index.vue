<template>
  <VerifikatorPerencanaanPageShell class="px-1 pb-12">
    <VerifikatorPkUsulanWorkbench />
  </VerifikatorPerencanaanPageShell>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import VerifikatorPerencanaanPageShell from '@/components/verifikator/VerifikatorPerencanaanPageShell.vue'
import VerifikatorPkUsulanWorkbench from '@/components/verifikator/VerifikatorPkUsulanWorkbench.vue'
import { useVerifikatorVerifyPage } from '~/composables/useVerifikatorVerifyPage'

useVerifikatorVerifyPage()
</script>
