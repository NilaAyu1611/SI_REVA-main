<template>
  <div class="vk-page-shell">
    <slot />
    <VerifikatorInputConfirmHost />
  </div>
</template>

<script setup lang="ts">
import VerifikatorInputConfirmHost from '@/components/verifikator/VerifikatorInputConfirmHost.vue'
</script>

<style scoped>
.vk-page-shell {
  display: flex;
  flex-direction: column;
  gap: 0;
  min-width: 0;
}
</style>
