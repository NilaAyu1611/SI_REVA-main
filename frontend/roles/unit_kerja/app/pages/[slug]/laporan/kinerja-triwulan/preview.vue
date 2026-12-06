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
            <h1>Pratinjau laporan</h1>
            <p>{{ triwulanLabel }} · {{ tahun }} <span v-if="isDraftPreview">· Draf</span></p>
          </div>
        </div>
        <div class="preview-actions">
          <button
            v-if="canApprove"
            type="button"
            class="preview-button preview-button-approve"
            @click="approveLaporan"
          >
            Setujui
          </button>
          <button
            type="button"
            class="preview-button preview-button-print"
            :disabled="loading || !!loadError"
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
      <div class="preview-info">
        <span>Pratinjau lebar A4</span>
        <span>Halaman diatur otomatis saat dicetak</span>
      </div>
      <p class="preview-scroll-hint">Geser ke samping untuk melihat seluruh dokumen.</p>
      <div class="preview-scroll">
        <div class="laporan-print-mount">
          <LaporanKinerjaTriwulanDocument
            :tahun="tahun"
            :triwulan-label="triwulanLabel"
            :unit-kerja="unitKerja"
            :manual="manual"
            :pk-rows="pkRows"
            :capaian-rows="capaianRows"
            :lampiran="lampiran"
            :is-tw4="isTw4"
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
import { useRoute, useRouter } from 'vue-router'
import { IconArrowLeft, IconPrinter } from '@tabler/icons-vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { isOrgWideKinerjaRole } from '@/utils/kinerjaOrgAudience'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import {
  compileLaporanTriwulanData,
  LaporanTargetPkConflictError,
  triwulanLabelToRoman,
  triwulanRomanToFormLabel,
  type LaporanTriwulan,
} from '@/utils/laporanTriwulanCompile'
import type { LaporanTriwulanCapaianRow, LaporanTriwulanPkRow } from '@/utils/laporanTriwulanCompile'
import {
  laporanUsesFrozenSnapshot,
  parseLaporanTriwulanSnapshotFromReport,
} from '@/utils/laporanTriwulanSnapshot'
import LaporanKinerjaTriwulanDocument, {
  type LaporanTriwulanManualFields,
} from '@/components/laporan/doc/LaporanKinerjaTriwulanDocument.vue'
import { printLaporanTriwulanDocument } from '@/utils/laporanTriwulanPrint'

const route = useRoute()
const router = useRouter()
const { authUser, role } = useAuthUser()

const reportId = computed(() => String(route.query.id ?? '').trim())
const isDraftPreview = computed(() => !reportId.value || route.query.mode === 'draft')

const loading = ref(true)
const loadError = ref('')
const tahun = ref(Number(getRenstraDefaultYear()))
const triwulanLabel = ref('Triwulan I')
const unitKerja = ref('')
const manual = ref<LaporanTriwulanManualFields>({
  ringkasanEksekutif: '',
  kataPengantar: '',
  rencanaTindakLanjut: '',
  informasiTambahan: '',
})
const pkRows = ref<LaporanTriwulanPkRow[]>([])
const capaianRows = ref<LaporanTriwulanCapaianRow[]>([])
const lampiran = ref<{ name: string; url: string }[]>([])
const reportStatus = ref('')

const isTw4 = computed(() => triwulanLabelToRoman(triwulanLabel.value) === 'IV')

const draftKey = computed(
  () => `draft_laporan_${unitKerja.value.trim()}_${triwulanLabel.value}`,
)

const backHref = computed(() =>
  isDraftPreview.value
    ? `/${route.params.slug}/laporan/kinerja-triwulan/add?tw=${triwulanLabelToRoman(triwulanLabel.value)}`
    : `/${route.params.slug}/laporan/kinerja-triwulan`,
)
const backLabel = computed(() => (isDraftPreview.value ? 'Kembali mengisi' : 'Daftar laporan'))

const canApprove = computed(() => {
  if (isDraftPreview.value || !isOrgWideKinerjaRole(role.value) || !reportId.value) return false
  const st = reportStatus.value.toLowerCase()
  return st === 'submitted' || st === 'menunggu persetujuan'
})

function resolveDraftTriwulan(): string {
  const q = String(route.query.periode ?? route.query.tw ?? '').trim()
  if (q) {
    if (/^triwulan/i.test(q)) return q
    const roman = q.toUpperCase() as LaporanTriwulan
    if (['I', 'II', 'III', 'IV'].includes(roman)) return triwulanRomanToFormLabel(roman)
  }
  return 'Triwulan I'
}

async function loadFromReport() {
  const raw = await $fetch<Record<string, unknown>>(
    `/api/laporan-kinerja-triwulan?id=${reportId.value}`,
  )
  const report = (raw as { data?: Record<string, unknown> })?.data ?? raw
  if (!report) throw new Error('not found')

  tahun.value = Number(report.tahun)
  triwulanLabel.value = String(report.triwulan ?? 'Triwulan I')
  unitKerja.value = String(report.unitKerja ?? '')
  reportStatus.value = String(report.status ?? '')

  manual.value = {
    ringkasanEksekutif: String(report.ringkasanEksekutif ?? ''),
    kataPengantar: String(report.kataPengantar ?? ''),
    rencanaTindakLanjut: String(report.rencanaTindakLanjut ?? ''),
    informasiTambahan: String(report.informasiTambahan ?? ''),
  }

  try {
    lampiran.value = JSON.parse(String(report.lampiranUrl || '[]')) as { name: string; url: string }[]
  } catch {
    lampiran.value = []
  }

  const snap = parseLaporanTriwulanSnapshotFromReport(report)
  if (laporanUsesFrozenSnapshot(reportStatus.value) && snap) {
    pkRows.value = snap.pkRows
    capaianRows.value = snap.capaianRows
    return
  }

  const authId = Number(authUser.value?.unit_kerja_id ?? 0)
  const compiled = await compileLaporanTriwulanData({
    tahun: tahun.value,
    triwulanFormLabel: triwulanLabel.value,
    unitKerja: unitKerja.value,
    unitKerjaId: Number.isFinite(authId) && authId > 0 ? authId : null,
  })
  pkRows.value = compiled.pkRows
  capaianRows.value = compiled.capaianRows
}

async function loadFromDraft() {
  unitKerja.value = (authUser.value?.unit_kerja || '').trim()
  triwulanLabel.value = resolveDraftTriwulan()

  try {
    const d = JSON.parse(localStorage.getItem(draftKey.value) || '{}') as Partial<
      LaporanTriwulanManualFields & { lampiranFiles?: { name: string; url: string }[] }
    >
    manual.value = {
      ringkasanEksekutif: String(d.ringkasanEksekutif ?? ''),
      kataPengantar: String(d.kataPengantar ?? ''),
      rencanaTindakLanjut: String(d.rencanaTindakLanjut ?? ''),
      informasiTambahan: String(d.informasiTambahan ?? ''),
    }
    lampiran.value = d.lampiranFiles ?? []
  } catch {
    /* kosong */
  }

  const compiled = await compileLaporanTriwulanData({
    tahun: tahun.value,
    triwulanFormLabel: triwulanLabel.value,
    unitKerja: unitKerja.value,
    unitKerjaId: Number(authUser.value?.unit_kerja_id) || null,
  })
  pkRows.value = compiled.pkRows
  capaianRows.value = compiled.capaianRows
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
    console.error('Gagal menyusun pratinjau laporan', error)
    loadError.value = error instanceof LaporanTargetPkConflictError
      ? error.message
      : 'Pratinjau belum dapat dimuat. Periksa koneksi lalu coba lagi.'
  } finally {
    loading.value = false
  }
}

function printDoc() {
  try {
    printLaporanTriwulanDocument()
  } catch {
    alert('Dokumen belum siap.')
  }
}

async function approveLaporan() {
  if (!reportId.value || !confirm('Setujui laporan kinerja triwulan ini?')) return
  await $fetch(`/api/laporan-kinerja-triwulan/${reportId.value}/approve`, { method: 'POST' })
  await router.replace({
    path: route.path,
    query: { id: reportId.value },
  })
  await bootstrap()
}

onMounted(bootstrap)
</script>

<style scoped src="../../../../../../../app/assets/css/laporan-preview.css"></style>