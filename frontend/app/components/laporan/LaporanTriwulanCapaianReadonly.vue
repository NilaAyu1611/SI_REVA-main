<template>
  <div :class="rootClass">
    <p v-if="hint && presentation !== 'dokumen'" class="text-xs text-slate-500 font-medium">{{ hint }}</p>

    <article
      v-for="(item, index) in rows"
      :key="item.id || index"
      :class="articleClass"
    >
      <header :class="presentation === 'dokumen' ? 'cap-dok-header' : ''">
        <p v-if="presentation === 'dokumen'" class="cap-dok-sasaran">{{ item.sasaranKinerja }}</p>
        <p v-else class="text-[10px] font-black uppercase tracking-widest text-slate-400">{{ item.sasaranKinerja }}</p>

        <h4 :class="presentation === 'dokumen' ? 'cap-dok-judul' : 'font-bold text-slate-800 mt-1'">
          {{ presentation === 'dokumen' ? `${index + 1}. ${item.indikatorName}` : item.indikatorName }}
        </h4>

        <p v-if="presentation === 'dokumen'" class="cap-dok-ringkasan">
          <template v-if="isTw4 && item.targetRenstra && item.targetRenstra !== '—'">
            Target Renstra {{ item.targetRenstra }} · Target PK {{ item.target }} · Realisasi
            {{ item.realisasi }} · Capaian th. PK {{ item.capaianPct }} · Capaian th. Renstra
            {{ item.capaianPctRenstra }}
          </template>
          <template v-else>
            Target PK {{ item.target }} · Realisasi {{ item.realisasi }} · Capaian {{ item.capaianPct }}
          </template>
        </p>
        <div v-else class="flex flex-wrap gap-4 text-sm font-medium text-slate-500 mt-2">
          <span v-if="isTw4 && item.targetRenstra && item.targetRenstra !== '—'">
            Target Renstra:
            <span class="text-slate-800 tabular-nums">{{ item.targetRenstra }}</span>
          </span>
          <span>Target PK: <span class="text-slate-800 tabular-nums">{{ item.target }}</span></span>
          <span>Realisasi: <span class="text-slate-800 tabular-nums">{{ item.realisasi }}</span></span>
          <span>
            Capaian th. PK:
            <span class="text-[#1e4f83] tabular-nums font-bold">{{ item.capaianPct }}</span>
          </span>
          <span v-if="isTw4 && item.capaianPctRenstra && item.capaianPctRenstra !== '—'">
            Capaian th. Renstra:
            <span class="text-[#1e4f83] tabular-nums font-bold">{{ item.capaianPctRenstra }}</span>
          </span>
        </div>
      </header>

      <div
        v-if="item.linkReferensi && item.linkReferensi !== '—'"
        :class="presentation === 'dokumen' ? 'cap-dok-bukti' : 'text-xs'"
      >
        <span :class="presentation === 'dokumen' ? 'cap-dok-label' : 'font-black uppercase tracking-widest text-slate-400'">
          Bukti dukung:
        </span>
        <a
          v-if="isUrl(item.linkReferensi)"
          :href="item.linkReferensi"
          target="_blank"
          rel="noopener"
          :class="presentation === 'dokumen' ? 'cap-dok-link' : 'text-[#2663A3] font-semibold break-all hover:underline'"
        >{{ item.linkReferensi }}</a>
        <span v-else :class="presentation === 'dokumen' ? 'cap-dok-text' : 'text-slate-700'">{{ item.linkReferensi }}</span>
      </div>

      <template v-if="!isTw4">
        <div v-for="block in triwulanNarrativeBlocks(item)" :key="block.label" class="space-y-1">
          <p class="text-[10px] font-black uppercase tracking-widest text-slate-400">{{ block.label }}</p>
          <p class="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{{ block.value }}</p>
        </div>
      </template>

      <p v-if="item.capaianAksi.length && presentation !== 'dokumen'" class="cap-panel-scroll-hint">
        Geser tabel ke samping untuk melihat seluruh keterangan.
      </p>
      <div
        v-if="item.capaianAksi.length"
        :class="presentation === 'dokumen' ? 'cap-dok-table-wrap' : 'cap-panel-table-wrap'"
        :tabindex="presentation === 'dokumen' ? undefined : 0"
        :role="presentation === 'dokumen' ? undefined : 'region'"
        :aria-label="presentation === 'dokumen' ? undefined : `Aktivitas rencana aksi untuk ${item.indikatorName}`"
      >
        <table :class="presentation === 'dokumen' ? 'cap-dok-table' : 'cap-panel-table'">
          <thead>
            <tr>
              <th scope="col" class="w-no">No</th>
              <th scope="col">Aktivitas rencana aksi</th>
              <th scope="col">Keterangan pelaksanaan</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(line, idx) in item.capaianAksi" :key="idx">
              <td class="text-center">{{ idx + 1 }}</td>
              <td>{{ line.uraian || '—' }}</td>
              <td class="whitespace-pre-wrap">{{ line.capaian || '—' }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="isTw4" :class="presentation === 'dokumen' ? 'cap-dok-analisis' : 'border-t border-slate-100 pt-4 space-y-4'">
        <p v-if="presentation !== 'dokumen'" class="text-xs font-black text-[#2663A3] uppercase tracking-widest">
          Analisis capaian kinerja (laporan tahunan)
        </p>
        <p v-else class="cap-dok-sub">Analisis capaian kinerja</p>

        <ol :class="presentation === 'dokumen' ? 'cap-dok-analisis-list' : 'space-y-4 list-none pl-0'">
          <li v-for="(label, idx) in analisisLabels" :key="idx" :class="presentation === 'dokumen' ? 'cap-dok-analisis-item' : 'flex gap-3'">
            <template v-if="presentation === 'dokumen'">
              <p class="cap-dok-analisis-label">{{ idx + 1 }}. {{ label }}</p>
              <p class="cap-dok-analisis-body">{{ item.analisisCapaianKinerja[idx]?.trim() || '—' }}</p>
            </template>
            <template v-else>
              <span class="flex-shrink-0 w-7 h-7 rounded-full bg-slate-100 text-slate-600 text-xs font-black flex items-center justify-center">{{ idx + 1 }}</span>
              <div class="flex-1 min-w-0">
                <p class="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">{{ label }}</p>
                <p class="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{{ item.analisisCapaianKinerja[idx]?.trim() || '—' }}</p>
              </div>
            </template>
          </li>
          <li :class="presentation === 'dokumen' ? 'cap-dok-analisis-item' : 'flex gap-3'">
            <template v-if="presentation === 'dokumen'">
              <p class="cap-dok-analisis-label">8. {{ usulanLabel }}</p>
              <p class="cap-dok-analisis-body">
                Usulan target tahun berikutnya: <span class="tabular-nums">{{ item.usulanTargetTahunDepan }}</span>.
              </p>
              <p class="cap-dok-analisis-body whitespace-pre-wrap">{{ item.usulanTargetAlasan || '—' }}</p>
            </template>
            <template v-else>
              <span class="flex-shrink-0 w-7 h-7 rounded-full bg-blue-50 text-[#2663A3] text-xs font-black flex items-center justify-center">8</span>
              <div class="flex-1 min-w-0">
                <p class="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-1">{{ usulanLabel }}</p>
                <p class="text-sm text-slate-700">
                  <span class="font-semibold">Usulan target: </span>
                  <span class="tabular-nums">{{ item.usulanTargetTahunDepan }}</span>
                </p>
                <p class="text-sm text-slate-600 whitespace-pre-wrap mt-2 leading-relaxed">{{ item.usulanTargetAlasan || '—' }}</p>
              </div>
            </template>
          </li>
        </ol>

        <div
          :class="
            presentation === 'dokumen'
              ? 'cap-dok-rtl'
              : 'border-t border-slate-100 pt-4 mt-4 space-y-2'
          "
        >
          <p v-if="presentation === 'dokumen'" class="cap-dok-sub">{{ rencanaLabel }}</p>
          <p v-else class="text-xs font-black text-[#2663A3] uppercase tracking-widest">{{ rencanaLabel }}</p>
          <p
            :class="
              presentation === 'dokumen'
                ? 'cap-dok-analisis-body whitespace-pre-wrap'
                : 'text-sm text-slate-700 whitespace-pre-wrap leading-relaxed'
            "
          >{{ item.rencanaTindakLanjut?.trim() || '—' }}</p>
        </div>
      </div>
    </article>

    <div
      v-if="!rows.length"
      :class="
        presentation === 'dokumen'
          ? 'cap-dok-empty'
          : 'py-12 text-center text-slate-400 italic font-medium border border-slate-200 rounded-2xl'
      "
    >
      Tidak ada capaian kinerja yang telah disetujui untuk triwulan ini.
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { LaporanTriwulanCapaianRow } from '@/utils/laporanTriwulanCompile'
import {
  PEMANTAUAN_ANALISIS_TW4_LABELS,
  PEMANTAUAN_RENCANA_TINDAK_LANJUT_LABEL,
  PEMANTAUAN_USULAN_TARGET_LABEL,
} from '@/utils/pemantauanAnalisisTw4'

const props = withDefaults(
  defineProps<{
    rows: LaporanTriwulanCapaianRow[]
    isTw4: boolean
    hint?: string
    presentation?: 'panel' | 'dokumen'
  }>(),
  { presentation: 'panel' },
)

const analisisLabels = PEMANTAUAN_ANALISIS_TW4_LABELS
const usulanLabel = PEMANTAUAN_USULAN_TARGET_LABEL
const rencanaLabel = PEMANTAUAN_RENCANA_TINDAK_LANJUT_LABEL

const rootClass = computed(() =>
  props.presentation === 'dokumen' ? 'cap-dok-root' : 'space-y-6',
)

const articleClass = computed(() =>
  props.presentation === 'dokumen'
    ? 'cap-dok-indikator doc-avoid-break'
    : 'border border-slate-200 rounded-2xl p-6 space-y-4 print:border-b print:rounded-none print:px-0',
)

function isUrl(v: string): boolean {
  return /^https?:\/\//i.test(v.trim())
}

function triwulanNarrativeBlocks(item: LaporanTriwulanCapaianRow) {
  return [
    { label: 'Analisa pencapaian', value: item.analisaPencapaian || '—' },
    { label: 'Analisa permasalahan', value: item.analisaPermasalahan || '—' },
    { label: 'Rencana tindak lanjut', value: item.rencanaTindakLanjut || '—' },
  ]
}
</script>

<style scoped>
.cap-panel-scroll-hint {
  display: none;
  margin: 0;
  color: #64748b;
  font-size: 12px;
}

.cap-panel-table-wrap {
  overflow-x: auto;
  border: 1px solid #dbe4ef;
  border-radius: 12px;
}

.cap-panel-table-wrap:focus-visible {
  outline: 3px solid #93c5fd;
  outline-offset: 2px;
}

.cap-panel-table {
  width: 100%;
  min-width: 620px;
  table-layout: fixed;
  border-collapse: collapse;
  color: #334155;
  font-size: 13px;
  line-height: 1.6;
  text-align: left;
}

.cap-panel-table th,
.cap-panel-table td {
  padding: 12px 16px;
  vertical-align: top;
  overflow-wrap: anywhere;
}

.cap-panel-table th {
  background: #f1f5f9;
  border-bottom: 1px solid #dbe4ef;
  color: #475569;
  font-size: 12px;
  font-weight: 700;
}

.cap-panel-table th:first-child,
.cap-panel-table td:first-child {
  width: 56px;
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.cap-panel-table th:nth-child(2) {
  width: 35%;
}

.cap-panel-table tbody tr + tr td {
  border-top: 1px solid #e2e8f0;
}

.cap-panel-table tbody tr:nth-child(even) {
  background: #f8fafc;
}

.cap-panel-table td:nth-child(2) {
  color: #1e293b;
  font-weight: 600;
  white-space: pre-wrap;
}

.cap-panel-table td:nth-child(3) {
  white-space: pre-wrap;
}

@media (max-width: 700px) {
  .cap-panel-scroll-hint {
    display: block;
  }
}

.cap-dok-root {
  margin-top: 1.25rem;
  font-family: 'Times New Roman', Times, Georgia, serif;
  font-size: 11pt;
  color: #0f172a;
}

.cap-dok-indikator {
  margin-bottom: 1.5rem;
  padding-bottom: 1.25rem;
  border-bottom: 1px solid #cbd5e1;
}

.cap-dok-indikator:last-child {
  border-bottom: none;
}

.cap-dok-sasaran {
  font-size: 9.5pt;
  color: #475569;
  margin: 0 0 0.25rem;
}

.cap-dok-judul {
  font-size: 11pt;
  font-weight: bold;
  margin: 0 0 0.35rem;
}

.cap-dok-ringkasan {
  font-size: 10.5pt;
  margin: 0 0 0.75rem;
  color: #334155;
}

.cap-dok-bukti {
  font-size: 10.5pt;
  margin-bottom: 0.75rem;
}

.cap-dok-label {
  font-weight: bold;
}

.cap-dok-link {
  color: #1e3a5f;
  word-break: break-all;
}

.cap-dok-text {
  color: #334155;
}

.cap-dok-sub {
  font-size: 11pt;
  font-weight: bold;
  margin: 1rem 0 0.5rem;
}

.cap-dok-table {
  width: 100%;
  table-layout: fixed;
  border-collapse: collapse;
  font-size: 9.5pt;
  margin: 0.5rem 0 1rem;
}

.cap-dok-table th,
.cap-dok-table td {
  border: 1px solid #1e293b;
  padding: 5px 7px;
  vertical-align: top;
  overflow-wrap: anywhere;
}

.cap-dok-table thead th {
  background: #f1f5f9;
  font-weight: bold;
  text-align: left;
}

.cap-dok-table .w-no {
  width: 2.5rem;
  text-align: center;
}

.cap-dok-table th:nth-child(2) {
  width: 35%;
}

.cap-dok-table td:nth-child(2),
.cap-dok-table td:nth-child(3) {
  white-space: pre-wrap;
}

.cap-dok-table thead {
  display: table-header-group;
}

.cap-dok-table tbody tr {
  break-inside: avoid;
  page-break-inside: avoid;
}

.cap-dok-analisis-list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.cap-dok-analisis-item {
  margin-bottom: 0.85rem;
}

.cap-dok-analisis-label {
  font-weight: bold;
  font-size: 10.5pt;
  margin: 0 0 0.25rem;
  text-align: justify;
}

.cap-dok-analisis-body {
  margin: 0;
  text-align: justify;
  white-space: pre-wrap;
  line-height: 1.5;
  font-size: 11pt;
}

.cap-dok-empty {
  font-style: italic;
  color: #64748b;
  text-align: center;
  padding: 2rem 0;
}
</style>