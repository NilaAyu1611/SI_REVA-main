<template>
  <div class="mx-auto w-full max-w-7xl px-4 py-8 font-sans sm:px-6 lg:px-8">
    <header class="mb-8">
      <h1 class="text-3xl font-extrabold tracking-tight text-slate-900">{{ t('newsTitle') }}</h1>
      <p class="mt-2 text-slate-500">{{ t('newsSubtitle') }}</p>
    </header>

    <div v-if="pending && !items.length" class="grid gap-6 md:grid-cols-3">
      <div v-for="n in 6" :key="n" class="h-96 animate-pulse rounded-3xl bg-slate-100" />
    </div>

    <div v-else-if="error" class="rounded-3xl border border-dashed border-red-200 bg-white py-20 text-center">
      <p class="font-semibold text-red-600">{{ t('newsLoadError') }}</p>
      <button type="button" class="mt-4 font-bold text-blue-600 hover:underline cursor-pointer" @click="refresh()">{{ t('retry') }}</button>
    </div>

    <div v-else-if="!items.length" class="rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center text-slate-500">
      {{ t('newsEmpty') }}
    </div>

    <template v-else>
      <div class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <BeritaCard v-for="item in pagedItems" :key="item.id" :berita="item" />
      </div>

      <div v-if="totalPages > 1" class="mt-10 flex items-center justify-center gap-3 text-sm">
        <button
          type="button"
          class="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          :disabled="page <= 1"
          @click="goTo(page - 1)"
        >
          {{ t('prevPage') }}
        </button>
        <span class="text-slate-600">{{ page }} / {{ totalPages }}</span>
        <button
          type="button"
          class="rounded-lg border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
          :disabled="page >= totalPages"
          @click="goTo(page + 1)"
        >
          {{ t('nextPage') }}
        </button>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import BeritaCard from '@/components/BeritaCard.vue'
import { useI18n } from '@/composables/useI18n'
import type { BeritaItem } from '@/utils/berita'

const { t } = useI18n()

const { data, pending, error, refresh } = useFetch<BeritaItem[]>('/api/berita', {
  key: 'list-berita',
  lazy: true,
  default: () => [],
})
const items = computed(() => (Array.isArray(data.value) ? data.value : []))

const PAGE_SIZE = 9
const page = ref(1)
const totalPages = computed(() => Math.max(1, Math.ceil(items.value.length / PAGE_SIZE)))
const pagedItems = computed(() => items.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE))

function goTo(n: number) {
  page.value = Math.min(Math.max(1, n), totalPages.value)
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

useHead({ title: 'Berita - SIREVA' })
</script>
