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
          <th class="col-num">Target PK</th>
          <th v-if="showLinkColumn" class="col-link">Link</th>
          <th class="col-status">Status</th>
          <th v-if="showInputColumn" class="col-input">Input</th>
        </tr>
      </thead>
      <tbody>
        <tr v-if="!sections.length">
          <td :colspan="colSpan" class="vut-empty">
            Tidak ada baris indikator untuk unit ini (cek filter status/tahun atau muat ulang data).
          </td>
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
            @click="emit('select', row)"
          >
            <td class="col-no">{{ rowIndex + 1 }}</td>
            <td class="col-kode">
              <span
                v-if="row.indikatorKode"
                class="ik-pill"
                :class="{ 'ik-pill--preview': row.indikatorKodeIsPreview }"
              >{{ row.indikatorKode }}</span>
              <span v-else class="ik-pill ik-pill--muted">—</span>
            </td>
            <td class="col-ind">
              <p class="ind-title" :title="row.indikatorLabel">{{ row.indikatorLabel }}</p>
            </td>
            <td class="col-num">
              <span class="baseline-readonly">{{ baselineCell(row) }}</span>
              <span v-if="baselineSumberLabel(row)" class="bl-src" :class="baselineSumberClass(row)">
                {{ baselineSumberLabel(row) }}
              </span>
            </td>
            <td class="col-num">{{ row.targetDisplay }}</td>
            <td class="col-num muted">{{ row.usulanDisplay }}</td>
            <td v-if="showLinkColumn" class="col-link">
              <span class="link-pill" :class="row.hasLink ? 'link-pill--ok' : 'link-pill--empty'">
                {{ row.linkDisplay ?? (row.hasLink ? 'Ada' : 'Kosong') }}
              </span>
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
  showLinkColumn?: boolean
  showInputColumn?: boolean
  isIndikatorInputOpen?: (row: VerifikatorPreviewUnitRow) => boolean
}>()

const emit = defineEmits<{
  select: [row: VerifikatorPreviewUnitRow]
  'toggle-indikator': [row: VerifikatorPreviewUnitRow, open: boolean]
}>()

const showLinkColumn = computed(() => props.showLinkColumn !== false)
const showInputColumn = computed(() => props.showInputColumn !== false)

const colSpan = computed(() => {
  let n = 7
  if (showLinkColumn.value) n++
  if (showInputColumn.value) n++
  return n
})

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

function baselineSumberLabel(row: VerifikatorPreviewUnitRow): string | null {
  if (row.baselineIsManual || row.baselineSumber === 'usulan_pk') return 'Usulan'
  if (row.baselineFromPemantauan || row.baselineSumber === 'capaian_tahun_sebelumnya') return 'Pemantauan'
  return null
}

function baselineSumberClass(row: VerifikatorPreviewUnitRow): string {
  if (row.baselineIsManual || row.baselineSumber === 'usulan_pk') return 'bl-src--manual'
  return 'bl-src--pm'
}

function statusTableLabel(row: VerifikatorPreviewUnitRow): string {
  switch (row.pkStatus) {
    case 'approved':
      return 'Disetujui'
    case 'proposed':
      return 'Diusulkan'
    case 'rejected':
      return 'Ditolak'
    case 'draft':
      return 'Draft'
    default:
      return row.statusLabel === 'Belum ada usulan' ? 'Belum diusulkan' : row.statusLabel
  }
}

function pillClass(row: VerifikatorPreviewUnitRow): string {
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
      return 'vut-pill--muted'
  }
}
</script>

<style scoped>
.vut-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.vut-table thead {
  background: linear-gradient(
    180deg,
    var(--sv-brand-800, #1d5691) 0%,
    var(--sv-brand-900, #164a7a) 100%
  );
}
.vut-table th {
  padding: 0.55rem 0.65rem;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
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
}
.vut-table td {
  padding: 0.55rem 0.65rem;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
  vertical-align: middle;
}
.col-no {
  width: 2.25rem;
  text-align: center;
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
}
.col-kode {
  width: 5.5rem;
  white-space: nowrap;
  text-align: center;
}
.col-ind {
  text-align: left;
  min-width: 12rem;
  max-width: 28rem;
}
.vut-table th.col-ind {
  text-align: center;
}
.col-num,
.col-link,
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
  line-height: 1.35;
}
.ik-pill--preview {
  color: #b45309;
  background: #fffbeb;
  border: 1px dashed #fbbf24;
}
.ik-pill--muted {
  color: #94a3b8;
  background: #f1f5f9;
  border-color: #e2e8f0;
}
.ind-title {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.4;
  color: #334155;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.col-num {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: #0f172a;
  white-space: nowrap;
}
.col-num.muted {
  color: #64748b;
  font-weight: 500;
}
.col-link {
  width: 4.5rem;
  text-align: center;
}
.link-pill {
  font-size: 0.625rem;
  font-weight: 700;
  padding: 0.15rem 0.4rem;
  border-radius: 0.25rem;
}
.link-pill--ok {
  color: #047857;
  background: #ecfdf5;
}
.link-pill--empty {
  color: #b91c1c;
  background: #fef2f2;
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
.col-input {
  width: 3.25rem;
}
.bl-src {
  display: block;
  margin-top: 0.15rem;
  font-size: 0.5625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.bl-src--manual {
  color: #7c3aed;
}
.bl-src--pm {
  color: #0d9488;
}
</style>
