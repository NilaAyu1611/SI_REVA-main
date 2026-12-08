<template>
  <SuperAdminRencanaAksiAdd v-if="isSuperAdmin" />
  <div v-else class="master-ra-form w-full max-w-5xl mx-auto pb-28 space-y-5">
    <KinerjaModuleNotice feature="rencana-aksi" scope="master" />
    <header class="form-page-hero">
      <div class="form-hero-accent" aria-hidden="true" />
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between relative">
        <div class="min-w-0">
          <p class="form-hero-eyebrow">{{ copy.eyebrow }}</p>
          <h1 class="form-hero-title">Tambah · {{ copy.listTitle }}</h1>
          <p class="form-hero-desc">
            Unit Eselon II → sasaran program → sasaran kegiatan (SK) → uraian aktivitas (Renstra LAN)
          </p>
        </div>
        <NuxtLink
          :to="routes.list"
          class="btn-brand-soft rounded-xl px-4 py-2.5 text-sm shrink-0"
        >
          <IconArrowLeft :size="18" />
          Kembali ke daftar
        </NuxtLink>
      </div>
    </header>

    <form novalidate @submit.prevent="handleSubmit" class="space-y-5">
      <section class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand">
          <h2 class="form-panel-title">1. Unit &amp; rantai sasaran kegiatan</h2>
        </div>
        <div class="p-5 space-y-4">
          <div class="space-y-1.5 max-w-xl">
            <label class="field-label" for="ra-unit">Unit kerja (Eselon II) <span class="req">*</span></label>
            <select id="ra-unit" v-model="form.unit_kerja" required class="field-input" :disabled="unitLocked">
              <option value="" disabled>Pilih unit</option>
              <option v-for="u in unitList" :key="u.id" :value="u.nama">{{ u.nama }}</option>
            </select>
          </div>
          <div class="space-y-1.5 max-w-xl">
            <label class="field-label" for="ra-tahun">Tahun aktivitas <span class="req">*</span></label>
            <select id="ra-tahun" v-model.number="activityYear" required class="field-input">
              <option v-for="year in [2025, 2026, 2027, 2028, 2029]" :key="year" :value="year">{{ year }}</option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label class="field-label" for="ra-sp">Sasaran program induk <span class="req">*</span></label>
            <select
              id="ra-sp"
              v-model="form.sasaranProgramId"
              required
              class="field-input"
              :disabled="!form.unit_kerja"
            >
              <option :value="null" disabled>Pilih sasaran program</option>
              <option v-for="sp in sasaranProgramOptions" :key="sp.id" :value="sp.id">
                [{{ sp.kode }}] {{ truncate(sp.text, 88) }}
              </option>
            </select>
          </div>

          <div class="space-y-1.5">
            <label class="field-label" for="ra-sk">Sasaran kegiatan (SK) <span class="req">*</span></label>
            <select
              id="ra-sk"
              v-model="form.skId"
              required
              class="field-input"
              :disabled="!form.sasaranProgramId"
            >
              <option :value="null" disabled>Pilih sasaran kegiatan</option>
              <option v-for="sk in sasaranKegiatanOptions" :key="sk.id" :value="sk.id">
                [{{ sk.kode }}] {{ truncate(sk.nama, 88) }}
              </option>
            </select>
            <p v-if="form.unit_kerja && !sasaranProgramOptions.length" class="text-xs text-amber-700">
              Unit ini belum punya sasaran kegiatan di master — lengkapi
              <NuxtLink
                :to="`/${route.params.slug}/master-sasaran-kegiatan/add?unit=${encodeURIComponent(form.unit_kerja)}`"
                class="font-semibold underline"
              >
                Master Sasaran Kegiatan
              </NuxtLink>
              terlebih dahulu.
            </p>
            <p v-else-if="form.sasaranProgramId && !sasaranKegiatanOptions.length" class="text-xs text-amber-700">
              Tidak ada SK untuk sasaran program ini — pilih program lain atau periksa master sasaran kegiatan.
            </p>
          </div>

          <div class="space-y-1.5">
            <label class="field-label" for="ra-iku">
              Indikator kinerja (SK.n) <span class="req">*</span>
            </label>
            <select
              id="ra-iku"
              v-model="form.indikatorKinerjaId"
              required
              class="field-input"
              :disabled="!form.skId || !indikatorKinerjaOptions.length"
            >
              <option :value="null" disabled>Pilih indikator kinerja</option>
              <option v-for="opt in indikatorKinerjaOptions" :key="opt.id" :value="opt.id">
                {{ opt.label }}
              </option>
            </select>
            <p v-if="form.skId && !indikatorKinerjaOptions.length" class="text-xs text-amber-700 m-0">
              SK ini belum punya indikator di master — lengkapi
              <NuxtLink :to="`/${route.params.slug}/master-sasaran-kegiatan`" class="font-semibold underline">
                Master Sasaran Kegiatan
              </NuxtLink>
              .
            </p>
            <p v-else class="text-xs text-slate-500 m-0 leading-relaxed">
              Wajib agar aktivitas tampil di menu <strong>Perencanaan → Rencana Aksi</strong> unit pengampu (terhubung
              ke SK.01.01 / SK.01.02, bukan hanya kartu master Super Admin).
            </p>
          </div>
        </div>
      </section>

      <section class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand flex justify-between items-center gap-2">
          <h2 class="form-panel-title">2. Rencana aksi</h2>
          <span class="ind-count">{{ form.rencanaAksiList.length }} baris</span>
        </div>
        <div class="p-5 space-y-5">
          <article v-for="(item, index) in form.rencanaAksiList" :key="index" class="ind-card">
            <header class="ind-card-head">
              <span class="ind-card-badge">{{ Number(index) + 1 }}</span>
              <span class="ind-card-title">Aktivitas {{ Number(index) + 1 }}</span>
              <button
                v-if="form.rencanaAksiList.length > 1"
                type="button"
                class="ind-remove"
                @click="requestRemoveRencanaAksi(Number(index))"
              >
                Hapus
              </button>
            </header>
            <div class="ind-card-body space-y-4">
              <div class="space-y-1.5">
                <label class="field-label">Uraian rencana aksi / aktivitas <span class="req">*</span></label>
                <textarea
                  v-model="item.namaAksi"
                  rows="4"
                  required
                  class="field-input resize-y min-h-[5rem]"
                  placeholder="Deskripsi aktivitas operasional (Renstra)…"
                />
              </div>
            </div>
          </article>

          <button type="button" class="btn-add-row" @click="addRencanaAksi">
            <IconPlus :size="18" />
            Tambah baris rencana aksi
          </button>
        </div>
      </section>

      <footer class="flex justify-end gap-3 flex-wrap">
        <button type="button" class="btn-brand-soft rounded-lg px-4 py-2.5 text-sm" @click="router.push(routes.list)">
          Batal
        </button>
        <button
          type="submit"
          :disabled="submitting || !form.skId || !form.indikatorKinerjaId"
          class="btn-page-primary rounded-lg px-5 py-2.5 text-sm"
        >
          {{ submitting ? 'Menyimpan…' : 'Simpan ke master' }}
        </button>
      </footer>
    </form>

    <MasterConfirmDialog
      v-model:open="removeDialog.open"
      title="Hapus baris rencana aksi?"
      :message="removeDialog.message"
      hint="Baris yang dihapus belum tersimpan ke master jika Anda belum menekan Simpan."
      confirm-text="Ya, hapus baris"
      :loading="removeDialog.loading"
      @confirm="confirmRemoveRencanaAksi"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, reactive, ref, watch, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { IconArrowLeft, IconPlus } from '@tabler/icons-vue'
import { useToast } from '#imports'
import { useAuthUser } from '~/composables/useAuthUser'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import { normalizeUnitList, unitsForSasaranKegiatan } from '@/utils/sasaranUnitFilter'
import { parseSasaranKegiatanApiList, prepareMasterSasaranKegiatanRows } from '@/utils/masterSasaranKegiatanRows'
import { findMasterSkById } from '@/utils/masterSasaranKegiatanApi'
import {
  buildSasaranProgramOptionsForUnitSk,
  buildSkSelectOptionsForUnitSp,
} from '@/utils/renstraFormCascade'
import { displaySkIndikatorKode, parseIkskSequenceFromDbKode } from '@/utils/renstraIndikatorKode'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import KinerjaModuleNotice from '@/components/kinerja/KinerjaModuleNotice.vue'
import { useRencanaAksiModule } from '@/composables/useRencanaAksiModule'
import { buildRaKegiatanCreateBody } from '@/utils/rencanaAksiCreateBody'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { requireRaScopedApi } from '@/utils/raScopedApiCapability'
import SuperAdminRencanaAksiAdd from '@/components/superadmin/SuperAdminRencanaAksiAdd.vue'

const { copy, routes } = useRencanaAksiModule('master')

type RaItem = {
  namaAksi: string
}

const router = useRouter()
const route = useRoute()
const toast = useToast()
const requestedYear = Number(route.query.tahun)
const activityYear = ref([2025, 2026, 2027, 2028, 2029].includes(requestedYear)
  ? requestedYear : Number(getRenstraDefaultYear()))
const submitting = ref(false)
const { authUser, role } = useAuthUser()
const isSuperAdmin = computed(() => role.value?.toLowerCase() === 'super_admin')

const form = reactive({
  unit_kerja: '',
  sasaranProgramId: null as number | null,
  skId: null as number | null,
  indikatorKinerjaId: null as number | null,
  rencanaAksiList: [{ namaAksi: '' }] as RaItem[],
})

const { data: unitData } = useFetch('/api/unit-kerja', { default: () => [] })
const { data: spData } = useFetch('/api/sasaran-program', { default: () => [] })
const { data: skData } = useFetch('/api/sasaran-kegiatan', { default: () => [] })

const unitList = computed(() => unitsForSasaranKegiatan(normalizeUnitList(unitData.value)))

const isUserOnly = computed(() => role.value?.toLowerCase() === 'unit_kerja')
const unitLocked = computed(() => isUserOnly.value && !!loggedUnit.value)
const loggedUnit = computed(() => String(authUser.value?.unit_kerja ?? '').trim())

const preparedSkRows = computed(() =>
  prepareMasterSasaranKegiatanRows(parseSasaranKegiatanApiList(skData.value ?? [])),
)

/** Hanya SP yang sudah punya SK di unit terpilih (selaras master sasaran kegiatan). */
const sasaranProgramOptions = computed(() =>
  buildSasaranProgramOptionsForUnitSk(spData.value, skData.value, form.unit_kerja),
)

const sasaranKegiatanOptions = computed(() => {
  const opts = buildSkSelectOptionsForUnitSp(skData.value, form.unit_kerja, form.sasaranProgramId)
  return opts.map((o) => ({ id: o.skId, kode: o.kode, nama: o.nama }))
})

const skKodeForForm = computed(() => {
  if (!form.skId) return 'SK-1'
  return findMasterSkById(skData.value ?? [], form.skId)?.kode ?? 'SK-1'
})

const indikatorKinerjaOptions = computed(() => {
  if (!form.skId) return []
  const skKode = skKodeForForm.value
  const hits: Array<{ id: number; label: string; rank: number }> = []
  for (const row of preparedSkRows.value) {
    if (Number(row.id) !== Number(form.skId)) continue
    const indId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    if (!indId) continue
    const kodeDb = String((row as Record<string, unknown>).kode_iku ?? (row as Record<string, unknown>).kodeIku ?? '')
    const rank = parseIkskSequenceFromDbKode(kodeDb) ?? hits.length + 1
    const nama = String(row.indikatorNama ?? row.nama_iku ?? '').trim()
    if (!nama) continue
    const label = `${displaySkIndikatorKode(skKode, kodeDb, rank)}: ${nama}`
    if (!hits.some((h) => h.id === indId)) hits.push({ id: indId, label, rank })
  }
  hits.sort((a, b) => a.rank - b.rank || a.label.localeCompare(b.label, 'id'))
  return hits
})

function truncate(s: string, max: number) {
  const t = String(s || '').trim()
  return t.length <= max ? t : `${t.slice(0, max - 1)}…`
}

function addRencanaAksi() {
  form.rencanaAksiList.push({ namaAksi: '' })
}

const removeDialog = reactive({
  open: false,
  loading: false,
  index: -1,
  message: '',
})

function raRowHasContent(item: RaItem) {
  return item.namaAksi.trim() !== ''
}

function requestRemoveRencanaAksi(index: number) {
  if (form.rencanaAksiList.length <= 1) {
    toast.error('Tidak dapat dihapus', 'Minimal satu baris rencana aksi harus ada.')
    return
  }
  const item = form.rencanaAksiList[index]
  if (!item || !raRowHasContent(item)) {
    form.rencanaAksiList.splice(index, 1)
    return
  }
  const label = item.namaAksi.trim()
  removeDialog.index = index
  removeDialog.message = label
    ? `Hapus aktivitas «${label.length > 72 ? `${label.slice(0, 72)}…` : label}» dari formulir?`
    : 'Hapus baris rencana aksi dari formulir?'
  removeDialog.open = true
}

function confirmRemoveRencanaAksi() {
  if (removeDialog.index < 0) return
  form.rencanaAksiList.splice(removeDialog.index, 1)
  removeDialog.open = false
  removeDialog.index = -1
}

function validate(): string | null {
  if (!form.unit_kerja.trim()) return 'Unit kerja wajib dipilih.'
  if (!form.sasaranProgramId) return 'Sasaran program wajib dipilih.'
  if (!form.skId) return 'Sasaran kegiatan (SK) wajib dipilih.'
  if (!form.indikatorKinerjaId) return 'Indikator kinerja (SK.n) wajib dipilih agar tersinkron ke Perencanaan unit.'
  const filled = form.rencanaAksiList.filter((i) => i.namaAksi.trim())
  if (!filled.length) return 'Minimal satu rencana aksi wajib diisi.'
  for (let i = 0; i < filled.length; i++) {
    const row = filled[i]!
    const idx = form.rencanaAksiList.indexOf(row) + 1
    if (row.namaAksi.trim().length < 10) {
      return `Uraian rencana aksi baris ${idx} terlalu pendek (min. 10 karakter).`
    }
  }
  return null
}

watch(
  () => form.unit_kerja,
  () => {
    form.sasaranProgramId = null
    form.skId = null
    form.indikatorKinerjaId = null
  },
)

watch(
  () => form.sasaranProgramId,
  () => {
    form.skId = null
    form.indikatorKinerjaId = null
  },
)

watch(
  () => form.skId,
  () => {
    form.indikatorKinerjaId = null
  },
)

watch(indikatorKinerjaOptions, (opts) => {
  if (!opts.length) return
  if (form.indikatorKinerjaId && opts.some((o) => Number(o.id) === Number(form.indikatorKinerjaId))) return
  if (opts.length === 1) form.indikatorKinerjaId = Number(opts[0]!.id)
})

watch(sasaranProgramOptions, (opts) => {
  if (!opts.length) return
  if (form.sasaranProgramId && !opts.some((sp) => Number(sp.id) === Number(form.sasaranProgramId))) {
    form.sasaranProgramId = null
    form.skId = null
  }
  if (!form.sasaranProgramId && opts.length === 1) {
    form.sasaranProgramId = Number(opts[0]!.id)
  }
})

watch(sasaranKegiatanOptions, (opts) => {
  if (!form.skId || !opts.length) return
  if (!opts.some((sk) => Number(sk.id) === Number(form.skId))) {
    form.skId = null
  }
  if (!form.skId && opts.length === 1) {
    form.skId = Number(opts[0]!.id)
  }
})

function applyRoutePrefill() {
  const qUnit = typeof route.query.unit === 'string' ? route.query.unit : ''
  const qSk = Number(route.query.skId)
  const qSp = Number(route.query.spId)
  const qIku = Number(route.query.indikatorKinerjaId)
  if (qUnit) form.unit_kerja = qUnit
  else if (loggedUnit.value && !form.unit_kerja) form.unit_kerja = loggedUnit.value

  if (Number.isFinite(qSk) && qSk > 0) {
    const hit = findMasterSkById(skData.value ?? [], qSk)
    if (hit) {
      form.skId = qSk
      if (!form.unit_kerja) {
        const row = parseSasaranKegiatanApiList(skData.value).find((r) => Number(r.id) === qSk)
        if (row?.unit_kerja) form.unit_kerja = String(row.unit_kerja).trim()
      }
      form.sasaranProgramId = hit.spId > 0 ? hit.spId : null
      return
    }
  }
  if (Number.isFinite(qSp) && qSp > 0) form.sasaranProgramId = qSp
  if (Number.isFinite(qIku) && qIku > 0) form.indikatorKinerjaId = qIku
}

onMounted(() => applyRoutePrefill())

watch(
  () => skData.value,
  () => applyRoutePrefill(),
  { once: true },
)

const handleSubmit = async () => {
  const err = validate()
  if (err) {
    toast.error('Data belum lengkap', err)
    return
  }
  submitting.value = true
  let saved = 0
  try {
    const unitId = Number(normalizeUnitList(unitData.value).find((unit) => unit.nama === form.unit_kerja.trim())?.id)
    if (!Number.isInteger(unitId) || unitId <= 0) throw new Error('Unit kerja belum diketahui.')
    await requireRaScopedApi()
    for (const item of form.rencanaAksiList.filter((i) => i.namaAksi.trim())) {
      await $fetch('/api/rencana-aksi', {
        method: 'POST',
        body: buildRaKegiatanCreateBody(
          Number(form.skId),
          Number(form.indikatorKinerjaId),
          item.namaAksi.trim(),
          unitId,
          activityYear.value,
        ),
      })
      saved++
      form.rencanaAksiList = form.rencanaAksiList.filter((i) => i !== item)
    }
    toast.success('Rencana aksi tersimpan')
    await router.push(`${routes.value.list}?saved=1`)
  } catch (error: unknown) {
    toast.error('Gagal menyimpan', `${saved} aktivitas tersimpan. ${extractApiErrorMessage(error, 'Terjadi kesalahan.')}`)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.form-page-hero {
  position: relative;
  overflow: hidden;
  padding: 1.25rem 1.375rem;
  background: linear-gradient(118deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 55%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
}
.form-hero-accent {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 4px;
  background: var(--sv-brand-700, #2c78c8);
  border-radius: 0.75rem 0 0 0.75rem;
}
.form-hero-eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 700;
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
.form-panel-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--sv-brand-900, #164a7a);
}
.field-label {
  display: block;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
}
.field-label-muted {
  color: #94a3b8;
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
}
.ind-count {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
}
.ind-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  overflow: hidden;
}
.ind-card-head {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}
.ind-card-badge {
  width: 1.5rem;
  height: 1.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 999px;
  background: var(--sv-brand-700, #2c78c8);
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
}
.ind-card-title {
  flex: 1;
  font-size: 0.875rem;
  font-weight: 700;
}
.ind-card-body {
  padding: 1rem;
}
.ind-remove {
  font-size: 0.75rem;
  color: #dc2626;
  font-weight: 600;
}
.btn-add-row {
  width: 100%;
  padding: 0.75rem;
  border: 2px dashed #cbd5e1;
  border-radius: 0.5rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
}
.iksk-preview-box {
  padding: 0.75rem 1rem;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
</style>
