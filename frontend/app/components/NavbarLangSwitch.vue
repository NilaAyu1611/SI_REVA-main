<template>
  <div class="flex items-center text-xs text-gray-700 gap-0.5 font-sans">
    <a
      id="hdr_lang_id"
      href="javascript:void(0);"
      class="px-1.5 py-0.5 rounded-sm transition-colors cursor-pointer"
      :class="locale === 'id' ? 'font-bold text-gray-900 bg-gray-100' : 'text-gray-500 hover:text-gray-900'"
      @click="setLocale('id')"
    >ID</a>
    <span class="text-gray-400" aria-hidden="true">|</span>
    <a
      id="hdr_lang_en"
      href="javascript:void(0);"
      class="px-1.5 py-0.5 rounded-sm transition-colors cursor-pointer"
      :class="locale === 'en' ? 'font-bold text-gray-900 bg-gray-100' : 'text-gray-500 hover:text-gray-900'"
      @click="setLocale('en')"
    >EN</a>
  </div>
</template>

<script setup lang="ts">
import { useI18n } from '@/composables/useI18n'

const { locale, setLocale } = useI18n()
</script>