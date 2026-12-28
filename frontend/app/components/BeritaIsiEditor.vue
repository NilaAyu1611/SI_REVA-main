<template>
  <div class="berita-isi-editor">
    <div class="flex flex-wrap items-center gap-1.5 rounded-t-lg border border-b-0 border-slate-200 bg-slate-50 px-2 py-1.5">
      <button
        type="button"
        class="berita-isi-tool"
        title="Tebal (pilih teks dulu)"
        :disabled="disabled"
        @click="wrap('**', '**')"
      >
        <span class="font-bold">B</span>
      </button>
      <button
        type="button"
        class="berita-isi-tool"
        title="Miring (pilih teks dulu)"
        :disabled="disabled"
        @click="wrap('*', '*')"
      >
        <span class="italic">I</span>
      </button>
      <button
        type="button"
        class="berita-isi-tool"
        title="Garis bawah"
        :disabled="disabled"
        @click="wrap('__', '__')"
      >
        <span class="underline">U</span>
      </button>
      <button
        type="button"
        class="berita-isi-tool berita-isi-tool--mark"
        title="Sorot / arsir penting"
        :disabled="disabled"
        @click="wrap('==', '==')"
      >
        <span class="px-0.5">H</span>
      </button>
      <span class="hidden sm:block w-px h-6 bg-slate-200 mx-0.5" aria-hidden="true" />
      <button
        type="button"
        class="berita-isi-tool berita-isi-tool--heading"
        title="Subjudul bagian (mis. Cara menggunakan)"
        :disabled="disabled"
        @click="prefixCurrentLine('### ')"
      >
        <span class="text-xs font-bold tracking-tight">Aa</span>
      </button>
      <span class="text-xs text-slate-500 ml-1 hidden lg:inline">
        Pilih teks, lalu <strong class="font-semibold">B</strong> · <em>I</em> · <span class="underline">U</span> · sorot
        <span class="berita-isi-mark-demo">H</span>.
      </span>
      <button
        type="button"
        class="ml-auto text-xs font-medium text-blue-700 hover:underline disabled:opacity-50"
        :disabled="disabled"
        @click="showPreview = !showPreview"
      >
        {{ showPreview ? 'Sembunyikan pratinjau' : 'Pratinjau tampilan' }}
      </button>
    </div>
    <textarea
      ref="textareaRef"
      :id="inputId"
      :value="modelValue"
      :rows="rows"
      :disabled="disabled"
      class="form-control rounded-t-none resize-y min-h-[12rem]"
      :class="{ 'border-red-400': invalid }"
      :placeholder="placeholder"
      @input="onInput"
    />
    <p class="text-xs text-slate-500 mt-1.5 leading-relaxed">
      <strong>Siap publikasi:</strong> di halaman berita teks otomatis <strong>rata kanan–kiri</strong>. Paragraf baru = Enter dua kali.
      <strong>Subjudul</strong> <code>### Cara menggunakan</code> (atau tombol Aa di baris aktif).
      <strong>Tebal</strong> <code>**kata**</code> · <strong>Miring</strong> <code>*kata*</code> ·
      <strong>Garis bawah</strong> <code>__kata__</code> · <strong>Sorot</strong> <code>==penting==</code>.
      Daftar bernomor: <code>1. Langkah pertama</code> per baris.
    </p>
    <div
      v-if="showPreview"
      class="berita-isi-prose text-justify mt-3 w-full rounded-lg border border-slate-200 bg-white px-5 py-4 text-base sm:text-[1.0625rem]"
    >
      <p class="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Pratinjau</p>
      <div v-if="previewHtml" v-html="previewHtml" />
      <p v-else class="text-slate-400 italic">Belum ada isi.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { renderBeritaIsiToHtml } from '@/utils/beritaIsiFormat'

const props = withDefaults(
  defineProps<{
    modelValue: string
    inputId?: string
    rows?: number
    disabled?: boolean
    invalid?: boolean
    placeholder?: string
  }>(),
  {
    inputId: 'brt-isi',
    rows: 12,
    disabled: false,
    invalid: false,
    placeholder: 'Tulis isi berita di sini…',
  },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const textareaRef = ref<HTMLTextAreaElement | null>(null)
const showPreview = ref(false)

const previewHtml = computed(() => renderBeritaIsiToHtml(props.modelValue))

function onInput(event: Event) {
  emit('update:modelValue', (event.target as HTMLTextAreaElement).value)
}

function wrap(before: string, after: string) {
  const el = textareaRef.value
  if (!el || props.disabled) return
  const start = el.selectionStart
  const end = el.selectionEnd
  const text = props.modelValue
  const selected = text.slice(start, end)
  const inner = selected || 'teks'
  const next = text.slice(0, start) + before + inner + after + text.slice(end)
  emit('update:modelValue', next)
  requestAnimationFrame(() => {
    el.focus()
    const cursorStart = start + before.length
    const cursorEnd = cursorStart + inner.length
    el.setSelectionRange(cursorStart, cursorEnd)
  })
}

/** Tambah ### di awal baris kursor (subjudul). */
function prefixCurrentLine(prefix: string) {
  const el = textareaRef.value
  if (!el || props.disabled) return
  const text = props.modelValue
  const pos = el.selectionStart
  const lineStart = text.lastIndexOf('\n', pos - 1) + 1
  const lineEnd = text.indexOf('\n', pos)
  const end = lineEnd === -1 ? text.length : lineEnd
  const line = text.slice(lineStart, end)
  if (line.trimStart().startsWith(prefix.trim())) return
  const trimmed = line.replace(/^\s*/, '')
  const indent = line.slice(0, line.length - trimmed.length)
  const next = text.slice(0, lineStart) + indent + prefix + trimmed + text.slice(end)
  emit('update:modelValue', next)
  requestAnimationFrame(() => {
    el.focus()
    const newPos = lineStart + indent.length + prefix.length + trimmed.length
    el.setSelectionRange(newPos, newPos)
  })
}
</script>

<style scoped>
.berita-isi-tool {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2rem;
  height: 2rem;
  padding: 0 0.5rem;
  font-size: 0.875rem;
  border-radius: 0.375rem;
  border: 1px solid rgb(226 232 240);
  background: #fff;
  color: rgb(51 65 85);
}
.berita-isi-tool:hover:not(:disabled) {
  background: rgb(241 245 249);
  border-color: rgb(203 213 225);
}
.berita-isi-tool:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.berita-isi-tool--mark {
  background: #fef9c3;
}
.berita-isi-tool--heading {
  color: #1f4f85;
  background: #eff6ff;
  border-color: #bfdbfe;
}
.berita-isi-mark-demo {
  display: inline-block;
  padding: 0 0.2em;
  border-radius: 0.15rem;
  background: #fef08a;
  font-weight: 600;
  font-size: 0.75rem;
  vertical-align: baseline;
}
.form-control {
  width: 100%;
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  border: 1px solid rgb(226 232 240);
  border-radius: 0.5rem;
  background: #fff;
}
.form-control:focus {
  outline: none;
  border-color: var(--sv-brand-700);
}
</style>