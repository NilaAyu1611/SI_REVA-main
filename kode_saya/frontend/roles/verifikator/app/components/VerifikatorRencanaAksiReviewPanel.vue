<template>
  <article class="ra-review" :class="{ 'ra-review--page': layout === 'page' }">
    <div class="ra-review-head">
      <button
        v-if="layout === 'page'"
        type="button"
        class="ra-back"
        @click="$emit('close')"
      >
        ← Kembali ke daftar indikator
      </button>
      <h2 class="ra-review-title">Tinjau aktivitas rencana aksi</h2>
      <p class="ra-review-sub">
        {{ row.unitLabel }} · {{ row.sasaranKode }} — {{ row.sasaranTitle }}
      </p>
      <p v-if="row.indikatorKode" class="ra-review-ik">
        <span class="ik-pill">{{ row.indikatorKode }}</span>
        <span class="ra-mini-pill" :class="paketPillClass">{{ paketStatusLabel }}</span>
      </p>
      <button
        v-if="layout !== 'page'"
        type="button"
        class="ra-close"
        aria-label="Tutup"
        @click="$emit('close')"
      >
        ×
      </button>
    </div>

    <div class="ra-review-body">
      <p class="ra-ind">{{ row.indikatorLabel }}</p>

      <p v-if="!row.pkApproved" class="ra-alert">
        Target PK belum disetujui. Keputusan verifikasi aktivitas belum dapat diberikan.
      </p>

      <div class="ra-strip" role="group" aria-label="Ringkasan acuan">
        <div class="ra-strip-item">
          <span class="ra-strip-label">Baseline</span>
          <span class="ra-strip-val">{{ baselineDisplay }}</span>
        </div>
        <div class="ra-strip-item">
          <span class="ra-strip-label">Target Renstra {{ tahun }}</span>
          <span class="ra-strip-val">{{ row.targetDisplay || '—' }}</span>
        </div>
        <div class="ra-strip-item">
          <span class="ra-strip-label">Target PK</span>
          <span class="ra-strip-val" :class="{ 'ra-strip-val--warn': !row.pkApproved }">{{ pkDisplay }}</span>
        </div>
        <div class="ra-strip-item">
          <span class="ra-strip-label">Aktivitas</span>
          <span class="ra-strip-val">{{ activities.length }}</span>
        </div>
      </div>

      <p v-if="raCatatan" class="ra-catatan-prev">
        <span class="ra-catatan-prev-label">Catatan sebelumnya:</span>
        {{ raCatatan }}
      </p>

      <section class="ra-act-section">
        <h3 class="ra-act-title">Daftar aktivitas</h3>
        <slot name="activity-notice" />
        <p v-if="!activities.length" class="ra-empty">Belum ada aktivitas.</p>
        <div v-else class="ra-act-scroll">
          <table class="ra-act-table">
            <thead>
              <tr>
                <th class="ra-act-th-no">No</th>
                <th class="ra-act-th-uraian">Uraian aktivitas</th>
                <th v-if="manageActivities" class="ra-act-th-uraian">Kelola</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(a, i) in activities" :key="a.id">
                <td class="ra-act-td-no">{{ i + 1 }}</td>
                <td class="ra-act-td-uraian">
                  <slot name="activity-description" :activity="a">{{ a.uraian }}</slot>
                </td>
                <td v-if="manageActivities" class="ra-act-td-uraian">
                  <slot name="activity-actions" :activity="a" />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <PerencanaanRaPaketWorkflowPanel
        v-if="indikatorKinerjaId > 0"
        class="ra-wf-embed"
        :indikator-kinerja-id="indikatorKinerjaId"
        :planning-level="row.planningLevel ?? 'kegiatan'"
        :unit-kerja-id="row.unitKerjaId ?? null"
        :tahun="tahunNum"
        :activity-count="activities.length"
        :indikator-label="row.indikatorLabel"
        list-href="#"
        :pk-kegiatan-approved="row.pkApproved === true"
        :show-actions="false"
        :show-steps="false"
        :show-history="true"
        compact
      />

      <section v-if="!manageActivities" class="ra-decision">
        <label class="field-label">Catatan verifikator</label>
        <textarea
          :value="catatan"
          class="ra-textarea"
          rows="3"
          placeholder="Wajib diisi saat menolak aktivitas"
          @input="$emit('update:catatan', ($event.target as HTMLTextAreaElement).value)"
        />
        <p v-if="(approveDisabled || rejectDisabled) && shortActionHint" class="ra-hint">{{ shortActionHint }}</p>
        <div class="ra-actions">
          <button
            type="button"
            class="ra-btn ra-btn--ok"
            :disabled="acting || approveDisabled"
            @click="$emit('approve')"
          >
            Setujui aktivitas
          </button>
          <button
            type="button"
            class="ra-btn ra-btn--bad"
            :disabled="acting || rejectDisabled"
            @click="$emit('reject')"
          >
            Tolak aktivitas
          </button>
        </div>
      </section>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import PerencanaanRaPaketWorkflowPanel from '@/components/kinerja/PerencanaanRaPaketWorkflowPanel.vue'
import type { LevelRencanaAksiLine } from '@/utils/kinerjaIntegrationStore'
import { raPreviewStatusLabel } from '@/utils/rencanaAksiPaketIntegration'
import { getRaPaketUsulanFromStore } from '@/utils/raPaketRecordId'
import type { RaPlanningLevel } from '@/utils/raPaketUsulanApi'
import { resolveRaPlanningLevelFromPreviewRow } from '@/utils/raPlanningLevel'
import type { VerifikatorPreviewUnitRow } from '@/utils/verifikatorLevelPreviewRows'

const props = withDefaults(
  defineProps<{
    row: VerifikatorPreviewUnitRow
    tahun: string
    activities: LevelRencanaAksiLine[]
    catatan: string
    acting: boolean
    approveDisabled: boolean
    rejectDisabled: boolean
    actionHint: string
    layout?: 'panel' | 'page'
    manageActivities?: boolean
  }>(),
  { layout: 'panel' },
)

defineEmits<{
  close: []
  'update:catatan': [value: string]
  approve: []
  reject: []
}>()

const tahunNum = computed(() => Number(props.tahun))
const indikatorKinerjaId = computed(() => Number(props.row.recordId ?? 0))

const planningLevel = computed(
  (): RaPlanningLevel => resolveRaPlanningLevelFromPreviewRow(props.row),
)

const raPaket = computed(() => {
  const y = tahunNum.value
  if (!Number.isFinite(y) || !indikatorKinerjaId.value) return null
  return getRaPaketUsulanFromStore(
    planningLevel.value,
    props.row.recordId,
    y,
    props.row.unitKerjaId,
  )
})

const shortActionHint = computed(() => {
  const h = String(props.actionHint ?? '').trim()
  if (!h) return ''
  if (h.length <= 72) return h
  return h.split(/[.—]/)[0]?.trim() || h.slice(0, 72) + '…'
})

const pkDisplay = computed(() => {
  const t = String(props.row.usulanDisplay ?? '').trim()
  return t || '—'
})

const baselineDisplay = computed(() => {
  const b = String(props.row.baselineDisplay ?? '').trim()
  if (!b || b === '—' || b === '[baseline]') return '0'
  return b
})

const paketStatusLabel = computed(() => {
  return raPreviewStatusLabel(props.row)
})

const paketPillClass = computed(() => {
  if (!props.row.pkApproved) return 'ra-mini-pill--muted'
  if ((props.row.raCount ?? 0) === 0 && props.row.pkStatus === 'approved') return 'ra-mini-pill--muted'
  return pillForStatus(props.row.pkStatus)
})

const raCatatan = computed(() => {
  const c = String(raPaket.value?.catatanVerifikator ?? '').trim()
  return c || null
})

function pillForStatus(status?: string | null): string {
  switch (status) {
    case 'proposed':
      return 'ra-mini-pill--warn'
    case 'approved':
      return 'ra-mini-pill--ok'
    case 'rejected':
      return 'ra-mini-pill--bad'
    case 'draft':
      return 'ra-mini-pill--draft'
    default:
      return 'ra-mini-pill--muted'
  }
}
</script>

<style scoped>
.ra-review {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  position: sticky;
  top: 1rem;
}
.ra-review--page {
  position: static;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgb(15 23 42 / 6%);
}
.ra-back {
  display: inline-flex;
  align-items: center;
  margin-bottom: 0.5rem;
  padding: 0.2rem 0;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--sv-brand-700, #2663a3);
  border: none;
  background: none;
  cursor: pointer;
}
.ra-back:hover {
  text-decoration: underline;
}
.ra-review-head {
  position: relative;
  padding: 1rem 1.15rem;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(135deg, #ecfdf5 0%, #f8fafc 100%);
}
.ra-review-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}
.ra-review-sub {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
  line-height: 1.4;
}
.ra-review-ik {
  margin: 0.35rem 0 0;
}
.ik-pill {
  display: inline-block;
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #0f766e;
  background: #ecfdf5;
  border: 1px solid #99f6e4;
  padding: 0.1rem 0.4rem;
  border-radius: 0.35rem;
}
.ra-status-pill {
  display: inline-block;
  margin-left: 0.35rem;
  font-size: 0.5625rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.18rem 0.4rem;
  border-radius: 999px;
  vertical-align: middle;
}
.ra-mini-pill {
  display: inline-block;
  font-size: 0.625rem;
  font-weight: 700;
  padding: 0.15rem 0.4rem;
  border-radius: 999px;
}
.ra-mini-pill--warn {
  background: #fffbeb;
  color: #b45309;
}
.ra-mini-pill--ok {
  background: #ecfdf5;
  color: #047857;
}
.ra-mini-pill--bad {
  background: #fef2f2;
  color: #b91c1c;
}
.ra-mini-pill--draft {
  background: #eff6ff;
  color: #1d4ed8;
}
.ra-mini-pill--muted {
  background: #f1f5f9;
  color: #64748b;
}
.ra-close {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  border: none;
  background: none;
  font-size: 1.25rem;
  cursor: pointer;
  color: #94a3b8;
}
.ra-review-body {
  padding: 1rem 1.15rem 1.35rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
  max-height: calc(100vh - 6rem);
  overflow-y: auto;
}
.ra-review--page .ra-review-body {
  max-height: none;
  overflow: visible;
}
.ra-ind {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #0f172a;
  line-height: 1.4;
}
.ra-alert {
  margin: 0;
  padding: 0.45rem 0.65rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #b45309;
  background: #fffbeb;
  border: 1px solid #fde68a;
  border-radius: 0.4rem;
}
.ra-strip {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.5rem;
  padding: 0.55rem 0.65rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #f8fafc;
}
@media (max-width: 640px) {
  .ra-strip {
    grid-template-columns: repeat(2, 1fr);
  }
}
.ra-strip-item {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}
.ra-strip-label {
  font-size: 0.5625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #94a3b8;
}
.ra-strip-val {
  font-size: 0.875rem;
  font-weight: 800;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}
.ra-strip-val--warn {
  color: #b45309;
}
.ra-catatan-prev {
  margin: 0;
  padding: 0.45rem 0.65rem;
  font-size: 0.75rem;
  line-height: 1.4;
  color: #475569;
  background: #f1f5f9;
  border-radius: 0.4rem;
}
.ra-catatan-prev-label {
  font-weight: 700;
  color: #64748b;
  margin-right: 0.35rem;
}
.field-label {
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  margin: 0 0 0.25rem;
}
.ra-act-section {
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  overflow: hidden;
}
.ra-act-title {
  margin: 0;
  padding: 0.55rem 0.75rem;
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
  background: #f1f5f9;
  border-bottom: 1px solid #e2e8f0;
}
.ra-act-scroll {
  max-height: min(40vh, 22rem);
  overflow: auto;
}
.ra-act-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.ra-act-th-no,
.ra-act-td-no {
  width: 2.75rem;
  text-align: center;
  font-variant-numeric: tabular-nums;
  color: #64748b;
  font-weight: 600;
}
.ra-act-th-no,
.ra-act-th-uraian {
  padding: 0.45rem 0.65rem;
  text-align: left;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
  background: #fff;
  border-bottom: 1px solid #e2e8f0;
  position: sticky;
  top: 0;
}
.ra-act-td-no,
.ra-act-td-uraian {
  padding: 0.5rem 0.65rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: top;
  color: #334155;
  line-height: 1.45;
}
.ra-act-td-uraian {
  text-align: left;
}
.ra-empty {
  margin: 0;
  padding: 0.85rem 0.75rem;
  font-size: 0.75rem;
  color: #64748b;
}
.ra-wf-embed :deep(.ra-wf) {
  padding: 1rem;
  border-radius: 0.55rem;
}
.ra-wf-embed :deep(.ra-wf-title) {
  font-size: 0.8125rem;
}
.ra-decision {
  padding-top: 0.25rem;
  border-top: 1px solid #e2e8f0;
}
.ra-textarea {
  width: 100%;
  padding: 0.5rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  resize: vertical;
}
.ra-hint {
  margin: 0.35rem 0 0;
  font-size: 0.6875rem;
  color: #64748b;
  line-height: 1.4;
}
.ra-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
.ra-btn {
  flex: 1;
  min-width: 8rem;
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.55rem 0.85rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  cursor: pointer;
  background: #fff;
}
.ra-btn:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}
.ra-btn--ok {
  background: #059669;
  color: #fff;
  border-color: #059669;
}
.ra-btn--bad {
  color: #b91c1c;
  border-color: #fecaca;
}
</style>
