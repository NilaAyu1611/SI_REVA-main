<template>
  <div class="flex h-screen min-h-0 flex-col overflow-hidden bg-white font-sans">
    <Navbar />
    <main class="min-h-0 flex-1 overflow-hidden">
      <slot />
    </main>
  </div>
</template>

<script setup lang="ts">
import Navbar from '@/components/Navbar.vue'
</script>