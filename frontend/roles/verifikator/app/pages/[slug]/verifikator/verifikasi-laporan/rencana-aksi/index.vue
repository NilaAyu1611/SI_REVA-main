<template>
  <span />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })
const route = useRoute()
const slug = String(route.params.slug ?? '')
await navigateTo(`/${slug}/verifikasi-laporan/rencana-aksi`, { replace: true })
</script>
