<template>
  <div class="master-sp-form-page w-full max-w-5xl mx-auto pb-28 space-y-5">
    <header class="form-page-hero">
      <div class="form-hero-accent" aria-hidden="true" />
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between relative">
        <div class="flex gap-4 min-w-0">
          <div class="form-hero-icon" aria-hidden="true">
            <IconClipboardPlus :size="26" stroke-width="1.75" />
          </div>
          <div class="min-w-0">
            <p class="form-hero-eyebrow">Master Sasaran Program</p>
            <h1 class="form-hero-title">{{ pageTitle }}</h1>
          </div>
        </div>
        <NuxtLink
          :to="`/${route.params.slug}/master-sasaran-program`"
          class="btn-brand-soft rounded-xl px-4 py-2.5 text-sm shrink-0"
        >
          <IconArrowLeft :size="18" stroke-width="2" />
          Kembali ke daftar
        </NuxtLink>
      </div>
    </header>

    <div
      v-if="formMessage.text"
      class="alert-banner"
      :class="formMessage.ok ? 'alert-ok' : 'alert-error'"
      role="status"
    >
      {{ formMessage.text }}
    </div>

    <form novalidate @submit.prevent="submitData" class="space-y-5">
      <section v-if="!indikatorOnlyMode" class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconBuilding :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Unit &amp; keterkaitan strategis</h2>
          </div>
        </div>
        <div class="p-5 space-y-4">
          <div class="space-y-1.5 max-w-xl">
            <label class="field-label" for="sp-unit">Unit kerja (Eselon I) <span class="req">*</span></label>
            <select
              id="sp-unit"
              v-model="form.unit_kerja"
              required
              class="field-input"
            >
              <option value="" disabled>Pilih unit kerja</option>
              <option v-for="u in unitList" :key="u.id" :value="u.nama">{{ u.nama }}</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label class="field-label" for="sp-ss">Sasaran strategis induk <span class="req">*</span></label>
            <select
              id="sp-ss"
              v-model="form.id_ss"
              required
              class="field-input"
            >
              <option :value="null" disabled>Pilih sasaran strategis</option>
              <option v-for="ss in sasaranStrategisOptions" :key="ss.id" :value="ss.id">
                [{{ ss.kode }}] {{ ss.sasaranText }}
              </option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label class="field-label" for="sp-is">Indikator kinerja SS <span class="req">*</span></label>
            <select
              id="sp-is"
              v-model="form.id_is"
              required
              class="field-input"
              :disabled="!form.id_ss"
            >
              <option :value="null" disabled>Pilih indikator strategis</option>
              <option v-for="is in indikatorStrategisOptions" :key="is.id" :value="is.id">
                {{ is.kode ? `[${is.kode}] ` : '' }}{{ is.nama }}
              </option>
            </select>
          </div>
        </div>
      </section>

      <section class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconTarget :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Sasaran program</h2>
          </div>
        </div>
        <div class="p-5 space-y-4">
          <div v-if="indikatorOnlyMode && form.unit_kerja" class="sp-readonly-unit">
            <span class="field-label">Unit kerja</span>
            <p class="sp-readonly-value">{{ form.unit_kerja }}</p>
          </div>
          <div class="space-y-1.5 max-w-[11rem]">
            <label class="field-label" for="sp-kode">Kode SP <span class="req">*</span></label>
            <input
              id="sp-kode"
              v-model="form.kode_sp"
              type="text"
              required
              maxlength="12"
              class="field-input field-input-kode"
              :class="{ 'field-input-muted': indikatorOnlyMode }"
              :readonly="indikatorOnlyMode"
              placeholder="SP.01"
              @blur="onKodeSpBlur"
            />
            <p v-if="!indikatorOnlyMode && spKodeAutoHint" class="sp-kode-hint">{{ spKodeAutoHint }}</p>
          </div>
          <div class="space-y-1.5">
            <label class="field-label" for="sp-teks">Teks sasaran program <span class="req">*</span></label>
            <textarea
              id="sp-teks"
              v-model="form.sasaran_program_text"
              required
              rows="3"
              :readonly="indikatorOnlyMode"
              :class="indikatorOnlyMode ? 'bg-slate-50 text-slate-700 resize-none' : 'resize-y'"
              class="field-input min-h-[4.5rem]"
              placeholder="Uraian sasaran program (Renstra LAN)"
            />
          </div>
          <p v-if="!indikatorOnlyMode" class="text-xs text-slate-500">
            Instansi terkait diisi per indikator program (IKSP) setelah sasaran program dibuat.
          </p>
        </div>
      </section>

      <section v-if="indikatorOnlyMode" class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand flex items-center justify-between gap-2">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconChartBar :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Indikator kinerja program</h2>
          </div>
          <span class="ind-count">{{ form.indikatorList.length }} baris</span>
        </div>
        <div class="p-5 space-y-5">
          <article v-for="(ind, idx) in form.indikatorList" :key="idx" class="ind-card">
            <header class="ind-card-head">
              <div class="flex items-center min-w-0 flex-1">
                <span class="ind-card-badge">{{ idx + 1 }}</span>
                <span class="ind-card-title">Indikator {{ idx + 1 }}</span>
              </div>
              <button
                v-if="form.indikatorList.length > 1"
                type="button"
                class="ind-remove"
                @click="requestRemoveIndikator(idx)"
              >
                Hapus baris
              </button>
            </header>
            <div class="ind-card-body space-y-4">
              <div class="space-y-1.5 max-w-[14rem]">
                <label class="field-label field-label-muted">Kode IK</label>
                <input
                  v-model="ind.kode"
                  type="text"
                  maxlength="16"
                  tabindex="-1"
                  class="field-input field-input-kode field-input-auto"
                  readonly
                  aria-readonly="true"
                  :aria-label="`Kode indikator otomatis: ${ind.kode || 'menunggu'}`"
                  placeholder="—"
                />
              </div>
              <div class="space-y-1.5">
                <label class="field-label">Nama indikator <span class="req">*</span></label>
                <textarea
                  v-model="ind.nama"
                  required
                  rows="3"
                  class="field-input"
                  placeholder="Uraian indikator kinerja sasaran program"
                />
              </div>
              <div class="space-y-1.5 max-w-xs">
                <label class="field-label">Satuan <span class="req">*</span></label>
                <input
                  v-model="ind.satuan"
                  type="text"
                  required
                  autocomplete="off"
                  class="field-input"
                  placeholder="Persentase atau Nilai"
                />
              </div>
              <div class="space-y-1.5">
                <label class="field-label">Instansi terkait (IKSP)</label>
                <textarea
                  v-model="ind.instansiTerkait"
                  rows="2"
                  class="field-input resize-y min-h-[2.75rem]"
                  placeholder="Pisahkan dengan koma"
                />
              </div>
              <div>
                <label class="field-label mb-2">Target (2025–2029)</label>
                <div class="target-table-wrap">
                  <table class="target-table">
                    <thead>
                      <tr>
                        <th v-for="y in renstraYears" :key="y">{{ y }}</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td v-for="(y, ti) in renstraYears" :key="y">
                          <input
                            v-model="ind.targets[ti]"
                            type="text"
                            inputmode="decimal"
                            class="target-input"
                            placeholder="0"
                            :aria-label="`Target ${y}`"
                          />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </article>

          <button type="button" class="btn-add-row" @click="addIndikator">
            <IconPlus :size="18" stroke-width="2" />
            Tambah baris indikator
          </button>
        </div>
      </section>

      <footer class="form-footer">
        <div class="form-footer-actions form-footer-actions-only">
          <button
            type="button"
            class="btn-brand-soft rounded-lg px-4 py-2.5 text-sm"
            @click="router.push(`/${route.params.slug}/master-sasaran-program`)"
          >
            Batal
          </button>
          <button
            type="submit"
            :disabled="submitting"
            class="btn-page-primary rounded-lg btn-primary-lg shadow-sm"
          >
            {{ submitting ? 'Menyimpan…' : (indikatorOnlyMode ? 'Simpan indikator' : 'Simpan sasaran') }}
          </button>
        </div>
      </footer>
    </form>

    <MasterConfirmDialog
      v-model:open="removeDialog.open"
      :title="removeDialog.title"
      :message="removeDialog.message"
      hint="Data yang dihapus dari formulir belum tersimpan ke master jika Anda belum menekan Simpan."
      confirm-text="Ya, hapus baris"
      :loading="removeDialog.loading"
      @confirm="confirmRemoveIndikator"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { reactive, ref, computed, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  IconArrowLeft,
  IconBuilding,
  IconChartBar,
  IconClipboardPlus,
  IconPlus,
  IconTarget,
} from '@tabler/icons-vue'
import { useToast } from '#imports'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import { normalizeUnitList, unitsForSasaranProgram } from '@/utils/sasaranUnitFilter'
import { displaySpIndikatorKode, parseIkspSequenceFromDbKode } from '@/utils/renstraIndikatorKode'
import {
  listRegisteredMasterSs,
  mapIndikatorStrategisSelectOptions,
} from '@/utils/sasaranStrategisApi'
import {
  findMasterSpById,
  parseMasterSpFlatList,
  suggestNextLocalSpLabelForUnit,
  type MasterSpFormHit,
} from '@/utils/masterSasaranProgramApi'
import { formatRenstraSasaranKode } from '@/utils/renstraLanOfficial'
import { isJunkProgramIndikatorName } from '@/utils/masterSasaranProgramRows'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'

type IndFormRow = {
  kode: string
  nama: string
  satuan: string
  instansiTerkait: string
  targets: string[]
}

const toast = useToast()
const router = useRouter()
const route = useRoute()
const submitting = ref(false)
const formMessage = ref({ ok: false, text: '' })
const { yearOptionsNumeric: renstraYears } = useRenstraPeriodScope()

function newIndRow(): IndFormRow {
  return { kode: '', nama: '', satuan: '', instansiTerkait: '', targets: ['', '', '', '', ''] }
}

const form = reactive({
  id_ss: null as number | null,
  id_is: null as number | null,
  unit_kerja: '',
  kode_sp: '',
  sasaran_program_text: '',
  indikatorList: [newIndRow()] as IndFormRow[],
})

const { data: unitListRaw } = useFetch('/api/unit-kerja', { default: () => [] })
const unitList = computed(() => unitsForSasaranProgram(normalizeUnitList(unitListRaw.value)))
const { data: ssData } = useFetch('/api/sasaran-strategis', { default: () => [] })
const { data: spFlatData, refresh: refreshSpFlat } = useFetch('/api/sasaran-program', {
  default: () => [],
})

const existingSp = ref<MasterSpFormHit | null>(null)
const masterIkCodesDb = ref<string[]>([])

/** Dari accordion: ?spId=… — hanya tambah indikator. Tanpa query: hanya tambah SP. */
const indikatorOnlyMode = computed(() => {
  const qSp = Number(route.query.spId)
  return Number.isFinite(qSp) && qSp > 0
})

const pageTitle = computed(() =>
  indikatorOnlyMode.value ? 'Tambah indikator' : 'Tambah sasaran program',
)

/** Satu opsi per SS resmi (SS-1, SS-2) — tidak dobel meski DB punya salinan impor. */
const sasaranStrategisOptions = computed(() =>
  listRegisteredMasterSs(ssData.value ?? []).map((ss) => ({
    id: ss.ssId,
    kode: ss.kode,
    sasaranText: ss.sasaranText,
  })),
)

const indikatorStrategisOptions = ref<{ id: number; nama: string; kode?: string }[]>([])

const spKodeAutoHint = computed(() => {
  if (!form.unit_kerja.trim()) return ''
  return `Kode SP di daftar master dihitung per unit (${form.kode_sp || '—'}). Teks sasaran isi sendiri.`
})

async function refreshSuggestedSpKode() {
  if (indikatorOnlyMode.value) return
  if (!form.unit_kerja.trim()) return
  await refreshSpFlat()
  form.kode_sp = suggestNextLocalSpLabelForUnit(
    spFlatData.value ?? [],
    form.unit_kerja,
    unitList.value,
  )
}

watch(
  () => form.id_ss,
  async (newSsId) => {
    form.id_is = null
    indikatorStrategisOptions.value = []
    if (!newSsId) return
    try {
      const data = await $fetch<{ id: number; nama: string; kode?: string }[]>(
        `/api/indikator-strategis?sasaranStrategisId=${newSsId}`,
      )
      const ssHit = sasaranStrategisOptions.value.find((s) => s.id === newSsId)
      indikatorStrategisOptions.value = mapIndikatorStrategisSelectOptions(
        data || [],
        ssHit?.kode,
      )
    } catch {
      toast.error('Gagal memuat indikator strategis untuk sasaran terpilih.')
    }
    await refreshSuggestedSpKode()
  },
)

watch(
  () => form.unit_kerja,
  () => {
    void refreshSuggestedSpKode()
  },
)

function normalizeKodeSpInput(kode: string): string {
  return formatRenstraSasaranKode('SP', kode, undefined) || kode.trim().toUpperCase()
}

async function reloadMasterIkCodes() {
  masterIkCodesDb.value = []
  if (!existingSp.value?.spId) return
  try {
    const rows = await $fetch<{ kode?: string }[]>(
      `/api/indikator-program?sasaranProgramId=${existingSp.value.spId}`,
    )
    masterIkCodesDb.value = (rows || []).map((r) => String(r.kode ?? '').trim()).filter(Boolean)
  } catch {
    masterIkCodesDb.value = []
  }
}

function usedIkCodesBeforeRow(rowIndex: number): string[] {
  const used = [...masterIkCodesDb.value]
  for (let i = 0; i < rowIndex; i++) {
    const k = form.indikatorList[i]?.kode.trim()
    if (k) used.push(k)
  }
  return used
}

function suggestIkForRow(rowIndex: number): string {
  const spKode = form.kode_sp.trim() || existingSp.value?.kode || 'SP.01'
  let max = 0
  for (const k of usedIkCodesBeforeRow(rowIndex)) {
    const n = parseIkspSequenceFromDbKode(k)
    if (n != null) max = Math.max(max, n)
  }
  return displaySpIndikatorKode(spKode, null, max + 1)
}

function refreshAutoIkCodes() {
  form.indikatorList.forEach((ind, idx) => {
    ind.kode = suggestIkForRow(idx)
  })
}

async function onKodeSpBlur() {
  form.kode_sp = normalizeKodeSpInput(form.kode_sp)
  if (indikatorOnlyMode.value) return
  if (!form.id_ss) return
  await refreshSuggestedSpKode()
}

async function loadSpForIndikatorMode(spId: number) {
  await refreshSpFlat()
  const hit = findMasterSpById(spFlatData.value ?? [], spId, unitList.value)
  if (!hit) {
    formMessage.value = { ok: false, text: 'Sasaran program tidak ditemukan.' }
    return false
  }
  existingSp.value = { ...hit, kode: hit.kode }
  const qKode = typeof route.query.kode === 'string' ? route.query.kode.trim() : ''
  form.kode_sp = qKode ? normalizeKodeSpInput(qKode) : hit.kode
  form.sasaran_program_text = hit.nama
  if (hit.ssId) form.id_ss = hit.ssId
  if (hit.ikssId) form.id_is = hit.ikssId
  for (const row of parseMasterSpFlatList(spFlatData.value)) {
    if (Number(row.id) !== spId) continue
    form.unit_kerja =
      String(row.unit_kerja ?? row.unitKerjaNama ?? '').trim() || form.unit_kerja
    break
  }
  if (hit.ssId) {
    try {
      const data = await $fetch<{ id: number; nama: string; kode?: string }[]>(
        `/api/indikator-strategis?sasaranStrategisId=${hit.ssId}`,
      )
      const ssHit = sasaranStrategisOptions.value.find((s) => s.id === hit.ssId)
      indikatorStrategisOptions.value = mapIndikatorStrategisSelectOptions(data || [], ssHit?.kode)
    } catch {
      indikatorStrategisOptions.value = []
    }
  }
  await reloadMasterIkCodes()
  refreshAutoIkCodes()
  if (existingSp.value) existingSp.value = { ...existingSp.value, kode: form.kode_sp }
  return true
}

onMounted(async () => {
  const qSpId = Number(route.query.spId)
  const qKode = typeof route.query.kode === 'string' ? route.query.kode : ''

  if (indikatorOnlyMode.value) {
    await loadSpForIndikatorMode(qSpId)
    if (qKode) {
      form.kode_sp = normalizeKodeSpInput(qKode)
      refreshAutoIkCodes()
      if (existingSp.value) existingSp.value = { ...existingSp.value, kode: form.kode_sp }
    }
    return
  }

  if (qKode) form.kode_sp = normalizeKodeSpInput(qKode)
  await refreshSuggestedSpKode()
})

async function addIndikator() {
  form.indikatorList.push(newIndRow())
  refreshAutoIkCodes()
}

const removeDialog = reactive({
  open: false,
  loading: false,
  index: -1,
  title: 'Hapus baris indikator?',
  message: '',
})

function indRowHasContent(ind: IndFormRow) {
  return (
    ind.nama.trim() !== '' ||
    ind.satuan.trim() !== '' ||
    ind.targets.some((t) => String(t ?? '').trim() !== '')
  )
}

function requestRemoveIndikator(index: number) {
  if (form.indikatorList.length <= 1) {
    toast.error('Tidak dapat dihapus', 'Minimal satu baris indikator harus ada.')
    return
  }
  const ind = form.indikatorList[index]
  if (!indRowHasContent(ind)) {
    form.indikatorList.splice(index, 1)
    refreshAutoIkCodes()
    return
  }
  const label = ind.nama.trim() || ind.kode.trim()
  removeDialog.index = index
  removeDialog.message = label
    ? `Hapus indikator «${label.length > 64 ? `${label.slice(0, 64)}…` : label}» dari formulir?`
    : 'Hapus baris indikator dari formulir?'
  removeDialog.open = true
}

function confirmRemoveIndikator() {
  if (removeDialog.index < 0) return
  form.indikatorList.splice(removeDialog.index, 1)
  removeDialog.open = false
  removeDialog.index = -1
  refreshAutoIkCodes()
}

function validateSpForm(): string | null {
  if (!form.unit_kerja.trim()) return 'Unit kerja wajib dipilih.'
  if (!form.id_ss) return 'Sasaran strategis induk wajib dipilih.'
  if (!form.id_is) return 'Indikator strategis wajib dipilih.'
  if (!form.kode_sp.trim()) return 'Kode SP wajib diisi (contoh: SP.01).'
  if (!form.sasaran_program_text.trim()) return 'Teks sasaran program wajib diisi.'
  return null
}

function validateIndikatorForm(): string | null {
  if (!existingSp.value?.spId) return 'Sasaran program induk tidak valid.'
  const filled = form.indikatorList.filter((ind) => ind.nama.trim())
  if (!filled.length) return 'Minimal satu indikator kinerja wajib diisi.'

  for (let i = 0; i < filled.length; i++) {
    const ind = filled[i]
    if (!ind.nama.trim()) return `Nama indikator ${i + 1} wajib diisi.`
    if (isJunkProgramIndikatorName(ind.nama)) {
      return `Nama indikator ${i + 1} tidak valid (hindari teks uji seperti "test" atau "coba").`
    }
    if (!ind.satuan.trim()) return `Satuan indikator ${i + 1} wajib diisi.`
    for (let t = 0; t < 5; t++) {
      if (String(ind.targets[t] ?? '').trim() === '') {
        return `Target tahun ${2025 + t} pada indikator ${i + 1} wajib diisi.`
      }
    }
  }
  return null
}

function parseTargetNumber(raw: string | number | undefined): number {
  const s = String(raw ?? '').trim().replace(',', '.')
  if (!s) throw new Error('Target kosong')
  const n = Number(s)
  if (!Number.isFinite(n)) throw new Error(`Target tidak valid: ${s}`)
  return n
}

async function rollbackPartialSpSave(spId: number | null, indikatorIds: number[]) {
  for (const indId of [...indikatorIds].reverse()) {
    try {
      await $fetch('/api/indikator-program', { method: 'DELETE', body: { id: indId } })
    } catch {
      /* best effort */
    }
  }
  if (spId != null) {
    try {
      await $fetch(`/api/sasaran-program/${spId}`, { method: 'DELETE' })
    } catch {
      /* best effort */
    }
  }
}

function parseCreatedSpMeta(res: unknown): { id: number | null; kode: string | null } {
  if (!res || typeof res !== 'object') return { id: null, kode: null }
  const o = res as Record<string, unknown>
  const nested = o.data
  if (nested && typeof nested === 'object') {
    const d = nested as Record<string, unknown>
    return {
      id: d.id != null ? Number(d.id) : null,
      kode: d.kode != null ? String(d.kode) : null,
    }
  }
  return {
    id: o.id != null ? Number(o.id) : null,
    kode: o.kode != null ? String(o.kode) : null,
  }
}

const submitData = async () => {
  if (submitting.value) return
  formMessage.value = { ok: false, text: '' }
  submitting.value = true

  try {
    if (!indikatorOnlyMode.value) {
      form.kode_sp = normalizeKodeSpInput(form.kode_sp)
      const validationError = validateSpForm()
      if (validationError) {
        formMessage.value = { ok: false, text: validationError }
        toast.error('Data belum lengkap', validationError)
        return
      }
      await refreshSuggestedSpKode()
      const spResponse = await $fetch<unknown>('/api/sasaran-program', {
        method: 'POST',
        body: {
          ss_id: form.id_ss,
          is_id: form.id_is,
          nama_sp: form.sasaran_program_text.trim(),
          pengampu: form.unit_kerja.trim(),
        },
      })
      const created = parseCreatedSpMeta(spResponse)
      if (!created.id) throw new Error('Gagal menyimpan sasaran program.')
      const savedKode = created.kode || form.kode_sp
      toast.success('Sasaran program tersimpan', savedKode)
      await router.push(`/${route.params.slug}/master-sasaran-program?saved=1`)
      return
    }

    await reloadMasterIkCodes()
    refreshAutoIkCodes()
    const validationError = validateIndikatorForm()
    if (validationError) {
      formMessage.value = { ok: false, text: validationError }
      toast.error('Data belum lengkap', validationError)
      return
    }

    const spId = existingSp.value!.spId
    const spKodeDisplay = form.kode_sp.trim() || existingSp.value?.kode || ''
    const indicators = form.indikatorList.filter((ind) => ind.nama.trim())
    const createdIndIds: number[] = []

    try {
      for (let i = 0; i < indicators.length; i++) {
        const ind = indicators[i]
        const kodeResolved =
          ind.kode.trim() ||
          displaySpIndikatorKode(spKodeDisplay, null, i + 1)
        const instansi = ind.instansiTerkait.trim()
        const created = await $fetch<{ id: number }[]>('/api/indikator-program', {
          method: 'POST',
          body: {
            sasaranProgramId: spId,
            kode: kodeResolved,
            spKode: spKodeDisplay,
            nama: ind.nama.trim(),
            satuan: ind.satuan.trim(),
            ...(instansi ? { instansi_terkait: instansi } : {}),
          },
        })
        const indId = created[0]?.id
        if (!indId) throw new Error(`Gagal menyimpan indikator: ${ind.nama.slice(0, 40)}…`)
        createdIndIds.push(indId)

        for (let i = 0; i < 5; i++) {
          await $fetch('/api/target-indikator-program', {
            method: 'POST',
            body: {
              indikatorId: indId,
              tahun: renstraYears.value[i],
              target: parseTargetNumber(ind.targets[i]),
            },
          })
        }
      }

      toast.success('Indikator tersimpan', existingSp.value?.kode ?? '')
      await router.push(`/${route.params.slug}/master-sasaran-program?saved=1`)
    } catch (error: unknown) {
      await rollbackPartialSpSave(null, createdIndIds)
      throw error
    }
  } catch (error: unknown) {
    const msg = extractApiErrorMessage(error, 'Terjadi kesalahan saat menyimpan.')
    formMessage.value = { ok: false, text: msg }
    toast.error('Gagal menyimpan', msg)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.master-sp-form-page {
  min-height: 40vh;
}

.form-page-hero {
  position: relative;
  overflow: hidden;
  padding: 1.25rem 1.375rem;
  background: linear-gradient(118deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 42%, #fff 100%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
  box-shadow:
    0 1px 2px rgb(15 23 42 / 0.04),
    0 8px 24px rgb(29 86 145 / 0.08);
}

.form-hero-accent {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: linear-gradient(180deg, var(--sv-brand-700, #2c78c8), var(--sv-brand-800, #1d5691));
  border-radius: 0.75rem 0 0 0.75rem;
}

.form-hero-icon {
  flex-shrink: 0;
  width: 3rem;
  height: 3rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.625rem;
  color: var(--sv-brand-800, #1d5691);
  background: linear-gradient(145deg, #fff 0%, var(--sv-brand-50, #f3f8fc) 100%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  box-shadow: 0 2px 6px rgb(29 86 145 / 0.12);
}

.form-hero-eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--sv-brand-700, #2c78c8);
}

.form-hero-title {
  margin: 0.25rem 0 0;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--sv-brand-900, #164a7a);
}

.sp-readonly-unit {
  padding: 0.65rem 0.875rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}

.sp-readonly-value {
  margin: 0.25rem 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #334155;
  line-height: 1.45;
}

.sp-kode-hint {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  line-height: 1.4;
  color: #64748b;
}

.alert-banner {
  border-radius: 0.5rem;
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
}

.alert-ok {
  border: 1px solid #a7f3d0;
  background: #ecfdf5;
  color: #065f46;
}

.alert-error {
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #991b1b;
}

.form-panel {
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.05);
}

.form-panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.875rem 1.25rem;
  border-bottom: 1px solid var(--sv-brand-100, #cbdeec);
}

.form-panel-head-brand {
  background: linear-gradient(90deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 55%);
}

.form-panel-head-inner {
  display: flex;
  align-items: center;
  gap: 0.625rem;
}

.form-panel-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
}

.form-panel-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--sv-brand-900, #164a7a);
}

.ind-count {
  font-size: 0.6875rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
  padding: 0.25rem 0.625rem;
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 999px;
}

.field-label {
  display: block;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
}

.req {
  color: #dc2626;
}

.field-input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem;
  font-size: 0.875rem;
  color: #0f172a;
  background: #fff;
}

.field-input:focus {
  outline: none;
  border-color: var(--sv-brand-700, #2c78c8);
  box-shadow: 0 0 0 3px rgb(44 120 200 / 0.15);
}

.field-input-kode {
  font-family: ui-monospace, monospace;
  font-weight: 700;
}

.field-input-muted,
.field-input-muted:focus {
  background: #f8fafc;
  color: #475569;
  cursor: default;
  box-shadow: none;
}

.field-label-muted {
  color: #94a3b8;
  font-weight: 600;
}

.field-input-auto {
  background: #f1f5f9;
  border-color: #e2e8f0;
  color: #64748b;
  font-weight: 600;
  cursor: default;
  box-shadow: none;
}

.field-input-auto:focus {
  outline: none;
  border-color: #e2e8f0;
  box-shadow: none;
}

.ind-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  overflow: hidden;
  background: #fafbfc;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.ind-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.625rem 1rem;
  background: linear-gradient(90deg, var(--sv-brand-50, #f3f8fc) 0%, #f8fafc 100%);
  border-bottom: 1px solid var(--sv-brand-100, #cbdeec);
}

.ind-card-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.625rem;
  height: 1.625rem;
  padding: 0 0.35rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 700;
  color: #fff;
  background: var(--sv-brand-700, #2c78c8);
}

.ind-card-title {
  margin-left: 0.5rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: #334155;
}

.ind-remove {
  font-size: 0.75rem;
  font-weight: 600;
  color: #b91c1c;
}

.ind-remove:hover {
  text-decoration: underline;
}

.ind-card-body {
  padding: 1rem;
  background: #fff;
}

.target-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}

.target-table {
  width: 100%;
  min-width: 28rem;
  border-collapse: collapse;
  font-size: 0.8125rem;
}

.target-table th {
  padding: 0.5rem 0.35rem;
  text-align: center;
  font-weight: 700;
  font-size: 0.75rem;
  color: var(--sv-brand-800, #1d5691);
  background: var(--sv-brand-50, #f3f8fc);
  border-bottom: 1px solid var(--sv-brand-100, #cbdeec);
}

.target-table td {
  padding: 0.35rem;
}

.target-input {
  width: 100%;
  text-align: center;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  padding: 0.45rem 0.25rem;
  font-size: 0.875rem;
}

.btn-add-row {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  justify-content: center;
  padding: 0.75rem 1rem;
  border-radius: 0.625rem;
  border: 1px dashed var(--sv-brand-100, #cbdeec);
  background: var(--sv-brand-50, #f3f8fc);
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--sv-brand-800, #1d5691);
  transition: background 0.15s ease, border-color 0.15s ease;
}

.btn-add-row:hover {
  background: #fff;
  border-color: var(--sv-brand-700, #2c78c8);
}

.form-footer {
  position: sticky;
  bottom: 0.75rem;
  z-index: 10;
  padding: 1rem 1.25rem;
  background: linear-gradient(180deg, rgb(255 255 255 / 0.94) 0%, #fff 100%);
  backdrop-filter: blur(10px);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
  box-shadow: 0 -4px 20px rgb(29 86 145 / 0.1);
}

.form-footer-actions-only {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  justify-content: flex-end;
  width: 100%;
}

.btn-primary-lg {
  padding: 0.625rem 1.375rem;
  font-size: 0.875rem;
}
</style>
