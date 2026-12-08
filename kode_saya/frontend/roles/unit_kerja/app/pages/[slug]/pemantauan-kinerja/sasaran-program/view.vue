<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

const route = useRoute()
const slug = String(route.params.slug ?? '')
await navigateTo(`/${slug}/pemantauan-kinerja/sasaran-program`, { replace: true })
</script>

<template>
  <p class="p-8 text-sm text-slate-500">Mengalihkan ke pemantauan sasaran program…</p>
</template>