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
        <p class="doc-tahun doc-tahun-utama">TAHUN {{ tahun }}</p>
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
        <p class="doc-bab-name">PENDAHULUAN</p>
      </header>
      <h4 class="doc-sub">A. Latar Belakang</h4>
      <p class="doc-body doc-pre">{{ manual.latarBelakang }}</p>
      <h4 class="doc-sub">B. Tugas, Fungsi, dan Struktur Organisasi</h4>
      <p class="doc-body doc-pre">{{ manual.tugasFungsiStruktur }}</p>
    </section>

    <section class="doc-page doc-section doc-bab doc-new-page">
      <header class="doc-bab-heading">
        <h2 class="doc-bab-title">BAB II</h2>
        <p class="doc-bab-name">PERENCANAAN KINERJA</p>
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
            <td colspan="4" class="text-center doc-empty">Tidak ada data perencanaan kinerja untuk periode ini.</td>
          </tr>
        </tbody>
      </table>
    </section>

    <section class="doc-page doc-section doc-bab doc-new-page">
      <header class="doc-bab-heading">
        <h2 class="doc-bab-title">BAB III</h2>
        <p class="doc-bab-name">AKUNTABILITAS KINERJA</p>
      </header>
      <h4 class="doc-sub">A. Capaian kinerja tahun berjalan</h4>
      <h4 class="doc-sub">Rekapan capaian</h4>
      <table class="doc-table">
        <thead>
          <tr>
            <th class="w-no">No</th>
            <th>Sasaran Kinerja</th>
            <th>Indikator Kinerja</th>
            <th class="w-target">Target Renstra</th>
            <th class="w-target">Target PK</th>
            <th class="w-target">Realisasi</th>
            <th class="w-target">Capaian th. PK</th>
            <th class="w-target">Capaian th. Renstra</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, i) in capaianTw4Rows" :key="row.id">
            <td class="text-center">{{ i + 1 }}</td>
            <td>{{ row.sasaranKinerja }}</td>
            <td>{{ row.indikatorName }}</td>
            <td class="text-center tabular-nums">{{ row.targetRenstra }}</td>
            <td class="text-center tabular-nums">{{ row.target }}</td>
            <td class="text-center tabular-nums">{{ row.realisasi }}</td>
            <td class="text-center tabular-nums">{{ row.capaianPct }}</td>
            <td class="text-center tabular-nums">{{ row.capaianPctRenstra }}</td>
          </tr>
          <tr v-if="!capaianTw4Rows.length">
            <td colspan="8" class="text-center doc-empty">
              Tidak ada data capaian kinerja untuk periode ini.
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
      <header class="doc-bab-heading">
        <h2 class="doc-bab-title">BAB IV</h2>
        <p class="doc-bab-name">PENUTUP</p>
      </header>
      <h4 class="doc-sub">Kesimpulan</h4>
      <p class="doc-body doc-pre">{{ manual.kesimpulan }}</p>
    </section>

    <LaporanDocumentLampiranSection :lampiran="lampiran" variant="tahunan" />
  </div>
</template>

<script setup lang="ts">
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'
import type { LaporanTahunanManualFields } from '@/utils/laporanTahunanValidation'
import LaporanTriwulanCapaianReadonly from '@/components/laporan/LaporanTriwulanCapaianReadonly.vue'
import LaporanDocumentLampiranSection from '@/components/laporan/doc/LaporanDocumentLampiranSection.vue'
import type { LampiranFileRef } from '@/utils/laporanLampiran'

export type LampiranDoc = LampiranFileRef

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
</script>

<style scoped src="@/assets/css/laporan-document.css"></style>
<style scoped>
:global(#__nuxt #laporan-tahunan-document),
:global(#__nuxt #laporan-tahunan-document *) {
  font-family: 'Times New Roman', Times, Georgia, serif !important;
}
</style>