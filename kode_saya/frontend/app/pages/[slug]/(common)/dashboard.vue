<template>
  <div class="dashboard-shell p-4 md:p-6 max-w-[1600px] mx-auto w-full">
    <UIDashboard />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })
import UIDashboard from '@/components/UI/DashboardKinerjaPage.vue'
</script>
