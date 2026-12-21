<template>
  <div class="master-sp-form-page w-full max-w-5xl mx-auto pb-28 space-y-5">
    <header class="form-page-hero">
      <div class="form-hero-accent" aria-hidden="true" />
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between relative">
        <div class="flex gap-4 min-w-0">
          <div class="form-hero-icon" aria-hidden="true">
            <IconPencil :size="26" stroke-width="1.75" />
          </div>
          <div class="min-w-0">
            <p class="form-hero-eyebrow">Master Sasaran Program</p>
            <h1 class="form-hero-title">{{ pageTitle }}</h1>
            <p class="form-hero-sub">{{ pageSubtitle }}</p>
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

    <div v-if="!spId" class="form-panel p-8 text-center text-sm text-slate-600">
      Parameter tidak valid. Buka halaman dari daftar master sasaran program.
    </div>

    <div v-else-if="loading" class="form-panel p-16 text-center">
      <div
        class="w-10 h-10 mx-auto rounded-full border-4 border-slate-100 border-t-[var(--sv-brand-700,#2c78c8)] animate-spin"
      />
      <p class="mt-4 text-sm text-slate-500">Memuat data…</p>
    </div>

    <div v-else-if="loadError" class="alert-banner alert-error" role="alert">
      {{ loadError }}
    </div>

    <form v-else novalidate @submit.prevent="handleSubmit" class="space-y-5">
      <p v-if="indikatorEditMode" class="edit-focus-banner" role="status">
        Anda mengubah indikator <strong>{{ form.ind_kode || '—' }}</strong>
        — {{ form.ind_nama || '…' }}
        <span class="edit-focus-id">(database ID {{ form.ind_program_id }})</span>
      </p>

      <section class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconBuilding :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">
              {{ indikatorEditMode ? 'Konteks indikator (hanya baca)' : 'Unit & keterkaitan strategis' }}
            </h2>
          </div>
        </div>
        <div v-if="indikatorEditMode" class="p-5 space-y-3">
          <p class="edit-konteks-hint">
            Dari daftar master Anda memilih <strong>satu baris indikator</strong>. Unit, sasaran program, dan
            keterkaitan SS <strong>tidak bisa diubah</strong> di layar ini — aman dari salah pilih.
          </p>
          <dl class="edit-konteks-dl">
            <div v-for="row in konteksRows" :key="row.label" class="edit-konteks-row">
              <dt>{{ row.label }}</dt>
              <dd>{{ row.value }}</dd>
            </div>
          </dl>
        </div>
        <div v-else class="p-5 space-y-4">
          <div class="space-y-1.5 max-w-xl">
            <label class="field-label" for="edit-sp-unit">Unit kerja (Eselon I)</label>
            <select
              id="edit-sp-unit"
              v-model="form.unit_kerja"
              required
              class="field-input field-input-muted"
              disabled
            >
              <option value="" disabled>Pilih unit kerja</option>
              <option v-for="u in unitList" :key="u.id" :value="u.nama">{{ u.nama }}</option>
            </select>
          </div>
          <div class="space-y-1.5">
            <label class="field-label" for="edit-sp-ss">Sasaran strategis induk</label>
            <select id="edit-sp-ss" v-model="form.id_ss" required class="field-input field-input-muted" disabled>
              <option :value="null" disabled>Pilih sasaran strategis</option>
              <option v-for="ss in sasaranStrategisOptions" :key="ss.id" :value="ss.id">
                [{{ ss.kode }}] {{ ss.sasaranText }}
              </option>
            </select>
          </div>
          <div class="space-y-1.5">
            <label class="field-label" for="edit-sp-is">Indikator kinerja SS</label>
            <select
              id="edit-sp-is"
              v-model="form.id_is"
              class="field-input"
              :class="indikatorEditMode ? 'field-input-muted' : ''"
              :disabled="indikatorEditMode"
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
          <div class="space-y-1.5 max-w-[11rem]">
            <label class="field-label" for="edit-sp-kode">Kode SP</label>
            <input
              id="edit-sp-kode"
              v-model="form.kode_sp"
              type="text"
              readonly
              class="field-input field-input-kode field-input-muted"
            />
          </div>
          <div class="space-y-1.5">
            <label class="field-label" for="edit-sp-teks">Teks sasaran program</label>
            <textarea
              id="edit-sp-teks"
              v-model="form.sasaran_program_text"
              required
              rows="3"
              :readonly="indikatorEditMode"
              class="field-input min-h-[4.5rem] resize-y"
              :class="indikatorEditMode ? 'bg-slate-50 text-slate-700 resize-none' : ''"
            />
          </div>
          <p v-if="!indikatorEditMode" class="text-xs text-slate-500">
            Instansi terkait diisi per indikator program (IKSP) pada bagian indikator.
          </p>
        </div>
      </section>

      <section v-if="indikatorEditMode" class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconChartBar :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Indikator kinerja program</h2>
          </div>
        </div>
        <div class="p-5 space-y-4">
          <div class="space-y-1.5 max-w-[14rem]">
            <label class="field-label field-label-muted">Kode IK</label>
            <input
              :value="form.ind_kode"
              type="text"
              readonly
              class="field-input field-input-kode field-input-auto"
            />
          </div>
          <div class="space-y-1.5">
            <label class="field-label" for="edit-ind-instansi">Instansi terkait (IKSP)</label>
            <textarea
              id="edit-ind-instansi"
              v-model="form.ind_instansi_terkait"
              rows="2"
              class="field-input resize-y min-h-[2.75rem]"
              placeholder="Pisahkan dengan koma"
            />
          </div>
          <div class="space-y-1.5">
            <label class="field-label" for="edit-ind-nama">Nama indikator <span class="req">*</span></label>
            <textarea
              id="edit-ind-nama"
              v-model="form.ind_nama"
              required
              rows="3"
              class="field-input"
            />
          </div>
          <div class="space-y-1.5 max-w-md">
            <label class="field-label" for="edit-ind-satuan">Satuan <span class="req">*</span></label>
            <input
              id="edit-ind-satuan"
              v-model="form.satuan"
              type="text"
              required
              autocomplete="off"
              class="field-input"
              placeholder="Persentase atau Nilai"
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
                        v-model="form.targets[ti]"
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
      </section>

      <p v-else class="edit-sp-ind-hint" role="status">
        Untuk mengubah <strong>nama indikator</strong>, target, atau satuan IKSP, buka
        <strong>Ubah</strong> dari baris indikator di daftar master (bukan ikon edit sasaran program).
      </p>

      <footer class="form-footer">
        <p class="form-footer-note">Periksa kembali sebelum menyimpan ke master.</p>
        <div class="form-footer-actions">
          <button
            type="button"
            class="form-footer-btn form-footer-btn--ghost"
            @click="router.push(`/${route.params.slug}/master-sasaran-program`)"
          >
            Batal
          </button>
          <button type="submit" :disabled="submitting" class="form-footer-btn form-footer-btn--primary">
            <IconLoader2 v-if="submitting" :size="18" stroke-width="2" class="form-footer-btn__spin" aria-hidden="true" />
            <IconDeviceFloppy v-else :size="18" stroke-width="2" aria-hidden="true" />
            <span>{{ submitting ? 'Menyimpan…' : 'Simpan perubahan' }}</span>
          </button>
        </div>
      </footer>
    </form>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { reactive, ref, computed, onMounted } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import {
  IconArrowLeft,
  IconBuilding,
  IconChartBar,
  IconDeviceFloppy,
  IconLoader2,
  IconPencil,
  IconTarget,
} from '@tabler/icons-vue'
import { useToast } from '#imports'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import { normalizeUnitList, unitsForSasaranProgram } from '@/utils/sasaranUnitFilter'
import {
  listRegisteredMasterSs,
  mapIndikatorStrategisSelectOptions,
} from '@/utils/sasaranStrategisApi'
import { isJunkProgramIndikatorName } from '@/utils/masterSasaranProgramRows'
import { formatRenstraSasaranKode, officialSpKodeFromGroupKey, canonicalSpGroupKey } from '@/utils/renstraLanOfficial'
import { displaySpIndikatorKode } from '@/utils/renstraIndikatorKode'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const { yearOptionsNumeric: renstraYears } = useRenstraPeriodScope()

const spId = computed(() => {
  const n = Number(route.query.id)
  return Number.isFinite(n) && n > 0 ? n : 0
})
const indId = computed(() => {
  const n = Number(route.query.indId)
  return Number.isFinite(n) && n > 0 ? n : 0
})

const indikatorEditMode = computed(() => indId.value > 0)

const pageTitle = computed(() =>
  indikatorEditMode.value ? 'Ubah indikator program' : 'Ubah data',
)

const pageSubtitle = computed(() =>
  indikatorEditMode.value
    ? 'Hanya baris indikator yang Anda pilih di daftar. Kode SP, unit, dan keterkaitan SS tidak diubah di sini.'
    : 'Perbarui sasaran program dan indikator terkait.',
)

const konteksSnapshot = reactive({
  ss: '—',
  ikss: '—',
})

const konteksRows = computed(() => [
  { label: 'Unit kerja (Eselon I)', value: form.unit_kerja.trim() || '—' },
  { label: 'Sasaran strategis induk', value: konteksSnapshot.ss },
  { label: 'Indikator kinerja SS', value: konteksSnapshot.ikss },
  { label: 'Kode sasaran program', value: form.kode_sp.trim() || '—' },
  { label: 'Teks sasaran program', value: form.sasaran_program_text.trim() || '—' },
])

const loading = ref(true)
const loadError = ref('')
const submitting = ref(false)

const { data: unitListRaw } = useFetch('/api/unit-kerja', { default: () => [] })
const unitList = computed(() => unitsForSasaranProgram(normalizeUnitList(unitListRaw.value)))
const { data: ssData } = useFetch('/api/sasaran-strategis', { default: () => [] })

const form = reactive({
  id_ss: null as number | null,
  id_is: null as number | null,
  unit_kerja: '',
  kode_sp: '',
  sasaran_program_text: '',
  ind_instansi_terkait: '',
  ind_program_id: 0,
  ind_kode: '',
  ind_nama: '',
  satuan: '',
  targets: ['', '', '', '', ''] as string[],
})

const sasaranStrategisOptions = computed(() =>
  listRegisteredMasterSs(ssData.value ?? []).map((ss) => ({
    id: ss.ssId,
    kode: ss.kode,
    sasaranText: ss.sasaranText,
  })),
)

const indikatorStrategisOptions = ref<{ id: number; nama: string; kode?: string }[]>([])

async function loadIkssOptions(ssId: number) {
  try {
    const data = await $fetch<{ id: number; nama: string; kode?: string }[]>(
      `/api/indikator-strategis?sasaranStrategisId=${ssId}`,
    )
    const ssHit = sasaranStrategisOptions.value.find((s) => s.id === ssId)
    indikatorStrategisOptions.value = mapIndikatorStrategisSelectOptions(data || [], ssHit?.kode)
  } catch {
    indikatorStrategisOptions.value = []
  }
}

function parseTargetNumber(raw: string | number | undefined): number {
  const s = String(raw ?? '').trim().replace(',', '.')
  if (!s) throw new Error('Target kosong')
  const n = Number(s)
  if (!Number.isFinite(n)) throw new Error(`Target tidak valid: ${s}`)
  return n
}

function validateForm(): string | null {
  if (!indikatorEditMode.value) {
    if (!form.sasaran_program_text.trim()) return 'Teks sasaran program wajib diisi.'
    return null
  }
  if (!form.ind_nama.trim()) return 'Nama indikator wajib diisi.'
  if (isJunkProgramIndikatorName(form.ind_nama)) return 'Nama indikator tidak valid.'
  if (!form.satuan.trim()) return 'Satuan wajib diisi.'
  for (let i = 0; i < 5; i++) {
    if (String(form.targets[i] ?? '').trim() === '') {
      return `Target tahun ${renstraYears.value[i]} wajib diisi.`
    }
  }
  return null
}

onMounted(async () => {
  if (!spId.value) {
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    const spMeta = await $fetch<Record<string, unknown>>(`/api/sasaran-program/${spId.value}`)
    let url = `/api/sasaran-program?id=${spId.value}`
    if (indId.value) url += `&indId=${indId.value}`
    const raw = await $fetch<Record<string, unknown> | Record<string, unknown>[]>(url)
    const item = (Array.isArray(raw) ? raw[0] : raw) as Record<string, unknown> | undefined
    if (!item) {
      loadError.value = 'Data tidak ditemukan.'
      return
    }

    const rowIndId = Number(item.indikatorId ?? item.indikator_id ?? 0)
    if (indId.value && rowIndId !== indId.value) {
      loadError.value = 'Indikator program tidak ditemukan.'
      return
    }

    form.id_ss =
      Number(spMeta.ssId ?? spMeta.ss_id ?? item.ssId ?? item.ss_id ?? 0) || null
    form.id_is =
      Number(spMeta.ikssId ?? spMeta.ikss_id ?? item.ikssId ?? item.ikss_id ?? 0) || null
    form.unit_kerja = String(item.unit_kerja ?? item.unitKerjaNama ?? item.pengampu ?? '').trim()
    const unitForKey = form.unit_kerja
    const groupKey = canonicalSpGroupKey(item, unitForKey)
    form.kode_sp =
      officialSpKodeFromGroupKey(groupKey) ||
      formatRenstraSasaranKode('SP', String(item.kode ?? item.kode_sp ?? ''), undefined)
    form.sasaran_program_text = String(item.sasaran_program_text ?? item.namaSp ?? item.nama_sp ?? '').trim()
    form.ind_instansi_terkait = String(
      item.instansiTerkait ?? item.instansi_terkait ?? item.indikatorInstansiTerkait ?? '',
    ).trim()
    form.ind_program_id = rowIndId || indId.value
    const kodeDb = String(item.kode_iku ?? item.indikatorKode ?? '').trim()
    form.ind_kode = displaySpIndikatorKode(form.kode_sp, kodeDb, 1)
    form.ind_nama = String(item.indikatorNama ?? item.indikator_nama ?? '').trim()
    form.satuan = String(item.satuan ?? item.indikatorSatuan ?? '').trim()
    form.targets = renstraYears.value.map((_, i) => String(item[`target_${i + 1}`] ?? '').trim())

    const ssKode = String(item.ssKode ?? item.ss_kode ?? '').trim()
    const ssNama = String(
      item.ssNama ?? item.ss_nama ?? item.sasaranStrategisText ?? item.nama_ss ?? '',
    ).trim()
    konteksSnapshot.ss =
      ssKode && ssNama ? `[${ssKode}] ${ssNama}` : ssNama || ssKode || '—'
    konteksSnapshot.ikss =
      String(item.isNama ?? item.ikssNama ?? item.indikatorStrategisNama ?? '').trim() ||
      'Belum dihubungkan ke IKSS'

    if (form.id_ss) await loadIkssOptions(form.id_ss)
    if (form.id_is) {
      const hit = indikatorStrategisOptions.value.find((o) => o.id === form.id_is)
      if (hit?.nama) {
        konteksSnapshot.ikss = hit.kode ? `[${hit.kode}] ${hit.nama}` : hit.nama
      }
    }
  } catch {
    loadError.value = 'Gagal memuat data.'
  } finally {
    loading.value = false
  }
})

const handleSubmit = async () => {
  if (submitting.value) return
  const err = validateForm()
  if (err) {
    toast.error('Data belum lengkap', err)
    return
  }
  submitting.value = true
  try {
    if (!indikatorEditMode.value) {
      const body: Record<string, unknown> = {
        nama_sp: form.sasaran_program_text.trim(),
      }
      if (form.id_is != null && form.id_is > 0) body.is_id = form.id_is
      else body.is_id = null
      await $fetch(`/api/sasaran-program/${spId.value}`, { method: 'PUT', body })
    } else {
      if (!form.ind_program_id) {
        toast.error('Gagal menyimpan', 'Indikator program tidak ditemukan. Buka ulang dari daftar master.')
        return
      }
      const instansi = form.ind_instansi_terkait.trim()
      await $fetch('/api/indikator-program', {
        method: 'PUT',
        body: {
          id: form.ind_program_id,
          nama: form.ind_nama.trim(),
          satuan: form.satuan.trim(),
          instansi_terkait: instansi,
        },
      })

      for (let i = 0; i < renstraYears.value.length; i++) {
        await $fetch('/api/target-indikator-program', {
          method: 'POST',
          body: {
            indikatorId: form.ind_program_id,
            tahun: renstraYears.value[i],
            target: parseTargetNumber(form.targets[i]),
          },
        })
      }
    }

    toast.success('Perubahan tersimpan')
    await router.push(`/${route.params.slug}/master-sasaran-program?saved=1`)
  } catch (error: unknown) {
    toast.error('Gagal menyimpan', extractApiErrorMessage(error, 'Terjadi kesalahan saat menyimpan.'))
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

.form-hero-sub {
  margin: 0.35rem 0 0;
  max-width: 36rem;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: #64748b;
}

.edit-focus-banner {
  margin: 0;
  padding: 0.75rem 1rem;
  font-size: 0.875rem;
  line-height: 1.45;
  color: #164a7a;
  background: linear-gradient(90deg, var(--sv-brand-50, #f3f8fc), #fff);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.625rem;
}

.edit-focus-id {
  color: #64748b;
  font-size: 0.8125rem;
}

.edit-konteks-hint {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #475569;
}

.edit-konteks-dl {
  margin: 0;
  display: grid;
  gap: 0.65rem;
}

.edit-konteks-row {
  display: grid;
  gap: 0.2rem;
}

@media (min-width: 640px) {
  .edit-konteks-row {
    grid-template-columns: 11.5rem 1fr;
    gap: 0.75rem;
    align-items: baseline;
  }
}

.edit-konteks-row dt {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
}

.edit-konteks-row dd {
  margin: 0;
  font-size: 0.875rem;
  line-height: 1.45;
  color: #0f172a;
  word-break: break-word;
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
  padding: 0.5rem 0.35rem;
  font-weight: 700;
  color: #64748b;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
}

.target-table td {
  padding: 0.35rem;
  border-bottom: 1px solid #f1f5f9;
}

.target-input {
  width: 100%;
  min-width: 3.25rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  padding: 0.4rem 0.35rem;
  text-align: center;
  font-size: 0.8125rem;
  font-weight: 600;
}

.target-input:focus {
  outline: none;
  border-color: var(--sv-brand-700, #2c78c8);
}

.form-footer {
  position: sticky;
  bottom: 0.75rem;
  z-index: 10;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem 1rem;
  margin-top: 0.5rem;
  padding: 0.875rem 1.125rem;
  background: linear-gradient(180deg, rgb(255 255 255 / 0.92) 0%, #fff 55%);
  backdrop-filter: blur(10px);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
  box-shadow:
    0 4px 24px rgb(29 86 145 / 0.08),
    0 1px 0 rgb(255 255 255 / 0.8) inset;
}

.form-footer-note {
  margin: 0;
  flex: 1 1 12rem;
  min-width: 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #64748b;
}

.form-footer-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-left: auto;
}

.form-footer-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: 2.625rem;
  padding: 0.5rem 1.125rem;
  border-radius: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.25;
  letter-spacing: 0.01em;
  white-space: nowrap;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease,
    box-shadow 0.15s ease,
    transform 0.1s ease;
}

.form-footer-btn:active:not(:disabled) {
  transform: translateY(1px);
}

.form-footer-btn--ghost {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
}

.form-footer-btn--ghost:hover {
  border-color: var(--sv-brand-100, #cbdeec);
  background: var(--sv-brand-50, #f3f8fc);
  color: var(--sv-brand-900, #164a7a);
}

.form-footer-btn--primary {
  border: 1px solid var(--sv-brand-800, #1d5691);
  background: linear-gradient(180deg, var(--sv-brand-700, #2c78c8) 0%, var(--sv-brand-800, #1d5691) 100%);
  color: #fff;
  box-shadow: 0 2px 10px rgb(29 86 145 / 0.28);
}

.form-footer-btn--primary:hover:not(:disabled) {
  border-color: var(--sv-brand-900, #164a7a);
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #164a7a) 100%);
  box-shadow: 0 4px 14px rgb(29 86 145 / 0.35);
}

.form-footer-btn--primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
  box-shadow: none;
}

.form-footer-btn__spin {
  animation: form-footer-spin 0.85s linear infinite;
}

@keyframes form-footer-spin {
  to {
    transform: rotate(360deg);
  }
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

.edit-sp-ind-hint {
  margin: 0;
  padding: 0.75rem 1rem;
  font-size: 0.8125rem;
  line-height: 1.5;
  color: #475569;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
}
</style>
