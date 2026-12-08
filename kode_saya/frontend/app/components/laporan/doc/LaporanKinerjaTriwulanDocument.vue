<template>
  <div
    id="laporan-triwulan-document"
    class="laporan-doc-root"
    :class="{ 'laporan-doc--draft': isDraft }"
  >
    <div v-if="isDraft" class="laporan-doc-watermark" aria-hidden="true">DRAF</div>

    <section class="doc-page doc-cover">
      <div class="doc-cover-inner">
        <img src="/logolanwhite.png" alt="Logo" class="doc-logo" />
        <p class="doc-instansi">{{ instansiNama }}</p>
        <h1 class="doc-judul">LAPORAN KINERJA TRIWULANAN</h1>
        <p class="doc-tahun">{{ triwulanLabel }}</p>
        <p class="doc-tahun-sub">Tahun {{ tahun }}</p>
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
      <h3 class="doc-bab-name">PERENCANAAN KINERJA TAHUN BERJALAN</h3>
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
      <h2 class="doc-bab-title">BAB II</h2>
      <h3 class="doc-bab-name">CAPAIAN KINERJA DAN TINDAK LANJUT</h3>

      <table class="doc-table">
        <thead>
          <tr>
            <th class="w-no">No</th>
            <th>Sasaran Kinerja</th>
            <th>Indikator Kinerja</th>
            <th class="w-target">Target</th>
            <th class="w-target">Realisasi</th>
            <th class="w-target">Capaian</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in capaianRows" :key="row.id">
            <td class="text-center">{{ i + 1 }}</td>
            <td>{{ row.sasaranKinerja }}</td>
            <td>{{ row.indikatorName }}</td>
            <td class="text-center tabular-nums">{{ row.target }}</td>
            <td class="text-center tabular-nums">{{ row.realisasi }}</td>
            <td class="text-center tabular-nums">{{ row.capaianPct }}</td>
          </tr>
          <tr v-if="!capaianRows.length">
            <td colspan="6" class="text-center doc-empty">Belum ada capaian disetujui untuk triwulan ini.</td>
          </tr>
        </tbody>
      </table>

      <LaporanTriwulanCapaianReadonly
        v-if="capaianRows.length"
        class="doc-capaian-detail doc-mt"
        :rows="capaianRows"
        :is-tw4="isTw4"
        presentation="dokumen"
      />

      <h4 class="doc-sub doc-mt">Kesimpulan dan Rencana Tindak Lanjut</h4>
      <p class="doc-body doc-pre">{{ manual.rencanaTindakLanjut || '—' }}</p>

      <template v-if="manual.informasiTambahan?.trim()">
        <h4 class="doc-sub doc-mt">Informasi Tambahan</h4>
        <p class="doc-body doc-pre">{{ manual.informasiTambahan }}</p>
      </template>
    </section>

    <section v-if="lampiran.length" class="doc-page doc-section doc-bab doc-new-page doc-lampiran">
      <h2 class="doc-h2">LAMPIRAN</h2>
      <div v-for="(file, i) in lampiran" :key="i" class="doc-lampiran-item doc-avoid-break">
        <p class="doc-lampiran-name">Lampiran {{ i + 1 }}: {{ file.name }}</p>
        <img
          v-if="isImage(file)"
          :src="file.url"
          :alt="file.name"
          class="doc-lampiran-img"
        />
        <p v-else class="doc-muted">Berkas: {{ file.name }}</p>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'
import LaporanTriwulanCapaianReadonly from '@/components/laporan/LaporanTriwulanCapaianReadonly.vue'

export type LaporanTriwulanManualFields = {
  ringkasanEksekutif: string
  kataPengantar: string
  rencanaTindakLanjut: string
  informasiTambahan?: string
}

export type LampiranDoc = { name: string; url: string }

withDefaults(
  defineProps<{
    tahun: number
    triwulanLabel: string
    unitKerja: string
    manual: LaporanTriwulanManualFields
    pkRows: LaporanTriwulanPkRow[]
    capaianRows: LaporanTriwulanCapaianRow[]
    lampiran?: LampiranDoc[]
    isTw4?: boolean
    instansiNama?: string
    isDraft?: boolean
  }>(),
  {
    lampiran: () => [],
    isTw4: false,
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

:global(#__nuxt #laporan-triwulan-document),
:global(#__nuxt #laporan-triwulan-document *) {
  font-family: 'Times New Roman', Times, Georgia, serif !important;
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
  margin: 0 0 0.5rem;
}

.doc-tahun {
  font-size: 14pt;
  font-weight: bold;
  margin: 0 0 0.25rem;
}

.doc-tahun-sub {
  font-size: 12pt;
  font-weight: bold;
  margin-bottom: 2.5rem;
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

.doc-empty {
  font-style: italic;
  color: #64748b;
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
  .laporan-doc-root {
    overflow: visible;
  }

  .doc-cover {
    break-after: page;
    page-break-after: always;
    padding-top: 35mm;
    padding-bottom: 20mm;
  }

  .doc-new-page {
    break-before: page;
    page-break-before: always;
  }

  .doc-avoid-break {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
</style>