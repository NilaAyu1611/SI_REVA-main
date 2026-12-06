<script setup lang="ts">
const route = useRoute()
const slug = String(route.params.slug ?? 'verifikator')
await navigateTo(`/${slug}/verifikasi-laporan/kegiatan`, { replace: true })
</script>

<template>
  <p class="p-8 text-sm text-slate-500">Mengalihkan…</p>
</template>