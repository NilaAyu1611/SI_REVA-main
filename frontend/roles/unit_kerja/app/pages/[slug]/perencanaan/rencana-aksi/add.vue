<template>
  <div class="planning-ra-form master-ra-form w-full max-w-5xl mx-auto pb-28 space-y-5">
    <KinerjaModuleNotice feature="rencana-aksi" scope="perencanaan" />
    <UnitInputLockBanner
      :scope-key="inputAccessScopeKey"
      :unit-kerja-id="unitKerjaId"
      :unit-label="effectiveUnitLabel"
      :indikator-kinerja-id="form.indikatorKinerjaId"
      context="rencana-aksi"
    />
    <header class="form-page-hero">
      <div class="form-hero-accent" aria-hidden="true" />
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between relative">
        <div class="min-w-0">
          <p class="form-hero-eyebrow">{{ copy.eyebrow }}</p>
          <h1 class="form-hero-title">Tambah · {{ copy.listTitle }}</h1>
          <p class="form-hero-desc">
            {{
              lockedContext
                ? 'Konteks indikator sudah terisi dari master — langsung isi aktivitas rencana aksi.'
                : 'Pilih satu indikator (PK disetujui); unit, SP, dan SK mengikuti otomatis.'
            }}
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

    <PerencanaanRaPaketWorkflowPanel
      v-if="form.indikatorKinerjaId && lockedContext"
      :indikator-kinerja-id="form.indikatorKinerjaId"
      :tahun="formTahun"
      :activity-count="activityCountForPicker"
      :indikator-label="contextSummary?.indikatorLabel ?? ''"
      :list-href="listHrefWithTahun"
      :can-submit-from-here="false"
    />

    <form novalidate @submit.prevent="handleSubmit" class="space-y-5">
      <section v-if="lockedContext && contextSummary" class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand flex flex-wrap items-center justify-between gap-2">
          <h2 class="form-panel-title">Konteks indikator (terintegrasi)</h2>
          <span class="ctx-tahun-badge">Tahun {{ formTahun }}</span>
        </div>
        <dl class="ctx-readonly p-5 grid gap-3 sm:grid-cols-2">
          <div class="ctx-item sm:col-span-2">
            <dt>Indikator kinerja</dt>
            <dd>{{ contextSummary.indikatorLabel }}</dd>
          </div>
          <div class="ctx-item">
            <dt>Unit Eselon II</dt>
            <dd>{{ contextSummary.unit }}</dd>
          </div>
          <div class="ctx-item">
            <dt>Target PK disetujui</dt>
            <dd class="tabular-nums">{{ contextSummary.pkTarget }}</dd>
          </div>
          <div class="ctx-item sm:col-span-2">
            <dt>Sasaran program</dt>
            <dd>{{ contextSummary.spLabel }}</dd>
          </div>
          <div class="ctx-item sm:col-span-2">
            <dt>Sasaran kegiatan (SK)</dt>
            <dd>{{ contextSummary.skLabel }}</dd>
          </div>
        </dl>
        <div v-if="!integratedFromRoute" class="px-5 pb-4">
          <button type="button" class="ctx-change-btn" @click="clearIndikatorContext">Ganti indikator</button>
        </div>
      </section>

      <section v-else class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand">
          <h2 class="form-panel-title">Pilih indikator (PK disetujui · {{ formTahun }})</h2>
        </div>
        <div class="p-5 space-y-4">
          <div v-if="canPickUnit" class="space-y-1.5 max-w-xl">
            <label class="field-label" for="ra-unit">Unit kerja (filter)</label>
            <select id="ra-unit" v-model="form.unit_kerja" class="field-input">
              <option value="">Semua unit saya kelola</option>
              <option v-for="u in unitList" :key="u.id" :value="u.nama">{{ u.nama }}</option>
            </select>
          </div>
          <p v-else-if="loggedUnit" class="text-sm text-slate-600 m-0">
            Unit: <strong>{{ loggedUnit }}</strong>
          </p>

          <div class="space-y-1.5">
            <label class="field-label" for="ra-iku-flat">Indikator kinerja <span class="req">*</span></label>
            <select
              id="ra-iku-flat"
              :value="form.indikatorKinerjaId ?? ''"
              class="field-input"
              :disabled="!flatApprovedIndikatorOptions.length"
              @change="onFlatIndikatorPick($event)"
            >
              <option value="" disabled selected>Pilih indikator — SP &amp; SK mengikuti otomatis</option>
              <option v-for="opt in flatApprovedIndikatorOptions" :key="opt.id" :value="opt.id">
                {{ opt.label }}
              </option>
            </select>
            <p v-if="!flatApprovedIndikatorOptions.length" class="text-xs text-amber-700 m-0">
              Belum ada indikator dengan PK disetujui untuk tahun {{ formTahun }}.
              Verifikasi target di menu <strong>Sasaran Kegiatan</strong> terlebih dahulu.
            </p>
          </div>
        </div>
      </section>

      <section
        class="form-panel overflow-hidden"
        :class="{ 'form-panel-disabled': !form.indikatorKinerjaId }"
      >
        <div class="form-panel-head form-panel-head-brand flex justify-between items-center gap-2">
          <h2 class="form-panel-title">{{ lockedContext ? 'Aktivitas' : 'Langkah 2 · Aktivitas' }}</h2>
          <span class="ind-count">{{ form.rencanaAksiList.length }} baris</span>
        </div>
        <div class="p-5 space-y-5">
          <article v-for="(item, index) in form.rencanaAksiList" :key="index" class="ind-card">
            <header class="ind-card-head">
              <span class="ind-card-badge">{{ activityNo(index) }}</span>
              <span class="ind-card-title">Aktivitas {{ activityNo(index) }}</span>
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

          <button type="button" class="btn-add-row btn-add-row--subtle" @click="addRencanaAksi">
            + Aktivitas {{ nextEmptySlotNo }}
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
          {{ submitting ? 'Menyimpan…' : 'Simpan rencana aksi' }}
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
import {
  parseSasaranKegiatanApiList,
  prepareMasterSasaranKegiatanRows,
  resolveSpIndukDisplay,
  sasaranKegiatanDisplayTitle,
} from '@/utils/masterSasaranKegiatanRows'
import { findMasterSkById } from '@/utils/masterSasaranKegiatanApi'
import { sasaranNamaTanpaKode } from '@/utils/renstraLanOfficial'
import { displaySkIndikatorKode, parseIkskSequenceFromDbKode } from '@/utils/renstraIndikatorKode'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import KinerjaModuleNotice from '@/components/kinerja/KinerjaModuleNotice.vue'
import PerencanaanRaPaketWorkflowPanel from '@/components/kinerja/PerencanaanRaPaketWorkflowPanel.vue'
import UnitInputLockBanner from '@/components/unit/UnitInputLockBanner.vue'
import { useRencanaAksiModule } from '@/composables/useRencanaAksiModule'
import {
  parseRencanaAksiApiList,
  rencanaAksiIndikatorKinerjaId,
} from '@/utils/masterRencanaAksiRows'
import { getLevelPkUsulan } from '@/utils/kinerjaIntegrationStore'
import { hydrateKegiatanPkFromApi } from '@/utils/kegiatanPkUsulanApi'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'

const { copy, routes } = useRencanaAksiModule('perencanaan')

type RaItem = {
  namaAksi: string
}

const router = useRouter()
const route = useRoute()
const toast = useToast()
const submitting = ref(false)
const contextConfirmed = ref(false)
const { authUser, role } = useAuthUser()

const integratedFromRoute = computed(() => {
  const qIku = Number(route.query.indikatorKinerjaId)
  return Number.isFinite(qIku) && qIku > 0
})

const lockedContext = computed(
  () => !!form.indikatorKinerjaId && (integratedFromRoute.value || contextConfirmed.value),
)

const isSuperAdmin = computed(() => role.value?.toLowerCase() === 'super_admin')
const isAdmin = computed(() => role.value?.toLowerCase() === 'admin')
const canPickUnit = computed(() => isSuperAdmin.value || isAdmin.value)

const form = reactive({
  unit_kerja: '',
  sasaranProgramId: null as number | null,
  skId: null as number | null,
  indikatorKinerjaId: null as number | null,
  rencanaAksiList: [{ namaAksi: '' }] as RaItem[],
})

const formTahun = computed(() => {
  const q = Number(route.query.tahun)
  if (Number.isFinite(q) && q >= 2025 && q <= 2029) return q
  return Number(getRenstraDefaultYear())
})

const listHrefWithTahun = computed(
  () => `${routes.value.list}?tahun=${formTahun.value}`,
)

const { data: allRaRows } = useFetch('/api/rencana-aksi', { default: () => [] })

const activityCountForPicker = computed(() => {
  const iku = form.indikatorKinerjaId
  if (!iku) return 0
  let n = 0
  for (const row of parseRencanaAksiApiList(allRaRows.value ?? [])) {
    if (rencanaAksiIndikatorKinerjaId(row) === iku) n++
  }
  return n
})

/** Nomor urut aktivitas di form = lanjutan dari yang sudah ada di tabel (bukan reset ke 1). */
const activitySequenceStart = ref(1)

function syncActivitySequenceStart() {
  const q = Number(route.query.nextAktivitas)
  if (Number.isFinite(q) && q >= 1) {
    activitySequenceStart.value = q
    return
  }
  activitySequenceStart.value = Math.max(1, activityCountForPicker.value + 1)
}

function activityNo(index: number): number {
  return activitySequenceStart.value + index
}

const nextEmptySlotNo = computed(
  () => activitySequenceStart.value + form.rencanaAksiList.length,
)

const { data: unitData } = useFetch('/api/unit-kerja', { default: () => [] })
const { data: skData } = useFetch('/api/sasaran-kegiatan', { default: () => [] })

const unitList = computed(() => unitsForSasaranKegiatan(normalizeUnitList(unitData.value)))

const loggedUnit = computed(() => String(authUser.value?.unit_kerja ?? '').trim())

const unitKerjaId = computed((): number | null => {
  const u = authUser.value
  if (u?.unit_kerja_id != null && Number.isFinite(Number(u.unit_kerja_id))) {
    return Number(u.unit_kerja_id)
  }
  for (const r of u?.roles ?? []) {
    if (r.unit_kerja_id != null && Number.isFinite(Number(r.unit_kerja_id))) {
      return Number(r.unit_kerja_id)
    }
  }
  return null
})

const inputAccessScopeKey = computed(() => `rencana-aksi-${formTahun.value}`)

const preparedSkRows = computed(() =>
  prepareMasterSasaranKegiatanRows(parseSasaranKegiatanApiList(skData.value ?? [])),
)

function activeUnitFilter(): string {
  if (canPickUnit.value) return form.unit_kerja.trim()
  return loggedUnit.value
}

const effectiveUnitLabel = computed(() => activeUnitFilter() || loggedUnit.value)

const flatApprovedIndikatorOptions = computed(() => {
  const unitFilter = activeUnitFilter()
  const tahun = formTahun.value
  const opts: { id: number; label: string; sortKey: string }[] = []
  for (const row of preparedSkRows.value) {
    const ikuId = Number(row.indikatorId ?? row.indikator_id ?? 0)
    const skId = Number(row.id ?? 0)
    if (!ikuId || !skId) continue
    const unit = String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? '').trim()
    if (unitFilter && unit !== unitFilter) continue
    const pk = getLevelPkUsulan('kegiatan', ikuId, tahun)
    if (pk?.status !== 'approved') continue
    const skKode = String(row.kode ?? row.kode_sk ?? `SK-${skId}`)
    const kodeDb = String((row as Record<string, unknown>).kode_iku ?? (row as Record<string, unknown>).kodeIku ?? '')
    const rank = parseIkskSequenceFromDbKode(kodeDb) ?? 1
    const nama = String(row.indikatorNama ?? row.nama_iku ?? '').trim()
    const kode = displaySkIndikatorKode(skKode, kodeDb, rank)
    const skTitle = sasaranNamaTanpaKode(sasaranKegiatanDisplayTitle(row)) || sasaranKegiatanDisplayTitle(row)
    const target = pk.targetDisetujui ?? pk.targetUsulan
    const targetBit = target != null ? ` · PK ${target}` : ''
    opts.push({
      id: ikuId,
      label: `[${skKode}] ${kode}: ${nama}${targetBit}`,
      sortKey: `${unit}|${skKode}|${rank}`,
    })
  }
  opts.sort((a, b) => a.sortKey.localeCompare(b.sortKey, 'id', { numeric: true }))
  return opts.map(({ id, label }) => ({ id, label }))
})

const contextSummary = computed(() => {
  const ikuId = form.indikatorKinerjaId
  if (!ikuId) return null
  const row = preparedSkRows.value.find((r) => Number(r.indikatorId ?? r.indikator_id) === ikuId)
  if (!row) return null
  const skId = Number(row.id ?? 0)
  const skKode = String(row.kode ?? row.kode_sk ?? `SK-${skId}`)
  const kodeDb = String((row as Record<string, unknown>).kode_iku ?? (row as Record<string, unknown>).kodeIku ?? '')
  const rank = parseIkskSequenceFromDbKode(kodeDb) ?? 1
  const nama = String(row.indikatorNama ?? row.nama_iku ?? '').trim()
  const indikatorLabel = `${displaySkIndikatorKode(skKode, kodeDb, rank)}: ${nama}`
  const sp = resolveSpIndukDisplay(row)
  const spLabel = [sp.kode, sp.nama].filter((x) => x && x !== '—').join(' · ') || '—'
  const skTitle = sasaranNamaTanpaKode(sasaranKegiatanDisplayTitle(row)) || sasaranKegiatanDisplayTitle(row)
  const skLabel = `[${skKode}] ${skTitle}`
  const pk = getLevelPkUsulan('kegiatan', ikuId, formTahun.value)
  const pkNum = pk?.targetDisetujui ?? pk?.targetUsulan
  const pkTarget = pkNum != null ? String(pkNum) : '—'
  const unit = String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? form.unit_kerja ?? '—').trim()
  return { indikatorLabel, unit, spLabel, skLabel, pkTarget }
})

function applyIndikatorContext(ikuId: number) {
  const row = preparedSkRows.value.find((r) => Number(r.indikatorId ?? r.indikator_id) === ikuId)
  if (!row) return false
  form.indikatorKinerjaId = ikuId
  form.skId = Number(row.id ?? 0) || null
  const spId = Number(row.spId ?? row.sp_id ?? 0)
  form.sasaranProgramId = spId > 0 ? spId : null
  const unit = String(row.unit_kerja ?? row.unitKerjaNama ?? row.pengampu ?? '').trim()
  if (unit) form.unit_kerja = unit
  contextConfirmed.value = true
  syncActivitySequenceStart()
  return true
}

function onFlatIndikatorPick(event: Event) {
  const raw = (event.target as HTMLSelectElement).value
  const ikuId = Number(raw)
  if (!Number.isFinite(ikuId) || ikuId <= 0) return
  if (!applyIndikatorContext(ikuId)) {
    toast.error('Indikator tidak ditemukan', 'Muat ulang halaman atau pilih indikator lain.')
  }
}

function clearIndikatorContext() {
  form.indikatorKinerjaId = null
  form.skId = null
  form.sasaranProgramId = null
  contextConfirmed.value = false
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
  if (!form.indikatorKinerjaId) return 'Pilih indikator (PK disetujui) terlebih dahulu.'
  if (!form.skId) return 'Konteks SK indikator belum lengkap — muat ulang halaman.'
  const filled = form.rencanaAksiList.filter((i) => i.namaAksi.trim())
  if (!filled.length) return 'Minimal satu rencana aksi wajib diisi.'
  for (let i = 0; i < filled.length; i++) {
    const row = filled[i]!
    const idx = activityNo(form.rencanaAksiList.indexOf(row))
    if (row.namaAksi.trim().length < 10) {
      return `Uraian aktivitas ${idx} terlalu pendek (min. 10 karakter).`
    }
  }
  return null
}

watch(
  () => form.unit_kerja,
  () => {
    if (lockedContext.value) return
    clearIndikatorContext()
  },
)

watch(
  [() => form.indikatorKinerjaId, activityCountForPicker, () => route.query.nextAktivitas],
  () => syncActivitySequenceStart(),
  { immediate: true },
)

function applyRoutePrefill() {
  const qUnit = typeof route.query.unit === 'string' ? route.query.unit : ''
  const qIku = Number(route.query.indikatorKinerjaId)
  if (qUnit) form.unit_kerja = qUnit
  else if (loggedUnit.value && !form.unit_kerja) form.unit_kerja = loggedUnit.value

  if (Number.isFinite(qIku) && qIku > 0) {
    if (applyIndikatorContext(qIku)) return
  }

  const qSk = Number(route.query.skId)
  if (Number.isFinite(qSk) && qSk > 0) {
    const hit = findMasterSkById(skData.value ?? [], qSk)
    if (hit) {
      form.skId = qSk
      form.sasaranProgramId = hit.spId > 0 ? hit.spId : null
      if (!form.unit_kerja) {
        const row = parseSasaranKegiatanApiList(skData.value).find((r) => Number(r.id) === qSk)
        if (row?.unit_kerja) form.unit_kerja = String(row.unit_kerja).trim()
      }
    }
  }
}

onMounted(async () => {
  try {
    await hydrateKegiatanPkFromApi({ tahun: formTahun.value })
  } catch {
    /* cache lokal */
  }
  applyRoutePrefill()
})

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
  try {
    const ikuId = form.indikatorKinerjaId
    for (const item of form.rencanaAksiList.filter((i) => i.namaAksi.trim())) {
      const created = await $fetch<Record<string, unknown>>('/api/rencana-aksi', {
        method: 'POST',
        body: {
          indikatorKinerjaId: ikuId,
          indikatorId: form.skId,
          namaAksi: item.namaAksi.trim(),
          target: 0,
          tw1: 0,
          tw2: 0,
          tw3: 0,
          tw4: 0,
        },
      })
      const createdId = Number(created?.id ?? 0)
      const savedIku = Number(created?.indikatorKinerjaId ?? created?.indikator_kinerja_id ?? 0)
      if (createdId > 0 && ikuId && savedIku !== ikuId) {
        await $fetch('/api/rencana-aksi', {
          method: 'PUT',
          body: { id: createdId, indikatorKinerjaId: ikuId },
        })
      }
    }
    toast.success('Rencana aksi tersimpan')
    const q = new URLSearchParams({ saved: '1', tahun: String(formTahun.value) })
    await router.push(`${routes.value.list}?${q.toString()}`)
  } catch (error: unknown) {
    toast.error('Gagal menyimpan', extractApiErrorMessage(error, 'Terjadi kesalahan.'))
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
  background: #fff;
}
.field-input:disabled {
  background: #f1f5f9;
  cursor: not-allowed;
}
.field-input:not(:disabled) {
  cursor: pointer;
}
textarea.field-input {
  cursor: text;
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
  cursor: pointer;
  background: none;
  border: none;
}
.btn-add-row {
  width: 100%;
  padding: 0.75rem;
  border: 2px dashed #cbd5e1;
  border-radius: 0.5rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  cursor: pointer;
}
.btn-add-row:hover {
  border-color: var(--sv-brand-700, #2c78c8);
  background: var(--sv-brand-50, #f3f8fc);
}
.btn-add-row--subtle {
  width: auto;
  padding: 0.35rem 0;
  border: none;
  background: transparent;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #64748b;
}
.btn-add-row--subtle:hover {
  color: #0f766e;
  background: transparent;
  text-decoration: underline;
}
.form-panel-disabled {
  opacity: 0.55;
  pointer-events: none;
}

.ctx-tahun-badge {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.2rem 0.55rem;
  border-radius: 999px;
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  color: var(--sv-brand-800, #1d5691);
}

.ctx-readonly .ctx-item dt {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #94a3b8;
}

.ctx-readonly .ctx-item dd {
  margin: 0.2rem 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: var(--sv-brand-900, #164a7a);
  line-height: 1.4;
}

.ctx-change-btn {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--sv-brand-700, #2c78c8);
  background: none;
  border: none;
  cursor: pointer;
  text-decoration: underline;
}
</style>
