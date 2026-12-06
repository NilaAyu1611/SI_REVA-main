<script setup lang="ts">
const route = useRoute()
const slug = String(route.params.slug ?? 'unit_kerja')
await navigateTo(`/${slug}/pemantauan-kinerja/sasaran-kegiatan`, { replace: true })
</script>

<template>
  <p class="p-8 text-sm text-slate-500">Mengalihkan ke pemantauan…</p>
</template>