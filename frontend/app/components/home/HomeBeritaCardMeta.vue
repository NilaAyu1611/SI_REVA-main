<template>
  <p v-if="dateLabel || tags.length" class="hb-card__meta">
    <span v-if="tags.length" class="hb-card__tags-inline">
      <IconFolder :size="15" class="hb-card__tag-icon" aria-hidden="true" />
      <span class="hb-card__tags-text">{{ tags.join(', ') }}</span>
    </span>
    <span v-if="tags.length && dateLabel" class="hb-card__meta-dot" aria-hidden="true">·</span>
    <time v-if="dateLabel" :datetime="datetimeAttr">{{ dateLabel }}</time>
  </p>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconFolder } from '@tabler/icons-vue'
import { formatTanggalWaktuBerita, splitTags } from '@/utils/berita'
import { useI18n } from '@/composables/useI18n'

const props = defineProps<{
  tag: string | null | undefined
  tanggalTerbit: string | null | undefined
  waktuTerbit: string | null | undefined
}>()

const { locale } = useI18n()
const tags = computed(() => splitTags(props.tag))
const dateLabel = computed(() =>
  formatTanggalWaktuBerita(props.tanggalTerbit, props.waktuTerbit, locale.value),
)
const datetimeAttr = computed(() => {
  const iso = props.tanggalTerbit
  if (!iso) return undefined
  const match = /^(\d{1,2}):(\d{2})/.exec((props.waktuTerbit || '').trim())
  if (!match) return iso
  const h = String(Number(match[1])).padStart(2, '0')
  const m = match[2]
  return `${iso}T${h}:${m}:00`
})
</script>