<template>
  <div class="bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden print:hidden">
    <div class="px-6 py-4 bg-slate-50 border-b border-slate-100">
      <h2 class="text-slate-800 font-extrabold text-sm uppercase tracking-wider">Lampiran (opsional)</h2>
    </div>
    <div class="p-6 md:p-8 space-y-4">
      <div
        class="border-2 border-dashed border-slate-300 rounded-2xl p-8 text-center cursor-pointer hover:bg-slate-50"
        @dragover.prevent
        @drop.prevent="onDrop"
        @click="inputRef?.click()"
      >
        <p class="text-sm font-bold text-slate-600">Seret file ke sini atau klik untuk memilih</p>
        <p class="text-xs text-slate-400 mt-1">Beberapa file, maks. 5MB per file</p>
        <input ref="inputRef" type="file" multiple class="hidden" @change="onPick" />
      </div>
      <ul v-if="modelValue.length" class="space-y-2">
        <li
          v-for="(f, i) in modelValue"
          :key="i"
          class="flex items-center justify-between text-sm border border-slate-200 rounded-lg px-3 py-2"
        >
          <span class="truncate">{{ f.name }}</span>
          <button type="button" class="text-red-500 text-xs font-bold" @click="remove(i)">Hapus</button>
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

export type LampiranFile = { name: string; url: string }

const modelValue = defineModel<LampiranFile[]>({ default: () => [] })
const inputRef = ref<HTMLInputElement | null>(null)

function processFile(file: File) {
  if (file.size > 5 * 1024 * 1024) {
    alert(`"${file.name}" melebihi 5MB.`)
    return
  }
  const reader = new FileReader()
  reader.onload = (e) => {
    modelValue.value = [...modelValue.value, { name: file.name, url: e.target?.result as string }]
  }
  reader.readAsDataURL(file)
}

function onDrop(e: DragEvent) {
  const files = e.dataTransfer?.files
  if (!files) return
  for (let i = 0; i < files.length; i++) {
    const f = files.item(i)
    if (f) processFile(f)
  }
}

function onPick(e: Event) {
  const input = e.target as HTMLInputElement
  const files = input.files
  if (!files) return
  for (let i = 0; i < files.length; i++) {
    const f = files.item(i)
    if (f) processFile(f)
  }
  input.value = ''
}

function remove(i: number) {
  modelValue.value = modelValue.value.filter((_, idx) => idx !== i)
}
</script>