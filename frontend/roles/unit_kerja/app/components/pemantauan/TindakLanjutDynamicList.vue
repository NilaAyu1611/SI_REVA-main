<template>
  <div class="space-y-4">
    <div
      v-for="(item, index) in localItems"
      :key="index"
      class="rounded-2xl border-2 border-slate-100 bg-slate-50/40 p-4 space-y-2"
    >
      <div class="flex items-center justify-between gap-3">
        <span class="text-[10px] font-black uppercase tracking-widest text-slate-500">
          Rencana {{ index + 1 }}
          <span v-if="index === 0" class="text-red-500">*</span>
        </span>
        <button
          v-if="localItems.length > 1"
          type="button"
          class="text-[10px] font-bold uppercase tracking-wider text-red-500 hover:text-red-700 flex items-center gap-1"
          @click="removeAt(index)"
        >
          <IconTrash :size="14" /> Hapus
        </button>
      </div>
      <textarea
        :value="item"
        :maxlength="itemMax"
        rows="3"
        class="w-full bg-white border-2 border-slate-200 rounded-2xl px-4 py-3 font-medium text-slate-700 focus:outline-none focus:border-[#2663A3] transition-all"
        :placeholder="placeholder"
        @input="onInput(index, ($event.target as HTMLTextAreaElement).value)"
      />
      <span
        :class="item.trim().length === 0 && index === 0 ? 'text-red-500' : 'text-slate-400'"
        class="text-[10px] font-bold uppercase tracking-widest block"
      >
        {{ item.length }} / {{ itemMax }} karakter
      </span>
    </div>

    <button
      v-if="localItems.length < maxItems"
      type="button"
      class="w-full py-4 border-2 border-dashed border-slate-200 rounded-2xl text-slate-400 hover:text-[#2663A3] hover:border-[#2663A3] hover:bg-blue-50 transition-all flex items-center justify-center gap-2 font-bold text-sm group"
      @click="addItem"
    >
      <IconPlus :size="20" class="group-hover:scale-110 transition-transform" />
      Tambah Rencana Tindak Lanjut
    </button>

    <p
      :class="totalOk ? 'text-slate-400' : 'text-red-500'"
      class="text-[10px] font-bold uppercase tracking-widest px-1"
    >
      Total {{ totalLength }} karakter (min. {{ minTotal }} dari semua rencana)
    </p>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { IconPlus, IconTrash } from '@tabler/icons-vue'
import {
  TINDAK_LANJUT_ITEM_MAX,
  TINDAK_LANJUT_MIN_TOTAL,
  TINDAK_LANJUT_MAX_ITEMS,
  tindakLanjutTotalLength,
} from '@/utils/pemantauanTindakLanjut'

const props = withDefaults(
  defineProps<{
    modelValue: string[]
    placeholder?: string
    itemMax?: number
    minTotal?: number
    maxItems?: number
  }>(),
  {
    placeholder: 'Tuliskan rencana tindak lanjut...',
    itemMax: TINDAK_LANJUT_ITEM_MAX,
    minTotal: TINDAK_LANJUT_MIN_TOTAL,
    maxItems: TINDAK_LANJUT_MAX_ITEMS,
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>()

const localItems = computed({
  get: () => (props.modelValue.length ? props.modelValue : ['']),
  set: (v: string[]) => emit('update:modelValue', v),
})

const totalLength = computed(() => tindakLanjutTotalLength(localItems.value))
const totalOk = computed(() => totalLength.value >= props.minTotal)

function sync(next: string[]) {
  emit('update:modelValue', next)
}

function onInput(index: number, value: string) {
  const next = [...localItems.value]
  next[index] = value
  sync(next)
}

function addItem() {
  if (localItems.value.length >= props.maxItems) return
  sync([...localItems.value, ''])
}

function removeAt(index: number) {
  const next = localItems.value.filter((_, i) => i !== index)
  sync(next.length ? next : [''])
}
</script>
