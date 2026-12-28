<template>
  <div class="mx-auto w-full max-w-7xl px-4 py-8 font-sans sm:px-6 lg:px-8">
    <header class="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 class="text-3xl font-extrabold tracking-tight text-slate-900">{{ t('newsTitle') }}</h1>
        <p class="mt-2 text-slate-500">{{ t('newsSubtitle') }}</p>
      </div>
      <div v-if="items.length" class="w-full sm:max-w-md shrink-0">
        <label class="sr-only" for="berita-search">{{ t('newsSearchPlaceholder') }}</label>
        <div class="relative">
          <IconSearch :size="18" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            id="berita-search"
            v-model="searchQuery"
            type="search"
            :placeholder="t('newsSearchPlaceholder')"
            class="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-10 text-sm text-slate-800 shadow-sm placeholder:text-slate-400 focus:border-[#2B3A8C] focus:outline-none focus:ring-2 focus:ring-blue-100"
          />
          <button
            v-if="searchQuery.trim()"
            type="button"
            class="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            :aria-label="locale === 'en' ? 'Clear search' : 'Hapus pencarian'"
            @click="searchQuery = ''"
          >
            <IconX :size="16" />
          </button>
        </div>
        <p v-if="searchQuery.trim()" class="mt-1.5 text-xs text-slate-500">
          {{ t('newsSearchResult') }}
          <span class="font-semibold text-[#2B3A8C] tabular-nums">{{ filteredItems.length }}</span>
          {{ locale === 'en' ? 'article(s)' : 'berita' }}
        </p>
      </div>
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

    <div v-else-if="!filteredItems.length" class="rounded-3xl border border-dashed border-slate-300 bg-white py-16 px-4 text-center">
      <p class="text-slate-600">{{ t('newsSearchEmpty') }}</p>
      <button type="button" class="mt-4 text-sm font-semibold text-blue-700 hover:underline" @click="searchQuery = ''">
        {{ locale === 'en' ? 'Clear search' : 'Hapus pencarian' }}
      </button>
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
import { computed, ref, watch } from 'vue'
import { IconSearch, IconX } from '@tabler/icons-vue'
import BeritaCard from '@/components/BeritaCard.vue'
import { useI18n } from '@/composables/useI18n'
import type { BeritaItem } from '@/utils/berita'

const { t, locale } = useI18n()

const { data, pending, error, refresh } = useFetch<BeritaItem[]>('/api/berita', {
  key: 'list-berita',
  lazy: true,
  default: () => [],
})
const items = computed(() => (Array.isArray(data.value) ? data.value : []))

const searchQuery = ref('')
const filteredItems = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  if (!q) return items.value
  return items.value.filter((row) => {
    const haystack = [row.judul, row.ringkasan, row.tag].filter(Boolean).join(' ').toLowerCase()
    return haystack.includes(q)
  })
})

const PAGE_SIZE = 9
const page = ref(1)
const totalPages = computed(() => Math.max(1, Math.ceil(filteredItems.value.length / PAGE_SIZE)))
const pagedItems = computed(() =>
  filteredItems.value.slice((page.value - 1) * PAGE_SIZE, page.value * PAGE_SIZE),
)

watch(searchQuery, () => {
  page.value = 1
})
watch(totalPages, (n) => {
  if (page.value > n) page.value = n
})

function goTo(n: number) {
  page.value = Math.min(Math.max(1, n), totalPages.value)
  if (import.meta.client) window.scrollTo({ top: 0, behavior: 'smooth' })
}

useHead({ title: 'Berita - SIREVA' })
</script>