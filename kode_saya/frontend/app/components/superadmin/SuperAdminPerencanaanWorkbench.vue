<template>
  <VerifikatorPerencanaanPageShell>
    <VerifikatorPkUsulanWorkbench v-if="level === 'strategis'" audience="super_admin" />
    <VerifikatorPerencanaanLevelWorkbench
      v-else
      :level="levelWorkbench"
      audience="super_admin"
    />
  </VerifikatorPerencanaanPageShell>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import VerifikatorPerencanaanPageShell from '@/components/verifikator/VerifikatorPerencanaanPageShell.vue'
import VerifikatorPkUsulanWorkbench from '@/components/verifikator/VerifikatorPkUsulanWorkbench.vue'
import VerifikatorPerencanaanLevelWorkbench from '@/components/verifikator/VerifikatorPerencanaanLevelWorkbench.vue'
import type { VerifikatorPerencanaanLevelKey } from '@/constants/verifikatorPerencanaanLevel'

const props = defineProps<{
  level: 'strategis' | 'program' | 'kegiatan' | 'rencana-aksi'
}>()

const levelWorkbench = computed((): Exclude<VerifikatorPerencanaanLevelKey, 'strategis'> => {
  if (props.level === 'rencana-aksi') return 'rencana-aksi'
  if (props.level === 'program') return 'program'
  return 'kegiatan'
})
</script>