<template>
  <div class="vk-rekap-wrap" :class="{ 'vk-rekap-wrap--wide': layout === 'spacious' }">
    <table class="vk-rekap" :class="{ 'vk-rekap--wide': layout === 'spacious' }">
      <thead>
        <tr>
          <th class="vk-th-kode">Kode IK</th>
          <th class="vk-th-ind">Indikator</th>
          <th class="vk-th-num">Renstra</th>
          <th class="vk-th-num">Target PK</th>
          <th v-for="tw in twOrder" :key="tw" class="vk-th-tw">{{ twShort[tw] }}</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="section in sections" :key="section.sectionKey">
          <tr class="vk-tr-sas">
            <td :colspan="4 + twOrder.length">
              <span class="vk-sas-tag">Sasaran</span>
              <span class="vk-sas-kode">{{ section.sasaranKode }}</span>
              <span class="vk-sas-title">{{ section.sasaranTitle }}</span>
            </td>
          </tr>
          <tr
            v-for="line in section.indicators"
            :key="line.lineKey"
            class="vk-tr-ind"
            :class="{ 'has-wait': line.menungguCount > 0 }"
          >
            <td class="vk-td-kode">
              <span class="vk-ik">{{ line.kodeIk }}</span>
            </td>
            <td class="vk-td-ind">{{ line.indikatorLabel }}</td>
            <td class="vk-td-num tabular-nums">{{ line.targetRenstraDisplay }}</td>
            <td class="vk-td-num tabular-nums">{{ line.targetPkDisplay }}</td>
            <td
              v-for="cell in line.twCells"
              :key="cell.tw"
              class="vk-td-tw"
            >
              <button
                v-if="cell.row"
                type="button"
                class="vk-tw-btn"
                :class="[
                  `vk-tw-btn--${cell.row.status}`,
                  { 'is-selected': selectedRowKey === cell.row.rowKey },
                ]"
                :title="twBtnTitle(cell.row)"
                @click="emit('select', cell.row)"
              >
                <span class="vk-tw-cap">{{ capaianShort(cell.row) }}</span>
                <span
                  v-if="cell.row.status !== 'belum'"
                  class="vk-tw-st"
                  :class="`vk-tw-st--${cell.row.status}`"
                >{{ statusShort(cell.row.status) }}</span>
              </button>
              <span v-else class="vk-tw-empty" title="Belum ada laporan">—</span>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { PEMANTAUAN_TW_ORDER } from '@/utils/unitPemantauanTriwulan'
import { buildPemantauanKegiatanRekapSections } from '@/utils/verifikatorPemantauanKegiatanTable'
import {
  verifikatorLaporanStatusShort,
  type VerifikatorLaporanRow,
  type VerifikatorLaporanStatusBucket,
} from '@/utils/verifikatorLaporanRows'

const props = withDefaults(
  defineProps<{
    rows: VerifikatorLaporanRow[]
    selectedRowKey?: string | null
    /** Lebar kolom & font lebih besar (halaman unit). */
    layout?: 'default' | 'spacious'
  }>(),
  { layout: 'default' },
)

const emit = defineEmits<{
  select: [row: VerifikatorLaporanRow]
}>()

const twOrder = PEMANTAUAN_TW_ORDER
const twShort: Record<LaporanTriwulan, string> = {
  I: 'TW1',
  II: 'TW2',
  III: 'TW3',
  IV: 'TW4',
}

const sections = computed(() => buildPemantauanKegiatanRekapSections(props.rows))

function twBtnTitle(row: VerifikatorLaporanRow) {
  const rs =
    row.capaianPctRenstra != null ? ` · ${row.capaianPctRenstra}% Renstra` : ''
  return `${row.triwulanLabel}: capaian ${row.realisasiDisplay} · ${row.capaianPct}% PK${rs} · ${row.statusLabel}`
}

function statusShort(s: VerifikatorLaporanStatusBucket) {
  return verifikatorLaporanStatusShort(s)
}

function capaianShort(row: VerifikatorLaporanRow) {
  if (row.status === 'belum' && row.realisasiDisplay === '—') return '—'
  return row.realisasiDisplay
}
</script>

<style scoped>
.vk-rekap-wrap {
  overflow-x: auto;
}
.vk-rekap {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.vk-rekap th {
  padding: 0.5rem 0.45rem;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
  background: #f8fafc;
  text-align: left;
  border-bottom: 1px solid #e2e8f0;
}
.vk-th-num,
.vk-td-num {
  text-align: right;
}
.vk-th-tw,
.vk-td-tw {
  width: 4.25rem;
  min-width: 4.25rem;
  text-align: center;
}
.vk-rekap--wide {
  font-size: 0.875rem;
}
.vk-rekap--wide .vk-th-ind,
.vk-rekap--wide .vk-td-ind {
  min-width: 12rem;
  max-width: none;
}
.vk-rekap--wide .vk-th-tw,
.vk-rekap--wide .vk-td-tw {
  width: 5.5rem;
  min-width: 5.5rem;
}
.vk-rekap--wide .vk-tw-btn {
  min-height: 2.75rem;
  padding: 0.35rem 0.25rem;
}
.vk-rekap--wide .vk-tw-cap {
  font-size: 0.8125rem;
}
.vk-tr-sas td {
  padding: 0.45rem 0.65rem;
  background: #f1f5f9;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #334155;
  border-top: 1px solid #e2e8f0;
}
.vk-tr-sas .vk-sas-title {
  font-weight: 600;
  color: #64748b;
}
.vk-sas-tag {
  display: inline-block;
  margin-right: 0.35rem;
  padding: 0.08rem 0.35rem;
  border-radius: 0.25rem;
  font-size: 0.5625rem;
  font-weight: 800;
  text-transform: uppercase;
  background: #dbeafe;
  color: #1e40af;
}
.vk-sas-kode {
  margin-right: 0.35rem;
  font-size: 0.6875rem;
  font-weight: 800;
}
.vk-tr-ind.has-wait td:first-child {
  box-shadow: inset 3px 0 0 #f59e0b;
}
.vk-td-kode,
.vk-td-ind,
.vk-td-num,
.vk-td-tw {
  padding: 0.45rem 0.45rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: middle;
}
.vk-ik {
  font-size: 0.6875rem;
  font-weight: 800;
  color: #0c4a6e;
}
.vk-td-ind {
  max-width: 14rem;
  line-height: 1.35;
}
.vk-tw-btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.1rem;
  width: 100%;
  min-height: 2.35rem;
  padding: 0.25rem 0.15rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.45rem;
  background: #fff;
  cursor: pointer;
  font: inherit;
  transition: border-color 0.12s, box-shadow 0.12s;
}
.vk-tw-btn:hover {
  border-color: #93c5fd;
}
.vk-tw-btn.is-selected {
  border-color: #2563eb;
  box-shadow: 0 0 0 1px #2563eb;
  background: #eff6ff;
}
.vk-tw-btn--menunggu {
  border-color: #fcd34d;
  background: #fffbeb;
}
.vk-tw-cap {
  font-size: 0.75rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
}
.vk-tw-st {
  font-size: 0.5rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  line-height: 1.1;
  text-align: center;
  color: #64748b;
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.vk-tw-st--menunggu {
  color: #b45309;
}
.vk-tw-st--disetujui {
  color: #047857;
}
.vk-tw-st--ditolak {
  color: #b91c1c;
}
.vk-tw-empty {
  color: #cbd5e1;
  font-weight: 600;
}
</style>