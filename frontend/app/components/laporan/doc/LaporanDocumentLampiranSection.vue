<template>
  <section v-if="lampiran.length" class="doc-page doc-section doc-bab doc-lampiran doc-new-page">
    <header class="doc-bab-heading">
      <h2 class="doc-h2 doc-bab-name--solo">LAMPIRAN</h2>
    </header>

    <table class="doc-lampiran-daftar lampiran-print-table">
      <thead>
        <tr>
          <th class="w-no">No</th>
          <th>Judul lampiran</th>
          <th class="w-jenis">Jenis</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="(file, i) in lampiran" :key="'daftar-' + i">
          <td class="text-center">{{ i + 1 }}</td>
          <td>{{ lampiranJudulFormal(file.name) }}</td>
          <td class="text-center">{{ lampiranJenisLabel(file) }}</td>
        </tr>
      </tbody>
    </table>
    <p class="doc-lampiran-cetak-note lampiran-print-block">
      Salinan lengkap berkas lampiran tersedia dalam arsip digital laporan instansi.
    </p>

    <div
      v-for="(file, i) in lampiran"
      :key="i"
      class="doc-lampiran-item doc-avoid-break"
      :class="{ 'lampiran-screen-detail': !isLampiranImage(file) }"
    >
      <p class="doc-lampiran-name lampiran-screen-detail">
        Lampiran {{ i + 1 }}: {{ lampiranJudulFormal(file.name) }}
      </p>

      <img
        v-if="isLampiranImage(file)"
        :src="resolveLampiranUrl(file.url)"
        :alt="file.name"
        class="doc-lampiran-img"
      />

      <template v-else-if="isLampiranPdf(file)">
        <p class="doc-lampiran-file-meta lampiran-screen-detail">
          <a
            :href="resolveLampiranUrl(file.url)"
            :download="file.name"
            class="doc-lampiran-link"
            target="_blank"
            rel="noopener noreferrer"
          >
            Unduh
          </a>
        </p>
        <iframe
          :src="pdfEmbedSrc(resolveLampiranUrl(file.url))"
          class="doc-lampiran-pdf lampiran-screen-detail"
          :title="lampiranJudulFormal(file.name)"
        />
      </template>

      <p v-else class="doc-lampiran-file-meta lampiran-screen-detail">
        Berkas terlampir: <span class="doc-lampiran-filename">{{ file.name }}</span>
      </p>
    </div>
  </section>
</template>

<script setup lang="ts">
import {
  isLampiranImage,
  isLampiranPdf,
  lampiranJudulFormal,
  type LampiranFileRef,
} from '@/utils/laporanLampiran'

withDefaults(
  defineProps<{
    lampiran: LampiranFileRef[]
    variant?: 'tahunan' | 'triwulan'
  }>(),
  { variant: 'tahunan' },
)

function resolveLampiranUrl(url: string): string {
  const u = url.trim()
  if (!u || u.startsWith('data:') || u.startsWith('http://') || u.startsWith('https://')) {
    return u
  }
  if (u.startsWith('/')) return u
  return `/${u}`
}

function lampiranJenisLabel(file: LampiranFileRef): string {
  if (isLampiranImage(file)) return 'Gambar'
  if (isLampiranPdf(file)) return 'PDF'
  return 'Dokumen'
}

function pdfEmbedSrc(url: string): string {
  const u = url.trim()
  if (!u) return u
  if (u.includes('#')) return u
  return `${u}#toolbar=0&navpanes=0`
}
</script>

<style scoped>
.lampiran-print-table,
.lampiran-print-block {
  display: none;
}

.doc-lampiran-item {
  margin-bottom: 1.5rem;
}

.doc-lampiran-name {
  font-weight: bold;
  margin-bottom: 0.5rem;
}

.doc-lampiran-daftar {
  width: 100%;
  border-collapse: collapse;
  font-size: 10pt;
  margin: 0.75rem 0 1rem;
}

.doc-lampiran-daftar th,
.doc-lampiran-daftar td {
  border: 1px solid #1e293b;
  padding: 6px 8px;
  vertical-align: top;
}

.doc-lampiran-daftar thead th {
  background: #f1f5f9;
  font-weight: bold;
  text-transform: uppercase;
  font-size: 9pt;
}

.w-no {
  width: 2.2rem;
}

.w-jenis {
  width: 4.5rem;
}

.doc-lampiran-cetak-note {
  font-size: 10pt;
  font-style: italic;
  color: #475569;
  margin: 0 0 1rem;
  text-align: justify;
}

.doc-lampiran-img {
  max-width: 100%;
  height: auto;
  border: 1px solid #cbd5e1;
}

.doc-lampiran-pdf {
  display: block;
  width: 100%;
  min-height: 65vh;
  border: 1px solid #cbd5e1;
  background: #f8fafc;
}

.doc-lampiran-file-meta {
  font-size: 10pt;
  color: #475569;
  margin: 0.35rem 0 0.5rem;
}

.doc-lampiran-link {
  color: #1e40af;
  font-weight: 600;
  text-decoration: underline;
}

.doc-lampiran-filename {
  font-weight: 600;
  color: #0f172a;
}

@media print {
  .lampiran-print-table {
    display: table !important;
  }

  .lampiran-print-block {
    display: block !important;
  }

  .lampiran-screen-detail {
    display: none !important;
  }

  .doc-lampiran-pdf {
    display: none !important;
  }

  .doc-lampiran-item:has(.doc-lampiran-img) {
    break-inside: avoid;
    page-break-inside: avoid;
  }
}
</style>