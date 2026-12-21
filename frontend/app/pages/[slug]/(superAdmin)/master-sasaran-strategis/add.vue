<template>
  <div class="master-ss-form-page w-full max-w-5xl mx-auto pb-28 space-y-5">
    <header class="form-page-hero">
      <div class="form-hero-accent" aria-hidden="true" />
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between relative">
        <div class="flex gap-4 min-w-0">
          <div class="form-hero-icon" aria-hidden="true">
            <IconClipboardPlus :size="26" stroke-width="1.75" />
          </div>
          <div class="min-w-0">
            <p class="form-hero-eyebrow">Master Sasaran Strategis</p>
            <h1 class="form-hero-title">{{ pageTitle }}</h1>
          </div>
        </div>
        <NuxtLink
          :to="`/${route.params.slug}/master-sasaran-strategis`"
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
      <section class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconTarget :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Sasaran strategis</h2>
          </div>
        </div>
        <div class="p-5 space-y-4">
          <div class="space-y-1.5 max-w-[11rem]">
            <label class="field-label" for="ss-kode">Kode SS <span class="req">*</span></label>
            <input
              id="ss-kode"
              v-model="form.kode"
              type="text"
              required
              maxlength="12"
              class="field-input field-input-kode"
              :class="{ 'field-input-muted': true }"
              readonly
              placeholder="SS.01"
              @blur="syncExistingSsFromKode"
            />
            <p v-if="!indikatorOnlyMode" class="text-xs text-slate-500">
              Nomor diisi otomatis dari database (nomor kosong dipakai dulu, mis. SS.03 setelah data uji dihapus).
            </p>
          </div>

          <div class="space-y-1.5">
            <label class="field-label" for="ss-teks">Teks sasaran strategis <span class="req">*</span></label>
            <textarea
              id="ss-teks"
              v-model="form.sasaranText"
              required
              rows="3"
              :readonly="indikatorOnlyMode"
              :class="indikatorOnlyMode ? 'bg-slate-50 text-slate-700 resize-none' : 'resize-y'"
              class="field-input min-h-[4.5rem]"
              placeholder="Uraian sasaran strategis"
            />
          </div>
          <p v-if="!indikatorOnlyMode" class="text-xs text-slate-500">
            Instansi terkait diisi per indikator kinerja (IKSS) setelah sasaran dibuat — sesuai cascading Renstra.
          </p>
        </div>
      </section>

      <section v-if="indikatorOnlyMode" class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand flex items-center justify-between gap-2">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconChartBar :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Indikator kinerja</h2>
          </div>
          <span class="ind-count">{{ form.indikatorList.length }} baris</span>
        </div>
        <div class="p-5 space-y-5">
          <article
            v-for="(ind, idx) in form.indikatorList"
            :key="idx"
            class="ind-card"
          >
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
                  :class="ind.kodeError ? 'field-input-error' : ''"
                  readonly
                  aria-readonly="true"
                  :aria-label="`Kode indikator otomatis: ${ind.kode || 'menunggu SS'}`"
                  placeholder="—"
                />
                <p v-if="ind.kodeError" class="field-error">{{ ind.kodeError }}</p>
              </div>
              <div class="space-y-1.5">
                <label class="field-label">Nama indikator <span class="req">*</span></label>
                <textarea
                  v-model="ind.nama"
                  required
                  rows="3"
                  class="field-input"
                  placeholder="Uraian indikator kinerja strategis"
                />
              </div>
              <div class="space-y-1.5 max-w-sm">
                <label class="field-label">Satuan <span class="req">*</span></label>
                <select v-model="ind.satuan" required class="field-input">
                  <option value="PRESENTASE">PRESENTASE</option>
                  <option value="NILAI">NILAI</option>
                </select>
              </div>
              <div class="space-y-1.5">
                <label class="field-label">Instansi terkait (IKSS)</label>
                <textarea
                  v-model="ind.instansiTerkait"
                  rows="2"
                  class="field-input resize-y min-h-[2.75rem]"
                  placeholder="Mis. Kemenkeu, PANRB, BPS — pisahkan dengan koma"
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
            @click="router.push(`/${route.params.slug}/master-sasaran-strategis`)"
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

import { reactive, ref, computed, onMounted } from 'vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { useRouter, useRoute } from 'vue-router'
import {
  IconArrowLeft,
  IconChartBar,
  IconClipboardPlus,
  IconPlus,
  IconTarget,
} from '@tabler/icons-vue'
import { useToast } from '#imports'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import {
  fetchIkKodesForSsGroup,
  findMasterSsById,
  findMasterSsByKode,
  normalizeKodeSsInput,
  fetchNextSsKodeFromApi,
} from '@/utils/sasaranStrategisApi'
import { MASTER_SS_RECORD_TAHUN } from '@/utils/masterSasaranDisplay'
import { resolveSasaranKodeFromRow } from '@/utils/renstraLanOfficial'
import {
  displaySsIndikatorKode,
  ikssKodeToNumber,
  normalizeIkssKodeInput,
} from '@/utils/renstraIndikatorKode'
import { normalizeSatuanPresentaseNilai } from '@/utils/indikatorSatuan'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'

type IndFormRow = {
  kode: string
  kodeError: string
  nama: string
  satuan: string
  instansiTerkait: string
  targets: string[]
}

const router = useRouter()
const route = useRoute()
const toast = useToast()
const submitting = ref(false)
const formMessage = ref({ ok: false, text: '' })
const flatListCache = ref<unknown[] | null>(null)
/** Kode IKSS dari DB + flat (seluruh grup SS-1, bukan satu ss_id saja). */
const masterIkCodesDb = ref<string[]>([])
const existingSs = ref<{ ssId: number; kode: string; sasaranText: string } | null>(null)

/** Dari accordion: ?ssId=… — hanya tambah indikator. Tanpa query: hanya tambah SS. */
const indikatorOnlyMode = computed(() => {
  const qSs = Number(route.query.ssId)
  return Number.isFinite(qSs) && qSs > 0
})

const pageTitle = computed(() =>
  indikatorOnlyMode.value ? 'Tambah indikator' : 'Tambah sasaran strategis',
)

const { yearOptionsNumeric: renstraYears, yearOptionsNumeric } = useRenstraPeriodScope()
const masterSsRecordTahun = computed(() => String(yearOptionsNumeric.value[0] ?? MASTER_SS_RECORD_TAHUN))

function newIndRow(): IndFormRow {
  return {
    kode: '',
    kodeError: '',
    nama: '',
    satuan: 'NILAI',
    instansiTerkait: '',
    targets: ['', '', '', '', ''],
  }
}

const form = reactive({
  kode: '',
  sasaranText: '',
  indikatorList: [newIndRow()] as IndFormRow[],
})

async function loadFlatList(force = false) {
  if (!force && flatListCache.value) return flatListCache.value
  const raw = await $fetch<unknown>('/api/sasaran-strategis').catch(() => [])
  flatListCache.value = Array.isArray(raw) ? raw : []
  return flatListCache.value
}

async function reloadMasterIkCodes() {
  masterIkCodesDb.value = []
  if (!existingSs.value?.ssId) return
  const list = await loadFlatList(true)
  masterIkCodesDb.value = await fetchIkKodesForSsGroup(list, existingSs.value.ssId)
}

async function syncExistingSsFromKode() {
  if (!indikatorOnlyMode.value) {
    form.kode = normalizeKodeSsInput(form.kode)
    return
  }
  form.kode = normalizeKodeSsInput(form.kode)
  const kode = form.kode.trim()
  if (!kode) {
    existingSs.value = null
    masterIkCodesDb.value = []
    await refreshAutoIkCodes()
    return
  }
  const list = await loadFlatList(true)
  const hit = findMasterSsByKode(list, kode)
  existingSs.value = hit
  if (hit) {
    form.kode = hit.kode
    form.sasaranText = hit.sasaranText
  }
  await reloadMasterIkCodes()
  await refreshAutoIkCodes()
}


function masterIkCodesForCurrentSs(): string[] {
  return masterIkCodesDb.value
}

function usedIkCodesBeforeRow(rowIndex: number): string[] {
  const used = [...masterIkCodesForCurrentSs()]
  for (let i = 0; i < rowIndex; i++) {
    const k = form.indikatorList[i]?.kode.trim()
    if (k) used.push(normalizeIkssKodeInput(k))
  }
  return used
}

function suggestIkForRow(rowIndex: number, nextFromDb?: number | null): string {
  const ssKode = form.kode.trim() || existingSs.value?.kode || 'SS.01'
  const base = nextFromDb != null && Number.isFinite(nextFromDb) ? nextFromDb + rowIndex : rowIndex + 1
  return displaySsIndikatorKode(ssKode, null, base)
}

async function refreshAutoIkCodes() {
  let nextFromDb: number | null = null
  if (existingSs.value?.ssId) {
    try {
      const res = await $fetch<{ kode?: string; sasaranStrategisId?: string }>(
        `/api/indikator-strategis/next-kode?sasaranStrategisId=${existingSs.value.ssId}`,
      )
      nextFromDb = ikssKodeToNumber(res.kode ?? '')
      const primaryId = Number(res.sasaranStrategisId)
      if (existingSs.value && Number.isFinite(primaryId) && primaryId > 0) {
        existingSs.value = { ...existingSs.value, ssId: primaryId }
      }
    } catch {
      nextFromDb = null
    }
  }
  form.indikatorList.forEach((ind, idx) => {
    ind.kode = suggestIkForRow(idx, nextFromDb)
    ind.kodeError = ''
  })
}

onMounted(async () => {
  const list = await loadFlatList()
  const qSs = Number(route.query.ssId)
  const qKode =
    typeof route.query.kodeSs === 'string'
      ? route.query.kodeSs
      : typeof route.query.kode === 'string'
        ? route.query.kode
        : ''

  if (indikatorOnlyMode.value) {
    const byId = findMasterSsById(list, qSs)
    if (!byId) {
      formMessage.value = { ok: false, text: 'Sasaran strategis tidak ditemukan.' }
      return
    }
    existingSs.value = byId
    form.kode = byId.kode
    form.sasaranText = byId.sasaranText
    await reloadMasterIkCodes()
    await refreshAutoIkCodes()
    return
  }

  if (qKode) form.kode = normalizeKodeSsInput(qKode)
  else form.kode = await fetchNextSsKodeFromApi(masterSsRecordTahun.value, list)
})

async function addIndikator() {
  form.indikatorList.push(newIndRow())
  await refreshAutoIkCodes()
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
    ind.kode.trim() !== '' ||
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
  void refreshAutoIkCodes()
}

function parseCreatedSsId(res: unknown): number | null {
  if (!res || typeof res !== 'object') return null
  const o = res as Record<string, unknown>
  const nested = o.data
  if (nested && typeof nested === 'object' && (nested as Record<string, unknown>).id != null) {
    return Number((nested as Record<string, unknown>).id)
  }
  if (o.id != null) return Number(o.id)
  return null
}

function validateSsForm(): string | null {
  if (!form.kode.trim()) return 'Kode SS wajib diisi.'
  if (!form.sasaranText.trim()) return 'Teks sasaran strategis wajib diisi.'
  return null
}

function validateIndikatorForm(): string | null {
  if (!existingSs.value?.ssId) return 'Sasaran strategis induk tidak valid.'
  const filled = form.indikatorList.filter((ind) => ind.nama.trim())
  if (!filled.length) return 'Minimal satu indikator wajib diisi.'
  for (let i = 0; i < filled.length; i++) {
    const ind = filled[i]
    if (!ind.satuan.trim()) return `Satuan indikator ${i + 1} wajib diisi.`
    for (let t = 0; t < 5; t++) {
      if (String(ind.targets[t] ?? '').trim() === '') {
        return `Target tahun ${2025 + t} pada indikator ${i + 1} wajib diisi.`
      }
    }
  }
  return null
}

const submitData = async () => {
  if (submitting.value) return
  formMessage.value = { ok: false, text: '' }
  submitting.value = true

  try {
    if (!indikatorOnlyMode.value) {
      const validationError = validateSsForm()
      if (validationError) {
        formMessage.value = { ok: false, text: validationError }
        toast.error('Data belum lengkap', validationError)
        return
      }
      const list = await loadFlatList(true)
      const kodeSs = await fetchNextSsKodeFromApi(masterSsRecordTahun.value, list)
      form.kode = kodeSs
      const ssResponse = await $fetch<unknown>('/api/sasaran-strategis', {
        method: 'POST',
        body: {
          kode: kodeSs,
          kode_ss: kodeSs,
          sasaranText: form.sasaranText.trim(),
          nama_ss: form.sasaranText.trim(),
          tahun: masterSsRecordTahun.value,
        },
      })
      const createdId = parseCreatedSsId(ssResponse)
      if (!createdId) throw new Error('Gagal menyimpan sasaran strategis.')
      const savedKode =
        ssResponse &&
        typeof ssResponse === 'object' &&
        (ssResponse as Record<string, unknown>).data &&
        typeof (ssResponse as Record<string, unknown>).data === 'object'
          ? String(((ssResponse as Record<string, unknown>).data as Record<string, unknown>).kode ?? kodeSs)
          : kodeSs
      toast.success('Sasaran strategis tersimpan', savedKode)
      await router.push(`/${route.params.slug}/master-sasaran-strategis?saved=1`)
      return
    }

    await reloadMasterIkCodes()
    await refreshAutoIkCodes()
    const validationError = validateIndikatorForm()
    if (validationError) {
      formMessage.value = { ok: false, text: validationError }
      toast.error('Data belum lengkap', validationError)
      return
    }

    const ssId = existingSs.value!.ssId
    const indicators = form.indikatorList.filter((ind) => ind.nama.trim())

    for (const ind of indicators) {
      const instansi = ind.instansiTerkait.trim()
      const created = await $fetch<{ id: number; kode?: string }[]>('/api/indikator-strategis', {
        method: 'POST',
        body: {
          sasaranStrategisId: ssId,
          nama: ind.nama.trim(),
          satuan: normalizeSatuanPresentaseNilai(ind.nama, ind.satuan),
          ...(instansi ? { instansi_terkait: instansi } : {}),
        },
      })
      const indId = created[0]?.id
      if (!indId) {
        throw new Error(`Gagal menyimpan indikator: ${ind.nama.slice(0, 40)}…`)
      }
      const years = renstraYears.value
      for (let i = 0; i < years.length; i++) {
        await $fetch('/api/target-indikator-strategis', {
          method: 'POST',
          body: {
            indikatorId: indId,
            tahun: years[i],
            target: String(ind.targets[i] ?? '').trim(),
          },
        })
      }
    }

    toast.success('Indikator tersimpan', existingSs.value?.kode ?? '')
    await router.push(`/${route.params.slug}/master-sasaran-strategis?saved=1`)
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
.master-ss-form-page {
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

.form-hero-desc {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
  max-width: 28rem;
  line-height: 1.45;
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

.field-input-error {
  border-color: #f87171;
  background: #fef2f2;
}

.field-error {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: #b91c1c;
}

.field-label-muted {
  color: #94a3b8;
  font-weight: 600;
}

.field-input-muted,
.field-input-auto {
  background: #f1f5f9;
  border-color: #e2e8f0;
  color: #64748b;
  font-weight: 600;
  cursor: default;
  box-shadow: none;
}

.field-input-auto:focus,
.field-input-muted:focus {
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
