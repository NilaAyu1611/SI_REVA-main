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

    <section class="doc-page doc-section doc-new-page">
      <h2 class="doc-h2">KATA PENGANTAR</h2>
      <p class="doc-body doc-pre">{{ manual.kataPengantar }}</p>
    </section>

    <section class="doc-page doc-section doc-bab doc-new-page">
      <header class="doc-bab-heading">
        <h2 class="doc-bab-title">BAB I</h2>
        <p class="doc-bab-name">PERENCANAAN KINERJA TAHUN BERJALAN</p>
      </header>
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
      <header class="doc-bab-heading">
        <h2 class="doc-bab-title">BAB II</h2>
        <p class="doc-bab-name">AKUNTABILITAS KINERJA</p>
      </header>
      <h4 class="doc-sub">A. Capaian kinerja {{ triwulanLabel }}</h4>
      <h4 class="doc-sub">Rekapan capaian</h4>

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

    </section>

    <section class="doc-page doc-section doc-new-page">
      <h2 class="doc-h2">KESIMPULAN</h2>
      <p class="doc-body doc-pre">{{ manual.rencanaTindakLanjut || '—' }}</p>
    </section>

    <LaporanDocumentLampiranSection :lampiran="lampiran" variant="triwulan" />
  </div>
</template>

<script setup lang="ts">
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'
import LaporanTriwulanCapaianReadonly from '@/components/laporan/LaporanTriwulanCapaianReadonly.vue'
import LaporanDocumentLampiranSection from '@/components/laporan/doc/LaporanDocumentLampiranSection.vue'
import type { LampiranFileRef } from '@/utils/laporanLampiran'

export type LaporanTriwulanManualFields = {
  ringkasanEksekutif: string
  kataPengantar: string
  rencanaTindakLanjut: string
}

export type LampiranDoc = LampiranFileRef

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
</script>

<style scoped src="@/assets/css/laporan-document.css"></style>
<style scoped>
:global(#__nuxt #laporan-triwulan-document),
:global(#__nuxt #laporan-triwulan-document *) {
  font-family: 'Times New Roman', Times, Georgia, serif !important;
}

.doc-capaian-detail :deep(.border) {
  border-color: #cbd5e1 !important;
}

.doc-capaian-detail :deep(article) {
  border-radius: 0;
  padding: 0.75rem 0;
}
</style>