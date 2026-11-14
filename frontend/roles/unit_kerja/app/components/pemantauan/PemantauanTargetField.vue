<template>
  <div class="pm-target-field">
    <div class="flex flex-wrap items-center gap-3">
      <div class="px-6 py-2.5 bg-slate-100 border-2 border-slate-200 rounded-xl font-black text-[#2663A3] text-lg tabular-nums">
        {{ displayTarget }}
      </div>
      <span class="text-xs font-bold text-slate-500 uppercase tracking-widest">
        Satuan: {{ satuan || '—' }}
      </span>
      <span v-if="tahun" class="text-xs font-semibold text-slate-400">
        Tahun Renstra {{ tahun }}
      </span>
    </div>
    <p class="pm-target-hint mt-2 m-0">
      <IconLock :size="14" class="inline-block align-text-bottom text-slate-400 mr-1" />
      Target mengacu data Renstra; yang diinput pada formulir ini adalah realisasi dan analisa capaian.
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconLock } from '@tabler/icons-vue'

const props = withDefaults(
  defineProps<{
    target?: number | string | null
    satuan?: string
    tahun?: number | string | null
  }>(),
  { target: 0, satuan: '', tahun: null },
)

const displayTarget = computed(() => {
  const v = props.target
  if (v === null || v === undefined || v === '') return '—'
  return v
})
</script>

<style scoped>
.pm-target-hint {
  font-size: 0.75rem;
  line-height: 1.45;
  color: #64748b;
  max-width: 42rem;
}
</style>
