<template>
  <section
    v-if="active"
    class="ra-wf"
    :class="{ 'ra-wf--compact': compact }"
    aria-labelledby="ra-wf-title"
  >
    <div v-if="!compact" class="ra-wf-head">
      <div>
        <h2 id="ra-wf-title" class="ra-wf-title">Alur verifikasi rencana aksi (per indikator)</h2>
        <p class="ra-wf-sub">
          Tahun {{ tahun }} · ID indikator {{ indikatorKinerjaId }}
          <span v-if="indikatorLabel"> · {{ indikatorLabel }}</span>
        </p>
      </div>
      <span class="ra-wf-pill" :class="`ra-wf-pill--${paketUi.tone}`">{{ paketUi.label }}</span>
    </div>

    <ol v-if="showSteps" class="ra-wf-steps" aria-label="Langkah alur">
      <li
        v-for="step in steps"
        :key="step.key"
        class="ra-wf-step"
        :class="{
          'ra-wf-step--done': step.done,
          'ra-wf-step--current': step.current,
          'ra-wf-step--bad': step.bad,
        }"
      >
        <span class="ra-wf-step-no">{{ step.no }}</span>
        <span class="ra-wf-step-label">{{ step.label }}</span>
      </li>
    </ol>

    <template v-if="!compact">
      <div v-if="paketUi.pkgStatus === 'rejected'" class="ra-wf-alert ra-wf-alert--reject" role="alert">
        <p class="ra-wf-alert-title">Ditolak — perbaiki aktivitas lalu ajukan ulang</p>
        <ol class="ra-wf-howto">
          <li>Ubah uraian aktivitas di form.</li>
          <li>Simpan perubahan pada aktivitas yang direvisi.</li>
          <li>Dari daftar indikator, klik <strong>Ajukan ke verifikator</strong>.</li>
        </ol>
        <p v-if="paketUi.catatanVerifikator" class="ra-wf-catatan">
          <span class="ra-wf-catatan-label">Catatan verifikator:</span>
          {{ paketUi.catatanVerifikator }}
        </p>
      </div>

      <div v-else-if="paketUi.pkgStatus === 'proposed'" class="ra-wf-alert ra-wf-alert--wait" role="status">
        Usulan menunggu verifikator.
      </div>

      <div v-else-if="paketUi.pkgStatus === 'approved'" class="ra-wf-alert ra-wf-alert--ok" role="status">
        Disetujui verifikator.
      </div>

      <div
        v-else-if="showSteps && activityCount > 0 && paketUi.canSubmitPaket"
        class="ra-wf-alert ra-wf-alert--info"
      >
        {{ activityCount }} aktivitas masih <strong>draft</strong>. Ajukan dari
        <NuxtLink :to="listHref" class="ra-wf-link">daftar rencana aksi</NuxtLink>.
      </div>
    </template>

    <div v-if="showHistory" :id="showSteps ? 'riwayat' : undefined" class="ra-wf-history">
      <div class="ra-wf-history-head">
        <h3 class="ra-wf-history-title">{{ compact ? 'Riwayat' : 'Riwayat usulan & aktivitas' }}</h3>
        <button type="button" class="ra-wf-refresh" :disabled="busy" @click="reloadHistory">Muat ulang</button>
      </div>
      <p class="ra-wf-history-sub">
        Riwayat hanya tersimpan di browser ini dan tidak disinkronkan antar pengguna.
      </p>
      <ol v-if="history.length" class="ra-wf-history-list">
        <li v-for="(row, idx) in history" :key="String(row.id ?? idx)" class="ra-wf-history-item">
          <div class="ra-wf-history-meta">
            <span class="ra-wf-history-time">{{ formatRaPaketHistoryWhen(row.createdAt) }}</span>
            <span
              class="ra-wf-history-pill"
              :class="`ra-wf-history-pill--${raPaketHistoryEventTone(row.eventType)}`"
            >
              {{ raPaketHistoryEventLabel(row.eventType) }}
            </span>
          </div>
          <p v-if="row.detail" class="ra-wf-history-detail">{{ row.detail }}</p>
          <p v-if="row.catatan" class="ra-wf-history-note">{{ row.catatan }}</p>
        </li>
      </ol>
      <p v-else class="ra-wf-history-empty">{{ compact ? 'Belum ada riwayat.' : 'Belum ada riwayat untuk indikator ini.' }}</p>
    </div>

    <div v-if="showActions" class="ra-wf-actions">
      <NuxtLink :to="listHref" class="ra-wf-btn ra-wf-btn--ghost">Ke daftar indikator</NuxtLink>
      <button
        v-if="paketUi.canSubmitPaket && canSubmitFromHere"
        type="button"
        class="ra-wf-btn ra-wf-btn--primary"
        :disabled="submitting"
        @click="emit('submit-paket')"
      >
        {{
          paketUi.pkgStatus === 'rejected'
            ? `Ajukan ulang (${activityCount} aktivitas)`
            : `Ajukan ke verifikator (${activityCount} aktivitas)`
        }}
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useKinerjaIntegrationSync } from '@/composables/useKinerjaIntegrationSync'
import { raPaketStatusUiForIndikator } from '@/utils/rencanaAksiPaketIntegration'
import type { RaPlanningLevel } from '@/utils/raPaketUsulanApi'
import {
  formatRaPaketHistoryWhen,
  listRaPaketHistory,
  raPaketHistoryEventLabel,
  raPaketHistoryEventTone,
} from '@/utils/raPaketUsulanHistory'

const props = withDefaults(
  defineProps<{
    indikatorKinerjaId: number | null
    tahun: number
    activityCount?: number
    indikatorLabel?: string
    listHref: string
    showActions?: boolean
    canSubmitFromHere?: boolean
    submitting?: boolean
    showSteps?: boolean
    showHistory?: boolean
    /** Target PK sasaran kegiatan sudah disetujui verifikator. */
    pkKegiatanApproved?: boolean
    /** Verifikator: riwayat ringkas tanpa teks panduan unit. */
    compact?: boolean
    planningLevel?: RaPlanningLevel
    unitKerjaId?: number | null
  }>(),
  {
    activityCount: 0,
    indikatorLabel: '',
    showActions: true,
    canSubmitFromHere: false,
    submitting: false,
    showSteps: true,
    showHistory: true,
    pkKegiatanApproved: true,
    compact: false,
    planningLevel: 'kegiatan',
    unitKerjaId: null,
  },
)

const emit = defineEmits<{
  'submit-paket': []
}>()

const busy = ref(false)
const historyRev = ref(0)

const active = computed(() => props.indikatorKinerjaId != null && props.indikatorKinerjaId > 0)

const paketUi = computed(() => {
  void historyRev.value
  const id = props.indikatorKinerjaId ?? 0
  return raPaketStatusUiForIndikator({
    indikatorKinerjaId: id,
    tahun: props.tahun,
    activityCount: props.activityCount,
    pkApproved: props.pkKegiatanApproved !== false,
    planningLevel: props.planningLevel,
    unitKerjaId: props.unitKerjaId,
  })
})

const history = computed(() => {
  void historyRev.value
  const id = props.indikatorKinerjaId ?? 0
  if (!id) return []
  return listRaPaketHistory(id, props.tahun, {
    planningLevel: props.planningLevel, unitKerjaId: props.unitKerjaId,
  })
})

type Step = { key: string; no: number; label: string; done: boolean; current: boolean; bad?: boolean }

const steps = computed((): Step[] => {
  const s = paketUi.value.pkgStatus
  const hasAct = props.activityCount > 0
  const submitted = s === 'proposed' || s === 'approved' || s === 'rejected'
  const approved = s === 'approved'
  const rejected = s === 'rejected'
  const waiting = s === 'proposed'

  return [
    {
      key: 'isi',
      no: 1,
      label: 'Isi aktivitas',
      done: hasAct,
      current: !hasAct,
    },
    {
      key: 'ajukan',
      no: 2,
      label: 'Ajukan ke verifikator',
      done: submitted,
      current: hasAct && !submitted && !rejected,
    },
    {
      key: 'vk',
      no: 3,
      label: rejected ? 'Ditolak verifikator' : 'Tinjau verifikator',
      done: approved || rejected,
      current: waiting || rejected,
      bad: rejected,
    },
    {
      key: 'ok',
      no: 4,
      label: 'Disetujui',
      done: approved,
      current: false,
    },
  ]
})

function reloadHistory() {
  busy.value = true
  historyRev.value++
  busy.value = false
}

useKinerjaIntegrationSync(() => {
  historyRev.value++
})

watch(
  () => [props.indikatorKinerjaId, props.tahun] as const,
  ([id, y]) => {
    if (id && id > 0 && Number.isFinite(y)) {
      historyRev.value++
    }
  },
  { immediate: true },
)

onMounted(() => {
  reloadHistory()
})
</script>

<style scoped>
.ra-wf {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 1rem;
  padding: 1.25rem 1.35rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}
.ra-wf--compact {
  padding: 0.75rem 0.85rem;
  border-radius: 0.55rem;
  box-shadow: none;
}
.ra-wf--compact .ra-wf-history {
  margin-top: 0;
}

.ra-wf-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 1rem;
}

.ra-wf-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}

.ra-wf-sub {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}

.ra-wf-pill {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 0.35rem 0.65rem;
  border-radius: 999px;
  border: 1px solid transparent;
}
.ra-wf-pill--neutral {
  background: #f8fafc;
  color: #64748b;
  border-color: #e2e8f0;
}
.ra-wf-pill--draft {
  background: #f1f5f9;
  color: #475569;
}
.ra-wf-pill--proposed {
  background: #fef3c7;
  color: #92400e;
}
.ra-wf-pill--approved {
  background: #dcfce7;
  color: #166534;
}
.ra-wf-pill--rejected {
  background: #fee2e2;
  color: #991b1b;
}

.ra-wf-steps {
  list-style: none;
  margin: 0 0 1rem;
  padding: 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.35rem;
}
@media (max-width: 640px) {
  .ra-wf-steps {
    grid-template-columns: repeat(2, 1fr);
  }
}

.ra-wf-step {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.25rem;
  padding: 0.5rem 0.35rem;
  border-radius: 0.5rem;
  border: 1px dashed #cbd5e1;
  background: #f8fafc;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
  text-align: center;
}
.ra-wf-step--done {
  border-style: solid;
  border-color: #86efac;
  background: #f0fdf4;
  color: #166534;
}
.ra-wf-step--current {
  border-color: #2663a3;
  background: #eff6ff;
  color: #1e40af;
  box-shadow: 0 0 0 2px rgb(38 99 163 / 0.12);
}
.ra-wf-step--bad {
  border-color: #fca5a5;
  background: #fef2f2;
  color: #991b1b;
}
.ra-wf-step-no {
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 999px;
  background: #fff;
  border: 1px solid currentColor;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 0.625rem;
  font-weight: 800;
}

.ra-wf-alert {
  margin: 0 0 1rem;
  padding: 0.75rem 0.85rem;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  line-height: 1.45;
}
.ra-wf-alert--reject {
  background: #fef2f2;
  border: 1px solid #fecaca;
  color: #7f1d1d;
}
.ra-wf-alert--wait {
  background: #fffbeb;
  border: 1px solid #fde68a;
  color: #78350f;
}
.ra-wf-alert--ok {
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
  color: #14532d;
}
.ra-wf-alert--info {
  background: #f0f9ff;
  border: 1px solid #bae6fd;
  color: #0c4a6e;
}
.ra-wf-alert-title {
  margin: 0 0 0.5rem;
  font-weight: 800;
}
.ra-wf-howto {
  margin: 0 0 0.5rem 1.1rem;
  padding: 0;
}
.ra-wf-catatan {
  margin: 0.5rem 0 0;
  padding: 0.5rem 0.65rem;
  background: rgb(255 255 255 / 0.65);
  border-radius: 0.375rem;
  font-weight: 500;
}
.ra-wf-catatan-label {
  font-weight: 800;
  display: block;
  font-size: 0.6875rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  margin-bottom: 0.15rem;
}
.ra-wf-link {
  color: #1d4ed8;
  font-weight: 700;
  text-decoration: underline;
}

.ra-wf-history {
  border-top: 1px solid #f1f5f9;
  padding-top: 0.85rem;
}
.ra-wf-history-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.ra-wf-history-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 800;
  color: #334155;
}
.ra-wf-history-sub {
  margin: 0.25rem 0 0.65rem;
  font-size: 0.6875rem;
  color: #94a3b8;
}
.ra-wf-refresh {
  font-size: 0.6875rem;
  font-weight: 700;
  color: #2663a3;
  background: none;
  border: none;
  cursor: pointer;
  text-decoration: underline;
}
.ra-wf-refresh:disabled {
  opacity: 0.5;
}
.ra-wf-history-list {
  list-style: none;
  margin: 0;
  padding: 0;
  max-height: 14rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.ra-wf-history-item {
  padding: 0.5rem 0.65rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fafbfc;
}
.ra-wf-history-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
}
.ra-wf-history-time {
  font-size: 0.6875rem;
  color: #64748b;
}
.ra-wf-history-pill {
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
}
.ra-wf-history-pill--muted {
  background: #e2e8f0;
  color: #475569;
}
.ra-wf-history-pill--warn {
  background: #fef3c7;
  color: #92400e;
}
.ra-wf-history-pill--ok {
  background: #dcfce7;
  color: #166534;
}
.ra-wf-history-pill--bad {
  background: #fee2e2;
  color: #991b1b;
}
.ra-wf-history-detail,
.ra-wf-history-note {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: #334155;
}
.ra-wf-history-note {
  font-style: italic;
  color: #7f1d1d;
}
.ra-wf-history-empty {
  margin: 0;
  font-size: 0.75rem;
  color: #94a3b8;
}

.ra-wf-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 1rem;
  padding-top: 0.85rem;
  border-top: 1px solid #f1f5f9;
}
.ra-wf-btn {
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  cursor: pointer;
  text-decoration: none;
  display: inline-flex;
  align-items: center;
}
.ra-wf-btn--ghost {
  background: #fff;
  border-color: #cbd5e1;
  color: #475569;
}
.ra-wf-btn--primary {
  background: #059669;
  color: #fff;
  border-color: #047857;
}
.ra-wf-btn--primary:disabled {
  opacity: 0.55;
  cursor: wait;
}
</style>
