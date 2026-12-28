<template>
  <section v-if="pending || items.length" class="home-berita-preview font-sans" aria-labelledby="home-berita-title">
    <header class="home-berita-preview__head">
      <div>
        <p class="text-sm font-semibold uppercase tracking-[0.16em]" style="color: #f7d628">
          {{ t('newsLabel') }}
        </p>
        <h2 id="home-berita-title" class="mt-1 text-2xl font-bold text-slate-900">{{ t('newsTitle') }}</h2>
        <p class="home-berita-preview__lead">{{ t('newsHomeLead') }}</p>
      </div>
      <NuxtLink v-if="items.length" to="/berita" class="home-berita-preview__all">
        {{ t('newsViewAll') }}
        <IconArrowRight :size="17" stroke="2" />
      </NuxtLink>
    </header>

    <hr class="home-berita-preview__rule" />

    <div v-if="pending && !items.length" class="home-berita-preview__layout">
      <div class="h-52 animate-pulse rounded-xl bg-slate-100 lg:h-full lg:min-h-[17rem]" />
      <div class="home-berita-preview__side">
        <div class="min-h-[7rem] flex-1 animate-pulse rounded-xl bg-slate-100" />
        <div class="min-h-[7rem] flex-1 animate-pulse rounded-xl bg-slate-100" />
      </div>
    </div>

    <div v-else-if="featured && sideItems.length" class="home-berita-preview__layout">
      <HomeBeritaFeaturedCard :berita="featured" />
      <div class="home-berita-preview__side">
        <HomeBeritaSideCard v-for="item in sideItems" :key="item.id" :berita="item" />
      </div>
    </div>

    <div v-else-if="featured" class="max-w-3xl">
      <HomeBeritaFeaturedCard :berita="featured" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconArrowRight } from '@tabler/icons-vue'
import HomeBeritaFeaturedCard from '@/components/home/HomeBeritaFeaturedCard.vue'
import HomeBeritaSideCard from '@/components/home/HomeBeritaSideCard.vue'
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
const featured = computed(() => items.value[0] ?? null)
const sideItems = computed(() => items.value.slice(1, 3))
</script>