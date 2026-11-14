<template>
  <span />
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { useRoute } from 'vue-router'

const route = useRoute()
const slug = String(route.params.slug ?? '')

await navigateTo(`/${slug}/verifikasi-usulan/strategis`, { replace: true })
</script>
