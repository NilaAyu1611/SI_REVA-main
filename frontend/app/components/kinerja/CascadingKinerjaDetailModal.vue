<template>
  <Teleport to="body">
    <div
      v-if="open && context"
      class="cascade-modal-backdrop"
      role="dialog"
      aria-modal="true"
      @click.self="emit('close')"
    >
      <div class="cascade-modal">
        <header class="cascade-modal__head">
          <div>
            <p class="cascade-modal__kicker">{{ kindLabel }}</p>
            <h2 class="cascade-modal__title">{{ context.title }}</h2>
            <p class="cascade-modal__sub">{{ context.sasaranLabel }} · Tahun {{ year }}</p>
          </div>
          <button type="button" class="cascade-modal__close" aria-label="Tutup" @click="emit('close')">
            ×
          </button>
        </header>

        <div class="cascade-modal__body custom-scroll">
          <div v-if="loading" class="cascade-modal__state">Memuat data…</div>

          <template v-else-if="context.kind === 'indikator'">
            <p v-if="!indikatorLines.length" class="cascade-modal__state">Belum ada indikator pada sasaran ini.</p>
            <ul v-else class="cascade-modal__ind-list">
              <li v-for="ind in indikatorLines" :key="ind.id">
                <span v-if="ind.kode" class="cascade-modal__kode">{{ ind.kode }}</span>
                <span>{{ ind.nama }}</span>
                <span v-if="ind.satuan" class="cascade-modal__satuan">({{ ind.satuan }})</span>
              </li>
            </ul>
          </template>

          <template v-else-if="context.kind === 'ra'">
            <p v-if="!raRows.length" class="cascade-modal__state">
              {{
                context?.level === 'strategis'
                  ? 'Belum ada rencana aksi strategis yang ditampilkan. Pastikan target PK indikator strategis sudah diajukan untuk tahun ini.'
                  : 'Belum ada rencana aksi pada lingkup ini.'
              }}
            </p>
            <p v-else class="cascade-modal__ra-hint">
              <template v-if="context?.level === 'strategis'">
                Tingkat LAN: hanya rencana aksi pada indikator strategis (bukan turunan SP/SK). Indikator tanpa
                usulan target disembunyikan. Pengampu = unit pelaksana aktivitas.
              </template>
              <template v-else-if="context?.level === 'program'">
                Hanya rencana aksi pada indikator program (IKP) sasaran ini — bukan campuran sasaran program lain atau
                turunan kegiatan.
              </template>
              <template v-else>
                Rencana aksi pada lingkup sasaran kegiatan yang diklik. Kolom sasaran &amp; pengampu mengikuti data masing-masing baris.
              </template>
            </p>
            <div v-if="raRows.length" class="cascade-modal__table-wrap">
              <table class="cascade-modal__table cascade-modal__table--ra">
                <thead>
                  <tr>
                    <th>Sasaran</th>
                    <th>Indikator kinerja</th>
                    <th>Rencana aksi</th>
                    <th>Pengampu</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in raRows"
                    :key="row.id"
                    :class="{
                      'ra-ind-group-start': row.indGroupStart,
                      'ra-ind-group-cont': !row.indGroupStart,
                    }"
                  >
                    <td class="sasaran-cell">{{ row.sasaranGroupStart ? row.sasaran : '' }}</td>
                    <td class="ind-cell">
                      <template v-if="row.indGroupStart">
                        <span class="ind-group-tag">Indikator</span>
                        <span class="cascade-modal__ind-link" :title="row.indikator">{{ row.indikator }}</span>
                        <span v-if="row.satuan !== '—'" class="cascade-modal__satuan">({{ row.satuan }})</span>
                      </template>
                    </td>
                    <td class="aktivitas-cell">{{ row.aktivitas }}</td>
                    <td>{{ row.pengampu }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>

          <template v-else>
            <p v-if="!capaianRows.length" class="cascade-modal__state">
              Belum ada rencana aksi / pemantauan untuk sasaran ini.
            </p>
            <p v-else class="cascade-modal__ra-hint">
              Angka target = PK disetujui tahun ini; realisasi = capaian numerik pemantauan per TW (selaras
              workbench unit); persentase dihitung dari kedua angka tersebut (bukan teks narasi aktivitas).
            </p>
            <div v-if="capaianRows.length" class="cascade-modal__table-wrap">
              <table class="cascade-modal__table cascade-modal__table--ra cascade-modal__table--capaian">
                <thead>
                  <tr class="cascade-modal__thead-group">
                    <th rowspan="2">Sasaran</th>
                    <th rowspan="2">Indikator kinerja</th>
                    <th rowspan="2">Rencana aksi</th>
                    <th rowspan="2">Target 1 tahun</th>
                    <th colspan="4">Realisasi</th>
                    <th colspan="4">Capaian (%)</th>
                    <th rowspan="2">Pengampu</th>
                  </tr>
                  <tr class="cascade-modal__thead-tw">
                    <th v-for="tw in twLabels" :key="`r-${tw}`">{{ tw }}</th>
                    <th v-for="tw in twLabels" :key="`p-${tw}`">{{ tw }}</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in capaianRows"
                    :key="row.id"
                    :class="{
                      'ra-ind-group-start': row.indGroupStart,
                      'ra-ind-group-cont': !row.indGroupStart,
                    }"
                  >
                    <td class="sasaran-cell">{{ row.sasaranGroupStart ? row.sasaran : '' }}</td>
                    <td class="ind-cell">
                      <template v-if="row.indGroupStart">
                        <span class="ind-group-tag">Indikator</span>
                        <span class="cascade-modal__ind-link" :title="row.indikator">{{ row.indikator }}</span>
                        <span v-if="row.satuan !== '—'" class="cascade-modal__satuan">({{ row.satuan }})</span>
                      </template>
                    </td>
                    <td class="aktivitas-cell">{{ row.aktivitas }}</td>
                    <td class="num tw-target">
                      {{ row.targetTahunan }}
                      <span v-if="row.satuan !== '—'" class="cell-unit">{{ row.satuan }}</span>
                    </td>
                    <td
                      v-for="(val, i) in rowRealisasiCells(row)"
                      :key="`real-${row.id}-${i}`"
                      class="num tw-real"
                    >
                      {{ val }}
                    </td>
                    <td
                      v-for="(val, i) in rowCapaianPctCells(row)"
                      :key="`pct-${row.id}-${i}`"
                      class="num tw-pct"
                    >
                      {{ val }}
                    </td>
                    <td>{{ row.pengampu }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </template>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type {
  CascadingCapaianDetailRow,
  CascadingDetailContext,
  CascadingIndikatorLine,
  CascadingRaTableRow,
} from '@/utils/cascadingInteractiveScope'

const props = defineProps<{
  open: boolean
  year: string
  context: CascadingDetailContext | null
  loading?: boolean
  indikatorLines: CascadingIndikatorLine[]
  raRows: CascadingRaTableRow[]
  capaianRows: CascadingCapaianDetailRow[]
}>()

const emit = defineEmits<{ close: [] }>()

const kindLabel = computed(() => {
  const k = props.context?.kind
  if (k === 'ra') return 'Rencana aksi'
  if (k === 'capaian') return 'Capaian kinerja'
  return 'Indikator kinerja'
})

const twLabels = ['TW I', 'TW II', 'TW III', 'TW IV']

function rowRealisasiCells(row: CascadingCapaianDetailRow) {
  return [row.realisasiTw1, row.realisasiTw2, row.realisasiTw3, row.realisasiTw4]
}

function rowCapaianPctCells(row: CascadingCapaianDetailRow) {
  return [row.capaianPctTw1, row.capaianPctTw2, row.capaianPctTw3, row.capaianPctTw4]
}
</script>

<style scoped>
.cascade-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 80;
  background: rgba(15, 23, 42, 0.55);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.cascade-modal {
  width: min(1100px, 100%);
  max-height: min(88vh, 900px);
  background: #fff;
  border-radius: 1rem;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.cascade-modal__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #f8fafc, #fff);
}

.cascade-modal__kicker {
  font-size: 0.65rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #2563eb;
  margin: 0;
}

.cascade-modal__title {
  font-size: 1.05rem;
  font-weight: 900;
  color: #0f172a;
  margin: 0.2rem 0 0;
}

.cascade-modal__sub {
  font-size: 0.75rem;
  color: #64748b;
  margin: 0.25rem 0 0;
}

.cascade-modal__close {
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  font-size: 1.35rem;
  line-height: 1;
  color: #64748b;
  cursor: pointer;
}

.cascade-modal__close:hover {
  background: #f1f5f9;
  color: #0f172a;
}

.cascade-modal__body {
  padding: 1rem 1.25rem 1.25rem;
  overflow: auto;
  flex: 1;
}

.cascade-modal__state {
  text-align: center;
  padding: 2.5rem 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #94a3b8;
}

.cascade-modal__ind-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}

.cascade-modal__ind-list li {
  padding: 0.75rem 1rem;
  border-radius: 0.65rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
}

.cascade-modal__kode {
  display: inline-block;
  margin-right: 0.35rem;
  font-size: 0.65rem;
  font-weight: 900;
  padding: 0.1rem 0.35rem;
  border-radius: 0.25rem;
  background: #dbeafe;
  color: #1d4ed8;
}

.cascade-modal__satuan {
  margin-left: 0.35rem;
  color: #64748b;
  font-weight: 500;
}

.cascade-modal__table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 0.65rem;
}

.cascade-modal__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.72rem;
}

.cascade-modal__table th {
  background: #1e40af;
  color: #fff;
  text-align: left;
  padding: 0.55rem 0.5rem;
  font-weight: 800;
  white-space: nowrap;
}

.cascade-modal__thead-group th {
  text-align: center;
  vertical-align: middle;
}

.cascade-modal__thead-tw th {
  text-align: center;
  font-size: 0.65rem;
  background: #1e3a8a;
}

.cascade-modal__table--ra tbody td {
  background: #fffbeb;
}

.cascade-modal__table--capaian tbody td {
  background: #fff7ed;
}

.cascade-modal__table--ra tbody td.tw-target {
  background: #fef9c3;
}

.cascade-modal__table--ra tbody td.tw-real {
  max-width: 5.5rem;
  font-size: 0.62rem;
  line-height: 1.25;
  text-align: left;
  white-space: normal;
  word-break: break-word;
}

.cascade-modal__table--ra tbody td.tw-real.num {
  background: #fff7ed;
}

.cascade-modal__table--capaian tbody td.tw-pct {
  background: #ffedd5;
  font-weight: 700;
  color: #9a3412;
}

.cell-unit {
  font-size: 0.65rem;
  color: #64748b;
  font-weight: 600;
}

.cascade-modal__ind-link {
  color: #1d4ed8;
  font-weight: 700;
  display: block;
  line-height: 1.35;
}

.cascade-modal__ra-hint {
  font-size: 0.7rem;
  color: #64748b;
  font-weight: 600;
  margin: 0 0 0.65rem;
  line-height: 1.45;
}

.cascade-modal__table--ra tr.ra-ind-group-start td {
  border-top: 3px solid #1e40af;
}

.cascade-modal__table--ra tbody tr:first-child td {
  border-top: none;
}

.cascade-modal__table--ra tr.ra-ind-group-cont .ind-cell {
  border-left: 3px solid #cbd5e1;
  color: #64748b;
}

.cascade-modal__table--ra tr.ra-ind-group-start .ind-cell {
  background: linear-gradient(90deg, #eff6ff 0%, #fffbeb 40%);
  border-left: 3px solid #1d4ed8;
}

.ind-group-tag {
  display: inline-block;
  font-size: 0.55rem;
  font-weight: 900;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #1e40af;
  margin-bottom: 0.2rem;
}

.sasaran-cell {
  max-width: 11rem;
  font-size: 0.68rem;
  line-height: 1.35;
  vertical-align: top;
}

.aktivitas-cell {
  font-weight: 600;
  max-width: 12rem;
  vertical-align: top;
}

.aktivitas-cell--sub {
  display: block;
  font-size: 0.68rem;
  font-weight: 600;
  color: #475569;
  padding-left: 0.15rem;
}

.ind-cell {
  max-width: 11rem;
  vertical-align: top;
}

.cascade-modal__table--ra tbody td {
  border-bottom: 1px solid #e2e8f0;
}

.cascade-modal__table td {
  padding: 0.5rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: top;
  color: #334155;
}

.cascade-modal__table td.num {
  text-align: center;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.cascade-modal__table tbody tr:hover {
  background: #f8fafc;
}
</style>