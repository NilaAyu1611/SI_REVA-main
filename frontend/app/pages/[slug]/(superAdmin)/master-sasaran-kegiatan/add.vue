<template>
  <div class="master-sk-form-page w-full max-w-5xl mx-auto pb-28 space-y-5">
    <header class="form-page-hero">
      <div class="form-hero-accent" aria-hidden="true" />
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between relative">
        <div class="flex gap-4 min-w-0">
          <div class="form-hero-icon" aria-hidden="true">
            <IconClipboardPlus :size="26" stroke-width="1.75" />
          </div>
          <div class="min-w-0">
            <p class="form-hero-eyebrow">Master Sasaran Kegiatan</p>
            <h1 class="form-hero-title">Tambah data</h1>
            <p class="form-hero-desc">
              Renstra LAN · kode SK &amp; SK-n.m otomatis · tambah indikator ke sasaran yang sudah ada tanpa duplikat SK
            </p>
          </div>
        </div>
        <NuxtLink
          :to="`/${route.params.slug}/master-sasaran-kegiatan`"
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
              <IconBuilding :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Unit kerja (Eselon II)</h2>
          </div>
        </div>
        <div class="p-5 space-y-4">
          <div class="space-y-1.5 max-w-xl">
            <label class="field-label" for="sk-unit">Unit pengampu <span class="req">*</span></label>
            <select id="sk-unit" v-model="form.unit_kerja" required class="field-input">
              <option value="" disabled>Pilih unit Eselon II</option>
              <option v-for="u in unitList" :key="u.id" :value="u.nama">{{ u.nama }}</option>
            </select>
          </div>

          <div v-if="form.unit_kerja && skPickOptions.length" class="space-y-1.5">
            <label class="field-label" for="sk-pick">Pilih sasaran kegiatan yang sudah ada (opsional)</label>
            <select
              id="sk-pick"
              v-model="pickedSkId"
              class="field-input"
              @change="onPickExistingSk"
            >
              <option value="">— Ketik kode SK di bawah atau pilih di sini —</option>
              <option v-for="opt in skPickOptions" :key="opt.skId" :value="String(opt.skId)">
                [{{ opt.kode }}] {{ truncate(opt.nama, 72) }} · {{ truncate(opt.spLabel, 40) }}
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
            <h2 class="form-panel-title">Sasaran kegiatan</h2>
          </div>
        </div>
        <div class="p-5 space-y-4">
          <p class="text-xs text-slate-500 leading-relaxed">
            Ketik kode sasaran kegiatan (contoh <span class="font-mono font-semibold">SK.01</span>). Jika sudah ada di unit
            terpilih, teks &amp; induk program terisi otomatis — cukup tambah indikator (mis. SK.01.03). Sasaran baru: pilih
            induk program lalu isi teks sasaran.
          </p>

          <div class="grid gap-4 sm:grid-cols-2">
            <div class="space-y-1.5 max-w-[11rem]">
              <label class="field-label" for="sk-kode">Kode SK <span class="req">*</span></label>
              <input
                id="sk-kode"
                v-model="form.kode_sk"
                type="text"
                required
                maxlength="16"
                class="field-input field-input-kode"
                :class="{ 'field-input-muted': appendToExisting }"
                :placeholder="suggestedNextSkKode !== '—' ? suggestedNextSkKode : 'SK.01'"
                @input="onKodeSkInput"
                @blur="syncExistingSkFromKode"
              />
            </div>
            <div v-if="form.unit_kerja" class="space-y-1.5">
              <label class="field-label field-label-muted">Petunjuk kode (Renstra unit)</label>
              <input
                type="text"
                readonly
                tabindex="-1"
                class="field-input field-input-kode field-input-auto max-w-[11rem]"
                :value="suggestedNextSkKode"
                aria-readonly="true"
              />
            </div>
          </div>

          <p v-if="appendToExisting" class="text-xs text-emerald-800 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2.5 space-y-2">
            <span>
              Mode <strong>tambah indikator</strong> ke
              <span class="font-mono font-semibold">{{ existingSk?.kode }}</span> — sasaran kegiatan tidak diduplikasi.
            </span>
            <span class="block text-slate-600">
              Untuk sasaran baru (mis. <span class="font-mono">{{ suggestedNextSkKode }}</span>), ubah kode SK di atas atau klik tombol di bawah.
            </span>
          </p>

          <div v-if="!appendToExisting" class="space-y-1.5 max-w-2xl">
            <label class="field-label" for="sk-sp">Sasaran program induk <span class="req">*</span></label>
            <select
              id="sk-sp"
              v-model="form.id_sp"
              required
              class="field-input"
              :disabled="!form.unit_kerja"
            >
              <option :value="null" disabled>Pilih sasaran program</option>
              <option v-for="sp in sasaranProgramOptions" :key="sp.id" :value="sp.id">
                [{{ sp.kode }}]{{ sp.unitLabel ? ` · ${truncate(sp.unitLabel, 36)}` : '' }} —
                {{ truncate(sp.text, 72) }}
              </option>
            </select>
          </div>

          <div v-else class="space-y-1.5">
            <label class="field-label">Sasaran program induk</label>
            <input
              type="text"
              readonly
              class="field-input field-input-muted"
              :value="form.sp_induk_label"
            />
          </div>

          <div class="space-y-1.5">
            <label class="field-label" for="sk-teks">Teks sasaran kegiatan <span class="req">*</span></label>
            <textarea
              id="sk-teks"
              v-model="form.sasaran_kegiatan_text"
              required
              rows="3"
              :readonly="appendToExisting"
              :class="appendToExisting ? 'bg-slate-50 text-slate-700 resize-none' : 'resize-y'"
              class="field-input min-h-[4.5rem]"
              placeholder="Uraian sasaran kegiatan unit (Renstra LAN)"
            />
          </div>

          <button
            v-if="appendToExisting || pickedSkId"
            type="button"
            class="btn-brand-soft rounded-lg px-3 py-2 text-xs font-semibold w-full sm:w-auto"
            @click="clearExistingSkMode"
          >
            Batal — buat sasaran kegiatan baru ({{ suggestedNextSkKode }})
          </button>
        </div>
      </section>

      <section class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand flex items-center justify-between gap-2">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconChartBar :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Indikator kinerja kegiatan (SK-n.m)</h2>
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
                <label class="field-label field-label-muted">Kode IK (otomatis)</label>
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
                  placeholder="Uraian indikator kinerja sasaran kegiatan"
                />
              </div>
              <div class="space-y-1.5 max-w-sm">
                <label class="field-label">Satuan <span class="req">*</span></label>
                <input
                  v-model="ind.satuan"
                  type="text"
                  required
                  class="field-input"
                  placeholder="Persentase, Indeks, Nilai, …"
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
            @click="router.push(`/${route.params.slug}/master-sasaran-kegiatan`)"
          >
            Batal
          </button>
          <button type="submit" :disabled="submitting" class="btn-page-primary rounded-lg btn-primary-lg shadow-sm">
            {{ submitting ? 'Menyimpan…' : appendToExisting ? 'Simpan indikator baru' : 'Simpan ke master' }}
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
import { normalizeUnitList, unitsForSasaranKegiatan } from '@/utils/sasaranUnitFilter'
import { filterSasaranProgramForSkUnit } from '@/utils/sasaranCascadeLinking'
import { displaySkIndikatorKode, parseIkskSequenceFromDbKode } from '@/utils/renstraIndikatorKode'
import { formatRenstraSasaranKode } from '@/utils/renstraLanOfficial'
import {
  filterAndDedupeSpDropdownForSkInduk,
  mapSpDropdownOptionsWithLocalKode,
} from '@/utils/masterSasaranProgramApi'
import { isInvalidFormKegiatanIndikatorName } from '@/utils/masterSasaranKegiatanRows'
import {
  findMasterSkById,
  findMasterSkByKode,
  listSkOptionsForUnit,
  suggestNextLocalSkLabelForUnit,
  type MasterSkFormHit,
} from '@/utils/masterSasaranKegiatanApi'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'

type IndFormRow = {
  kode: string
  nama: string
  satuan: string
  targets: string[]
}

const toast = useToast()
const router = useRouter()
const route = useRoute()
const submitting = ref(false)
const formMessage = ref({ ok: false, text: '' })
const { yearOptionsNumeric: renstraYears } = useRenstraPeriodScope()
const pickedSkId = ref('')

function newIndRow(): IndFormRow {
  return { kode: '', nama: '', satuan: '', targets: ['', '', '', '', ''] }
}

const form = reactive({
  unit_kerja: '',
  kode_sk: '',
  id_sp: null as number | null,
  sp_induk_label: '',
  sasaran_kegiatan_text: '',
  indikatorList: [newIndRow()] as IndFormRow[],
})

const { data: unitData } = useFetch('/api/unit-kerja', { default: () => [] })
const unitList = computed(() => unitsForSasaranKegiatan(normalizeUnitList(unitData.value)))
const allUnits = computed(() => normalizeUnitList(unitData.value))

const { data: spData } = useFetch('/api/sasaran-program', { default: () => [] })
const { data: skFlatData, refresh: refreshSkFlat } = useFetch('/api/sasaran-kegiatan', {
  default: () => [],
})

const existingSk = ref<MasterSkFormHit | null>(null)
const appendToExisting = computed(() => existingSk.value != null)
const masterIkCodesDb = ref<string[]>([])
let skKodeProgrammatic = false

function applySuggestedSkKodeForNewSasaran() {
  if (!form.unit_kerja.trim()) {
    form.kode_sk = ''
    return
  }
  skKodeProgrammatic = true
  form.kode_sk = suggestNextLocalSkLabelForUnit(skFlatData.value ?? [], form.unit_kerja)
  skKodeProgrammatic = false
}

const skPickOptions = computed(() =>
  form.unit_kerja.trim() ? listSkOptionsForUnit(skFlatData.value ?? [], form.unit_kerja) : [],
)

const suggestedNextSkKode = computed(() => {
  if (!form.unit_kerja.trim()) return '—'
  return suggestNextLocalSkLabelForUnit(skFlatData.value ?? [], form.unit_kerja)
})

const selectedSkUnit = computed(() => unitList.value.find((u) => u.nama === form.unit_kerja))

const sasaranProgramOptions = computed(() => {
  const source = Array.isArray(spData.value) ? spData.value : (spData.value as { data?: unknown[] })?.data || []
  const seen = new Set<number>()
  const mapped = (source as Record<string, unknown>[])
    .filter((item) => {
      const idVal = Number(item.id ?? item.spId)
      if (!idVal || seen.has(idVal)) return false
      seen.add(idVal)
      return true
    })
    .map((item) => ({
      id: Number(item.id ?? item.spId),
      kode: String(item.kodeSp ?? item.kode ?? '-'),
      text: String(item.namaSp ?? item.sasaran_program_text ?? ''),
      unitKerjaId: item.unitKerjaId ?? item.unit_kerja_id ?? null,
    }))
  const filtered = filterSasaranProgramForSkUnit(mapped, selectedSkUnit.value, allUnits.value)
  const scoped = filterAndDedupeSpDropdownForSkInduk(filtered, source, allUnits.value)
  return mapSpDropdownOptionsWithLocalKode(scoped, source, allUnits.value)
})

function truncate(s: string, max: number): string {
  const t = String(s || '').trim()
  if (t.length <= max) return t
  return `${t.slice(0, max - 1)}…`
}

function normalizeKodeSkInput(kode: string): string {
  return formatRenstraSasaranKode('SK', kode, undefined) || kode.trim().toUpperCase()
}

async function reloadMasterIkCodes() {
  masterIkCodesDb.value = []
  if (!existingSk.value?.skId) return
  try {
    const rows = await $fetch<{ kode?: string; kode_iku?: string }[]>(
      `/api/indikator-kinerja?sk_id=${existingSk.value.skId}`,
    )
    masterIkCodesDb.value = (rows || [])
      .map((r) => String(r.kode ?? r.kode_iku ?? '').trim())
      .filter(Boolean)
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
  const skKode = form.kode_sk.trim() || existingSk.value?.kode || suggestedNextSkKode.value || 'SK.01'
  let max = 0
  for (const k of usedIkCodesBeforeRow(rowIndex)) {
    const n = parseIkskSequenceFromDbKode(k)
    if (n != null) max = Math.max(max, n)
  }
  return displaySkIndikatorKode(skKode, null, max + 1)
}

function refreshAutoIkCodes() {
  form.indikatorList.forEach((ind, idx) => {
    ind.kode = suggestIkForRow(idx)
  })
}

function applyExistingHit(hit: MasterSkFormHit) {
  existingSk.value = hit
  skKodeProgrammatic = true
  form.kode_sk = hit.kode
  skKodeProgrammatic = false
  form.sasaran_kegiatan_text = hit.nama
  form.sp_induk_label = hit.spLabel
  if (hit.spId > 0) form.id_sp = hit.spId
  pickedSkId.value = String(hit.skId)
}

function onKodeSkInput() {
  if (skKodeProgrammatic || !existingSk.value) return
  const norm = normalizeKodeSkInput(form.kode_sk)
  if (norm && norm !== existingSk.value.kode) {
    pickedSkId.value = ''
    existingSk.value = null
    form.sp_induk_label = ''
    masterIkCodesDb.value = []
    refreshAutoIkCodes()
  }
}

async function syncExistingSkFromKode() {
  form.kode_sk = normalizeKodeSkInput(form.kode_sk)
  const kode = form.kode_sk.trim()
  if (!kode || !form.unit_kerja.trim()) {
    existingSk.value = null
    pickedSkId.value = ''
    masterIkCodesDb.value = []
    refreshAutoIkCodes()
    return
  }
  const suggested = suggestNextLocalSkLabelForUnit(skFlatData.value ?? [], form.unit_kerja).toUpperCase()
  if (kode.toUpperCase() === suggested) {
    existingSk.value = null
    pickedSkId.value = ''
    masterIkCodesDb.value = []
    refreshAutoIkCodes()
    return
  }
  await refreshSkFlat()
  const hit = findMasterSkByKode(skFlatData.value ?? [], form.unit_kerja, kode)
  if (hit) {
    applyExistingHit(hit)
    await reloadMasterIkCodes()
  } else {
    existingSk.value = null
    pickedSkId.value = ''
    masterIkCodesDb.value = []
  }
  refreshAutoIkCodes()
}

function onPickExistingSk() {
  const id = Number(pickedSkId.value)
  if (!Number.isFinite(id) || id <= 0) {
    clearExistingSkMode()
    return
  }
  const hit = findMasterSkById(skFlatData.value ?? [], id)
  if (hit) {
    applyExistingHit(hit)
    void reloadMasterIkCodes().then(refreshAutoIkCodes)
  }
}

function clearExistingSkMode() {
  existingSk.value = null
  pickedSkId.value = ''
  masterIkCodesDb.value = []
  form.sasaran_kegiatan_text = ''
  form.sp_induk_label = ''
  form.id_sp = null
  applySuggestedSkKodeForNewSasaran()
  refreshAutoIkCodes()
}

watch(
  () => form.unit_kerja,
  async () => {
    pickedSkId.value = ''
    existingSk.value = null
    masterIkCodesDb.value = []
    form.sasaran_kegiatan_text = ''
    form.sp_induk_label = ''
    if (form.id_sp) {
      const ok = sasaranProgramOptions.value.some((sp) => sp.id === Number(form.id_sp))
      if (!ok) form.id_sp = null
    }
    await refreshSkFlat()
    applySuggestedSkKodeForNewSasaran()
    refreshAutoIkCodes()
  },
)

onMounted(async () => {
  const qUnit = typeof route.query.unit === 'string' ? route.query.unit : ''
  const qKode =
    typeof route.query.kodeSk === 'string'
      ? route.query.kodeSk
      : typeof route.query.kode === 'string'
        ? route.query.kode
        : ''
  const qSkId = Number(route.query.skId)
  if (qUnit) form.unit_kerja = qUnit
  if (qKode) form.kode_sk = normalizeKodeSkInput(qKode)
  await refreshSkFlat()
  if (Number.isFinite(qSkId) && qSkId > 0) {
    const hit = findMasterSkById(skFlatData.value ?? [], qSkId)
    if (hit) {
      if (!form.unit_kerja) {
        const row = (Array.isArray(skFlatData.value) ? skFlatData.value : []).find(
          (r: { id?: number }) => Number(r.id) === qSkId,
        ) as { unit_kerja?: string } | undefined
        if (row?.unit_kerja) form.unit_kerja = String(row.unit_kerja).trim()
      }
      applyExistingHit(hit)
      await reloadMasterIkCodes()
    }
  } else if (form.kode_sk.trim() && form.unit_kerja.trim()) {
    await syncExistingSkFromKode()
  } else if (form.unit_kerja.trim()) {
    applySuggestedSkKodeForNewSasaran()
    refreshAutoIkCodes()
  } else {
    refreshAutoIkCodes()
  }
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

function validateForm(): string | null {
  if (!form.unit_kerja.trim()) return 'Unit kerja wajib dipilih.'
  if (!form.kode_sk.trim()) return 'Kode SK wajib diisi (contoh: SK.01).'
  if (!appendToExisting.value && form.unit_kerja.trim()) {
    const dup = findMasterSkByKode(skFlatData.value ?? [], form.unit_kerja, form.kode_sk.trim())
    if (dup) {
      return `Kode ${form.kode_sk.trim()} sudah dipakai di unit ini. Pilih sasaran di dropdown opsional untuk menambah indikator saja.`
    }
  }
  if (!appendToExisting.value && !form.id_sp) return 'Sasaran program induk wajib dipilih untuk sasaran baru.'
  if (!form.sasaran_kegiatan_text.trim()) return 'Teks sasaran kegiatan wajib diisi.'

  const filled = form.indikatorList.filter((ind) => ind.nama.trim())
  if (!filled.length) return 'Minimal satu indikator kinerja wajib diisi.'

  for (let i = 0; i < filled.length; i++) {
    const ind = filled[i]
    if (!ind.nama.trim()) return `Nama indikator ${i + 1} wajib diisi.`
    if (isInvalidFormKegiatanIndikatorName(ind.nama)) {
      return `Nama indikator ${i + 1} wajib diisi (min. 3 karakter, bukan placeholder uji seperti "test" atau "coba").`
    }
    if (!ind.satuan.trim()) return `Satuan indikator ${i + 1} wajib diisi.`
    for (let t = 0; t < 5; t++) {
      if (String(ind.targets[t] ?? '').trim() === '') {
        return `Target tahun ${renstraYears.value[t]} pada indikator ${i + 1} wajib diisi.`
      }
    }
  }
  return null
}

function parseTargetNumber(raw: string | number | undefined): string {
  const s = String(raw ?? '').trim().replace(',', '.')
  if (!s) throw new Error('Target kosong')
  const n = Number(s)
  if (!Number.isFinite(n)) throw new Error(`Target tidak valid: ${s}`)
  return String(n)
}

function parseCreatedId(res: unknown): number | null {
  if (!res || typeof res !== 'object') return null
  const o = res as Record<string, unknown>
  const nested = o.data
  if (nested && typeof nested === 'object' && (nested as Record<string, unknown>).id != null) {
    return Number((nested as Record<string, unknown>).id)
  }
  if (o.id != null) return Number(o.id)
  return null
}

async function rollbackPartialSave(skId: number | null, indikatorIds: number[], createdNewSk: boolean) {
  for (const indId of [...indikatorIds].reverse()) {
    try {
      await $fetch(`/api/indikator-kinerja/${indId}`, { method: 'DELETE' })
    } catch {
      /* best effort */
    }
  }
  if (createdNewSk && skId != null) {
    try {
      await $fetch(`/api/sasaran-kegiatan/${skId}`, { method: 'DELETE' })
    } catch {
      /* best effort */
    }
  }
}

const submitData = async () => {
  if (submitting.value) return
  formMessage.value = { ok: false, text: '' }
  if (appendToExisting.value) {
    await syncExistingSkFromKode()
    await reloadMasterIkCodes()
    refreshAutoIkCodes()
  } else {
    existingSk.value = null
    refreshAutoIkCodes()
  }

  const validationError = validateForm()
  if (validationError) {
    formMessage.value = { ok: false, text: validationError }
    toast.error('Data belum lengkap', validationError)
    return
  }

  submitting.value = true
  let skId: number | null = existingSk.value?.skId ?? null
  let createdNewSk = false
  const createdIndIds: number[] = []

  try {
    if (!skId) {
      createdNewSk = true
      const skResponse = await $fetch<unknown>('/api/sasaran-kegiatan', {
        method: 'POST',
        body: {
          sp_id: form.id_sp,
          nama_sk: form.sasaran_kegiatan_text.trim(),
          pengampu: form.unit_kerja.trim(),
        },
      })
      skId = parseCreatedId(skResponse)
      if (!skId) throw new Error('Gagal mendapatkan ID sasaran kegiatan baru.')
    }

    const indicators = form.indikatorList.filter((ind) => ind.nama.trim())

    for (const ind of indicators) {
      const indResponse = await $fetch<unknown>('/api/indikator-kinerja', {
        method: 'POST',
        body: {
          sk_id: skId,
          nama_iku: ind.nama.trim(),
          satuan: ind.satuan.trim(),
        },
      })
      const indId = parseCreatedId(indResponse)
      if (!indId) throw new Error(`Gagal menyimpan indikator: ${ind.nama.slice(0, 40)}…`)
      createdIndIds.push(indId)

      for (let i = 0; i < 5; i++) {
        await $fetch('/api/target-indikator', {
          method: 'POST',
          body: {
            idIku: indId,
            tahun: renstraYears.value[i],
            targetNilai: parseTargetNumber(ind.targets[i]),
          },
        })
      }
    }

    toast.success(
      appendToExisting.value ? 'Indikator tersimpan' : 'Data tersimpan',
      appendToExisting.value
        ? 'Indikator kinerja kegiatan baru berhasil ditambahkan.'
        : 'Master sasaran kegiatan berhasil ditambahkan.',
    )
    await router.push(`/${route.params.slug}/master-sasaran-kegiatan?saved=1`)
  } catch (error: unknown) {
    await rollbackPartialSave(createdNewSk ? skId : null, createdIndIds, createdNewSk)
    const msg = extractApiErrorMessage(error, 'Terjadi kesalahan saat menyimpan.')
    formMessage.value = { ok: false, text: msg }
    toast.error('Gagal menyimpan', msg)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.master-sk-form-page {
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
  color: var(--sv-brand-900, #164a7a);
}

.form-hero-desc {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
  line-height: 1.45;
  max-width: 36rem;
}

.form-panel {
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
}

.form-panel-head {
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

.field-label-muted {
  color: #94a3b8;
  font-weight: 600;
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

.field-input-auto {
  background: #f1f5f9;
  border-color: #e2e8f0;
  color: #64748b;
  font-weight: 600;
  cursor: default;
  box-shadow: none;
}

.ind-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  overflow: hidden;
  background: #fafbfc;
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

.ind-card-body {
  padding: 1rem 1.25rem 1.25rem;
}

.ind-remove {
  font-size: 0.75rem;
  font-weight: 600;
  color: #dc2626;
  padding: 0.35rem 0.65rem;
  border-radius: 0.375rem;
  border: 1px solid #fecaca;
  background: #fff;
}

.ind-remove:hover {
  background: #fef2f2;
}

.btn-add-row {
  display: flex;
  width: 100%;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 0.75rem;
  font-size: 0.875rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
  border: 2px dashed var(--sv-brand-100, #cbdeec);
  border-radius: 0.625rem;
  background: var(--sv-brand-50, #f3f8fc);
}

.btn-add-row:hover {
  border-color: var(--sv-brand-700, #2c78c8);
  background: #fff;
}

.target-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}

.target-table {
  width: 100%;
  min-width: 20rem;
  border-collapse: collapse;
  font-size: 0.8125rem;
}

.target-table th {
  padding: 0.5rem;
  font-weight: 700;
  color: #64748b;
  background: #f8fafc;
}

.target-table td {
  padding: 0.35rem;
}

.target-input {
  width: 100%;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  padding: 0.4rem;
  text-align: center;
  font-weight: 600;
}

.form-footer-actions-only {
  display: flex;
  justify-content: flex-end;
  gap: 0.75rem;
  flex-wrap: wrap;
}

.alert-banner {
  border-radius: 0.5rem;
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
}

.alert-error {
  border: 1px solid #fecaca;
  background: #fef2f2;
  color: #991b1b;
}

.alert-ok {
  border: 1px solid #bbf7d0;
  background: #f0fdf4;
  color: #166534;
}
</style>
