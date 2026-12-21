<template>
  <div id="laporan-triwulan-print" class="unit-laporan unit-laporan--form print:max-w-full">
    <header class="unit-laporan-form-head print:hidden">
      <div class="unit-laporan-form-head__main">
        <NuxtLink :to="`/${route.params.slug}/laporan/kinerja-triwulan`" class="unit-laporan-back" title="Kembali">
          <IconArrowLeft :size="20" />
        </NuxtLink>
        <div>
          <h1 class="unit-laporan-form-title">
            {{ editReportId ? 'Edit' : 'Isi' }} laporan kinerja triwulan
          </h1>
          <p class="unit-laporan-form-sub">
            {{ form.triwulan }} · tahun {{ laporanTahun }} · {{ authUnitKerja || 'Unit kerja' }}
          </p>
          <div class="unit-laporan-form-meta">
            <span class="unit-laporan-pill">Status: {{ form.status }}</span>
            <span class="unit-laporan-pill">Draft lokal: {{ isDraftExist ? 'Tersimpan' : 'Kosong' }}</span>
          </div>
        </div>
      </div>
    </header>

    <LaporanFormStepNav :steps="formSteps" />

    <div
      v-if="periodBlockedMessage"
      class="unit-laporan-alert unit-laporan-alert--warn print:hidden"
      role="alert"
    >
      {{ periodBlockedMessage }}
    </div>

    <p v-if="submittedStatusMessage" class="unit-laporan-alert unit-laporan-alert--ok print:hidden">
      {{ submittedStatusMessage }}
    </p>

    <div class="unit-laporan-toolbar print:hidden">
      <p class="unit-laporan-toolbar__text">
        Perencanaan dan capaian kinerja terisi otomatis dari Modul Pemantauan. 
        Anda hanya perlu melengkapi narasi awal, kesimpulan, dan lampiran (opsional).
      </p>
    </div>

    <form id="laporan-triwulan-form" class="print:max-w-full" @submit.prevent="submitReport">
      <section id="lap-step-periode" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">1</span>
          <div>
            <h2>Periode laporan</h2>
            <p v-if="triwulanLocked">
              Periode laporan yang sedang disusun.
            </p>
            <p v-else>Pilih triwulan yang akan dilaporkan untuk tahun berjalan.</p>
          </div>
        </header>
        <div class="unit-laporan-section__body">
          <div v-if="triwulanLocked" class="lap-periode-fixed">
            <p class="lap-periode-fixed__label">Triwulan laporan</p>
            <p class="lap-periode-fixed__value">
              {{ form.triwulan }}
              <span class="lap-periode-fixed__sep">·</span>
              Tahun {{ laporanTahun }}
            </p>            
          </div>
          <div v-else class="unit-laporan-field max-w-md relative">
            <label>Pilih triwulan <span class="req">*</span></label>
            <select v-model="form.triwulan" :disabled="submitting" @change="handlePeriodChange">
              <option value="Triwulan I">Triwulan I</option>
              <option value="Triwulan II">Triwulan II</option>
              <option value="Triwulan III">Triwulan III</option>
            </select>
            <IconChevronDown
              class="absolute right-3 bottom-3 text-slate-400 pointer-events-none"
              :size="16"
            />
          </div>
        </div>
      </section>

      <section id="lap-step-ringkasan" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">2</span>
          <div>
            <h2>Ringkasan eksekutif</h2>
            <p>Ringkasan capaian kinerja dan isu utama selama triwulan berjalan.</p>
          </div>
        </header>
        <div class="unit-laporan-section__body">
          <div class="unit-laporan-field">
            <label>Isi ringkasan eksekutif <span class="req">*</span></label>
            <textarea
              v-model="form.ringkasanEksekutif"
              rows="8"
              required
              maxlength="1500"
              placeholder="Tuliskan ringkasan eksekutif laporan…"
            />
            <div class="unit-laporan-field-hint">
              <span>Minimal 10 karakter</span>
              <span>{{ form.ringkasanEksekutif.length }} / 1500</span>
            </div>
          </div>
        </div>
      </section>

      <section id="lap-step-pengantar" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">3</span>
          <div>
            <h2>Kata pengantar</h2>
            <p>Tuliskan kata pengantar laporan.</p>
          </div>
        </header>
        <div class="unit-laporan-section__body">
          <div class="unit-laporan-field">
            <label>Isi kata pengantar <span class="req">*</span></label>
            <textarea
              v-model="form.kataPengantar"
              rows="8"
              required
              maxlength="1500"
              placeholder="Tuliskan kata pengantar laporan…"
            />
            <div class="unit-laporan-field-hint">
              <span>Minimal 10 karakter</span>
              <span>{{ form.kataPengantar.length }} / 1500</span>
            </div>
          </div>
        </div>
      </section>

      <section id="lap-step-pk" class="unit-laporan-section unit-laporan-section--auto">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">4</span>
          <div>
            <h2>Bab I — Perencanaan kinerja</h2>
            <p>Data perencanaan kinerja ditampilkan secara otomatis berdasarkan Perjanjian Kinerja (PK) yang telah ditetapkan.</p>
          </div>
          <span class="unit-laporan-tag ml-auto">Otomatis</span>
        </header>
        <div class="unit-laporan-section__body">
          <div v-if="loadingPk" class="unit-laporan-loading py-8">
            <div class="unit-laporan-spinner" />
            <span>Memuat data PK…</span>
          </div>
          <div v-else class="unit-laporan-data-table-wrap unit-laporan-data-table-wrap--rekapan">
            <table class="unit-laporan-data-table unit-laporan-data-table--rekapan unit-laporan-data-table--planning">
              <colgroup>
                <col class="unit-laporan-rekapan-col unit-laporan-rekapan-col--no" />
                <col class="unit-laporan-rekapan-col unit-laporan-rekapan-col--sasaran" />
                <col class="unit-laporan-rekapan-col unit-laporan-rekapan-col--indikator" />
                <col class="unit-laporan-rekapan-col unit-laporan-rekapan-col--num" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" class="unit-laporan-rekapan-th unit-laporan-rekapan-th--no">No</th>
                  <th scope="col" class="unit-laporan-rekapan-th unit-laporan-rekapan-th--text">Sasaran kinerja</th>
                  <th scope="col" class="unit-laporan-rekapan-th unit-laporan-rekapan-th--text">Indikator kinerja</th>
                  <th scope="col" class="unit-laporan-rekapan-th unit-laporan-rekapan-th--num">Target<br />PK</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(item, index) in targetPkList" :key="item.id || index">
                  <td class="unit-laporan-rekapan-td unit-laporan-rekapan-td--no">{{ index + 1 }}</td>
                  <td class="unit-laporan-rekapan-td unit-laporan-rekapan-td--sasaran">
                    {{ item.sasaranKinerja || item.sasaranText || '—' }}
                  </td>
                  <td class="unit-laporan-rekapan-td unit-laporan-rekapan-td--indikator">
                    {{ item.indikatorName || item.indikatorKinerja || '—' }}
                  </td>
                  <td class="unit-laporan-rekapan-td unit-laporan-plan-td--target">{{ item.target || '—' }}</td>
                </tr>
                <tr v-if="targetPkList.length === 0">
                  <td colspan="4" class="unit-laporan-rekapan-empty">
                    Tidak ada data Perjanjian Kinerja (PK) untuk triwulan ini.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section id="lap-step-capaian" class="unit-laporan-section unit-laporan-section--auto">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">5</span>
          <div>
            <h2>Bab II — Akuntabilitas kinerja</h2>
            <p>Data capaian kinerja dan analisis indikator diambil secara otomatis dari Pemantauan.</p>
          </div>
          <span class="unit-laporan-tag ml-auto">Otomatis</span>
        </header>
        <div class="unit-laporan-section__body">
          <div v-if="loadingCapaian" class="unit-laporan-loading py-8">
            <div class="unit-laporan-spinner" />
            <span>Memuat capaian…</span>
          </div>
          <template v-else>
            <p v-if="capaianLoadError" role="alert" class="text-sm text-red-700 m-0">
              {{ capaianLoadError }}
            </p>
            <template v-else>
              <p class="unit-laporan-bab-label">A. Capaian kinerja {{ form.triwulan }}</p>
              <LaporanRekapanCapaianSummaryTable
                :rows="capaianRows"
                :show-renstra-capaian="isTw4Selected"
                section-prefix="3"
                title=""
              />
              <div class="unit-laporan-subsection">
                <h3 class="unit-laporan-subsection__title">Analisis dan tindak lanjut per indikator</h3>
                <LaporanTriwulanCapaianReadonly
                  :rows="capaianRows"
                  :is-tw4="isTw4Selected"
                  :hint="`Capaian disetujui untuk triwulan ini: ${capaianRows.length} indikator.`"
                />
              </div>
            </template>
          </template>
        </div>
      </section>

      <section id="lap-step-kesimpulan" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">6</span>
          <div>
            <h2>Kesimpulan</h2>
            <p>Tuliskan kesimpulan hasil pelaksanaan kinerja selama triwulan berjalan.</p>
          </div>
        </header>
        <div class="unit-laporan-section__body">
          <div class="unit-laporan-field">
            <label>Kesimpulan <span class="req">*</span></label>
            <textarea
              v-model="form.rencanaTindakLanjut"
              rows="6"
              required
              maxlength="5000"
              placeholder="Ringkas capaian triwulan dan arah kebijakan unit…"
            />
            <div class="unit-laporan-field-hint">
              <span>Minimal 10 karakter</span>
              <span>{{ (form.rencanaTindakLanjut || '').length }} karakter</span>
            </div>
          </div>
        </div>
      </section>

      <section id="lap-step-lampiran" class="unit-laporan-section">
        <header class="unit-laporan-section__head">
          <span class="unit-laporan-section__num">7</span>
          <div>
            <h2>Lampiran</h2>
            <p>Unggah dokumen pendukung (opsional).</p>
          </div>
        </header>
        <div class="unit-laporan-section__body space-y-4">
          <div  
            class="unit-laporan-dropzone"
            :class="{ 'unit-laporan-dropzone--active': dragOver }"
            @dragover.prevent="dragOver = true"
            @dragleave.prevent="dragOver = false"
            @drop.prevent="handleDrop"
          >
            <IconUpload :size="28" class="text-slate-400" />
            <p class="m-0 font-bold text-slate-700 text-sm">Seret file ke sini atau pilih dari perangkat</p>
            <p class="m-0 mt-1 text-xs text-slate-500">
              PNG, JPG, PDF · maks. 5 MB per berkas
            </p>
            <input
              ref="fileInput"
              type="file"
              multiple
              accept="image/png,image/jpeg,image/jpg,image/webp,application/pdf,.pdf"
              class="hidden"
              @change="handleFileSelected"
            />
            <button type="button" class="unit-laporan-btn unit-laporan-btn--ghost" @click="triggerFileInput">
              Pilih file
            </button>
          </div>
          <div v-if="form.lampiranFiles.length > 0" class="grid grid-cols-1 md:grid-cols-2 gap-2">
            <div
              v-for="(file, idx) in form.lampiranFiles"
              :key="idx"
              class="flex items-center justify-between p-3 border border-slate-200 rounded-lg bg-slate-50"
            >
              <div class="flex items-center gap-2 overflow-hidden min-w-0">
                <IconFileText class="text-[#1e4f83] shrink-0" :size="18" />
                <span class="text-sm font-medium text-slate-700 truncate">{{ file.name }}</span>
              </div>
              <button
                type="button"
                class="text-slate-400 hover:text-red-600 p-1"
                @click="removeAttachment(idx)"
              >
                <IconX :size="16" />
              </button>
            </div>
          </div>
        </div>
      </section>

      <LaporanFormActionsFooter
        :is-edit-mode="isEditMode"
        :submitting="submitting"
        :submit-disabled="loadingCapaian || !!capaianLoadError"
        :hint="
          isEditMode
            ? 'Perubahan belum tersimpan sampai Anda menekan Simpan laporan. Batalkan edit untuk kembali ke daftar.'
            : 'Simpan draft menyimpan sementara di perangkat. Simpan laporan mengirim ke sistem.'
        "
        @cancel="batalkanEdit"
        @preview="bukaPratinjau"
        @save-draft="saveDraft"
      />
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthUser } from '~/composables/useAuthUser'
import { useToast } from '#imports'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import {
  compileLaporanTriwulanData,
  LaporanTargetPkConflictError,
  triwulanLabelToRoman,
  triwulanRomanToFormLabel,
  type LaporanTriwulanCapaianRow,
  type LaporanTriwulanPkRow,
} from '@/utils/laporanTriwulanCompile'
import LaporanTriwulanCapaianReadonly from '@/components/laporan/LaporanTriwulanCapaianReadonly.vue'
import LaporanRekapanCapaianSummaryTable from '@/components/laporan/LaporanRekapanCapaianSummaryTable.vue'
import LaporanFormActionsFooter from '@/components/laporan/LaporanFormActionsFooter.vue'
import LaporanFormStepNav from '@/components/laporan/LaporanFormStepNav.vue'
import { buildLaporanTriwulanIndexSlots } from '@/utils/laporanTriwulanIndexSlots'
import {
  buildLaporanTriwulanSnapshot,
  serializeLaporanTriwulanSnapshot,
} from '@/utils/laporanTriwulanSnapshot'
import { LAMPIRAN_MAX_BYTES } from '@/utils/laporanLampiran'
import { resolveUnitKinerjaScope } from '@/utils/unitKinerjaScope'
import type { KinerjaIntegrationLevel } from '@/utils/kinerjaIntegrationStore'
import {
  IconFileText,
  IconChevronDown,
  IconX,
  IconUpload,
  IconArrowLeft,
} from '@tabler/icons-vue'

const formSteps = [
  { id: 'lap-step-periode', num: '1', label: 'Periode' },
  { id: 'lap-step-ringkasan', num: '2', label: 'Ringkasan' },
  { id: 'lap-step-pengantar', num: '3', label: 'Pengantar' },
  { id: 'lap-step-pk', num: '4', label: 'Bab I' },
  { id: 'lap-step-capaian', num: '5', label: 'Akuntabilitas' },
  { id: 'lap-step-kesimpulan', num: '6', label: 'Kesimpulan' },
  { id: 'lap-step-lampiran', num: '7', label: 'Lampiran' },
] as const

const route = useRoute()
const router = useRouter()
const toast = useToast()
const { authUser } = useAuthUser()

const authUnitKerja = computed(() => (authUser.value?.unit_kerja || '').trim())
const authUnitKerjaId = computed(() => {
  const id = Number(authUser.value?.unit_kerja_id ?? 0)
  return Number.isFinite(id) && id > 0 ? id : null
})
const laporanTahun = computed(() => {
  const raw = route.query.tahun
  if (raw != null && String(raw).trim() !== '') {
    const n = Number(String(raw).trim())
    if (Number.isFinite(n) && n > 0) return n
  }
  return Number(getRenstraDefaultYear())
})
const editReportId = computed(() => {
  const raw = route.query.id
  if (raw == null || String(raw).trim() === '') return null
  return String(raw).trim()
})
const isEditMode = computed(() => editReportId.value != null)

const triwulanFromRoute = computed(() => {
  const raw = route.query.tw
  if (raw == null || String(raw).trim() === '') return null
  const roman = triwulanLabelToRoman(decodeURIComponent(String(raw)).trim())
  if (roman === 'I' || roman === 'II' || roman === 'III') {
    return triwulanRomanToFormLabel(roman)
  }
  return null
})

/** Periode dari daftar (Isi/Edit) — tidak diubah lagi di form. */
const triwulanLocked = computed(() => triwulanFromRoute.value != null || isEditMode.value)
const formBaseline = ref('')
const isTw4Selected = computed(() => triwulanLabelToRoman(form.value.triwulan) === 'IV')
const form = ref({
  status: 'Draft',
  triwulan: 'Triwulan I',
  ringkasanEksekutif: '',
  kataPengantar: '',
  rencanaTindakLanjut: '',
  lampiranFiles: [] as {name: string, url: string}[]
})

const draftStorageKey = computed(() => `draft_laporan_${authUnitKerja.value}_${form.value.triwulan}`)
const isDraftExist = ref(false)
const submittedStatusMessage = ref('')
const periodBlockedMessage = ref('')

const loadingPk = ref(false)
const targetPkList = ref<LaporanTriwulanPkRow[]>([])

const loadingCapaian = ref(false)
const capaianRows = ref<LaporanTriwulanCapaianRow[]>([])
const capaianLoadError = ref('')
let capaianLoadSequence = 0

const dragOver = ref(false)
const submitting = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

function triggerFileInput() {
  fileInput.value?.click()
}

const primaryPemantauanLevel = computed((): KinerjaIntegrationLevel => {
  const scope = resolveUnitKinerjaScope(authUser.value)
  const keys = scope.pemantauanKeys
  if (keys.includes('kegiatan')) return 'kegiatan'
  if (keys.includes('program')) return 'program'
  if (keys.includes('strategis')) return 'strategis'
  return 'kegiatan'
})

async function guardPeriodeLaporan() {
  periodBlockedMessage.value = ''
  if (!authUnitKerja.value) return
  try {
    const res = await $fetch<unknown>('/api/laporan-kinerja-triwulan', {
      query: { unitKerja: authUnitKerja.value },
    })
    const list = Array.isArray(res) ? res : ((res as { data?: unknown })?.data as Record<string, unknown>[]) || []
    const slots = await buildLaporanTriwulanIndexSlots({
      tahun: laporanTahun.value,
      unitKerja: authUnitKerja.value,
      level: primaryPemantauanLevel.value,
      laporanRecords: list as never[],
    })
    const slot = slots.find((s) => s.formLabel === form.value.triwulan)
    if (!slot) return
    if (slot.canLihat && slot.laporanId && !editReportId.value) {
      await router.replace(
        `/${route.params.slug}/laporan/kinerja-triwulan/preview?id=${slot.laporanId}`,
      )
      return
    }
    if (!slot.canBuat) {
      periodBlockedMessage.value =
        slot.periodeHint || 'Periode triwulan ini tidak dapat digunakan untuk membuat laporan baru.'
    }
  } catch {
    /* abaikan — form tetap dapat diakses jika guard gagal */
  }
}

function applyTriwulanFromQuery() {
  const raw = route.query.tw
  if (raw == null || raw === '') return
  const decoded = decodeURIComponent(String(raw)).trim()
  const roman = triwulanLabelToRoman(decoded)
  if (roman === 'IV') {
    void router.replace(`/${route.params.slug}/laporan/kinerja-tahunan`)
    return
  }
  if (roman === 'I' || roman === 'II' || roman === 'III') {
    form.value.triwulan = triwulanRomanToFormLabel(roman)
  }
}

async function loadReportForEdit() {
  const id = editReportId.value
  if (!id) return
  try {
    const report = await $fetch<Record<string, unknown>>(`/api/laporan-kinerja-triwulan?id=${encodeURIComponent(id)}`)
    const row = (report as { data?: Record<string, unknown> })?.data ?? report
    if (!row || typeof row !== 'object') return
    if (row.triwulan) form.value.triwulan = String(row.triwulan)
    form.value.ringkasanEksekutif = String(row.ringkasanEksekutif ?? row.ringkasan_eksekutif ?? '')
    form.value.kataPengantar = String(row.kataPengantar ?? row.kata_pengantar ?? '')
    form.value.rencanaTindakLanjut = String(row.rencanaTindakLanjut ?? row.rencana_tindak_lanjut ?? '')
    const lamp = row.lampiranUrl ?? row.lampiran_url
    if (lamp && typeof lamp === 'string') {
      try {
        const parsed = JSON.parse(lamp)
        if (Array.isArray(parsed)) form.value.lampiranFiles = parsed
      } catch { /* ignore */ }
    }
    form.value.status = String(row.status ?? 'Draft')
    isDraftExist.value = true
  } catch (e) {
    console.error('Gagal memuat laporan untuk edit', e)
  }
}

async function checkSubmittedRecord() {
  try {
    const res = await $fetch<any[]>('/api/laporan-kinerja-triwulan', {
      query: { unitKerja: authUnitKerja.value, triwulan: form.value.triwulan }
    })
    
    const data = Array.isArray(res) ? res : ((res as any)?.data || [])
    if (data && data.length > 0 && !editReportId.value) {
      submittedStatusMessage.value = `Laporan ${form.value.triwulan} sudah tersimpan — gunakan Edit dari daftar untuk mengubah.`
      form.value.status = data[0].status
    } else if (!editReportId.value) {
      submittedStatusMessage.value = ''
      loadDraft()
    }
  } catch (error) {
    console.error('Error checking submitted report:', error)
    loadDraft()
  }
}

function loadDraft() {
  const d = localStorage.getItem(draftStorageKey.value)
  if (d) {
    try {
      const data = JSON.parse(d)
      if (data.ringkasanEksekutif) form.value.ringkasanEksekutif = data.ringkasanEksekutif
      if (data.kataPengantar) form.value.kataPengantar = data.kataPengantar
      if (data.rencanaTindakLanjut) form.value.rencanaTindakLanjut = data.rencanaTindakLanjut
      if (data.lampiranFiles) form.value.lampiranFiles = data.lampiranFiles
      isDraftExist.value = true
    } catch(e) {}
  } else {
    isDraftExist.value = false
    form.value.ringkasanEksekutif = ''
    form.value.kataPengantar = ''
    form.value.rencanaTindakLanjut = ''
    form.value.lampiranFiles = []
  }
}

async function fetchTargetAndCapaian() {
  const sequence = ++capaianLoadSequence
  const triwulan = form.value.triwulan
  loadingPk.value = true
  loadingCapaian.value = true
  capaianLoadError.value = ''
  try {
    const compiled = await compileLaporanTriwulanData({
      tahun: laporanTahun.value,
      triwulanFormLabel: triwulan,
      unitKerja: authUnitKerja.value,
      unitKerjaId: authUnitKerjaId.value,
    })
    if (sequence !== capaianLoadSequence || triwulan !== form.value.triwulan) return
    targetPkList.value = compiled.pkRows
    capaianRows.value = compiled.capaianRows
  } catch (e) {
    if (sequence !== capaianLoadSequence || triwulan !== form.value.triwulan) return
    console.error('Gagal memuat target PK dan capaian', e)
    targetPkList.value = []
    capaianRows.value = []
    capaianLoadError.value = e instanceof LaporanTargetPkConflictError
      ? e.message
      : 'Data perencanaan atau pemantauan gagal dimuat. Muat ulang halaman sebelum membuat laporan.'
  } finally {
    if (sequence === capaianLoadSequence && triwulan === form.value.triwulan) {
      loadingPk.value = false
      loadingCapaian.value = false
    }
  }
}

async function handlePeriodChange() {
  const triwulan = form.value.triwulan
  const sequence = ++capaianLoadSequence
  loadingPk.value = true
  loadingCapaian.value = true
  await guardPeriodeLaporan()
  if (sequence !== capaianLoadSequence || triwulan !== form.value.triwulan) return
  await checkSubmittedRecord()
  if (sequence !== capaianLoadSequence || triwulan !== form.value.triwulan) return
  await fetchTargetAndCapaian()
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
  void router.push(`/${route.params.slug}/laporan/kinerja-triwulan`)
}

function persistDraftLocal() {
  const payload = {
    ringkasanEksekutif: form.value.ringkasanEksekutif,
    kataPengantar: form.value.kataPengantar,
    rencanaTindakLanjut: form.value.rencanaTindakLanjut,
    lampiranFiles: form.value.lampiranFiles,
    status: 'Draft',
  }
  localStorage.setItem(draftStorageKey.value, JSON.stringify(payload))
  isDraftExist.value = true
}

function saveDraft() {
  persistDraftLocal()
  toast.info('Draft tersimpan', `Laporan ${form.value.triwulan} dapat dilanjutkan kapan saja di perangkat ini.`)
}

function handleDrop(e: DragEvent) {
  dragOver.value = false
  const files = e.dataTransfer?.files
  if (files) {
    for (let i = 0; i < files.length; i++) {
      const f = files[i]
      if (f) processFile(f as File)
    }
  }
}

function handleFileSelected(e: Event) {
  const target = e.target as HTMLInputElement
  const files = target.files
  if (files) {
    for (let i = 0; i < files.length; i++) {
      const f = files[i]
      if (f) processFile(f as File)
    }
  }
  // Reset input so the same file can be selected again
  target.value = ''
}

function processFile(file: File) {
  if (file.size > LAMPIRAN_MAX_BYTES) {
    toast.error('Ukuran berkas', `Berkas "${file.name}" melebihi batas 5 MB.`)
    return
  }
  const reader = new FileReader()
  reader.onload = (e) => form.value.lampiranFiles.push({ name: file.name, url: e.target?.result as string })
  reader.readAsDataURL(file)
}

function removeAttachment(idx: number) {
  form.value.lampiranFiles.splice(idx, 1)
}

function bukaPratinjau() {
  persistDraftLocal()
  const tw = triwulanLabelToRoman(form.value.triwulan)
  void router.push({
    path: `/${route.params.slug}/laporan/kinerja-triwulan/preview`,
    query: { mode: 'draft', periode: form.value.triwulan, tw },
  })
}

async function submitReport() {
  if (periodBlockedMessage.value) {
    toast.warn('Periode tidak tersedia', periodBlockedMessage.value)
    return
  }
  if (form.value.ringkasanEksekutif.trim().length < 10 || form.value.kataPengantar.trim().length < 10) {
    toast.error('Data belum lengkap', 'Ringkasan eksekutif dan kata pengantar wajib diisi minimal 10 karakter.')
    return
  }

  if (form.value.rencanaTindakLanjut.trim().length < 10) {
    toast.error('Data belum lengkap', 'Kesimpulan wajib diisi minimal 10 karakter.')
    return
  }
  if (isTw4Selected.value) {
    toast.info('Gunakan laporan tahunan', 'Capaian triwulan IV diisi melalui menu Laporan Kinerja Tahunan.')
    return
  }
  
  submitting.value = true
  try {
    const compiled = await compileLaporanTriwulanData({
      tahun: laporanTahun.value,
      triwulanFormLabel: form.value.triwulan,
      unitKerja: authUnitKerja.value,
      unitKerjaId: authUnitKerjaId.value,
    })
    targetPkList.value = compiled.pkRows
    capaianRows.value = compiled.capaianRows
    const snapshot = buildLaporanTriwulanSnapshot({
      tahun: laporanTahun.value,
      triwulanFormLabel: form.value.triwulan,
      pkRows: targetPkList.value,
      capaianRows: capaianRows.value,
    })
    await $fetch<any>('/api/laporan-kinerja-triwulan', {
      method: 'POST',
      body: {
        tahun:                laporanTahun.value,
        triwulan:             form.value.triwulan,
        unitKerja:            authUnitKerja.value,
        ringkasanEksekutif:   form.value.ringkasanEksekutif,
        kataPengantar:        form.value.kataPengantar,
        rencanaTindakLanjut:  form.value.rencanaTindakLanjut,
        informasiTambahan:    '',
        lampiranUrl:          JSON.stringify(form.value.lampiranFiles),
        snapshotCapaian:      serializeLaporanTriwulanSnapshot(snapshot),
        status:               'Draft'
      }
    })
    
    form.value.status = 'Draft'
    localStorage.removeItem(draftStorageKey.value)
    isDraftExist.value = false
    toast.success(
      'Laporan tersimpan',
      `Laporan ${form.value.triwulan} tersedia di daftar laporan kinerja triwulan.`,
    )

    router.push(`/${route.params.slug}/laporan/kinerja-triwulan`)
  } catch (err: unknown) {
    console.error('Error submitting report:', err)
    toast.error(
      'Gagal menyimpan',
      err instanceof LaporanTargetPkConflictError
        ? err.message
        : 'Periksa koneksi jaringan atau hubungi administrator sistem.',
    )
  } finally {
    submitting.value = false
  }
}

async function initForm() {
  applyTriwulanFromQuery()
  if (!triwulanFromRoute.value && !editReportId.value) {
    toast.info('Pilih triwulan dulu', 'Buka daftar laporan dan gunakan tombol Isi laporan pada baris triwulan yang diinginkan.')
    await router.replace(`/${route.params.slug}/laporan/kinerja-triwulan`)
    return
  }
  if (isTw4Selected.value) return
  await loadReportForEdit()
  await guardPeriodeLaporan()
  if (!editReportId.value) await checkSubmittedRecord()
  await fetchTargetAndCapaian()
  captureFormBaseline()
}

onMounted(() => {
  if (authUnitKerja.value) {
    void initForm()
  } else {
    const unwatch = watch(authUnitKerja, (val) => {
      if (val) {
        void initForm()
        unwatch()
      }
    }, { immediate: false })
  }
})
</script>

<style scoped src="../../../../../../../app/assets/css/unit-laporan.css"></style>

<style scoped>
.lap-periode-fixed {
  max-width: 28rem;
  padding: 0.85rem 1rem;
  border-radius: 0.65rem;
  border: 1px solid #cfe0f2;
  background: linear-gradient(180deg, #f8fafc 0%, #f0f7ff 100%);
}

.lap-periode-fixed__label {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
}

.lap-periode-fixed__value {
  margin: 0.35rem 0 0;
  font-size: 1.125rem;
  font-weight: 800;
  color: #1e4f83;
}

.lap-periode-fixed__sep {
  font-weight: 600;
  color: #94a3b8;
}

.lap-periode-fixed__hint {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #64748b;
}

.lap-periode-fixed__link {
  font-weight: 700;
  color: #1e4f83;
  text-decoration: none;
}

.lap-periode-fixed__link:hover {
  text-decoration: underline;
}
</style>

