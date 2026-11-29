<template>
  <div class="min-h-screen bg-white" aria-hidden="true" />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useAuthUser } from '@/composables/useAuthUser'
import { completeLoginSession } from '@/utils/authPostLogin'
import { navigateToPublicLogin } from '@/utils/authPublicLogin'

definePageMeta({
  layout: false,
})

const { authUser } = useAuthUser()

onMounted(() => {
  if (authUser.value?.id) {
    void completeLoginSession(authUser.value)
    return
  }
  void navigateToPublicLogin()
})
</script>

<style scoped>
/* Halaman redirect ke beranda + modal login */
</style>