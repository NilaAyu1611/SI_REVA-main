<template>
  <div class="pb-10">
    <RencanaAksiListPage scope="perencanaan" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import RencanaAksiListPage from '@/components/kinerja/RencanaAksiListPage.vue'
</script>
