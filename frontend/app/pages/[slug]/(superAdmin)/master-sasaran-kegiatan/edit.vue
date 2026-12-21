<template>
  <div class="master-sk-form-page w-full max-w-5xl mx-auto pb-28 space-y-5">
    <header class="form-page-hero">
      <div class="form-hero-accent" aria-hidden="true" />
      <div class="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between relative">
        <div class="flex gap-4 min-w-0">
          <div class="form-hero-icon" aria-hidden="true">
            <IconPencil :size="26" stroke-width="1.75" />
          </div>
          <div class="min-w-0">
            <p class="form-hero-eyebrow">Master Sasaran Kegiatan</p>
            <h1 class="form-hero-title">{{ pageTitle }}</h1>
            <p v-if="indikatorEditMode" class="form-hero-sub">{{ pageSubtitle }}</p>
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

    <div v-if="!skId" class="form-panel p-8 text-center text-sm text-slate-600">
      Parameter tidak valid. Buka halaman dari daftar master sasaran kegiatan.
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
        <span class="edit-focus-id">(database ID {{ form.ind_kinerja_id }})</span>
      </p>

      <section class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconBuilding :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Unit &amp; induk program</h2>
          </div>
        </div>
        <div class="p-5 space-y-4">
          <div class="space-y-1.5 max-w-xl">
            <label class="field-label" for="edit-sk-unit">Unit kerja (Eselon II)</label>
            <input
              id="edit-sk-unit"
              v-model="form.unit_kerja"
              type="text"
              readonly
              class="field-input field-input-muted"
            />
          </div>
          <div class="space-y-1.5 max-w-2xl">
            <label class="field-label" for="edit-sk-sp">Sasaran program induk <span class="req">*</span></label>
            <select id="edit-sk-sp" v-model.number="form.id_sp" required class="field-input">
              <option :value="null" disabled>Pilih sasaran program</option>
              <option v-for="sp in sasaranProgramOptions" :key="sp.id" :value="sp.id">
                [{{ sp.kode }}]{{ sp.unitLabel ? ` · ${truncateSpLabel(sp.unitLabel, 36)}` : '' }} —
                {{ truncateSpLabel(sp.text, 72) }}
              </option>
            </select>
            <p v-if="originalSpId != null && form.id_sp !== originalSpId" class="text-xs text-amber-800 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
              Induk program diubah — posisi SK di pohon cascading kinerja akan mengikuti SP yang baru setelah disimpan.
            </p>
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
          <div class="space-y-1.5 max-w-[11rem]">
            <label class="field-label" for="edit-sk-kode">Kode SK</label>
            <input
              id="edit-sk-kode"
              v-model="form.kode_sk"
              type="text"
              readonly
              class="field-input field-input-kode field-input-muted"
            />
          </div>
          <div class="space-y-1.5">
            <label class="field-label" for="edit-sk-teks">Teks sasaran kegiatan</label>
            <textarea
              id="edit-sk-teks"
              v-model="form.sasaran_kegiatan_text"
              required
              rows="3"
              readonly
              class="field-input min-h-[4.5rem] bg-slate-50 text-slate-700 resize-none"
            />
          </div>
        </div>
      </section>

      <section class="form-panel overflow-hidden">
        <div class="form-panel-head form-panel-head-brand">
          <div class="form-panel-head-inner">
            <span class="form-panel-icon" aria-hidden="true">
              <IconChartBar :size="18" stroke-width="2" />
            </span>
            <h2 class="form-panel-title">Indikator kinerja kegiatan</h2>
          </div>
        </div>
        <div class="p-5 space-y-4">
          <div class="space-y-1.5 max-w-[14rem]">
            <label class="field-label field-label-muted">Kode IK</label>
            <input :value="form.ind_kode" type="text" readonly class="field-input field-input-kode field-input-auto" />
          </div>
          <div class="space-y-1.5">
            <label class="field-label" for="edit-ind-nama">Nama indikator <span class="req">*</span></label>
            <textarea id="edit-ind-nama" v-model="form.ind_nama" required rows="3" class="field-input" />
          </div>
          <div class="space-y-1.5 max-w-sm">
            <label class="field-label" for="edit-ind-satuan">Satuan <span class="req">*</span></label>
            <input id="edit-ind-satuan" v-model="form.satuan" type="text" required class="field-input" />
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

      <footer class="form-footer">
        <p class="form-footer-note">Periksa kembali sebelum menyimpan ke master.</p>
        <div class="form-footer-actions">
          <button
            type="button"
            class="form-footer-btn form-footer-btn--ghost"
            @click="router.push(`/${route.params.slug}/master-sasaran-kegiatan`)"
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
import { isInvalidFormKegiatanIndikatorName, spIndukLabel } from '@/utils/masterSasaranKegiatanRows'
import { buildLocalSkDisplayBySkId } from '@/utils/masterSasaranKegiatanApi'
import { normalizeUnitList, unitsForSasaranKegiatan } from '@/utils/sasaranUnitFilter'
import { filterSasaranProgramForSkUnit } from '@/utils/sasaranCascadeLinking'
import {
  filterAndDedupeSpDropdownForSkInduk,
  buildLocalSpDisplayBySpId,
  mapSpDropdownOptionsWithLocalKode,
} from '@/utils/masterSasaranProgramApi'
import {
  displaySkIndikatorKode,
  parseIkskSequenceFromDbKode,
} from '@/utils/renstraIndikatorKode'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'

const router = useRouter()
const route = useRoute()
const toast = useToast()
const { yearOptionsNumeric: renstraYears } = useRenstraPeriodScope()

const skId = computed(() => {
  const n = Number(route.query.id)
  return Number.isFinite(n) && n > 0 ? n : 0
})
const indId = computed(() => {
  const n = Number(route.query.indId)
  return Number.isFinite(n) && n > 0 ? n : 0
})

const indikatorEditMode = computed(() => indId.value > 0)
const pageTitle = computed(() => (indikatorEditMode.value ? 'Ubah indikator kegiatan' : 'Ubah data'))
const pageSubtitle = computed(
  () =>
    'Ubah indikator di bawah. Sasaran program induk bisa dikoreksi jika sebelumnya salah terhubung (memengaruhi cascading kinerja).',
)

const loading = ref(true)
const loadError = ref('')
const submitting = ref(false)

const originalSpId = ref<number | null>(null)

const { data: unitData } = useFetch('/api/unit-kerja', { default: () => [] })
const { data: spData } = useFetch('/api/sasaran-program', { default: () => [] })
const unitList = computed(() => unitsForSasaranKegiatan(normalizeUnitList(unitData.value)))
const allUnits = computed(() => normalizeUnitList(unitData.value))
const selectedSkUnit = computed(() => unitList.value.find((u) => u.nama === form.unit_kerja))
const localSpDisplayBySpId = computed(() => {
  const source = Array.isArray(spData.value) ? spData.value : (spData.value as { data?: unknown[] })?.data || []
  return buildLocalSpDisplayBySpId(source, allUnits.value)
})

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
      kode: String(item.kodeSp ?? item.kode ?? item.kode_sp ?? '-'),
      text: String(item.namaSp ?? item.sasaran_program_text ?? item.nama_sp ?? ''),
      unitKerjaId: item.unitKerjaId ?? item.unit_kerja_id ?? null,
    }))
  const filtered = filterSasaranProgramForSkUnit(mapped, selectedSkUnit.value, allUnits.value)
  const scoped = filterAndDedupeSpDropdownForSkInduk(filtered, source, allUnits.value)
  let options = mapSpDropdownOptionsWithLocalKode(scoped, source, allUnits.value)
  if (form.id_sp && !options.some((sp) => sp.id === form.id_sp)) {
    options = [
      {
        id: form.id_sp,
        kode: '—',
        text: form.sp_induk || `Sasaran program (ID ${form.id_sp})`,
        unitKerjaId: null,
        unitLabel: '',
      },
      ...options,
    ]
  }
  return options
})

function truncateSpLabel(s: string, max: number): string {
  const t = String(s || '').trim()
  if (t.length <= max) return t
  return `${t.slice(0, max - 1)}…`
}

const form = reactive({
  unit_kerja: '',
  id_sp: null as number | null,
  sp_induk: '',
  kode_sk: '',
  sasaran_kegiatan_text: '',
  ind_kinerja_id: 0,
  ind_kode: '',
  ind_nama: '',
  satuan: '',
  targets: ['', '', '', '', ''] as string[],
})

function parseTargetNumber(raw: string | number | undefined): number {
  const s = String(raw ?? '').trim().replace(',', '.')
  if (!s) throw new Error('Target kosong')
  const n = Number(s)
  if (!Number.isFinite(n)) throw new Error(`Target tidak valid: ${s}`)
  return n
}

function validateForm(): string | null {
  if (!form.id_sp) return 'Sasaran program induk wajib dipilih.'
  if (!form.ind_nama.trim()) return 'Nama indikator wajib diisi.'
  if (isInvalidFormKegiatanIndikatorName(form.ind_nama)) {
    return 'Nama indikator wajib diisi (min. 3 karakter, bukan placeholder uji).'
  }
  if (!form.satuan.trim()) return 'Satuan wajib diisi.'
  for (let i = 0; i < 5; i++) {
    if (String(form.targets[i] ?? '').trim() === '') {
      return `Target tahun ${renstraYears.value[i]} wajib diisi.`
    }
  }
  return null
}

onMounted(async () => {
  if (!skId.value) {
    loading.value = false
    return
  }
  loading.value = true
  loadError.value = ''
  try {
    let url = `/api/sasaran-kegiatan?id=${skId.value}`
    if (indId.value) url += `&indId=${indId.value}`
    const raw = await $fetch<Record<string, unknown> | Record<string, unknown>[]>(url)
    const item = (Array.isArray(raw) ? raw[0] : raw) as Record<string, unknown> | undefined
    if (!item) {
      loadError.value = 'Data tidak ditemukan.'
      return
    }

    const rowIndId = Number(item.indikatorId ?? item.indikator_id ?? 0)
    if (indId.value && rowIndId !== indId.value) {
      loadError.value = 'Indikator kegiatan tidak ditemukan.'
      return
    }

    form.unit_kerja = String(item.unit_kerja ?? item.unitKerjaNama ?? '').trim()
    const spIdLoaded = Number(item.spId ?? item.sp_id ?? 0) || null
    form.id_sp = spIdLoaded
    originalSpId.value = spIdLoaded
    form.sp_induk = spIndukLabel(item as Record<string, unknown>, localSpDisplayBySpId.value)
    const skFlat = await $fetch<unknown[]>('/api/sasaran-kegiatan')
    const localSk = buildLocalSkDisplayBySkId(skFlat).get(skId.value)?.kode
    form.kode_sk =
      localSk ||
      String(item.kode ?? item.kode_sk ?? '').trim() ||
      `SK-${Number(item.nomorUrut ?? skId.value) || skId.value}`
    form.sasaran_kegiatan_text = String(
      item.sasaran_kegiatan_text ?? item.sasaranText ?? item.nama_sk ?? '',
    ).trim()
    form.ind_kinerja_id = rowIndId || indId.value
    const kodeDb = String(item.kode_iku ?? item.kodeIku ?? '').trim()
    let urutInSk = 1
    try {
      const ikRows = await $fetch<{ id?: number; kode?: string; kode_iku?: string }[]>(
        `/api/indikator-kinerja?sk_id=${skId.value}`,
      )
      const sorted = [...(ikRows || [])].sort(
        (a, b) =>
          (parseIkskSequenceFromDbKode(String(a.kode ?? a.kode_iku ?? '')) ?? 9999) -
          (parseIkskSequenceFromDbKode(String(b.kode ?? b.kode_iku ?? '')) ?? 9999),
      )
      const idx = sorted.findIndex((r) => Number(r.id) === form.ind_kinerja_id)
      if (idx >= 0) urutInSk = idx + 1
    } catch {
      /* urut default 1 */
    }
    form.ind_kode = displaySkIndikatorKode(form.kode_sk, kodeDb, urutInSk)
    form.ind_nama = String(item.indikatorNama ?? item.nama_iku ?? '').trim()
    form.satuan = String(item.satuan ?? '').trim()
    form.targets = renstraYears.value.map((_, i) => String(item[`target_${i + 1}`] ?? '').trim())
  } catch {
    loadError.value = 'Gagal memuat data.'
  } finally {
    loading.value = false
  }
})

function httpStatus(err: unknown): number | undefined {
  const o = err as { statusCode?: number; status?: number }
  return o.statusCode ?? o.status
}

async function persistSasaranProgramInduk(newSpId: number) {
  const body = { sp_id: newSpId, spId: newSpId }
  const indukUrl = `/api/sasaran-kegiatan/${skId.value}/induk-program`
  for (const method of ['POST', 'PATCH'] as const) {
    try {
      await $fetch(indukUrl, { method, body })
      return
    } catch (err: unknown) {
      const code = httpStatus(err)
      if (code === 404 || code === 405) continue
      throw err
    }
  }
  try {
    await $fetch(`/api/sasaran-kegiatan/${skId.value}`, { method: 'PUT', body })
    return
  } catch (putErr: unknown) {
    const msg = extractApiErrorMessage(putErr, '')
    if (/sp_id tidak boleh/i.test(msg)) {
      throw new Error(
        'Server backend masih versi lama (menolak ubah induk program). Hentikan backend, lalu jalankan: npm run backend:run',
      )
    }
    throw putErr
  }
}

const handleSubmit = async () => {
  if (submitting.value || !form.ind_kinerja_id) return
  const err = validateForm()
  if (err) {
    toast.error('Data belum lengkap', err)
    return
  }
  submitting.value = true
  try {
    const nextSpId = Number(form.id_sp)
    const prevSpId = Number(originalSpId.value)
    if (nextSpId > 0 && prevSpId > 0 && nextSpId !== prevSpId) {
      await persistSasaranProgramInduk(nextSpId)
      originalSpId.value = nextSpId
      form.id_sp = nextSpId
    }

    const targets: Record<string, number> = {}
    renstraYears.value.forEach((y, i) => {
      targets[String(y)] = parseTargetNumber(form.targets[i])
    })

    await $fetch(`/api/indikator-kinerja/${form.ind_kinerja_id}`, {
      method: 'PUT',
      body: {
        nama_iku: form.ind_nama.trim(),
        satuan: form.satuan.trim(),
        targets,
      },
    })

    toast.success('Perubahan tersimpan')
    await router.push(`/${route.params.slug}/master-sasaran-kegiatan`)
  } catch (error: unknown) {
    toast.error('Gagal menyimpan', extractApiErrorMessage(error, 'Terjadi kesalahan saat menyimpan.'))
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
</style>
