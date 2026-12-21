<template>
  <div class="master-ss-form-page max-w-4xl mx-auto pb-16 space-y-6">
    <div class="form-page-hero">
      <div class="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p class="text-xs font-semibold uppercase tracking-wider text-slate-500">Master data</p>
          <h1 class="text-2xl font-semibold text-slate-900 tracking-tight mt-1">
            {{ singleIndikatorMode ? 'Ubah indikator kinerja' : 'Ubah sasaran strategis' }}
          </h1>
          <p class="text-sm text-slate-600 mt-1 max-w-2xl">
            {{
              singleIndikatorMode
                ? 'Perbarui nama indikator, satuan, dan target Renstra untuk baris yang dipilih.'
                : 'Perbarui kode, teks sasaran, indikator, dan target capaian.'
            }}
          </p>
        </div>
        <button
          type="button"
          class="btn-brand-soft rounded-xl px-4 py-2.5 text-sm shrink-0"
          @click="router.push(`/${route.params.slug}/master-sasaran-strategis`)"
        >
          Kembali ke daftar
        </button>
      </div>
    </div>

    <div v-if="!ssId" class="form-panel p-10 text-center text-slate-600 text-sm">
      Parameter tidak valid. Buka halaman dari daftar master sasaran strategis.
    </div>

    <div v-else-if="loading" class="form-panel p-16 text-center">
      <div class="w-10 h-10 mx-auto rounded-full border-4 border-slate-100 border-t-[var(--sv-brand-700,#2c78c8)] animate-spin" />
      <p class="mt-4 text-sm text-slate-500">Memuat data…</p>
    </div>

    <div v-else-if="loadError" class="form-panel p-10 text-center text-red-700 text-sm border-red-100">
      {{ loadError }}
    </div>

    <form v-else @submit.prevent="handleSubmit" class="space-y-5">
      <div class="form-panel overflow-hidden">
        <div class="form-panel-head">
          <h2 class="text-sm font-semibold text-slate-800">Sasaran strategis</h2>
        </div>
        <div class="p-5 space-y-4 ss-field-stack">
          <div class="space-y-1 max-w-[10rem]">
            <label class="field-label">Kode SS</label>
            <input
              v-model="form.kode"
              type="text"
              required
              :readonly="singleIndikatorMode"
              :class="singleIndikatorMode ? 'bg-slate-50 text-slate-700' : 'bg-white'"
              class="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm font-mono font-semibold focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
            />
          </div>
          <div class="space-y-1">
            <label class="field-label">Teks sasaran strategis</label>
            <textarea
              v-model="form.sasaranText"
              required
              rows="3"
              :readonly="singleIndikatorMode"
              :class="singleIndikatorMode ? 'bg-slate-50 text-slate-700 resize-none' : 'bg-white resize-y'"
              class="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
            />
          </div>
          <p v-if="!singleIndikatorMode" class="text-xs text-slate-500">
            Instansi terkait diisi per indikator (IKSS) di bawah — setiap IKSS dapat memiliki daftar instansi berbeda.
          </p>
        </div>
      </div>

      <div class="form-panel overflow-hidden">
        <div class="form-panel-head flex items-center justify-between gap-2">
          <h2 class="text-sm font-semibold text-slate-800">Indikator kinerja</h2>
          <span v-if="!singleIndikatorMode" class="text-xs text-slate-500 tabular-nums">
            {{ form.indikatorList.length }} indikator
          </span>
        </div>
        <div class="p-5 space-y-6">
          <div
            v-for="(ind, idx) in form.indikatorList"
            :key="ind.id ?? `new-${idx}`"
            class="indikator-block space-y-4"
          >
            <div class="flex items-start justify-between gap-2 flex-wrap">
              <div class="space-y-1">
                <label class="field-label">Kode IK</label>
                <span class="ik-kode-badge-edit">{{ ikDisplayKode(ind, idx) }}</span>
              </div>
              <label class="field-label sr-only">
                {{ singleIndikatorMode ? 'Indikator kinerja' : `Indikator ${idx + 1}` }}
              </label>
              <button
                v-if="!singleIndikatorMode && form.indikatorList.length > 1"
                type="button"
                class="text-red-600 text-xs font-semibold hover:underline"
                @click="requestRemoveIndikator(idx)"
              >
                Hapus
              </button>
            </div>
            <textarea
              v-model="ind.nama"
              required
              rows="3"
              class="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
              placeholder="Nama indikator kinerja"
            />
            <div class="max-w-xs space-y-1">
              <label class="field-label">Satuan</label>
              <select
                v-model="ind.satuan"
                required
                class="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
              >
                <option value="PRESENTASE">PRESENTASE</option>
                <option value="NILAI">NILAI</option>
              </select>
            </div>
            <div class="space-y-1">
              <label class="field-label">Instansi terkait (IKSS)</label>
              <textarea
                v-model="ind.instansiTerkait"
                rows="2"
                class="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-sm resize-y focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
                placeholder="Pisahkan dengan koma"
              />
            </div>
            <div>
              <p class="field-label mb-2">Target Renstra (2025–2029)</p>
              <div class="grid grid-cols-2 sm:grid-cols-5 gap-2">
                <div v-for="n in 5" :key="n" class="text-center">
                  <span class="text-[10px] font-semibold text-slate-400 block mb-1">{{ 2024 + n }}</span>
                  <input
                    v-model="ind.targets[n - 1]"
                    type="text"
                    required
                    class="w-full border border-slate-200 rounded-lg px-2 py-2 text-sm text-center font-semibold tabular-nums focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
                  />
                </div>
              </div>
            </div>
          </div>

          <button
            v-if="!singleIndikatorMode"
            type="button"
            class="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--sv-brand-800,#1d5691)] hover:underline"
            @click="addIndikator"
          >
            <IconPlus :size="16" />
            Tambah indikator
          </button>
        </div>
      </div>

      <div class="flex flex-wrap justify-end gap-3 pt-2">
        <button
          type="button"
          class="px-5 py-2.5 rounded-lg border border-slate-200 text-slate-600 text-sm font-semibold hover:bg-slate-50"
          @click="router.push(`/${route.params.slug}/master-sasaran-strategis`)"
        >
          Batal
        </button>
        <button
          type="submit"
          :disabled="submitting"
          class="btn-page-primary rounded-lg px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {{ submitting ? 'Menyimpan…' : 'Simpan perubahan' }}
        </button>
      </div>
    </form>

    <MasterConfirmDialog
      v-model:open="removeDialog.open"
      :title="removeDialog.title"
      :message="removeDialog.message"
      :hint="removeDialog.hint"
      confirm-text="Ya, hapus"
      :loading="removeDialog.loading"
      @confirm="confirmRemoveIndikator"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch, reactive } from 'vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { useRouter, useRoute } from 'vue-router'
import { IconPlus } from '@tabler/icons-vue'
import { useToast } from '#imports'
import { fetchMasterSsFormPayload } from '@/utils/sasaranStrategisApi'
import { displaySatuanIndikator } from '@/utils/indikatorSatuan'
import { officialSsTitle, canonicalLanSsGroupKey } from '@/utils/renstraLanOfficial'
import { displaySsIndikatorKode } from '@/utils/renstraIndikatorKode'
import { formatKodeTampilan } from '@/utils/renstraKodeStandar'
import { normalizeSatuanPresentaseNilai } from '@/utils/indikatorSatuan'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'

const router = useRouter()
const route = useRoute()
const toast = useToast()

const ssId = computed(() => {
  const n = Number(route.query.id)
  return Number.isFinite(n) && n > 0 ? n : null
})

const indIdQuery = computed(() => {
  if (!route.query.indId) return null
  const n = Number(route.query.indId)
  return Number.isFinite(n) && n > 0 ? n : null
})

const singleIndikatorMode = computed(() => indIdQuery.value != null)

const loading = ref(true)
const submitting = ref(false)
const loadError = ref('')
/** ID record aktif di DB (bisa beda dari query jika ada duplikat/impor). */
const activeSsId = ref<number | null>(null)

type IndFormRow = {
  id?: number
  kode?: string
  nama: string
  satuan: string
  instansiTerkait: string
  targets: string[]
}

const form = ref({
  kode: '',
  sasaranText: '',
  indikatorList: [] as IndFormRow[],
})

async function loadEditData() {
  if (!ssId.value) {
    loading.value = false
    return
  }

  loading.value = true
  loadError.value = ''
  form.value = { kode: '', sasaranText: '', indikatorList: [] }

  try {
    const payload = await fetchMasterSsFormPayload(ssId.value, indIdQuery.value)
    if (payload.error && !payload.indikatorList.length && !payload.kode && !payload.sasaranText) {
      loadError.value = payload.error
      return
    }

    activeSsId.value = payload.ssId
    form.value.kode = payload.kode
    form.value.sasaranText = payload.sasaranText
    const groupKey = canonicalLanSsGroupKey({
      kodeSs: payload.kode,
      sasaranText: payload.sasaranText,
    })
    const official = officialSsTitle(groupKey)
    if (official) form.value.sasaranText = official
    form.value.kode = formatKodeTampilan(groupKey || form.value.kode)

    form.value.indikatorList = payload.indikatorList.map((row) => ({
      ...row,
      satuan: displaySatuanIndikator(row.nama, row.satuan),
    }))

    if (!form.value.indikatorList.length) {
      form.value.indikatorList.push({
        nama: '',
        satuan: 'NILAI',
        instansiTerkait: '',
        targets: ['0', '0', '0', '0', '0'],
      })
    }
  } catch {
    loadError.value = 'Gagal memuat data. Periksa koneksi lalu coba lagi.'
  } finally {
    loading.value = false
  }
}

watch([ssId, indIdQuery], () => loadEditData(), { immediate: true })

function addIndikator() {
  form.value.indikatorList.push({
    nama: '',
    satuan: '',
    instansiTerkait: '',
    targets: ['0', '0', '0', '0', '0'],
  })
}

function ikDisplayKode(ind: IndFormRow & { kode?: string }, idx: number) {
  const ssKode = form.value.kode.trim() || 'SS.01'
  return displaySsIndikatorKode(ssKode, ind.kode, idx + 1)
}

const removeDialog = reactive({
  open: false,
  loading: false,
  index: -1,
  title: '',
  message: '',
  hint: '',
})

function indRowHasContent(ind: IndFormRow) {
  return (
    ind.nama.trim() !== '' ||
    ind.satuan.trim() !== '' ||
    ind.targets.some((t) => String(t ?? '').trim() !== '' && String(t) !== '0')
  )
}

function requestRemoveIndikator(index: number) {
  if (!singleIndikatorMode.value && form.value.indikatorList.length <= 1) {
    toast.error('Tidak dapat dihapus', 'Minimal satu indikator harus tersisa pada sasaran ini.')
    return
  }

  const ind = form.value.indikatorList[index]
  if (!ind?.id && !indRowHasContent(ind)) {
    form.value.indikatorList.splice(index, 1)
    return
  }

  const label = ind.nama.trim()
  const short = label.length > 64 ? `${label.slice(0, 64)}…` : label
  removeDialog.index = index
  if (ind.id) {
    removeDialog.title = 'Hapus indikator dari master?'
    removeDialog.message = short
      ? `Indikator «${short}» akan dihapus permanen beserta target Renstra-nya.`
      : 'Indikator ini akan dihapus permanen dari master.'
    removeDialog.hint =
      'Pastikan indikator tidak masih dipakai laporan atau data turunan. Tindakan tidak dapat dibatalkan.'
  } else {
    removeDialog.title = 'Hapus baris indikator?'
    removeDialog.message = 'Baris indikator baru yang belum disimpan akan dihapus dari formulir.'
    removeDialog.hint = 'Tekan Simpan setelah selesai mengubah data lain.'
  }
  removeDialog.open = true
}

async function confirmRemoveIndikator() {
  const index = removeDialog.index
  if (index < 0) return
  const ind = form.value.indikatorList[index]
  if (!ind) return

  removeDialog.loading = true
  try {
    if (ind.id) {
      await $fetch('/api/indikator-strategis', {
        method: 'DELETE',
        body: { id: ind.id },
      })
      toast.success('Indikator dihapus', 'Data indikator dihapus dari master.')
    }
    form.value.indikatorList.splice(index, 1)
    if (!form.value.indikatorList.length) {
      form.value.indikatorList.push({
        nama: '',
        satuan: 'NILAI',
        instansiTerkait: '',
        targets: ['0', '0', '0', '0', '0'],
      })
    }
    removeDialog.open = false
    removeDialog.index = -1
  } catch (error: unknown) {
    toast.error('Gagal menghapus', extractApiErrorMessage(error, 'Indikator tidak dapat dihapus.'))
  } finally {
    removeDialog.loading = false
  }
}

const handleSubmit = async () => {
  if (!ssId.value || submitting.value) return

  if (!singleIndikatorMode.value) {
    if (!form.value.kode.trim()) {
      toast.error('Data belum lengkap', 'Kode sasaran strategis wajib diisi.')
      return
    }
    if (!form.value.sasaranText.trim()) {
      toast.error('Data belum lengkap', 'Teks sasaran strategis wajib diisi.')
      return
    }
  }

  const filledInd = form.value.indikatorList.filter((ind) => ind.nama.trim())
  if (!filledInd.length) {
    toast.error('Data belum lengkap', 'Minimal satu indikator kinerja wajib diisi.')
    return
  }

  for (const ind of form.value.indikatorList) {
    if (!ind.nama.trim()) continue
    if (!ind.satuan.trim()) {
      toast.error('Data belum lengkap', 'Satuan indikator wajib diisi untuk setiap indikator yang disimpan.')
      return
    }
    const emptyTarget = ind.targets.findIndex((t) => String(t).trim() === '')
    if (emptyTarget >= 0) {
      const msg = `Target tahun ${2025 + emptyTarget} wajib diisi.`
      toast.error('Data belum lengkap', msg)
      return
    }
  }

  submitting.value = true

  try {
    const saveSsId = activeSsId.value ?? ssId.value
    if (!singleIndikatorMode.value && saveSsId) {
      await $fetch(`/api/sasaran-strategis/${saveSsId}`, {
        method: 'PUT',
        body: {
          kode: form.value.kode,
          kode_ss: form.value.kode,
          sasaranText: form.value.sasaranText,
          nama_ss: form.value.sasaranText,
        },
      })
    }

    for (const ind of form.value.indikatorList) {
      if (!ind.nama.trim()) continue

      let indId = ind.id
      if (indId) {
        const instansi = ind.instansiTerkait.trim()
        await $fetch('/api/indikator-strategis', {
          method: 'PUT',
          body: {
            id: indId,
            nama: ind.nama.trim(),
            satuan: normalizeSatuanPresentaseNilai(ind.nama, ind.satuan),
            instansi_terkait: instansi,
          },
        })
      } else {
        const instansiNew = ind.instansiTerkait.trim()
        const created = await $fetch<{ id: number }[]>('/api/indikator-strategis', {
          method: 'POST',
          body: {
            sasaranStrategisId: saveSsId,
            nama: ind.nama.trim(),
            satuan: normalizeSatuanPresentaseNilai(ind.nama, ind.satuan),
            ...(instansiNew ? { instansi_terkait: instansiNew } : {}),
          },
        })
        indId = created[0]?.id
      }

      if (indId) {
        const startYear = 2025
        for (let i = 0; i < 5; i++) {
          await $fetch('/api/target-indikator-strategis', {
            method: 'POST',
            body: {
              indikatorId: indId,
              tahun: startYear + i,
              target: ind.targets[i] || '0',
            },
          })
        }
      }
    }

    toast.success('Data tersimpan', 'Perubahan berhasil disimpan.')
    await router.push(`/${route.params.slug}/master-sasaran-strategis?saved=1`)
  } catch (error: unknown) {
    toast.error('Gagal menyimpan', extractApiErrorMessage(error, 'Terjadi kesalahan sistem'))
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
  padding: 1rem 1.125rem;
  background: linear-gradient(135deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 55%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.form-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.form-panel-head {
  padding: 0.75rem 1.25rem;
  border-bottom: 1px solid #e8edf2;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
}

.field-label {
  display: block;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
}

.indikator-block {
  padding-bottom: 1.25rem;
  border-bottom: 1px solid #f1f5f9;
}

.indikator-block:last-child {
  border-bottom: none;
  padding-bottom: 0;
}

.ss-field-stack {
  border-left: 3px solid var(--sv-brand-700, #2c78c8);
  padding-left: 1rem;
}

.hierarchy-connector {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  padding: 0.625rem 1rem;
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
}

.hier-pill {
  font-weight: 700;
  padding: 0.25rem 0.625rem;
  border-radius: 0.375rem;
}

.hier-pill-ss {
  font-family: ui-monospace, monospace;
  background: var(--sv-brand-50, #f3f8fc);
  color: var(--sv-brand-800, #1d5691);
  border: 1px solid var(--sv-brand-100, #cbdeec);
}

.hier-pill-ik {
  background: #eff6ff;
  color: #1e40af;
  border: 1px solid #bfdbfe;
}

.hier-arrow {
  color: #94a3b8;
  font-weight: 700;
}

.ik-kode-badge-edit {
  display: inline-block;
  font-family: ui-monospace, monospace;
  font-size: 0.875rem;
  font-weight: 800;
  color: #1e40af;
  padding: 0.3rem 0.55rem;
  border-radius: 0.375rem;
  background: #eff6ff;
  border: 1px solid #93c5fd;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>
