<template>
  <article class="group flex h-full flex-col rounded-3xl border border-slate-100 bg-white p-4 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-xl">
    <NuxtLink :to="`/berita/${berita.id}`" class="block overflow-hidden rounded-2xl bg-slate-100" :aria-label="berita.judul">
      <img
        v-if="berita.gambarUrl && !imageFailed"
        :src="beritaGambarSrc(berita.gambarUrl)"
        :alt="berita.judul"
        loading="lazy"
        referrerpolicy="no-referrer"
        class="h-52 w-full object-cover transition-transform duration-500 group-hover:scale-105"
        @error="imageFailed = true"
      />
      <div v-else class="flex h-52 w-full items-center justify-center bg-gradient-to-br from-[#2663A3] to-[#1F4F85] text-white/80">
        <IconPhoto :size="44" stroke="1.4" />
      </div>
    </NuxtLink>

    <div class="mt-4 flex items-start gap-4">
      <div class="flex w-20 shrink-0 flex-col items-center">
        <span class="text-3xl font-extrabold leading-none text-[#1F4F85]">{{ dayOf(berita.tanggalTerbit) }}</span>
        <span class="mt-2 w-full rounded bg-[#2B3A8C] px-1 py-1 text-center text-[11px] font-semibold tracking-wide text-white">
          {{ monthLongUpper(berita.tanggalTerbit, locale) }}
        </span>
      </div>
      <h3 class="line-clamp-3 text-lg font-bold leading-snug text-[#2B3A8C] group-hover:text-blue-700">
        <NuxtLink :to="`/berita/${berita.id}`">{{ berita.judul }}</NuxtLink>
      </h3>
    </div>

    <div class="mt-4 min-h-0">
      <p v-if="berita.ringkasan" class="berita-card-ringkasan">{{ berita.ringkasan }}</p>
      <div v-else class="berita-card-ringkasan-slot" aria-hidden="true" />
    </div>

    <div class="mt-auto pt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
      <span class="inline-flex items-center gap-1.5">
        <IconCalendar :size="16" />
        {{ formatTanggalWaktuBerita(berita.tanggalTerbit, berita.waktuTerbit, locale) }}
      </span>
      <span v-if="tags.length" class="inline-flex items-center gap-1.5 text-[#2B3A8C]">
        <IconFolder :size="16" />
        {{ tags.join(', ') }}
      </span>
    </div>

    <NuxtLink
      :to="`/berita/${berita.id}`"
      class="mt-5 inline-flex w-fit items-center rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-700 transition hover:border-[#2B3A8C] hover:text-[#2B3A8C]"
    >
      {{ t('newsReadMore') }}
    </NuxtLink>
  </article>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { IconCalendar, IconFolder, IconPhoto } from '@tabler/icons-vue'
import { useI18n } from '@/composables/useI18n'
import { beritaGambarSrc, dayOf, formatTanggalWaktuBerita, monthLongUpper, splitTags, type BeritaItem } from '@/utils/berita'

const props = defineProps<{ berita: BeritaItem }>()
const { t, locale } = useI18n()
const imageFailed = ref(false)
const tags = computed(() => splitTags(props.berita.tag))
</script>