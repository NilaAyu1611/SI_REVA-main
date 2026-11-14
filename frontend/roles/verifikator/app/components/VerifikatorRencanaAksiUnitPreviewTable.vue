<template>
  <div class="overflow-x-auto">
    <table class="vut-table">
      <thead>
        <tr>
          <th class="col-no">No</th>
          <th class="col-kode">Kode</th>
          <th class="col-ind">Indikator kinerja</th>
          <th class="col-num">Baseline</th>
          <th class="col-num">Target Renstra {{ tahun }}</th>
          <th class="col-num col-pk">Target PK</th>
          <th class="col-aksi">Aktivitas</th>
          <th class="col-status">Status verifikasi</th>
          <th v-if="showInputColumn" class="col-input">Kunci input</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="!sections.length">
          <td :colspan="colSpan" class="vut-empty">Tidak ada indikator untuk unit ini.</td>
        </tr>
        <template v-for="section in sections" :key="section.key">
          <tr class="vut-section-row">
            <td :colspan="colSpan">
              <span class="vut-kode">{{ section.kode }}</span>
              <span class="vut-sasaran">{{ section.title }}</span>
            </td>
          </tr>
          <tr
            v-for="(row, rowIndex) in section.rows"
            :key="row.rowKey"
            class="vut-data-row"
            :class="{ 'is-selected': selectedRowKey === row.rowKey }"
            title="Klik baris untuk meninjau aktivitas"
            @click="emit('select', row)"
          >
            <td class="col-no">{{ rowIndex + 1 }}</td>
            <td class="col-kode">
              <span v-if="row.indikatorKode" class="ik-pill">{{ row.indikatorKode }}</span>
              <span v-else class="ik-pill ik-pill--muted">—</span>
            </td>
            <td class="col-ind">
              <p class="ind-title" :title="row.indikatorLabel">{{ row.indikatorLabel }}</p>
            </td>
            <td class="col-num">{{ baselineCell(row) }}</td>
            <td class="col-num">{{ row.targetDisplay }}</td>
            <td class="col-num col-pk">
              <span :class="row.pkApproved ? '' : 'target-warn'">{{ targetPkCell(row) }}</span>
            </td>
            <td class="col-aksi">
              <span v-if="activityCount(row) > 0" class="ra-count-pill">{{ activityCount(row) }}</span>
              <span v-else class="aksi-empty">0</span>
            </td>
            <td class="col-status">
              <span class="vut-pill" :class="pillClass(row)">{{ statusTableLabel(row) }}</span>
            </td>
            <td v-if="showInputColumn" class="col-input" @click.stop>
              <VerifikatorInputLockButton
                lock-scope="indikator"
                :open="isIndikatorOpen(row)"
                :unit-label="row.indikatorKode || row.indikatorLabel"
                :icon-size="16"
                @update:open="(v) => emit('toggle-indikator', row, v)"
              />
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import VerifikatorInputLockButton from '@/components/verifikator/VerifikatorInputLockButton.vue'
import {
  sasaranSectionsForUnitRows,
  type VerifikatorPreviewUnitRow,
} from '@/utils/verifikatorLevelPreviewRows'

const props = defineProps<{
  rows: VerifikatorPreviewUnitRow[]
  tahun: string
  selectedRowKey?: string | null
  showInputColumn?: boolean
  isIndikatorInputOpen?: (row: VerifikatorPreviewUnitRow) => boolean
}>()

const emit = defineEmits<{
  select: [row: VerifikatorPreviewUnitRow]
  'toggle-indikator': [row: VerifikatorPreviewUnitRow, open: boolean]
}>()

const showInputColumn = computed(() => props.showInputColumn !== false)

const colSpan = computed(() => (showInputColumn.value ? 9 : 8))

function activityCount(row: VerifikatorPreviewUnitRow): number {
  const n = row.raCount ?? row.raActivityLabels?.length ?? 0
  return Math.max(0, n)
}

function isIndikatorOpen(row: VerifikatorPreviewUnitRow): boolean {
  if (props.isIndikatorInputOpen) return props.isIndikatorInputOpen(row)
  return true
}

const sections = computed(() => sasaranSectionsForUnitRows(props.rows))

function baselineCell(row: VerifikatorPreviewUnitRow): string {
  const b = row.baselineDisplay?.trim()
  if (!b || b === '—' || b === '[baseline]') return '0'
  return b
}

function targetPkCell(row: VerifikatorPreviewUnitRow): string {
  const t = String(row.usulanDisplay ?? '').trim()
  if (t && t !== '—' && !t.includes('Menunggu') && !t.includes('Belum')) return t
  if (!row.pkApproved) return '—'
  return t || '—'
}

function statusTableLabel(row: VerifikatorPreviewUnitRow): string {
  if (!row.pkApproved) return 'Menunggu target PK'
  switch (row.pkStatus) {
    case 'approved':
      return 'Disetujui'
    case 'proposed':
      return 'Menunggu verifikasi'
    case 'rejected':
      return 'Ditolak'
    case 'draft':
      return (row.raCount ?? 0) > 0 ? 'Draft' : 'Belum diusulkan'
    default:
      if ((row.raCount ?? 0) === 0) return 'Belum ada aktivitas'
      return row.statusLabel === 'Belum ada rencana aksi' ? 'Belum diusulkan' : row.statusLabel
  }
}

function pillClass(row: VerifikatorPreviewUnitRow): string {
  if (!row.pkApproved) return 'vut-pill--muted'
  switch (row.pkStatus) {
    case 'proposed':
      return 'vut-pill--warn'
    case 'approved':
      return 'vut-pill--ok'
    case 'rejected':
      return 'vut-pill--bad'
    case 'draft':
      return 'vut-pill--draft'
    default:
      return (row.raCount ?? 0) > 0 ? 'vut-pill--draft' : 'vut-pill--muted'
  }
}
</script>

<style scoped>
.vut-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
  table-layout: fixed;
}
.vut-table thead {
  background: linear-gradient(
    180deg,
    var(--sv-brand-800, #1d5691) 0%,
    var(--sv-brand-900, #164a7a) 100%
  );
}
.vut-table th {
  padding: 0.55rem 0.5rem;
  font-size: 0.6rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  line-height: 1.35;
  white-space: normal;
  color: #f8fafc;
  text-align: center;
  vertical-align: middle;
  border-bottom: 2px solid var(--sv-brand-600, #2663a3);
}
.vut-table th + th {
  border-left: 1px solid rgb(255 255 255 / 0.12);
}
.vut-empty {
  padding: 1rem 0.65rem !important;
  text-align: center;
  font-size: 0.8125rem;
  color: #64748b;
}
.vut-section-row td {
  padding: 0.5rem 0.65rem;
  background: linear-gradient(90deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 100%);
  border-top: 1px solid var(--sv-brand-100, #cbdeec);
  border-bottom: 1px solid var(--sv-brand-100, #cbdeec);
  text-align: left;
}
.vut-kode {
  font-size: 0.6875rem;
  font-weight: 800;
  font-family: ui-monospace, monospace;
  color: #1d5691;
  margin-right: 0.5rem;
}
.vut-sasaran {
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
}
.vut-data-row {
  cursor: pointer;
}
.vut-data-row:hover td {
  background: #fafbfc;
}
.vut-data-row.is-selected td {
  background: #eff6ff;
  box-shadow: inset 3px 0 0 var(--sv-brand-700, #2663a3);
}
.vut-table td {
  padding: 0.55rem 0.65rem;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
  vertical-align: middle;
}
.col-ind {
  text-align: left;
  width: 28%;
  min-width: 11.5rem;
  padding-left: 1rem !important;
  padding-right: 0.75rem !important;
}
.vut-table th.col-ind {
  text-align: left;
  padding-left: 1rem !important;
}
.ind-title {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: #1e293b;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-align: left;
  padding-left: 0.15rem;
}
.col-pk {
  width: 4.25rem;
}
.col-no,
.col-kode,
.col-num,
.col-aksi,
.col-status,
.col-input {
  text-align: center;
}
.ik-pill {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #0f766e;
  background: #ecfdf5;
  border: 1px solid #99f6e4;
  padding: 0.12rem 0.4rem;
  border-radius: 0.35rem;
}
.ik-pill--muted {
  color: #94a3b8;
  background: #f1f5f9;
  border-color: #e2e8f0;
}
.col-num {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: #0f172a;
}
.col-no {
  width: 2.25rem;
}
.col-kode {
  width: 4.25rem;
  padding-left: 0.35rem !important;
  padding-right: 0.35rem !important;
}
.ra-count-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.65rem;
  font-size: 0.75rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #0f766e;
  background: #ecfdf5;
  border: 1px solid #99f6e4;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
}
.aksi-empty {
  color: #94a3b8;
  font-size: 0.75rem;
  font-weight: 600;
}
.target-warn {
  color: #64748b;
  font-weight: 500;
  font-size: 0.75rem;
}
.col-status {
  width: 7.25rem;
}
.col-aksi {
  width: 4.25rem;
  text-align: center;
}
.col-input {
  width: 3.5rem;
}
.vut-pill {
  display: inline-block;
  font-size: 0.625rem;
  font-weight: 600;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  background: #f1f5f9;
  color: #64748b;
}
.vut-pill--warn {
  background: #fffbeb;
  color: #b45309;
}
.vut-pill--ok {
  background: #ecfdf5;
  color: #047857;
}
.vut-pill--bad {
  background: #fef2f2;
  color: #b91c1c;
}
.vut-pill--draft {
  background: #eff6ff;
  color: #1d4ed8;
}
.vut-pill--muted {
  background: #f1f5f9;
  color: #64748b;
}
</style>
