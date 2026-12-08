<template>
  <section class="pv-diff">
    <header class="pv-diff__head">
      <h2 class="pv-diff__title">
        Bandingkan Versi {{ leftNo ?? '—' }} dan {{ rightNo ?? '—' }}
      </h2>
      <label class="pv-diff__toggle">
        <input v-model="showUnchanged" type="checkbox" />
        Tampilkan bagian tanpa perubahan
      </label>
    </header>
    <p v-if="loading" class="pv-diff__hint">Memuat perbandingan…</p>
    <p v-else-if="error" class="pv-diff__error">{{ error }}</p>
    <p v-else-if="!visibleChanges.length" class="pv-diff__hint">Tidak ada perbedaan antara kedua versi.</p>
    <ul v-else class="pv-diff__list">
      <li
        v-for="(ch, idx) in visibleChanges"
        :key="idx"
        class="pv-diff__item"
        :data-kind="ch.kind"
      >
        <span class="pv-diff__pill">{{ kindLabel(ch.kind) }}</span>
        <p class="pv-diff__path">{{ ch.path }}</p>
        <div v-if="ch.kind !== 'added'" class="pv-diff__col pv-diff__col--left">
          <span class="pv-diff__col-label">Versi {{ leftNo }}</span>
          <p class="pv-diff__text">{{ ch.left || '—' }}</p>
        </div>
        <div v-if="ch.kind !== 'removed'" class="pv-diff__col pv-diff__col--right">
          <span class="pv-diff__col-label">Versi {{ rightNo }}</span>
          <p class="pv-diff__text">{{ ch.right || '—' }}</p>
        </div>
      </li>
    </ul>
  </section>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import {
  comparePemantauanVersi,
  type PemantauanVersiDiffChange,
} from '@/utils/pemantauanLaporanVersiApi'

const props = defineProps<{
  leftId: number
  rightId: number
}>()

const loading = ref(false)
const error = ref('')
const leftNo = ref<number | null>(null)
const rightNo = ref<number | null>(null)
const changes = ref<PemantauanVersiDiffChange[]>([])
const showUnchanged = ref(false)

const visibleChanges = computed(() =>
  showUnchanged.value ? changes.value : changes.value.filter((c) => c.kind !== 'unchanged'),
)

function kindLabel(kind: string) {
  if (kind === 'added') return 'Ditambahkan'
  if (kind === 'removed') return 'Dihapus'
  if (kind === 'modified') return 'Diubah'
  return 'Tidak berubah'
}

async function load() {
  if (!props.leftId || !props.rightId) return
  loading.value = true
  error.value = ''
  try {
    const res = await comparePemantauanVersi(props.leftId, props.rightId)
    if (!res.success) {
      error.value = res.message ?? 'Gagal membandingkan'
      changes.value = []
      return
    }
    leftNo.value = res.leftVersiNo ?? null
    rightNo.value = res.rightVersiNo ?? null
    changes.value = res.changes ?? []
  } catch (e) {
    error.value = 'Backend tidak merespons. Pastikan migrasi 0047 dan layanan berjalan.'
    changes.value = []
  } finally {
    loading.value = false
  }
}

watch(() => [props.leftId, props.rightId] as const, load, { immediate: true })
</script>

<style scoped>
.pv-diff {
  display: grid;
  gap: 0.75rem;
}
.pv-diff__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.pv-diff__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
}
.pv-diff__toggle {
  font-size: 0.75rem;
  color: #475569;
  display: flex;
  align-items: center;
  gap: 0.35rem;
}
.pv-diff__hint {
  margin: 0;
  color: #64748b;
  font-size: 0.8125rem;
}
.pv-diff__error {
  margin: 0;
  color: #b91c1c;
  font-size: 0.8125rem;
}
.pv-diff__list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.65rem;
}
.pv-diff__item {
  border: 1px solid #e2e8f0;
  border-radius: 0.65rem;
  padding: 0.65rem 0.75rem;
  background: #fff;
}
.pv-diff__item[data-kind='modified'] {
  border-color: #fcd34d;
  background: #fffbeb;
}
.pv-diff__item[data-kind='added'] {
  border-color: #86efac;
  background: #f0fdf4;
}
.pv-diff__item[data-kind='removed'] {
  border-color: #fca5a5;
  background: #fef2f2;
}
.pv-diff__item[data-kind='unchanged'] {
  opacity: 0.85;
}
.pv-diff__pill {
  display: inline-block;
  font-size: 0.65rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
}
.pv-diff__path {
  margin: 0.25rem 0 0.5rem;
  font-size: 0.7rem;
  font-family: ui-monospace, monospace;
  color: #64748b;
}
.pv-diff__col {
  margin-top: 0.35rem;
}
.pv-diff__col-label {
  font-size: 0.65rem;
  font-weight: 800;
  color: #334155;
}
.pv-diff__text {
  margin: 0.15rem 0 0;
  font-size: 0.8125rem;
  white-space: pre-wrap;
}
</style>