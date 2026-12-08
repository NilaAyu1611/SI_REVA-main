<template>
  <div
    id="laporan-tahunan-document"
    class="laporan-doc-root"
    :class="{ 'laporan-doc--draft': isDraft }"
  >
    <div v-if="isDraft" class="laporan-doc-watermark" aria-hidden="true">DRAF</div>

    <section class="doc-page doc-cover">
      <div class="doc-cover-inner">
        <img src="/logolanwhite.png" alt="Logo" class="doc-logo" />
        <p class="doc-instansi">{{ instansiNama }}</p>
        <h1 class="doc-judul">LAPORAN KINERJA TAHUNAN</h1>
        <p class="doc-tahun">TAHUN {{ tahun }}</p>
        <div class="doc-cover-meta">
          <p>{{ unitKerja }}</p>
        </div>
      </div>
    </section>

    <section class="doc-page doc-section doc-new-page">
      <h2 class="doc-h2">RINGKASAN EKSEKUTIF</h2>
      <p class="doc-body doc-pre">{{ manual.ringkasanEksekutif }}</p>
    </section>

    <section class="doc-page doc-section">
      <h2 class="doc-h2">KATA PENGANTAR</h2>
      <p class="doc-body doc-pre">{{ manual.kataPengantar }}</p>
    </section>

    <section class="doc-page doc-section doc-bab doc-new-page">
      <h2 class="doc-bab-title">BAB I</h2>
      <h3 class="doc-bab-name">PENDAHULUAN</h3>
      <h4 class="doc-sub">A. Latar Belakang</h4>
      <p class="doc-body doc-pre">{{ manual.latarBelakang }}</p>
      <h4 class="doc-sub">B. Tugas, Fungsi, dan Struktur Organisasi</h4>
      <p class="doc-body doc-pre">{{ manual.tugasFungsiStruktur }}</p>
    </section>

    <section class="doc-page doc-section doc-bab doc-new-page">
      <h2 class="doc-bab-title">BAB II</h2>
      <h3 class="doc-bab-name">PERENCANAAN KINERJA</h3>
      <p class="doc-caption">
        Data diambil otomatis dari Perjanjian Kinerja (PK) yang telah disetujui di SIREVA.
      </p>
      <table class="doc-table">
        <thead>
          <tr>
            <th class="w-no">No</th>
            <th>Sasaran Kinerja</th>
            <th>Indikator Kinerja</th>
            <th class="w-target">Target PK</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in pkRows" :key="row.id">
            <td class="text-center">{{ i + 1 }}</td>
            <td>{{ row.sasaranKinerja }}</td>
            <td>{{ row.indikatorName }}</td>
            <td class="text-center tabular-nums">{{ row.target }}</td>
          </tr>
          <tr v-if="!pkRows.length">
            <td colspan="4" class="text-center doc-empty">Belum ada data PK disetujui.</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="doc-page doc-section doc-bab doc-new-page">
      <h2 class="doc-bab-title">BAB III</h2>
      <h3 class="doc-bab-name">AKUNTABILITAS KINERJA</h3>
      <h4 class="doc-sub">A. Capaian Kinerja Tahun Berjalan</h4>
      <p class="doc-caption">
        Capaian kinerja tahunan memuat data pemantauan Triwulan IV yang telah diverifikasi.
      </p>

      <table class="doc-table">
        <thead>
          <tr>
            <th class="w-no">No</th>
            <th>Sasaran Kinerja</th>
            <th>Indikator Kinerja</th>
            <th class="w-target">Target PK</th>
            <th class="w-target">Realisasi</th>
            <th class="w-target">Capaian</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in capaianTw4Rows" :key="row.id">
            <td class="text-center">{{ i + 1 }}</td>
            <td>{{ row.sasaranKinerja }}</td>
            <td>{{ row.indikatorName }}</td>
            <td class="text-center tabular-nums">{{ row.target }}</td>
            <td class="text-center tabular-nums">{{ row.realisasi }}</td>
            <td class="text-center tabular-nums">{{ row.capaianPct }}</td>
          </tr>
          <tr v-if="!capaianTw4Rows.length">
            <td colspan="6" class="text-center doc-empty">
              Belum ada pemantauan TW IV disetujui untuk unit ini.
            </td>
          </tr>
        </tbody>
      </table>

      <LaporanTriwulanCapaianReadonly
        v-if="capaianTw4Rows.length"
        class="doc-capaian-detail doc-mt"
        :rows="capaianTw4Rows"
        :is-tw4="true"
        presentation="dokumen"
      />
    </section>

    <section class="doc-page doc-section doc-bab doc-new-page">
      <h2 class="doc-bab-title">BAB IV</h2>
      <h3 class="doc-bab-name">PENUTUP</h3>
      <h4 class="doc-sub">A. Kesimpulan</h4>
      <p class="doc-body doc-pre">{{ manual.kesimpulan }}</p>
      <h4 class="doc-sub">B. Langkah Strategis ke Depan</h4>
      <p class="doc-body doc-pre">{{ manual.langkahStrategis }}</p>
    </section>

    <section v-if="lampiran.length" class="doc-page doc-section doc-bab doc-lampiran doc-new-page">
      <h2 class="doc-bab-title">LAMPIRAN</h2>
      <div v-for="(file, i) in lampiran" :key="i" class="doc-lampiran-item doc-avoid-break">
        <p class="doc-lampiran-name">Lampiran {{ i + 1 }}: {{ file.name }}</p>
        <img
          v-if="isImage(file)"
          :src="file.url"
          :alt="file.name"
          class="doc-lampiran-img"
        />
        <p v-else class="doc-muted">Berkas non-gambar (PDF/dokumen lain): {{ file.name }}</p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'
import type { LaporanTahunanManualFields } from '@/utils/laporanTahunanValidation'
import LaporanTriwulanCapaianReadonly from '@/components/laporan/LaporanTriwulanCapaianReadonly.vue'

export type LampiranDoc = { name: string; url: string }

const props = withDefaults(
  defineProps<{
    tahun: number
    unitKerja: string
    manual: LaporanTahunanManualFields
    pkRows: LaporanTriwulanPkRow[]
    capaianTw4Rows: LaporanTriwulanCapaianRow[]
    lampiran?: LampiranDoc[]
    instansiNama?: string
    isDraft?: boolean
  }>(),
  {
    lampiran: () => [],
    instansiNama: 'Lembaga Administrasi Negara',
    isDraft: false,
  },
)

function isImage(file: LampiranDoc): boolean {
  const n = file.name.toLowerCase()
  return /\.(png|jpe?g|gif|webp)$/i.test(n) || file.url.startsWith('data:image/')
}
</script>

<style scoped>
.laporan-doc-root {
  position: relative;
  z-index: 0;
  max-width: 210mm;
  margin: 0 auto;
  background: #fff;
  color: #0f172a;
  font-family: 'Times New Roman', Times, Georgia, serif;
  font-size: 11pt;
  line-height: 1.55;
  overflow: hidden;
}

:global(#__nuxt #laporan-tahunan-document),
:global(#__nuxt #laporan-tahunan-document *) {
  font-family: 'Times New Roman', Times, Georgia, serif !important;
}

.laporan-doc--draft .doc-body,
.laporan-doc--draft .doc-pre {
  opacity: 0.98;
}

.laporan-doc-watermark {
  position: absolute;
  z-index: 1;
  top: 42%;
  left: 50%;
  transform: translate(-50%, -50%) rotate(-24deg);
  font-size: 4rem;
  font-weight: bold;
  color: rgba(148, 163, 184, 0.2);
  pointer-events: none;
  user-select: none;
}

.doc-page {
  padding: 1.2cm 1.5cm 1.4cm;
}

.doc-cover {
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
}

@media screen {
  .doc-cover {
    min-height: 297mm;
    border-bottom: 1px solid #e2e8f0;
  }
}

@media print {
  .laporan-doc-root {
    overflow: visible;
  }

  .doc-cover {
    min-height: auto;
  }
}

.doc-cover-inner {
  width: 100%;
}

.doc-logo {
  width: 88px;
  height: auto;
  margin: 0 auto 1.5rem;
  filter: brightness(0);
}

.doc-instansi {
  font-size: 13pt;
  font-weight: bold;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  margin-bottom: 2rem;
}

.doc-judul {
  font-size: 16pt;
  font-weight: bold;
  letter-spacing: 0.06em;
  margin: 0 0 0.75rem;
}

.doc-tahun {
  font-size: 14pt;
  font-weight: bold;
  margin-bottom: 3rem;
}

.doc-cover-meta {
  font-size: 12pt;
  font-weight: bold;
}

.doc-h2 {
  font-size: 12pt;
  font-weight: bold;
  text-align: center;
  text-transform: uppercase;
  margin-bottom: 1.25rem;
  letter-spacing: 0.05em;
}

.doc-bab-title {
  font-size: 12pt;
  font-weight: bold;
  margin: 0;
}

.doc-bab-name {
  font-size: 12pt;
  font-weight: bold;
  text-transform: uppercase;
  margin: 0.25rem 0 1rem;
}

.doc-sub {
  font-size: 11pt;
  font-weight: bold;
  margin: 1.25rem 0 0.5rem;
}

.doc-mt {
  margin-top: 1.75rem;
}

.doc-body,
.doc-pre {
  text-align: justify;
  margin: 0;
  white-space: pre-wrap;
}

.doc-caption {
  font-size: 10pt;
  font-style: italic;
  margin-bottom: 0.75rem;
  color: #334155;
}

.doc-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 9.5pt;
  margin: 0.5rem 0 1rem;
}

.doc-table th,
.doc-table td {
  border: 1px solid #1e293b;
  padding: 6px 8px;
  vertical-align: top;
}

.doc-table thead th {
  background: #f1f5f9;
  font-weight: bold;
  text-transform: uppercase;
  font-size: 8.5pt;
}

.w-no {
  width: 2.2rem;
}

.w-target {
  width: 4.2rem;
}

.w-tw {
  width: 3.2rem;
}

.doc-matrix-sasaran {
  font-size: 8.5pt;
  color: #475569;
}

.doc-matrix-pct {
  font-size: 8pt;
  color: #64748b;
}

.doc-empty,
.doc-empty-block,
.doc-muted-block {
  font-style: italic;
  color: #64748b;
}

.doc-indicator-block {
  margin-top: 1.5rem;
  padding-top: 1rem;
  border-top: 1px solid #cbd5e1;
}

.doc-indicator-title {
  font-size: 11pt;
  font-weight: bold;
  margin: 0 0 0.35rem;
}

.doc-indicator-meta {
  font-size: 10pt;
  margin: 0 0 0.75rem;
  color: #475569;
}

.doc-capaian-detail :deep(.border) {
  border-color: #cbd5e1 !important;
}

.doc-capaian-detail :deep(article) {
  border-radius: 0;
  padding: 0.75rem 0;
}

.doc-muted {
  color: #94a3b8;
}

.doc-lampiran-item {
  margin-bottom: 1.5rem;
}

.doc-lampiran-name {
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.doc-lampiran-img {
  max-width: 100%;
  height: auto;
  border: 1px solid #cbd5e1;
}

.doc-new-page {
  break-before: page;
  page-break-before: always;
}

.doc-table thead {
  display: table-header-group;
}

.doc-table tbody tr {
  break-inside: avoid;
  page-break-inside: avoid;
}

@media print {
  .laporan-doc-watermark {
    position: absolute;
  }

  .doc-cover {
    break-after: page;
    page-break-after: always;
    min-height: auto;
    padding-top: 35mm;
    padding-bottom: 20mm;
  }

  .doc-new-page {
    break-before: page;
    page-break-before: always;
  }

  .doc-bab-name,
  .doc-h2 {
    break-after: avoid;
    page-break-after: avoid;
  }

  .doc-sub {
    break-after: avoid;
    page-break-after: avoid;
  }

  .doc-avoid-break {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
</style>