<template>
  <span />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard-fluid', contentFluid: true })
import { useRoute } from 'vue-router'
const route = useRoute()
await navigateTo(`/${route.params.slug}/verifikasi-laporan/strategis`, { replace: true })
</script>
