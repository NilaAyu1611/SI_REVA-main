<script setup lang="ts">
import { useRoute } from 'vue-router'

const route = useRoute()
const slug = String(route.params.slug ?? 'super_admin')
await navigateTo(`/${slug}/perencanaan/sasaran-program`, { replace: true })
</script>

<template>
  <p class="p-8 text-sm text-slate-600">Mengalihkan ke Perencanaan…</p>
</template>