<template>
  <section class="pk-history">
    <div class="pk-history-head">
      <h3 class="pk-history-title">Riwayat usulan</h3>
      <p class="pk-history-sub">Setiap simpan, ajukan, setuju, atau tolak tercatat beserta link kertas kerja.</p>
      <button
        v-if="canRefresh"
        type="button"
        class="pk-history-refresh"
        :disabled="loading"
        @click="load()"
      >
        {{ loading ? 'Memuat…' : 'Segarkan' }}
      </button>
    </div>

    <p v-if="apiHint" class="pk-history-api-hint">{{ apiHint }}</p>
    <div v-if="loading && !entries.length" class="pk-history-empty">Memuat riwayat…</div>
    <div v-else-if="!entries.length" class="pk-history-empty">
      Belum ada riwayat. Riwayat muncul setelah Simpan draft atau Ajukan ke verifikator.
    </div>
    <ol v-if="entries.length" class="pk-history-list">
      <li v-for="(row, idx) in entries" :key="String(row.id ?? idx)" class="pk-history-item">
        <div class="pk-history-meta">
          <span class="pk-history-time">{{ formatHistoryWhen(row.createdAt) }}</span>
          <span class="pk-history-pill" :class="`pk-history-pill--${historyEventTone(row.eventType)}`">
            {{ historyEventLabel(row.eventType) }}
          </span>
        </div>
        <p class="pk-history-actor">
          {{ row.actorRole === 'verifikator' ? 'Verifikator' : 'Unit kerja' }}
        </p>
        <dl class="pk-history-metrics">
          <div v-if="row.baselineNilai != null">
            <dt>Baseline</dt>
            <dd>{{ row.baselineNilai }}</dd>
          </div>
          <div v-if="row.targetUsulan != null">
            <dt>Usulan PK</dt>
            <dd>{{ row.targetUsulan }}</dd>
          </div>
          <div v-if="row.targetDisetujui != null">
            <dt>Target disetujui</dt>
            <dd>{{ row.targetDisetujui }}</dd>
          </div>
        </dl>
        <p v-if="linkFor(row)" class="pk-history-link">
          <span class="pk-history-link-label">Link</span>
          <a :href="linkFor(row)!.href" target="_blank" rel="noopener noreferrer">
            {{ linkFor(row)!.label }}
          </a>
        </p>
        <p v-else-if="row.eventType === 'submitted' || row.eventType === 'draft_saved'" class="pk-history-link pk-history-link--empty">
          Link: (kosong)
        </p>
        <p v-if="row.catatan" class="pk-history-note">{{ row.catatan }}</p>
      </li>
    </ol>
  </section>
</template>

<script setup lang="ts">
import { ref, watch } from 'vue'
import { strategisPkApiStatus } from '@/utils/strategisPkUsulanApi'
import {
  appendLocalStrategisPkHistory,
  fetchStrategisPkHistory,
  formatHistoryWhen,
  historyEventLabel,
  historyEventTone,
  historyLinkDisplay,
  listLocalStrategisPkHistory,
  mergeStrategisPkHistory,
  type StrategisPkHistoryRow,
  type PkUsulanHistoryEvent,
} from '@/utils/strategisPkUsulanHistory'

const props = withDefaults(
  defineProps<{
    indikatorStrategisId: number | null
    unitKerjaId: number | null
    tahun: number
    refreshToken?: number
    canRefresh?: boolean
  }>(),
  { refreshToken: 0, canRefresh: true },
)

const entries = ref<StrategisPkHistoryRow[]>([])
const loading = ref(false)
const apiHint = ref('')

function linkFor(row: StrategisPkHistoryRow) {
  return historyLinkDisplay(row.linkReferensi)
}

async function load() {
  const ind = props.indikatorStrategisId
  const uk = props.unitKerjaId
  const y = props.tahun
  if (ind == null || uk == null || !Number.isFinite(y)) {
    entries.value = []
    return
  }
  loading.value = true
  apiHint.value = ''
  try {
    const local = listLocalStrategisPkHistory(ind, uk, y)
    try {
      const api = await fetchStrategisPkHistory({
        indikatorStrategisId: ind,
        unitKerjaId: uk,
        tahun: y,
      })
      entries.value = mergeStrategisPkHistory(api, local)
    } catch (err) {
      entries.value = local
      const code = strategisPkApiStatus(err)
      if (code === 404) {
        apiHint.value =
          'Backend belum memuat API riwayat strategis. Jalankan migrasi database dan restart backend.'
      }
    }
  } finally {
    loading.value = false
  }
}

function pushLocalEntry(entry: {
  eventType: PkUsulanHistoryEvent
  actorRole?: 'unit' | 'verifikator'
  baselineNilai?: number | null
  targetUsulan?: number | null
  targetDisetujui?: number | null
  linkReferensi?: string
  catatan?: string | null
}) {
  const ind = props.indikatorStrategisId
  const uk = props.unitKerjaId
  const y = props.tahun
  if (ind == null || uk == null) return
  appendLocalStrategisPkHistory(ind, uk, y, {
    eventType: entry.eventType,
    actorRole: entry.actorRole ?? 'unit',
    baselineNilai: entry.baselineNilai,
    targetUsulan: entry.targetUsulan,
    targetDisetujui: entry.targetDisetujui,
    linkReferensi: entry.linkReferensi,
    catatan: entry.catatan ?? null,
  })
  void load()
}

watch(
  () => [props.indikatorStrategisId, props.unitKerjaId, props.tahun, props.refreshToken] as const,
  () => void load(),
  { immediate: true },
)

defineExpose({ reload: load, pushLocalEntry })
</script>

<style scoped>
.pk-history {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  padding: 1rem;
  max-height: min(70vh, 520px);
  display: flex;
  flex-direction: column;
}
.pk-history-head {
  flex-shrink: 0;
  margin-bottom: 0.75rem;
}
.pk-history-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}
.pk-history-sub {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
  line-height: 1.4;
}
.pk-history-refresh {
  margin-top: 0.5rem;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #1d5691;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 0.375rem;
  padding: 0.25rem 0.5rem;
  cursor: pointer;
}
.pk-history-refresh:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.pk-history-list {
  list-style: none;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.pk-history-item {
  padding: 0.65rem 0.75rem;
  border-radius: 0.5rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
}
.pk-history-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
}
.pk-history-time {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #475569;
  font-variant-numeric: tabular-nums;
}
.pk-history-pill {
  font-size: 0.625rem;
  font-weight: 700;
  padding: 0.12rem 0.45rem;
  border-radius: 999px;
}
.pk-history-pill--muted {
  background: #e2e8f0;
  color: #475569;
}
.pk-history-pill--warn {
  background: #fffbeb;
  color: #b45309;
}
.pk-history-pill--ok {
  background: #ecfdf5;
  color: #047857;
}
.pk-history-pill--bad {
  background: #fef2f2;
  color: #b91c1c;
}
.pk-history-actor {
  margin: 0.25rem 0 0;
  font-size: 0.6875rem;
  color: #94a3b8;
  font-weight: 600;
}
.pk-history-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  margin: 0.4rem 0 0;
}
.pk-history-metrics div {
  display: flex;
  gap: 0.35rem;
  align-items: baseline;
  font-size: 0.75rem;
}
.pk-history-metrics dt {
  margin: 0;
  color: #94a3b8;
  font-weight: 600;
  font-size: 0.625rem;
  text-transform: uppercase;
}
.pk-history-metrics dd {
  margin: 0;
  font-weight: 700;
  color: #0f172a;
}
.pk-history-link {
  margin: 0.4rem 0 0;
  font-size: 0.75rem;
  line-height: 1.35;
  word-break: break-all;
}
.pk-history-link-label {
  font-weight: 700;
  color: #64748b;
  margin-right: 0.35rem;
}
.pk-history-link a {
  color: #1d4ed8;
  text-decoration: underline;
}
.pk-history-link--empty {
  color: #b91c1c;
  font-weight: 600;
}
.pk-history-note {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: #78350f;
  background: #fffbeb;
  border-radius: 0.35rem;
  padding: 0.35rem 0.5rem;
}
.pk-history-empty {
  font-size: 0.8125rem;
  color: #94a3b8;
  padding: 0.5rem 0;
}
.pk-history-api-hint {
  margin: 0 0 0.5rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #b45309;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: 0.35rem;
  padding: 0.4rem 0.5rem;
}
</style>
