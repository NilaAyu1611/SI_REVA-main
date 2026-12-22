<template>
  <div class="mx-auto w-full max-w-3xl px-4 py-8 font-sans sm:px-6">
    <NuxtLink to="/berita" class="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline">
      <IconArrowLeft :size="16" />
      {{ t('newsBack') }}
    </NuxtLink>

    <div v-if="pending && !berita" class="h-96 animate-pulse rounded-3xl bg-slate-100" />

    <div v-else-if="error || !berita" class="rounded-3xl border border-dashed border-slate-300 bg-white py-20 text-center text-slate-500">
      {{ t('newsNotFound') }}
    </div>

    <article v-else>
      <div class="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
        <span class="inline-flex items-center gap-1.5">
          <IconCalendar :size="16" />
          {{ formatTanggalLengkap(berita.tanggalTerbit, locale) }}
        </span>
        <span v-for="tag in tags" :key="tag" class="rounded-full bg-blue-50 px-3 py-0.5 text-xs font-semibold text-[#2B3A8C]">{{ tag }}</span>
      </div>

      <h1 class="text-3xl font-extrabold leading-tight text-slate-900">{{ berita.judul }}</h1>

      <img
        v-if="berita.gambarUrl && !imageFailed"
        :src="berita.gambarUrl"
        :alt="berita.judul"
        referrerpolicy="no-referrer"
        class="mt-6 w-full rounded-2xl object-cover"
        @error="imageFailed = true"
      />

      <p v-if="berita.ringkasan" class="mt-6 text-lg font-medium leading-8 text-slate-600">{{ berita.ringkasan }}</p>

      <!-- Teks biasa (bukan HTML): baris baru dipertahankan, tidak ada risiko script dari isi berita -->
      <div class="mt-6 whitespace-pre-line text-base leading-8 text-slate-800">{{ berita.isi }}</div>

      <a
        v-if="berita.linkEksternal"
        :href="berita.linkEksternal"
        target="_blank"
        rel="noopener noreferrer"
        class="mt-8 inline-flex items-center gap-2 rounded-xl bg-[#2B6CB0] px-5 py-3 text-sm font-bold text-white shadow-lg shadow-blue-500/20 transition hover:bg-[#1A365D]"
      >
        <IconExternalLink :size="18" />
        {{ t('newsOpenSource') }}
      </a>
    </article>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { IconArrowLeft, IconCalendar, IconExternalLink } from '@tabler/icons-vue'
import { useI18n } from '@/composables/useI18n'
import { formatTanggalLengkap, splitTags, type BeritaItem } from '@/utils/berita'

const route = useRoute()
const { t, locale } = useI18n()
const imageFailed = ref(false)

const { data, pending, error } = useFetch<BeritaItem>(() => `/api/berita/${route.params.id}`, {
  lazy: true,
  default: () => null as any,
})
const berita = computed(() => (data.value && (data.value as BeritaItem).id ? (data.value as BeritaItem) : null))
const tags = computed(() => splitTags(berita.value?.tag))

useHead(() => ({ title: berita.value ? `${berita.value.judul} - SIREVA` : 'Berita - SIREVA' }))
</script>
