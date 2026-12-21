<template>
  <div class="laporan-tahunan-preview min-h-screen pb-16">
    <header class="shrink-0 bg-white border-b border-slate-200 print:hidden">
      <div class="max-w-[210mm] mx-auto px-4 py-3 flex items-center justify-between gap-6">
        <NuxtLink
          :to="`/${route.params.slug}/laporan/kinerja-tahunan`"
          class="text-sm font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap shrink-0"
        >
          ← Daftar laporan
        </NuxtLink>
        <div class="flex gap-2 shrink-0">
          <button
            v-if="canApprove"
            type="button"
            class="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
            @click="approveLaporan"
          >
            Setujui
          </button>
          <button type="button" class="px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold" @click="printDoc">
            Cetak
          </button>
          <button
            type="button"
            class="px-3 py-2 rounded-lg bg-slate-800 text-white text-xs font-semibold disabled:opacity-50"
            :disabled="pdfBusy"
            @click="unduhPdf"
          >
            PDF
          </button>
        </div>
      </div>
    </header>

    <div v-if="loading" class="py-24 text-center text-slate-400 text-sm">Memuat dokumen…</div>
    <div v-else-if="!report" class="py-24 text-center text-slate-500">Laporan tidak ditemukan.</div>

    <div
      v-else
      class="laporan-tahunan-print-mount max-w-[210mm] mx-auto mt-8 mb-12 bg-white shadow-md ring-1 ring-slate-200/60"
    >
      <LaporanKinerjaTahunanDocument
        :tahun="report.tahun"
        :unit-kerja="report.unitKerja"
        :manual="manual"
        :pk-rows="pkRows"
        :capaian-tw4-rows="capaianTw4Rows"
        :lampiran="lampiran"
        :is-draft="false"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'laporan-dokumen' })

import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { useAuthUser } from '~/composables/useAuthUser'
import { isOrgWideKinerjaRole } from '@/utils/kinerjaOrgAudience'
import { compileLaporanTahunanData } from '@/utils/laporanTahunanCompile'
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'
import {
  laporanTahunanUsesFrozenSnapshot,
  parseLaporanTahunanSnapshot,
} from '@/utils/laporanTahunanSnapshot'
import type { LaporanTahunanManualFields } from '@/utils/laporanTahunanValidation'
import LaporanKinerjaTahunanDocument from '@/components/laporan/doc/LaporanKinerjaTahunanDocument.vue'
import {
  downloadLaporanTahunanPdf,
  printLaporanTahunanDocument,
} from '@/utils/laporanTahunanDownloadPdf'
import {
  preferSavedCapaianSnapshotTahunan,
  resolveUnitKerjaIdForLaporanPreview,
} from '@/utils/laporanPreviewUnit'
import { normalizeUnitList } from '@/utils/sasaranUnitFilter'

type Report = {
  id: number
  tahun: number
  unitKerja: string
  ringkasanEksekutif: string
  kataPengantar: string
  latarBelakang: string
  tugasFungsiStruktur: string
  kesimpulan: string
  langkahStrategis: string
  lampiranUrl?: string
  snapshotCapaian?: string
  status?: string
}

const route = useRoute()
const { role, authUser } = useAuthUser()
const id = route.query.id as string
const { data: unitListRaw } = useFetch('/api/unit-kerja', { lazy: true, default: () => [] })
const unitList = computed(() => normalizeUnitList(unitListRaw.value))

const loading = ref(true)
const pdfBusy = ref(false)
const report = ref<Report | null>(null)
const pkRows = ref<LaporanTriwulanPkRow[]>([])
const capaianTw4Rows = ref<LaporanTriwulanCapaianRow[]>([])

const manual = computed<LaporanTahunanManualFields>(() => ({
  ringkasanEksekutif: report.value?.ringkasanEksekutif ?? '',
  kataPengantar: report.value?.kataPengantar ?? '',
  latarBelakang: report.value?.latarBelakang ?? '',
  tugasFungsiStruktur: report.value?.tugasFungsiStruktur ?? '',
  kesimpulan: report.value?.kesimpulan ?? '',
  langkahStrategis: report.value?.langkahStrategis ?? '',
}))

const lampiran = computed(() => {
  try {
    return JSON.parse(report.value?.lampiranUrl || '[]') as { name: string; url: string }[]
  } catch {
    return []
  }
})

const canApprove = computed(() => {
  if (!isOrgWideKinerjaRole(role.value) || !report.value) return false
  return String(report.value.status ?? '').toLowerCase() === 'submitted'
})

async function loadCapaian() {
  if (!report.value) return
  const snap = parseLaporanTahunanSnapshot(report.value.snapshotCapaian)
  if (
    preferSavedCapaianSnapshotTahunan(
      report.value.status,
      snap,
      laporanTahunanUsesFrozenSnapshot,
    )
  ) {
    pkRows.value = snap!.pkRows
    capaianTw4Rows.value = snap!.capaianTw4Rows
    return
  }
  const unitKerjaId = resolveUnitKerjaIdForLaporanPreview({
    unitKerja: report.value.unitKerja,
    report: report.value as unknown as Record<string, unknown>,
    authUser: authUser.value,
    units: unitList.value,
  })
  const compiled = await compileLaporanTahunanData({
    tahun: report.value.tahun,
    unitKerja: report.value.unitKerja,
    unitKerjaId,
  })
  pkRows.value = compiled.pkRows
  capaianTw4Rows.value = compiled.capaianTw4Rows
}

async function fetchReport() {
  loading.value = true
  try {
    const raw = await $fetch<Report | Report[]>(`/api/laporan-kinerja-tahunan?id=${id}`)
    report.value = Array.isArray(raw) ? raw[0] ?? null : raw
    await loadCapaian()
  } finally {
    loading.value = false
  }
}

function printDoc() {
  try {
    printLaporanTahunanDocument()
  } catch {
    alert('Dokumen belum siap.')
  }
}

async function unduhPdf() {
  const root = document.getElementById('laporan-tahunan-document')
  if (!root || !report.value) return
  pdfBusy.value = true
  try {
    await downloadLaporanTahunanPdf(
      root,
      `Laporan_Kinerja_Tahunan_${report.value.tahun}_${report.value.unitKerja.slice(0, 30)}.pdf`,
      { showHint: false },
    )
  } catch {
    alert('Gunakan tombol Cetak, lalu pilih Simpan sebagai PDF.')
  } finally {
    pdfBusy.value = false
  }
}

async function approveLaporan() {
  if (!id || !confirm('Setujui laporan kinerja tahunan ini?')) return
  await $fetch(`/api/laporan-kinerja-tahunan/${id}/approve`, { method: 'POST' })
  await fetchReport()
}

onMounted(fetchReport)
</script>

<style scoped>
@media print {
  .laporan-tahunan-preview {
    background: #fff !important;
  }
  .laporan-tahunan-print-mount {
    box-shadow: none !important;
    margin: 0 !important;
    max-width: none !important;
  }
}
</style>