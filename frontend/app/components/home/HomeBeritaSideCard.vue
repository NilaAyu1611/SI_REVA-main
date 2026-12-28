<template>
  <article class="hb-card hb-card--side group">
    <NuxtLink :to="link" class="hb-card__media hb-card__media--side" :aria-label="berita.judul">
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
        <IconPhoto :size="28" stroke="1.25" />
      </div>
    </NuxtLink>
    <div class="hb-card__body hb-card__body--side min-w-0">
      <HomeBeritaCardMeta
        :tag="berita.tag"
        :tanggal-terbit="berita.tanggalTerbit"
        :waktu-terbit="berita.waktuTerbit"
      />
      <h3 class="hb-card__title hb-card__title--side">
        <NuxtLink :to="link">{{ berita.judul }}</NuxtLink>
      </h3>
      <div class="hb-card__excerpt-block hb-card__excerpt-block--side">
        <p v-if="berita.ringkasan" class="hb-card__excerpt hb-card__excerpt--side">{{ berita.ringkasan }}</p>
      </div>
      <div class="hb-card__side-push" aria-hidden="true" />
      <NuxtLink :to="link" class="hb-card__read">
        {{ t('newsReadMore') }}
        <IconArrowRight :size="15" stroke="2" />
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