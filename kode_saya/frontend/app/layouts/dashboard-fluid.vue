<template>
  <div class="bg-white flex overflow-hidden" style="height: 100vh;">
    <div
      v-if="sidebarOpen && isMobile"
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-40 lg:hidden print:hidden"
      @click="sidebarOpen = false"
    ></div>

    <Sidebar
      :open="sidebarOpen"
      @close-sidebar="sidebarOpen = false"
      class="shrink-0 border-r-2 border-white/50 bg-blue-900/95 backdrop-blur-xl transition-all duration-300 z-50 print:hidden"
      :class="[
        isMobile ? 'fixed inset-y-0 left-0' : 'relative',
        sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0 lg:w-0',
      ]"
      :style="{
        boxShadow: sidebarOpen ? '4px 0 20px 0 rgba(0,0,0,0.08)' : 'none',
        width: sidebarOpen ? '280px' : '0px',
        overflow: 'hidden',
      }"
    />

    <div class="flex-1 flex flex-col min-w-0 h-screen overflow-hidden print:h-auto print:overflow-visible print:block">
      <Header
        @toggle-sidebar="toggleSidebar"
        class="h-20 shrink-0 border-b-2 border-white/30 shadow-lg print:hidden"
        style="z-index: 40; background-color: #1f4f85"
      />
      <RenstraArchiveBanner class="shrink-0 print:hidden" />
      <Topbar class="shrink-0 print:hidden" />

      <main
        class="flex-1 overflow-y-auto overflow-x-auto px-2 py-4 sm:px-3 sm:py-5 pb-20 bg-white custom-content-scroll print:overflow-visible print:p-0 print:pb-0"
      >
        <Breadcrumb class="mb-6 print:hidden" />
        <div class="dashboard-fluid-slot w-full min-w-0 max-w-none">
          <slot />
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
.custom-content-scroll {
  scrollbar-width: thin;
  scrollbar-color: #cbd5e1 transparent;
}
.custom-content-scroll::-webkit-scrollbar {
  width: 6px;
}
.custom-content-scroll::-webkit-scrollbar-track {
  background: transparent;
}
.custom-content-scroll::-webkit-scrollbar-thumb {
  background-color: #cbd5e1;
  border-radius: 20px;
}
.dashboard-fluid-slot {
  width: 100%;
  max-width: none;
  min-width: 0;
}
</style>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import { useAuthUser } from '~/composables/useAuthUser'
import Sidebar from '~/components/Sidebar.vue'
import Header from '~/components/Header.vue'
import Topbar from '~/components/Topbar.vue'
import Breadcrumb from '~/components/Breadcrumb.vue'
import { navigateToPublicLogin } from '@/utils/authPublicLogin'

const { authUser } = useAuthUser()

watch(
  () => authUser.value?.id,
  (id) => {
    if (!id && import.meta.client) {
      void navigateToPublicLogin()
    }
  },
)

const sidebarOpen = ref(true)
const isMobile = ref(false)

const checkScreenSize = () => {
  isMobile.value = window.innerWidth < 1024
  sidebarOpen.value = !isMobile.value
}

const toggleSidebar = () => {
  sidebarOpen.value = !sidebarOpen.value
}

onMounted(() => {
  checkScreenSize()
  window.addEventListener('resize', checkScreenSize)
})

onUnmounted(() => {
  window.removeEventListener('resize', checkScreenSize)
})
</script>