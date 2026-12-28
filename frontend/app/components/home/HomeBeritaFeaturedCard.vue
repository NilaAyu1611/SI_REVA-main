<template>
  <article class="hb-card hb-card--featured group">
    <NuxtLink :to="link" class="hb-card__media hb-card__media--featured" :aria-label="berita.judul">
      <img
        v-if="berita.gambarUrl && !imageFailed"
        :src="beritaGambarSrc(berita.gambarUrl)"
        :alt="berita.judul"
        loading="lazy"
        referrerpolicy="no-referrer"
        class="hb-card__img"
        @error="imageFailed = true"
      />
      <div v-else class="hb-card__media-placeholder">
        <IconPhoto :size="40" stroke="1.25" />
      </div>
    </NuxtLink>
    <div class="hb-card__body">
      <HomeBeritaCardMeta
        :tag="berita.tag"
        :tanggal-terbit="berita.tanggalTerbit"
        :waktu-terbit="berita.waktuTerbit"
      />
      <h3 class="hb-card__title">
        <NuxtLink :to="link">{{ berita.judul }}</NuxtLink>
      </h3>
      <p v-if="berita.ringkasan" class="hb-card__excerpt hb-card__excerpt--featured">{{ berita.ringkasan }}</p>
      <div v-else class="hb-card__excerpt-slot--featured" aria-hidden="true" />
      <NuxtLink :to="link" class="hb-card__read">
        {{ t('newsReadMore') }}
        <IconArrowRight :size="16" stroke="2" />
      </NuxtLink>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { IconArrowRight, IconPhoto } from '@tabler/icons-vue'
import { useI18n } from '@/composables/useI18n'
import { beritaGambarSrc, type BeritaItem } from '@/utils/berita'
import HomeBeritaCardMeta from '@/components/home/HomeBeritaCardMeta.vue'

const props = defineProps<{ berita: BeritaItem }>()
const { t } = useI18n()
const imageFailed = ref(false)
const link = computed(() => `/berita/${props.berita.id}`)
</script>