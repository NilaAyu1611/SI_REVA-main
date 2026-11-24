<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

const route = useRoute()
const slug = String(route.params.slug ?? '')
await navigateTo(`/${slug}/pemantauan-kinerja/sasaran-strategis`, { replace: true })
</script>

<template>
  <p class="p-8 text-sm text-slate-500">Mengalihkan ke pemantauan sasaran strategis…</p>
</template>