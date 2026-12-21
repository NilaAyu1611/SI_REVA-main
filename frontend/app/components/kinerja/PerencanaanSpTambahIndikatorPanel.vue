<template>
  <div
    class="sk-add-backdrop"
    role="dialog"
    aria-modal="true"
    aria-labelledby="sp-add-title"
    @click.self="emit('close')"
  >
    <div class="sk-add-panel">
      <header class="sk-add-head">
        <h2 id="sp-add-title" class="sk-add-title">Tambah indikator ke perencanaan</h2>
        <p class="sk-add-lead">Pilih sasaran program dan indikator untuk tahun {{ tahun }}.</p>
        <button type="button" class="sk-add-close" aria-label="Tutup" @click="emit('close')">×</button>
      </header>

      <form class="sk-add-body" @submit.prevent="onSubmit">
        <div class="field">
          <label class="field-label" for="sp-sasaran">Sasaran program <span class="req">*</span></label>
          <select
            id="sp-sasaran"
            v-model="form.spId"
            class="field-input"
            required
            @change="onSpChange"
          >
            <option :value="null" disabled>— Pilih sasaran —</option>
            <option v-for="s in sasaranOptions" :key="s.spId" :value="s.spId">
              {{ s.kode }} — {{ s.title }}
            </option>
          </select>
        </div>

        <template v-if="!form.useCustom">
          <div class="field">
            <label class="field-label" for="sp-ik">Indikator program <span class="req">*</span></label>
            <select
              id="sp-ik"
              v-model="form.indikatorId"
              class="field-input"
              :disabled="!form.spId || loadingIk"
              required
            >
              <option :value="null" disabled>
                {{ loadingIk ? 'Memuat…' : '— Pilih indikator —' }}
              </option>
              <option v-for="i in indikatorOptions" :key="i.id" :value="i.id">
                {{ i.kode }} — {{ i.nama }}
              </option>
            </select>
            <p v-if="form.spId && !loadingIk && !indikatorOptions.length" class="field-hint">
              Semua indikator pada sasaran ini sudah ada di daftar perencanaan, atau master kosong.
            </p>
          </div>
        </template>

        <div class="custom-toggle">
          <label class="custom-check">
            <input v-model="form.useCustom" type="checkbox" @change="onCustomToggle" />
            <span>Indikator usulan unit (belum ada di Renstra)</span>
          </label>
          <p class="field-hint">Opsional, jika indikator belum tercantum pada sasaran terpilih.</p>
        </div>

        <template v-if="form.useCustom">
          <div class="field">
            <label class="field-label" for="sp-nama-ik">Nama indikator usulan <span class="req">*</span></label>
            <input
              id="sp-nama-ik"
              v-model="form.namaUsulan"
              type="text"
              class="field-input"
              required
              placeholder="Contoh: Persentase capaian program prioritas"
            />
          </div>
          <div class="field">
            <label class="field-label" for="sp-satuan">Satuan (opsional)</label>
            <input
              id="sp-satuan"
              v-model="form.satuan"
              type="text"
              class="field-input"
              placeholder="%, orang, dokumen, …"
            />
          </div>
        </template>

        <footer class="sk-add-foot">
          <button type="button" class="btn-secondary" :disabled="submitting" @click="emit('close')">
            Batal
          </button>
          <button type="submit" class="btn-primary" :disabled="submitting || !canSubmit">
            {{ submitting ? 'Menyimpan…' : 'Tambah ke daftar' }}
          </button>
        </footer>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useToast } from '#imports'
import {
  apiSaveProgramPkDraft,
  mapApiRowToLevelRecord,
  type ProgramPkUsulanApiRow,
} from '@/utils/programPkUsulanApi'
import { saveLevelPkUsulan } from '@/utils/kinerjaIntegrationStore'
import { programIntegrationRowKey } from '@/utils/kinerjaProgramRecordId'
import { displayKodeIku, formatKodeIkuLabel } from '@/utils/masterSasaranDisplay'

export type SpSasaranOption = {
  spId: number
  kode: string
  title: string
}

const props = defineProps<{
  tahun: string
  unitKerjaId: number | null
  sasaranOptions: SpSasaranOption[]
  plannedIndikatorIds: number[]
}>()

const emit = defineEmits<{
  close: []
  added: [rowKey: string]
}>()

const toast = useToast()
const submitting = ref(false)
const loadingIk = ref(false)
const indikatorList = ref<{ id: number; kode: string; nama: string }[]>([])

const form = reactive({
  spId: null as number | null,
  indikatorId: null as number | null,
  useCustom: false,
  namaUsulan: '',
  satuan: '',
})

const indikatorOptions = computed(() =>
  indikatorList.value.filter((i) => !props.plannedIndikatorIds.includes(i.id)),
)

const canSubmit = computed(() => {
  if (!form.spId || props.unitKerjaId == null) return false
  if (form.useCustom) return form.namaUsulan.trim().length >= 3
  return form.indikatorId != null
})

async function loadIndikatorForSp(spId: number) {
  loadingIk.value = true
  indikatorList.value = []
  form.indikatorId = null
  try {
    const raw = await $fetch<unknown>('/api/indikator-program', { query: { sasaranProgramId: spId } })
    const rows = Array.isArray(raw) ? raw : []
    indikatorList.value = rows
      .map((r) => {
        const row = r as Record<string, unknown>
        const id = Number(row.id)
        if (!Number.isFinite(id)) return null
        const rawKode = String(row.kode ?? row.kode_iku ?? '').trim()
        const kode = rawKode ? formatKodeIkuLabel(rawKode) || displayKodeIku(rawKode) : 'IKSP'
        return {
          id,
          kode,
          nama: String(row.nama ?? row.indikatorNama ?? '—'),
        }
      })
      .filter(Boolean) as { id: number; kode: string; nama: string }[]
  } catch {
    indikatorList.value = []
    toast.error('Indikator', 'Gagal memuat daftar indikator.')
  } finally {
    loadingIk.value = false
  }
}

function onSpChange() {
  form.indikatorId = null
  if (form.spId != null) void loadIndikatorForSp(form.spId)
}

function onCustomToggle() {
  form.indikatorId = null
  form.namaUsulan = ''
  form.satuan = ''
}

watch(
  () => form.spId,
  (id) => {
    if (id != null && !form.useCustom) void loadIndikatorForSp(id)
  },
)

async function createCustomIndikator(spId: number): Promise<number | null> {
  const spKode = sasaranOptions.value.find((s) => s.spId === spId)?.kode
  try {
    const res = await $fetch<unknown>('/api/indikator-program', {
      method: 'POST',
      body: {
        sasaranProgramId: spId,
        spKode: spKode || undefined,
        nama: form.namaUsulan.trim(),
        satuan: form.satuan.trim() || null,
      },
    })
    const rows = Array.isArray(res) ? res : []
    const first = rows[0] as Record<string, unknown> | undefined
    const id = Number(first?.id)
    return Number.isFinite(id) && id > 0 ? id : null
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; message?: string }
    toast.error('Indikator usulan', err.data?.message || err.message || 'Gagal menambah indikator.')
    return null
  }
}

async function onSubmit() {
  if (!canSubmit.value || submitting.value) return
  const uk = props.unitKerjaId
  const spId = form.spId
  if (uk == null || spId == null) return

  submitting.value = true
  try {
    const y = Number(props.tahun)
    const row = await apiSaveProgramPkDraft(
      form.useCustom
        ? {
            spId,
            unitKerjaId: uk,
            tahun: y,
            namaIkuUsulan: form.namaUsulan.trim(),
            satuanUsulan: form.satuan.trim() || null,
            targetUsulan: null,
            linkReferensi: '',
          }
        : {
            indikatorProgramId: form.indikatorId as number,
            spId,
            unitKerjaId: uk,
            tahun: y,
            targetUsulan: null,
            linkReferensi: '',
          },
    )
    const mapped = mapApiRowToLevelRecord(row as ProgramPkUsulanApiRow)
    saveLevelPkUsulan(mapped)
    const rowKey = programIntegrationRowKey(mapped.recordId)
    toast.success('Ditambahkan', 'Indikator masuk daftar perencanaan. Lanjut isi usulan Target PK.')
    emit('added', rowKey)
    emit('close')
  } catch (e: unknown) {
    const err = e as { data?: { message?: string }; message?: string }
    toast.error('Gagal', err.data?.message || err.message || 'Tidak dapat menambah indikator.')
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.sk-add-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgb(15 23 42 / 45%);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}
.sk-add-panel {
  width: 100%;
  max-width: 32rem;
  max-height: min(90vh, 640px);
  overflow: auto;
  background: #fff;
  border-radius: 1rem;
  border: 1px solid #e2e8f0;
  box-shadow: 0 20px 50px rgb(15 23 42 / 15%);
}
.sk-add-head {
  position: relative;
  padding: 1.25rem 1.35rem 0.75rem;
  border-bottom: 1px solid #f1f5f9;
}
.sk-add-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 800;
  color: #0f172a;
}
.sk-add-lead {
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
  line-height: 1.45;
  padding-right: 1.5rem;
}
.sk-add-close {
  position: absolute;
  top: 0.75rem;
  right: 0.75rem;
  width: 2rem;
  height: 2rem;
  border: none;
  background: #f1f5f9;
  border-radius: 0.5rem;
  font-size: 1.25rem;
  line-height: 1;
  color: #475569;
  cursor: pointer;
}
.sk-add-body {
  padding: 1rem 1.35rem 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}
.field-label {
  display: block;
  font-size: 0.75rem;
  font-weight: 700;
  color: #334155;
  margin-bottom: 0.35rem;
}
.field-input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.65rem;
  padding: 0.55rem 0.75rem;
  font-size: 0.875rem;
  color: #0f172a;
}
.field-hint {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}
.req {
  color: #dc2626;
}
.custom-toggle {
  padding: 0.75rem;
  background: #f8fafc;
  border: 1px dashed #cbd5e1;
  border-radius: 0.65rem;
}
.custom-check {
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
  cursor: pointer;
}
.sk-add-foot {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px solid #f1f5f9;
  margin-top: 0.25rem;
}
.btn-secondary,
.btn-primary {
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.5rem 1rem;
  border-radius: 0.65rem;
  border: 1px solid transparent;
  cursor: pointer;
}
.btn-secondary {
  background: #fff;
  border-color: #cbd5e1;
  color: #475569;
}
.btn-primary {
  background: var(--sv-brand-700, #2663a3);
  color: #fff;
}
.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
</style>
