<template>
  <Teleport to="body">
    <div
      v-if="open"
      class="fixed inset-0 z-[1100] flex flex-col bg-slate-900/70 p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      @click.self="emit('close')"
    >
      <div class="mx-auto flex h-full w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
        <header class="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-4 py-3 sm:px-5">
          <div class="min-w-0">
            <p class="text-xs font-semibold uppercase tracking-wide text-slate-400">{{ previewLabel }}</p>
            <h2 class="text-base font-bold text-slate-900 line-clamp-2">{{ title }}</h2>
          </div>
          <button
            type="button"
            class="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
            :aria-label="closeLabel"
            @click="emit('close')"
          >
            <IconX :size="22" />
          </button>
        </header>
        <div class="relative min-h-0 flex-1 bg-slate-100">
          <iframe
            v-if="previewSrc"
            :src="previewSrc"
            class="absolute inset-0 h-full w-full border-0 bg-white"
            :title="title"
            referrerpolicy="no-referrer"
            allow="autoplay"
          />
        </div>
        <footer class="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-slate-200 px-4 py-3 sm:px-5">
          <a
            v-if="openUrl"
            :href="openUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <IconExternalLink :size="18" />
            {{ openInNewTabLabel }}
          </a>
          <a
            v-if="downloadUrl"
            :href="downloadUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-2 rounded-xl bg-[#2B6CB0] px-4 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/20 hover:bg-[#1A365D]"
          >
            <IconDownload :size="18" />
            {{ downloadLabel }}
          </a>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { IconDownload, IconExternalLink, IconX } from '@tabler/icons-vue'

defineProps<{
  open: boolean
  title: string
  previewSrc: string | null
  openUrl: string | null
  downloadUrl: string | null
  previewLabel: string
  closeLabel: string
  openInNewTabLabel: string
  downloadLabel: string
}>()

const emit = defineEmits<{ close: [] }>()
</script>