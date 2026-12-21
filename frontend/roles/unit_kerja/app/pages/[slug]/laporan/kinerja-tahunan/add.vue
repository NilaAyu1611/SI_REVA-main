<template>
  <div class="unit-laporan unit-laporan--form">
    <header class="unit-laporan-form-head">
      <div class="unit-laporan-form-head__main">
        <NuxtLink
          :to="`/${routeSlug}/laporan/kinerja-tahunan`"
          class="unit-laporan-back"
          title="Kembali"
        >
          <IconArrowLeft :size="20" />
        </NuxtLink>
        <div>
          <h1 class="unit-laporan-form-title">
            {{ isEditMode ? 'Edit' : 'Pengisian' }} laporan kinerja tahunan
          </h1>
          <p class="unit-laporan-form-sub">Triwulan IV · tahun {{ tahun }} · {{ authUnitKerja }}</p>
        </div>
      </div>
    </header>

    <LaporanFormStepNav :steps="formSteps" />

    <div class="unit-laporan-toolbar">
      <p class="unit-laporan-toolbar__text">
        Bab II (target) dan Bab III (capaian TW IV) mengikuti data terverifikasi. Unit mengisi ringkasan, pengantar,
        kesimpulan, dan lampiran.
      </p>
    </div>

    <LaporanTahunanKesiapanPanel
      :pk-disetujui="kesiapan.summary.pkDisetujui"
      :pemantauan-tw4-disetujui="kesiapan.summary.pemantauanTw4Disetujui"
      :can-submit-tahunan="kesiapan.canSubmitTahunan"
      :tahun="tahun"
      :loading="loadingKesiapan"
    />

    <form class="space-y-0" @submit.prevent="submitReport">
      <section id="tah-step-ringkasan" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">1</span>
          <div>
            <h2>Ringkasan eksekutif</h2>
            <p>Gambaran umum capaian tahun berjalan.</p>
          </div>
        </header>
        <div class="unit-laporan-section__body">
          <div class="unit-laporan-field">
            <label>Isi ringkasan eksekutif <span class="req">*</span></label>
            <textarea v-model="form.ringkasanEksekutif" rows="6" required class="min-h-[8rem]" />
          </div>
        </div>
      </section>

      <section id="tah-step-pengantar" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">2</span>
          <div>
            <h2>Kata pengantar</h2>
            <p>Tuliskan kata pengantar laporan.</p>
          </div>
        </header>
        <div class="unit-laporan-section__body">
          <div class="unit-laporan-field">
            <label>Isi kata pengantar <span class="req">*</span></label>
            <textarea v-model="form.kataPengantar" rows="6" required class="min-h-[8rem]" />
          </div>
        </div>
      </section>

      <section id="tah-step-bab1" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">3</span>
          <div>
            <h2>Bab I — Pendahuluan</h2>
            <p>Latar belakang dan profil organisasi unit.</p>
          </div>
        </header>
        <div class="unit-laporan-section__body space-y-4">
          <div class="unit-laporan-field">
            <label>A. Latar belakang <span class="req">*</span></label>
            <textarea v-model="form.latarBelakang" rows="4" required />
          </div>
          <div class="unit-laporan-field">
            <label>B. Tugas, fungsi, dan struktur organisasi <span class="req">*</span></label>
            <p class="text-xs text-slate-500 m-0 mb-2">
              Dapat diisi dari profil unit; silakan sesuaikan bila perlu.
            </p>
            <textarea v-model="form.tugasFungsiStruktur" rows="6" required />
          </div>
        </div>
      </section>

      <section id="tah-step-bab2" class="unit-laporan-section unit-laporan-section--auto">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">4</span>
          <div>
            <h2>Bab II — Perencanaan kinerja</h2>
            <p>Data perencanaan kinerja ditampilkan secara otomatis berdasarkan Perjanjian Kinerja (PK) yang telah ditetapkan.</p>
          </div>
          <span class="unit-laporan-tag ml-auto">Otomatis</span>
        </header>
        <div class="unit-laporan-section__body">
          <div v-if="loadingKesiapan" class="unit-laporan-loading py-6">
            <div class="unit-laporan-spinner" />
            <span>Memuat perencanaan…</span>
          </div>
          <LaporanRekapanCapaianSummaryTable
            v-else
            :rows="kesiapan.pkRows"
            layout="pk-only"
            section-prefix="2"
            title=""
            empty-label="Belum ada data perencanaan kinerja untuk tahun ini."
          />
        </div>
      </section>

      <section id="tah-step-bab3" class="unit-laporan-section unit-laporan-section--auto">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">5</span>
          <div>
            <h2>Bab III — Akuntabilitas kinerja</h2>
            <p>Rekapan capaian TW IV dan analisis per indikator (otomatis).</p>
          </div>
          <span class="unit-laporan-tag ml-auto">Otomatis</span>
        </header>
        <div class="unit-laporan-section__body">
          <div v-if="loadingKesiapan" class="unit-laporan-loading py-6">
            <div class="unit-laporan-spinner" />
            <span>Memuat capaian…</span>
          </div>
          <template v-else>
            <p class="unit-laporan-bab-label">A. Capaian kinerja tahun berjalan</p>
            <LaporanRekapanCapaianSummaryTable
              :rows="kesiapan.capaianTw4Rows"
              show-renstra-capaian
              section-prefix="3"
              title=""
            />
            <div class="unit-laporan-subsection">
              <h3 class="unit-laporan-subsection__title">Analisis dan tindak lanjut per indikator</h3>
              <LaporanTriwulanCapaianReadonly
                :rows="kesiapan.capaianTw4Rows"
                :is-tw4="true"
                :hint="`Capaian TW IV disetujui: ${kesiapan.capaianTw4Rows.length} indikator.`"
              />
            </div>
          </template>
        </div>
      </section>

      <section id="tah-step-bab4" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">6</span>
          <div>
            <h2>Bab IV — Penutup</h2>
            <p>Kesimpulan.</p>
          </div>
        </header>
        <div class="unit-laporan-section__body">
          <div class="unit-laporan-field">
            <label>Kesimpulan <span class="req">*</span></label>
            <textarea v-model="form.kesimpulan" rows="5" required />
          </div>
        </div>
      </section>

      <section id="tah-step-lampiran" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">7</span>
          <div>
            <h2>Lampiran</h2>
            <p>Unggah dokumen pendukung (opsional).</p>
          </div>
        </header>
        <div class="unit-laporan-section__body">
          <LaporanLampiranPanel v-model="form.lampiranFiles" />
        </div>
      </section>

      <LaporanFormActionsFooter
        :is-edit-mode="isEditMode"
        :submitting="submitting"
        :submit-disabled="loadingKesiapan"
        :hint="
          isEditMode
            ? 'Perubahan tersimpan setelah tombol Simpan laporan. Batal edit mengembalikan ke daftar tanpa menyimpan.'
            : 'Simpan draft = cadangan di perangkat ini. Simpan laporan = kirim ke sistem.'
        "
        @cancel="batalkanEdit"
        @preview="bukaPreview"
        @save-draft="saveDraftLocal"
      />
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '#imports'
import { IconArrowLeft } from '@tabler/icons-vue'
import { useAuthUser } from '~/composables/useAuthUser'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { compileLaporanTahunanData, type LaporanTahunanCompileResult } from '@/utils/laporanTahunanCompile'
import {
  buildLaporanTahunanSnapshot,
  serializeLaporanTahunanSnapshot,
} from '@/utils/laporanTahunanSnapshot'
import { buildTugasFungsiStrukturFromMaster } from '@/utils/laporanUnitOrganisasi'
import {
  validateLaporanTahunanDocument,
  documentCanSubmit,
} from '@/utils/laporanTahunanValidation'
import { resolveRoleSlug } from '@/utils/roles'
import LaporanLampiranPanel from '@/components/laporan/LaporanLampiranPanel.vue'
import LaporanRekapanCapaianSummaryTable from '@/components/laporan/LaporanRekapanCapaianSummaryTable.vue'
import LaporanTriwulanCapaianReadonly from '@/components/laporan/LaporanTriwulanCapaianReadonly.vue'
import LaporanFormActionsFooter from '@/components/laporan/LaporanFormActionsFooter.vue'
import LaporanFormStepNav from '@/components/laporan/LaporanFormStepNav.vue'
import LaporanTahunanKesiapanPanel from '@/components/laporan/LaporanTahunanKesiapanPanel.vue'

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { authUser, role } = useAuthUser()

const routeSlug = computed(() => {
  const fromRoute = String(route.params.slug ?? '').trim()
  if (fromRoute) return fromRoute
  return resolveRoleSlug({ role_kode: role.value })
})

const authUnitKerja = computed(() => (authUser.value?.unit_kerja || '').trim())
const authUnitKerjaId = computed(() => {
  const id = Number(authUser.value?.unit_kerja_id ?? 0)
  return Number.isFinite(id) && id > 0 ? id : null
})
const tahun = computed(() => Number(getRenstraDefaultYear()))

const form = ref({
  ringkasanEksekutif: '',
  kataPengantar: '',
  latarBelakang: '',
  tugasFungsiStruktur: '',
  kesimpulan: '',
  lampiranFiles: [] as { name: string; url: string }[],
})

const formSteps = [
  { id: 'tah-step-ringkasan', num: 1, label: 'Ringkasan' },
  { id: 'tah-step-pengantar', num: 2, label: 'Pengantar' },
  { id: 'tah-step-bab1', num: 3, label: 'Bab I' },
  { id: 'tah-step-bab2', num: 4, label: 'Bab II' },
  { id: 'tah-step-bab3', num: 5, label: 'Bab III' },
  { id: 'tah-step-bab4', num: 6, label: 'Penutup' },
  { id: 'tah-step-lampiran', num: 7, label: 'Lampiran' },
] as const

const draftKey = computed(() => `draft_laporan_tahunan_${authUnitKerja.value}_${tahun.value}`)
const editingReportId = ref<number | null>(null)
const formBaseline = ref('')
const isEditMode = computed(() => editingReportId.value != null)
const loadingKesiapan = ref(true)
const submitting = ref(false)

const kesiapan = ref<LaporanTahunanCompileResult>({
  pkRows: [],
  capaianTw4Rows: [],
  summary: { pkDisetujui: 0, pemantauanTw4Disetujui: 0 },
  dataSource: 'kosong',
  tw4LaporanId: null,
  tw4LaporanStatus: '',
  canSubmitTahunan: false,
  statusMessage: '',
})
let lastCompiled: LaporanTahunanCompileResult | null = null

async function refreshKesiapan() {
  if (!authUnitKerja.value) return
  loadingKesiapan.value = true
  try {
    lastCompiled = await compileLaporanTahunanData({
      tahun: tahun.value,
      unitKerja: authUnitKerja.value,
      unitKerjaId: authUnitKerjaId.value,
    })
    kesiapan.value = lastCompiled
  } finally {
    loadingKesiapan.value = false
  }
}

async function prefillOrganisasi() {
  if (form.value.tugasFungsiStruktur.trim().length >= 10) return
  const blok = await buildTugasFungsiStrukturFromMaster({
    unitKerjaId: authUnitKerjaId.value,
    unitKerjaNama: authUnitKerja.value,
  })
  if (blok.trim()) form.value.tugasFungsiStruktur = blok
}

function loadDraft() {
  try {
    const d = JSON.parse(localStorage.getItem(draftKey.value) || '{}')
    Object.assign(form.value, d)
  } catch {
    /* ignore */
  }
}

function persistDraft() {
  localStorage.setItem(draftKey.value, JSON.stringify(form.value))
}

function captureFormBaseline() {
  formBaseline.value = JSON.stringify(form.value)
}

function isFormDirty(): boolean {
  return JSON.stringify(form.value) !== formBaseline.value
}

function batalkanEdit() {
  if (isFormDirty() && !confirm('Batalkan pengeditan? Perubahan yang belum disimpan tidak akan disimpan.')) {
    return
  }
  void router.push(`/${routeSlug.value}/laporan/kinerja-tahunan`)
}

function saveDraftLocal() {
  persistDraft()
  toast.info('Draft tersimpan', 'Anda dapat melanjutkan pengisian kapan saja di perangkat ini.')
}

function bukaPreview() {
  persistDraft()
  void router.push(`/${routeSlug.value}/laporan/kinerja-tahunan/preview?mode=draft`)
}

async function submitReport() {
  await refreshKesiapan()
  const compiled = lastCompiled
  if (!compiled?.canSubmitTahunan) {
    toast.warn(
      'Data belum siap',
      compiled?.statusMessage ||
        'Lengkapi perencanaan kinerja dan capaian TW IV yang telah diverifikasi untuk tahun ini.',
    )
    return
  }
  const issues = validateLaporanTahunanDocument({
    manual: form.value,
    pkRows: compiled.pkRows,
    capaianTw4Rows: compiled.capaianTw4Rows,
  })
  if (!documentCanSubmit(issues)) {
    const first = issues.find((i) => i.severity === 'error')
    toast.error('Data belum lengkap', first?.message ?? 'Lengkapi bagian wajib sebelum menyimpan.')
    return
  }
  if (issues.some((i) => i.severity === 'warning') && !confirm('Ada peringatan kelengkapan data. Tetap simpan laporan?')) {
    return
  }
  submitting.value = true
  try {
    const snapshot = buildLaporanTahunanSnapshot({
      tahun: tahun.value,
      pkRows: compiled.pkRows,
      capaianTw4Rows: compiled.capaianTw4Rows,
      summary: compiled.summary,
    })
    const res = await $fetch<{ data?: { id: number } }>('/api/laporan-kinerja-tahunan', {
      method: 'POST',
      body: {
        tahun: tahun.value,
        unitKerja: authUnitKerja.value,
        ringkasanEksekutif: form.value.ringkasanEksekutif,
        kataPengantar: form.value.kataPengantar,
        latarBelakang: form.value.latarBelakang,
        tugasFungsiStruktur: form.value.tugasFungsiStruktur,
        kesimpulan: form.value.kesimpulan,
        langkahStrategis: '',
        lampiranUrl: JSON.stringify(form.value.lampiranFiles),
        snapshotCapaian: serializeLaporanTahunanSnapshot(snapshot),
        status: 'Draft',
      },
    })
    localStorage.removeItem(draftKey.value)
    toast.success('Laporan tahunan tersimpan', 'Dokumen dapat dibuka dari daftar laporan kinerja tahunan.')
    const reportId = res?.data?.id
    if (reportId) {
      await router.push(`/${routeSlug.value}/laporan/kinerja-tahunan/preview?id=${reportId}`)
    } else {
      await router.push(`/${routeSlug.value}/laporan/kinerja-tahunan`)
    }
  } catch {
    toast.error('Gagal menyimpan', 'Periksa koneksi jaringan atau hubungi administrator sistem.')
  } finally {
    submitting.value = false
  }
}

async function loadExistingReport() {
  const unit = authUnitKerja.value
  if (!unit) return
  try {
    const headers = await $fetch<{ id: number }[]>('/api/laporan-kinerja-tahunan', {
      query: { tahun: tahun.value, unitKerja: unit },
    })
    const id = headers?.[0]?.id
    if (!id) {
      editingReportId.value = null
      return
    }
    editingReportId.value = id
    const report = await $fetch<Record<string, unknown>>(`/api/laporan-kinerja-tahunan?id=${id}`)
    form.value.ringkasanEksekutif = String(report.ringkasanEksekutif ?? '')
    form.value.kataPengantar = String(report.kataPengantar ?? '')
    form.value.latarBelakang = String(report.latarBelakang ?? '')
    form.value.tugasFungsiStruktur = String(report.tugasFungsiStruktur ?? '')
    form.value.kesimpulan = String(report.kesimpulan ?? '')
    try {
      form.value.lampiranFiles = JSON.parse(String(report.lampiranUrl || '[]')) as { name: string; url: string }[]
    } catch {
      form.value.lampiranFiles = []
    }
  } catch {
    /* tetap formulir kosong / draf lokal */
  }
}

onMounted(async () => {
  loadDraft()
  await loadExistingReport()
  await refreshKesiapan()
  await prefillOrganisasi()
  captureFormBaseline()
})
watch(authUnitKerja, () => {
  void refreshKesiapan()
  void prefillOrganisasi()
})
</script>

<style scoped src="../../../../../../../app/assets/css/unit-laporan.css"></style>