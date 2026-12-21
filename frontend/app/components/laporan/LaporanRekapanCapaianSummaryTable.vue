<template>
  <div class="unit-laporan-rekapan-stack">
    <h3 v-if="title != null && title !== ''" class="unit-laporan-rekapan__title">{{ title }}</h3>

    <p v-if="!rows.length" class="unit-laporan-rekapan-empty unit-laporan-rekapan-empty--block">
      {{ emptyLabel }}
    </p>

    <article
      v-for="(group, gi) in sasaranSections"
      v-else
      :key="group.key"
      class="unit-laporan-rekapan-card"
    >
      <header class="unit-laporan-rekapan-card__head">
        <p class="unit-laporan-rekapan-card__lead">
          <span class="unit-laporan-rekapan-card__num">{{ sectionPrefix }}.{{ gi + 1 }}</span>
          <span v-if="group.sasaranKode && group.sasaranKode !== '—'" class="unit-laporan-sk-pill">
            {{ group.sasaranKode }}
          </span>
        </p>
        <h4 class="unit-laporan-rekapan-card__title">{{ group.sasaranTitle }}</h4>
      </header>

      <p class="unit-laporan-rekapan-scroll-hint">Geser tabel ke samping bila kolom capaian tidak muat.</p>
      <div
        class="unit-laporan-rekapan-table-wrap"
        tabindex="0"
        role="region"
        :aria-label="`Indikator sasaran ${group.sasaranTitle}`"
      >
        <table class="unit-laporan-rekapan-table" :class="tableVariantClass">
          <colgroup>
            <col class="ul-rek-col-kode" />
            <col class="ul-rek-col-ind" />
            <template v-if="layout === 'pk-only'">
              <col class="ul-rek-col-metric" />
            </template>
            <template v-else>
              <col v-if="showRenstraCapaian" class="ul-rek-col-metric" />
              <col class="ul-rek-col-metric" />
              <col class="ul-rek-col-metric" />
              <col class="ul-rek-col-metric" />
              <col v-if="showRenstraCapaian" class="ul-rek-col-metric" />
            </template>
          </colgroup>
          <thead>
            <tr>
              <th scope="col" class="ul-rek-col-kode">Kode IK</th>
              <th scope="col" class="ul-rek-col-ind">Indikator kinerja</th>
              <template v-if="layout === 'pk-only'">
                <th scope="col" class="ul-rek-col-metric">Target PK</th>
              </template>
              <template v-else>
                <th v-if="showRenstraCapaian" scope="col" class="ul-rek-col-metric">Target Renstra</th>
                <th scope="col" class="ul-rek-col-metric">Target PK</th>
                <th scope="col" class="ul-rek-col-metric">Realisasi</th>
                <th scope="col" class="ul-rek-col-metric">Capaian th. PK</th>
                <th v-if="showRenstraCapaian" scope="col" class="ul-rek-col-metric">Capaian th. Renstra</th>
              </template>
            </tr>
          </thead>
          <tbody>
            <tr v-for="entry in group.entries" :key="rowId(entry.row, entry.index)">
              <td class="ul-rek-td-kode">
                <span class="unit-laporan-ik-pill">{{ entry.kodeIk }}</span>
              </td>
              <td class="ul-rek-td-ind">
                <span class="ul-rek-ind-label" :title="entry.indikatorFull">{{
                  truncateLabel(entry.indikatorFull)
                }}</span>
              </td>
              <template v-if="layout === 'pk-only'">
                <td class="ul-rek-td-metric">{{ pkTarget(entry.row) }}</td>
              </template>
              <template v-else>
                <td v-if="showRenstraCapaian" class="ul-rek-td-metric">
                  {{ capaianField(entry.row, 'targetRenstra') }}
                </td>
                <td class="ul-rek-td-metric">{{ pkTarget(entry.row) }}</td>
                <td class="ul-rek-td-metric">{{ capaianField(entry.row, 'realisasi') }}</td>
                <td class="ul-rek-td-metric ul-rek-td-pct">{{ capaianField(entry.row, 'capaianPct') }}</td>
                <td v-if="showRenstraCapaian" class="ul-rek-td-metric ul-rek-td-pct">
                  {{ capaianField(entry.row, 'capaianPctRenstra') }}
                </td>
              </template>
            </tr>
          </tbody>
        </table>
      </div>
    </article>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'

type TableRow = LaporanTriwulanCapaianRow | LaporanTriwulanPkRow

const props = withDefaults(
  defineProps<{
    rows: TableRow[]
    title?: string
    emptyLabel?: string
    showRenstraCapaian?: boolean
    layout?: 'standard' | 'pk-only'
    sectionPrefix?: string
    truncateIndikatorAt?: number
  }>(),
  {
    title: 'Rekapan capaian',
    emptyLabel: 'Belum ada capaian disetujui untuk periode ini.',
    showRenstraCapaian: false,
    layout: 'standard',
    sectionPrefix: '3',
    truncateIndikatorAt: 120,
  },
)

const tableVariantClass = computed(() => {
  if (props.layout === 'pk-only') return 'unit-laporan-rekapan-table--pk'
  return props.showRenstraCapaian ? 'unit-laporan-rekapan-table--cap7' : 'unit-laporan-rekapan-table--cap5'
})

function splitSasaranLabel(sasaran: string): { layerTag: string; sasaranTitle: string } {
  const m = sasaran.match(/^\[([^\]]+)\]\s*([\s\S]*)$/)
  if (m) return { layerTag: m[1]!.trim(), sasaranTitle: m[2]!.trim() || '—' }
  return { layerTag: 'SK', sasaranTitle: sasaran.trim() || '—' }
}

function metaFromRow(row: TableRow): {
  sasaranKode: string
  sasaranTitle: string
  kodeIk: string
  indikatorFull: string
} {
  const sasaranRaw = String(row.sasaranKinerja ?? '').trim() || '—'
  const split = splitSasaranLabel(sasaranRaw)

  const kodeFromRow = 'kodeIk' in row ? String(row.kodeIk ?? '').trim() : ''
  let kodeIk = kodeFromRow && kodeFromRow !== '—' ? kodeFromRow : '—'

  let sasaranKode = 'sasaranKode' in row ? String(row.sasaranKode ?? '').trim() : ''
  if (!sasaranKode) {
    const m = kodeIk.match(/^([A-Z]{2}\.\d{2})/i)
    sasaranKode = m ? m[1]!.toUpperCase() : split.layerTag
  }

  const sasaranTitle =
    'sasaranTitle' in row && String(row.sasaranTitle ?? '').trim()
      ? String(row.sasaranTitle).trim()
      : split.sasaranTitle

  return {
    sasaranKode,
    sasaranTitle,
    kodeIk,
    indikatorFull: String(row.indikatorName ?? '').trim() || '—',
  }
}

const sasaranSections = computed(() => {
  const order: string[] = []
  const map = new Map<
    string,
    {
      key: string
      sasaranKode: string
      sasaranTitle: string
      entries: Array<{
        row: TableRow
        index: number
        kodeIk: string
        indikatorFull: string
      }>
    }
  >()

  props.rows.forEach((row, index) => {
    const meta = metaFromRow(row)
    const key = String(row.sasaranKinerja ?? '').trim() || meta.sasaranTitle
    if (!map.has(key)) {
      map.set(key, {
        key,
        sasaranKode: meta.sasaranKode,
        sasaranTitle: meta.sasaranTitle,
        entries: [],
      })
      order.push(key)
    }
    map.get(key)!.entries.push({
      row,
      index,
      kodeIk: meta.kodeIk,
      indikatorFull: meta.indikatorFull,
    })
  })

  return order.map((k) => map.get(k)!)
})

function truncateLabel(text: string): string {
  const t = text.trim()
  const max = props.truncateIndikatorAt
  if (t.length <= max) return t
  return `${t.slice(0, Math.max(0, max - 1)).trim()}…`
}

function rowId(row: TableRow, index: number): string {
  return String(row.id ?? index)
}

function pkTarget(row: TableRow): string {
  const t = 'target' in row ? row.target : undefined
  return t != null && String(t).trim() !== '' ? String(t) : '—'
}

function capaianField(row: TableRow, key: keyof LaporanTriwulanCapaianRow): string {
  const v = (row as LaporanTriwulanCapaianRow)[key]
  if (v == null || String(v).trim() === '') return '—'
  return String(v)
}
</script>

<style scoped>
/* Styles di sini (bukan hanya unit-laporan.css di halaman scoped) agar tabel terlihat di komponen anak */
.unit-laporan-rekapan-stack {
  display: flex;
  flex-direction: column;
  gap: 1rem;
}

.unit-laporan-rekapan-empty--block {
  padding: 1.5rem 1rem;
  text-align: center;
  border: 1px dashed #cbd5e1;
  border-radius: 0.5rem;
  background: #f8fafc;
  color: #94a3b8;
  font-size: 0.8125rem;
}

.unit-laporan-rekapan-card {
  border: 1px solid #e2e8f0;
  border-radius: 1rem;
  padding: 1.25rem 1.35rem;
  background: #fff;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.unit-laporan-rekapan-card__head {
  margin: 0 0 1rem;
}

.unit-laporan-rekapan-card__lead {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.45rem 0.6rem;
  margin: 0 0 0.35rem;
}

.unit-laporan-rekapan-card__num {
  font-size: 0.8125rem;
  font-weight: 800;
  color: #1e4f83;
  font-variant-numeric: tabular-nums;
}

.unit-laporan-rekapan-card__title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  line-height: 1.45;
  color: #0f172a;
}

.unit-laporan-sk-pill {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #1e40af;
  background: #dbeafe;
  padding: 0.15rem 0.45rem;
  border-radius: 0.35rem;
}

.unit-laporan-rekapan-scroll-hint {
  display: none;
  margin: 0 0 0.5rem;
  color: #64748b;
  font-size: 0.75rem;
}

.unit-laporan-rekapan-table-wrap {
  overflow-x: auto;
  border: 1px solid #cbd5e1;
  border-radius: 12px;
  background: #fff;
}

.unit-laporan-rekapan-table-wrap:focus-visible {
  outline: 3px solid #93c5fd;
  outline-offset: 2px;
}

.unit-laporan-rekapan-table {
  width: 100%;
  display: table;
  table-layout: fixed;
  border-collapse: collapse;
  border-spacing: 0;
  color: #334155;
  font-size: 13px;
  line-height: 1.55;
  text-align: left;
}

.unit-laporan-rekapan-table--pk {
  min-width: 36rem;
}

.unit-laporan-rekapan-table--cap5 {
  min-width: 44rem;
}

.unit-laporan-rekapan-table--cap7 {
  min-width: 54rem;
}

.unit-laporan-rekapan-table col.ul-rek-col-kode {
  width: 7rem;
}

.unit-laporan-rekapan-table col.ul-rek-col-ind {
  width: auto;
}

.unit-laporan-rekapan-table--pk col.ul-rek-col-metric {
  width: 7.5rem;
}

.unit-laporan-rekapan-table--cap5 col.ul-rek-col-metric {
  width: 8.5rem;
}

.unit-laporan-rekapan-table--cap7 col.ul-rek-col-metric {
  width: 7rem;
}

.unit-laporan-rekapan-table thead {
  display: table-header-group;
}

.unit-laporan-rekapan-table tbody {
  display: table-row-group;
}

.unit-laporan-rekapan-table tr {
  display: table-row;
}

.unit-laporan-rekapan-table th,
.unit-laporan-rekapan-table td {
  display: table-cell;
  padding: 12px 14px;
  vertical-align: middle;
  overflow-wrap: anywhere;
  border: 1px solid #e2e8f0;
}

.unit-laporan-rekapan-table th {
  background: #f1f5f9;
  color: #475569;
  font-size: 12px;
  font-weight: 700;
}

.unit-laporan-rekapan-table tbody tr:nth-child(even) td {
  background: #f8fafc;
}

.unit-laporan-rekapan-table .ul-rek-td-kode {
  text-align: center;
}

.unit-laporan-rekapan-table .ul-rek-td-metric {
  text-align: center;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  font-weight: 600;
  color: #0f172a;
}

.unit-laporan-ik-pill {
  display: inline-block;
  padding: 0.12rem 0.45rem;
  border-radius: 0.35rem;
  background: #e0f2fe;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #0c4a6e;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.unit-laporan-rekapan-table .ul-rek-td-ind .ul-rek-ind-label {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.45;
}

.unit-laporan-rekapan-table .ul-rek-td-pct {
  font-weight: 800;
  color: #1e4f83;
}

@media (max-width: 700px) {
  .unit-laporan-rekapan-scroll-hint {
    display: block;
  }
}
</style>