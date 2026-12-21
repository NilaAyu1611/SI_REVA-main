<template>
  <div class="laporan-preview">
    <header class="preview-toolbar">
      <div class="preview-toolbar-inner">
        <div class="preview-heading">
          <NuxtLink :to="backHref" class="preview-back">
            <IconArrowLeft :size="18" aria-hidden="true" />
            {{ backLabel }}
          </NuxtLink>
          <div class="preview-heading-text">
            <h1>Pratinjau laporan tahunan</h1>
            <p>Tahun {{ tahun }} <span v-if="isDraftPreview">· Draf</span></p>
          </div>
        </div>
        <div class="preview-actions">
          <button
            type="button"
            class="preview-button preview-button-print"
            :disabled="loading || !!loadError || printing"
            @click="printDoc"
          >
            <IconPrinter :size="18" aria-hidden="true" />
            Cetak / Simpan PDF
          </button>
        </div>
      </div>
    </header>

    <div v-if="loading" class="preview-loading">Menyusun dokumen…</div>
    <div v-else-if="loadError" class="preview-error" role="alert">
      <p>{{ loadError }}</p>
      <button type="button" class="preview-button" @click="bootstrap">Coba lagi</button>
    </div>
    <div v-else class="preview-content">
      <div v-if="issues.length && isDraftPreview" class="preview-issues">
        <p class="preview-issues-title">Kelengkapan dokumen</p>
        <p
          v-for="(iss, i) in issues"
          :key="i"
          class="preview-issue"
          :class="{ 'preview-issue--error': iss.severity === 'error' }"
        >
          {{ iss.message }}
        </p>
      </div>
      <div class="preview-info">
        <span>Pratinjau lebar A4</span>
        <span>Tata letak halaman disesuaikan saat pencetakan</span>
      </div>
      <p class="preview-scroll-hint">Geser ke samping untuk melihat seluruh dokumen.</p>
      <div class="preview-scroll">
        <div class="laporan-print-mount">
          <LaporanKinerjaTahunanDocument
            :tahun="tahun"
            :unit-kerja="unitKerja"
            :manual="manual"
            :pk-rows="pkRows"
            :capaian-tw4-rows="capaianTw4Rows"
            :lampiran="lampiran"
            :is-draft="isDraftPreview"
          />
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'laporan-dokumen' })

import { ref, computed, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import { IconArrowLeft, IconPrinter } from '@tabler/icons-vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { compileLaporanTahunanData } from '@/utils/laporanTahunanCompile'
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'
import {
  laporanTahunanUsesFrozenSnapshot,
  parseLaporanTahunanSnapshot,
} from '@/utils/laporanTahunanSnapshot'
import LaporanKinerjaTahunanDocument from '@/components/laporan/doc/LaporanKinerjaTahunanDocument.vue'
import {
  validateLaporanTahunanDocument,
  type LaporanTahunanManualFields,
} from '@/utils/laporanTahunanValidation'
import { printLaporanTahunanDocument } from '@/utils/laporanTahunanDownloadPdf'
import {
  preferSavedCapaianSnapshotTahunan,
  resolveUnitKerjaIdForLaporanPreview,
} from '@/utils/laporanPreviewUnit'
import { normalizeUnitList } from '@/utils/sasaranUnitFilter'

const route = useRoute()
const { authUser } = useAuthUser()
const { data: unitListRaw } = useFetch('/api/unit-kerja', { lazy: true, default: () => [] })
const unitList = computed(() => normalizeUnitList(unitListRaw.value))

const reportId = computed(() => String(route.query.id ?? '').trim())
const isDraftPreview = computed(() => !reportId.value || route.query.mode === 'draft')

const loading = ref(true)
const loadError = ref('')
const printing = ref(false)

const tahun = ref(Number(getRenstraDefaultYear()))
const unitKerja = ref('')
const manual = ref<LaporanTahunanManualFields>({
  ringkasanEksekutif: '',
  kataPengantar: '',
  latarBelakang: '',
  tugasFungsiStruktur: '',
  kesimpulan: '',
  langkahStrategis: '',
})
const pkRows = ref<LaporanTriwulanPkRow[]>([])
const capaianTw4Rows = ref<LaporanTriwulanCapaianRow[]>([])
const lampiran = ref<{ name: string; url: string }[]>([])

const draftKey = computed(
  () => `draft_laporan_tahunan_${(authUser.value?.unit_kerja || '').trim()}_${tahun.value}`,
)

const issues = computed(() =>
  validateLaporanTahunanDocument({
    manual: manual.value,
    pkRows: pkRows.value,
    capaianTw4Rows: capaianTw4Rows.value,
  }),
)

const backHref = computed(() =>
  isDraftPreview.value
    ? `/${route.params.slug}/laporan/kinerja-tahunan/add`
    : `/${route.params.slug}/laporan/kinerja-tahunan`,
)
const backLabel = computed(() => (isDraftPreview.value ? 'Kembali mengisi' : 'Daftar laporan'))

async function loadFromReport() {
  const raw = await $fetch<Record<string, unknown> | Record<string, unknown>[]>(
    `/api/laporan-kinerja-tahunan?id=${reportId.value}`,
  )
  const report = (Array.isArray(raw) ? raw[0] : raw) as Record<string, unknown> | undefined
  if (!report) throw new Error('not found')
  tahun.value = Number(report.tahun)
  unitKerja.value = String(report.unitKerja ?? '')
  manual.value = {
    ringkasanEksekutif: String(report.ringkasanEksekutif ?? ''),
    kataPengantar: String(report.kataPengantar ?? ''),
    latarBelakang: String(report.latarBelakang ?? ''),
    tugasFungsiStruktur: String(report.tugasFungsiStruktur ?? ''),
    kesimpulan: String(report.kesimpulan ?? ''),
    langkahStrategis: String(report.langkahStrategis ?? ''),
  }
  try {
    lampiran.value = JSON.parse(String(report.lampiranUrl || '[]')) as { name: string; url: string }[]
  } catch {
    lampiran.value = []
  }
  const snap = parseLaporanTahunanSnapshot(
    report.snapshotCapaian ?? report.snapshot_capaian,
  )
  if (
    preferSavedCapaianSnapshotTahunan(
      String(report.status ?? ''),
      snap,
      laporanTahunanUsesFrozenSnapshot,
    )
  ) {
    pkRows.value = snap!.pkRows
    capaianTw4Rows.value = snap!.capaianTw4Rows
    return
  }
  const unitKerjaId = resolveUnitKerjaIdForLaporanPreview({
    unitKerja: unitKerja.value,
    report,
    authUser: authUser.value,
    units: unitList.value,
  })
  const compiled = await compileLaporanTahunanData({
    tahun: tahun.value,
    unitKerja: unitKerja.value,
    unitKerjaId,
  })
  pkRows.value = compiled.pkRows
  capaianTw4Rows.value = compiled.capaianTw4Rows
}

async function loadFromDraft() {
  unitKerja.value = (authUser.value?.unit_kerja || '').trim()
  try {
    const d = JSON.parse(localStorage.getItem(draftKey.value) || '{}') as Partial<LaporanTahunanManualFields> & {
      lampiranFiles?: { name: string; url: string }[]
    }
    manual.value = {
      ringkasanEksekutif: String(d.ringkasanEksekutif ?? ''),
      kataPengantar: String(d.kataPengantar ?? ''),
      latarBelakang: String(d.latarBelakang ?? ''),
      tugasFungsiStruktur: String(d.tugasFungsiStruktur ?? ''),
      kesimpulan: String(d.kesimpulan ?? ''),
      langkahStrategis: String(d.langkahStrategis ?? ''),
    }
    lampiran.value = d.lampiranFiles ?? []
  } catch {
    /* kosong */
  }
  const compiled = await compileLaporanTahunanData({
    tahun: tahun.value,
    unitKerja: unitKerja.value,
    unitKerjaId: Number(authUser.value?.unit_kerja_id) || null,
  })
  pkRows.value = compiled.pkRows
  capaianTw4Rows.value = compiled.capaianTw4Rows
}

async function bootstrap() {
  loading.value = true
  loadError.value = ''
  try {
    if (reportId.value && route.query.mode !== 'draft') {
      await loadFromReport()
    } else {
      await loadFromDraft()
    }
  } catch (error) {
    console.error('Gagal menyusun pratinjau laporan tahunan', error)
    loadError.value = 'Pratinjau belum dapat dimuat. Periksa koneksi lalu coba lagi.'
  } finally {
    loading.value = false
  }
}

function printDoc() {
  printing.value = true
  try {
    printLaporanTahunanDocument()
  } catch {
    alert('Dokumen belum siap.')
  } finally {
    window.setTimeout(() => {
      printing.value = false
    }, 300)
  }
}

onMounted(bootstrap)
</script>

<style scoped src="../../../../../../../app/assets/css/laporan-preview.css"></style>