<template>
  <div class="vk-page-shell vk-page-shell--fluid">
    <div class="vk-page-body">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
/** Navigasi level (SS/SP/SK) cukup lewat sidebar — tanpa tab duplikat. */
</script>

<style scoped>
.vk-page-shell {
  display: flex;
  flex-direction: column;
  min-width: 0;
  width: 100%;
  max-width: none;
}
.vk-page-body {
  min-width: 0;
  width: 100%;
  max-width: none;
}
.vk-page-shell--fluid {
  align-self: stretch;
}
</style>