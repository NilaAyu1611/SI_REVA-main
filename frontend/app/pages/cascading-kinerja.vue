<template>
  <CascadingKinerjaInteractivePage mode="public" />
</template>

<script setup lang="ts">
import CascadingKinerjaInteractivePage from '@/components/kinerja/CascadingKinerjaInteractivePage.vue'
import { useI18n } from '@/composables/useI18n'

const { t } = useI18n()

definePageMeta({ layout: 'cascading-public', contentFluid: true })

useSeoMeta({
  title: () => `Cascading Kinerja | SIREVA-NG`,
  description: () => t('cascadePageDescription'),
})
</script>