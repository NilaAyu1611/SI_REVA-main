<template>
  <header class="cd-main-header w-full bg-white sticky top-0 z-50 shadow-none">
    <div class="navbar-top flex items-center justify-between bg-[#1F4F85] px-4 py-1.5">
      <div class="flex items-center gap-3 min-w-0">
        <NuxtLink id="hdr_logo" class="cd-logo flex items-center shrink-0" to="/" title="SIREVA - NG">
          <img id="hdr_img_logo" alt="Logo" width="160" height="96" src="/logolanwhite.png" class="navbar-logo" />
        </NuxtLink>
        <div class="hidden sm:flex flex-col justify-center leading-tight">
          <span class="text-white font-bold text-lg tracking-wide">SIREVA - NG</span>
          <span class="font-normal text-xs" style="color: #f7d628">{{ t('slogan') }}</span>
        </div>
      </div>

      <ul class="hidden lg:flex cd-header-buttons before-login-header-comp items-center gap-2 ml-8" id="ul_main_menu">
        <li>
          <NuxtLink to="/" class="text-white hover:text-yellow-400 font-medium px-3 py-1">{{ t('home') }}</NuxtLink>
        </li>
        <li>
          <NuxtLink :to="{ path: '/visi-misi' }" class="text-white hover:text-yellow-400 font-medium px-3 py-1">{{ t('visionMission') }}</NuxtLink>
        </li>
        <li>
          <NuxtLink :to="{ path: '/dokumen' }" class="text-white hover:text-yellow-400 font-medium px-3 py-1">{{ t('documentsMenu') }}</NuxtLink>
        </li>
        <li>
          <NuxtLink to="/cascading-kinerja" class="text-white hover:text-yellow-400 font-medium px-3 py-1">{{ t('cascadeNav') }}</NuxtLink>
        </li>
        <li>
          <a href="https://ppid.lan.go.id/" target="_blank" rel="noopener" class="text-white hover:text-yellow-400 font-medium px-3 py-1">{{ t('ppid') }}</a>
        </li>
        <li>
          <button
            id="hdr_login"
            class="beforelogin-btn px-4 py-1 rounded font-semibold transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:ring-offset-2 focus:ring-offset-[#1F4F85]"
            style="background-color: #f7d628; color: #1f1f1f; border: 1px solid #f7d628"
            type="button"
            @click="showLogin = true"
          >
            <span>{{ t('login') }}</span>
          </button>
        </li>
      </ul>

      <button
        class="lg:hidden text-white hover:text-yellow-400 p-2 focus:outline-none active:scale-95 transition-transform"
        type="button"
        aria-label="Toggle menu"
        @click="isMobileMenuOpen = !isMobileMenuOpen"
      >
          <svg v-if="!isMobileMenuOpen" class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
          <svg v-else class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
    </div>

    <div v-if="isMobileMenuOpen" class="lg:hidden bg-[#1F4F85] border-t border-white/10 px-4 py-4 space-y-3">
      <ul class="flex flex-col gap-2">
        <li>
          <NuxtLink to="/" class="block text-white hover:text-yellow-400 font-medium py-2 border-b border-white/5" @click="isMobileMenuOpen = false">{{ t('home') }}</NuxtLink>
        </li>
        <li>
          <NuxtLink :to="{ path: '/visi-misi' }" class="block text-white hover:text-yellow-400 font-medium py-2 border-b border-white/5" @click="isMobileMenuOpen = false">{{ t('visionMission') }}</NuxtLink>
        </li>
        <li>
          <NuxtLink :to="{ path: '/dokumen' }" class="block text-white hover:text-yellow-400 font-medium py-2 border-b border-white/5" @click="isMobileMenuOpen = false">{{ t('documentsMenu') }}</NuxtLink>
        </li>
        <li>
          <NuxtLink to="/cascading-kinerja" class="block text-white hover:text-yellow-400 font-medium py-2 border-b border-white/5" @click="isMobileMenuOpen = false">{{ t('cascadeNav') }}</NuxtLink>
        </li>
        <li>
          <a href="https://ppid.lan.go.id/" target="_blank" rel="noopener" class="block text-white hover:text-yellow-400 font-medium py-2 border-b border-white/5" @click="isMobileMenuOpen = false">{{ t('ppid') }}</a>
        </li>
        <li class="pt-2">
          <button
            class="beforelogin-btn w-full py-2.5 rounded font-semibold transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:ring-offset-2 focus:ring-offset-[#1F4F85]"
            style="background-color: #f7d628; color: #1f1f1f; border: 1px solid #f7d628"
            type="button"
            @click="showLogin = true; isMobileMenuOpen = false"
          >
            {{ t('login') }}
          </button>
        </li>
      </ul>
    </div>

    <div class="navbar-lang flex justify-end border-0 px-4 py-0.5 bg-white">
      <NavbarLangSwitch />
    </div>
  </header>

  <LoginModal v-model="showLogin" />
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import NavbarLangSwitch from '@/components/NavbarLangSwitch.vue'
import { useI18n } from '@/composables/useI18n'
import { isPublicLoginQuery, PUBLIC_LOGIN_QUERY_KEY } from '@/utils/authPublicLogin'

const route = useRoute()
const showLogin = ref(false)
const isMobileMenuOpen = ref(false)
const { t } = useI18n()

watch(
  () => route.query,
  (query) => {
    if (isPublicLoginQuery(query as Record<string, unknown>)) {
      showLogin.value = true
    }
  },
  { immediate: true, deep: true },
)

watch(showLogin, (open) => {
  if (open || !isPublicLoginQuery(route.query as Record<string, unknown>)) return
  const nextQuery = { ...route.query }
  delete nextQuery[PUBLIC_LOGIN_QUERY_KEY]
  void navigateTo({ path: route.path, query: nextQuery }, { replace: true })
})
</script>

<style scoped>
.cd-main-header,
.cd-main-header .navbar-top,
.cd-main-header .navbar-lang {
  border: 0;
  box-shadow: none;
}

.navbar-logo {
  display: block;
  width: 120px;
  height: 72px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  padding: 0;
  margin-right: 12px;
  object-fit: contain;
  box-shadow: none;
}

.beforelogin-btn {
  transition: background 0.2s, color 0.2s, box-shadow 0.2s;
}

.beforelogin-btn:hover {
  background-color: #ffe066 !important;
  color: #1f1f1f !important;
  box-shadow: 0 2px 8px 0 #f7d62844;
  border-color: #ffe066 !important;
}

.beforelogin-btn:active {
  background-color: #f9d923 !important;
  color: #1f1f1f !important;
  box-shadow: 0 1px 4px 0 #f7d62833;
  border-color: #f9d923 !important;
}
</style>