<template>
  <section v-if="pending || items.length" class="font-sans" aria-labelledby="home-berita-title">
    <div class="mb-6 flex items-end justify-between gap-4">
      <div>
        <p class="text-sm font-semibold uppercase tracking-[0.16em]" style="color: #F7D628">{{ t('newsLabel') }}</p>
        <h2 id="home-berita-title" class="mt-1 text-2xl font-bold text-slate-900">{{ t('newsTitle') }}</h2>
      </div>
    </div>

    <div v-if="pending && !items.length" class="grid gap-6 md:grid-cols-3">
      <div v-for="n in 3" :key="n" class="h-96 animate-pulse rounded-3xl bg-slate-100" />
    </div>

    <div v-else class="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      <BeritaCard v-for="item in items" :key="item.id" :berita="item" />
    </div>

    <div v-if="items.length" class="mt-8 flex justify-center">
      <NuxtLink
        to="/berita"
        class="inline-flex items-center gap-2 rounded-xl bg-[#2B6CB0] px-6 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#1A365D]"
      >
        {{ t('newsViewAll') }}
        <IconArrowRight :size="18" />
      </NuxtLink>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconArrowRight } from '@tabler/icons-vue'
import BeritaCard from '@/components/BeritaCard.vue'
import { useI18n } from '@/composables/useI18n'
import type { BeritaItem } from '@/utils/berita'

const { t } = useI18n()

const { data, pending } = useFetch<BeritaItem[]>('/api/berita', {
  key: 'home-berita',
  query: { limit: 3 },
  lazy: true,
  default: () => [],
})
const items = computed(() => (Array.isArray(data.value) ? data.value.slice(0, 3) : []))
</script>
