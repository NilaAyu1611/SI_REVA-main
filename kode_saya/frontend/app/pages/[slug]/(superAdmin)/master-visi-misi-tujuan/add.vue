<template>
  <div class="vmt-form-page w-full min-w-0 max-w-3xl mx-auto pb-16 space-y-5">
    <div v-if="!tipe">
      <p class="text-sm text-slate-600">Parameter tidak valid.</p>
      <button type="button" class="mt-3 text-sm font-semibold text-[var(--sv-brand-700)] hover:underline" @click="router.push(listPath)">
        Kembali ke daftar
      </button>
    </div>

    <template v-else>
      <div>
        <button
          type="button"
          class="text-sm font-medium text-[var(--sv-brand-700,#1f4f85)] hover:underline mb-2"
          @click="goBack"
        >
          ← Kembali ke daftar
        </button>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">{{ pageTitle }}</h1>
      </div>

      <form @submit.prevent="handleSubmit" class="space-y-4">
        <div class="form-card">
          <div class="p-4 sm:p-5 space-y-5">
            <div v-if="tipe === 'MISI'">
              <label class="field-label">Visi induk <span class="text-red-600">*</span></label>
              <select v-model="parentId" class="field-input" :disabled="visiOptions.length === 0">
                <option :value="null" disabled>— Pilih —</option>
                <option v-for="item in visiOptions" :key="item.id" :value="item.id">
                  {{ item.kode }} — {{ truncate(item.text, 100) }}
                </option>
              </select>
              <p v-if="visiOptions.length === 0" class="field-hint-warn">Belum ada visi.</p>
            </div>

            <div v-else-if="tipe === 'TUJUAN'">
              <label class="field-label">Misi induk <span class="text-red-600">*</span></label>
              <select v-model="parentId" class="field-input" :disabled="misiOptions.length === 0">
                <option :value="null" disabled>— Pilih —</option>
                <option v-for="item in misiOptions" :key="item.id" :value="item.id">
                  {{ item.kode }} — {{ truncate(item.text, 100) }}
                </option>
              </select>
              <p v-if="misiOptions.length === 0" class="field-hint-warn">Belum ada misi.</p>
            </div>

            <div>
              <label class="field-label">{{ statementLabel }} <span class="text-red-600">*</span></label>
              <textarea
                v-model="text"
                maxlength="2000"
                rows="5"
                class="field-input resize-y min-h-[120px]"
                :placeholder="statementPlaceholder"
              />
              <p class="field-meta">{{ text.length }}/2000</p>
            </div>
          </div>
        </div>

        <div class="flex flex-wrap items-center justify-end gap-3">
          <button type="button" class="btn-secondary" @click="goBack">Batal</button>
          <button type="submit" class="btn-page-primary rounded-lg px-5 py-2.5 text-sm inline-flex items-center gap-2" :disabled="submitting">
            <div v-if="submitting" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <IconDeviceFloppy v-else :size="18" stroke-width="2" />
            Simpan
          </button>
        </div>
      </form>
    </template>

    <Teleport to="body">
      <div v-if="cancelModal.open" class="vmt-modal-root" role="alertdialog" aria-modal="true" @click.self="cancelModal.open = false">
        <div class="vmt-modal-panel max-w-md">
          <header class="vmt-modal-header">
            <h2 class="vmt-modal-title text-base">Batalkan perubahan?</h2>
          </header>
          <div class="vmt-modal-body">
            <p class="text-sm text-slate-600">Data yang belum disimpan akan hilang.</p>
          </div>
          <footer class="vmt-modal-footer">
            <button type="button" class="btn-secondary" @click="cancelModal.open = false">Lanjut isi</button>
            <button type="button" class="btn-page-primary rounded-lg px-4 py-2 text-sm" @click="confirmLeave">Ya, keluar</button>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { IconDeviceFloppy } from '@tabler/icons-vue'
import { useToast } from '#imports'
import { validateVmtForm, apiErrorMessage, type VmtFormTipe } from '@/utils/visiMisiTujuanForm'
import { buildMisiCodeMaps, buildVisiCodeMaps } from '@/utils/visiMisiTujuanCodes'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'

const router = useRouter()
const toast = useToast()
const route = useRoute()
const submitting = ref(false)
const cancelModal = reactive({ open: false })

const text = ref('')
const parentId = ref<number | null>(null)

const tipe = computed((): VmtFormTipe | null => {
  const s = String(route.query.tipe || '').toLowerCase()
  if (s === 'visi' || s === 'misi' || s === 'tujuan') return s.toUpperCase() as VmtFormTipe
  return null
})

const listPath = computed(() => `/${route.params.slug}/master-visi-misi-tujuan`)

const { belongsToActivePeriode, activePeriodeId } = useRenstraPeriodScope()

const pageTitle = computed(() => {
  if (tipe.value === 'MISI') return 'Tambah Misi'
  if (tipe.value === 'TUJUAN') return 'Tambah Tujuan'
  return 'Tambah Visi'
})

const statementLabel = computed(() => {
  if (tipe.value === 'MISI') return 'Nomenklatur misi'
  if (tipe.value === 'TUJUAN') return 'Nomenklatur tujuan'
  return 'Nomenklatur visi'
})

const statementPlaceholder = computed(() => {
  if (tipe.value === 'MISI') return 'Nomenklatur misi'
  if (tipe.value === 'TUJUAN') return 'Nomenklatur tujuan'
  return 'Nomenklatur visi'
})

const { data: visiData } = useFetch('/api/visi', { default: () => ({ data: [] }) })
const { data: misiData } = useFetch('/api/misi', { default: () => [] })

const visiList = computed(() => {
  const raw = visiData.value
  const list = (Array.isArray(raw) ? raw : raw?.data || []) as {
    id: number
    periodeId?: number
    periode_id?: number
    kode?: string
    visiText: string
  }[]
  return list.filter((v) => belongsToActivePeriode(v.periodeId ?? v.periode_id))
})

const misiList = computed(() => {
  const raw = misiData.value
  const all = (Array.isArray(raw) ? raw : raw?.data || []) as {
    id: number
    visiId?: number
    kode?: string
    misiText: string
  }[]
  const visiIds = new Set(visiList.value.map((v) => v.id))
  return all.filter((m) => visiIds.has(Number(m.visiId)))
})

const visiOptions = computed(() => {
  const codeMap = buildVisiCodeMaps(visiList.value)
  return visiList.value.map((v) => ({
    id: v.id,
    text: v.visiText,
    kode: codeMap.get(v.id) || v.kode?.trim() || '',
  }))
})

const misiOptions = computed(() => {
  const codeMap = buildMisiCodeMaps(visiList.value, misiList.value)
  return misiList.value.map((m) => ({
    id: m.id,
    text: m.misiText,
    kode: codeMap.get(m.id) || m.kode?.trim() || '—',
  }))
})

const parentOptionsCount = computed(() => {
  if (tipe.value === 'MISI') return visiOptions.value.length
  if (tipe.value === 'TUJUAN') return misiOptions.value.length
  return 0
})

const isDirty = computed(() => Boolean(text.value.trim() || parentId.value != null))

function truncate(s: string, max: number) {
  const t = (s || '').trim()
  return t.length <= max ? t : `${t.slice(0, max)}…`
}

function goBack() {
  if (isDirty.value) {
    cancelModal.open = true
    return
  }
  router.push(listPath.value)
}

function confirmLeave() {
  cancelModal.open = false
  router.push(listPath.value)
}

const handleSubmit = async () => {
  if (submitting.value || !tipe.value) return

  const validationError = validateVmtForm({
    tipe: tipe.value,
    text: text.value,
    parentId: parentId.value,
    parentOptionsCount: parentOptionsCount.value,
  })
  if (validationError) {
    toast.error(validationError)
    return
  }

  submitting.value = true
  try {
    const endpoint = `/api/${tipe.value.toLowerCase()}`
    const body: Record<string, unknown> = {}
    const trimmed = text.value.trim()

    if (tipe.value === 'VISI') {
      const pid = activePeriodeId.value
      if (pid == null) {
        toast.error('Periode Renstra belum siap. Muat ulang halaman, lalu pilih periode di header.')
        submitting.value = false
        return
      }
      body.visiText = trimmed
      body.periodeId = pid
    } else if (tipe.value === 'MISI') {
      body.misiText = trimmed
      body.visiId = parentId.value
    } else {
      body.tujuanText = trimmed
      body.misiId = parentId.value
    }

    await $fetch(endpoint, { method: 'POST', body })
    toast.success('Berhasil disimpan.')
    router.push(listPath.value)
  } catch (error: unknown) {
    console.error('Error saving:', error)
    toast.error(`Gagal menyimpan: ${apiErrorMessage(error)}`)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.vmt-form-page {
  --sv-brand-700: #2c78c8;
  --sv-brand-800: #1d5691;
}

.form-card {
  background: #fff;
  border-radius: 0.75rem;
  border: 1px solid rgb(226 232 240 / 0.9);
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
  overflow: hidden;
}

.btn-page-primary {
  background: var(--sv-brand-700, #2c78c8);
  color: #fff;
  font-weight: 600;
  border: 1px solid var(--sv-brand-800);
}
.btn-page-primary:hover:not(:disabled) {
  background: var(--sv-brand-800, #1d5691);
}
.btn-page-primary:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}
.btn-secondary {
  border: 1px solid rgb(226 232 240);
  background: #fff;
  color: rgb(71 85 105);
  font-size: 0.875rem;
  font-weight: 600;
  padding: 0.625rem 1.25rem;
  border-radius: 0.5rem;
}
.btn-secondary:hover {
  background: rgb(248 250 252);
}
.field-label {
  display: block;
  font-size: 0.875rem;
  font-weight: 500;
  color: rgb(51 65 85);
  margin-bottom: 0.375rem;
}
.field-input {
  width: 100%;
  font-size: 0.875rem;
  border: 1px solid rgb(226 232 240);
  border-radius: 0.5rem;
  padding: 0.5rem 0.75rem;
  color: rgb(51 65 85);
}
.field-input:focus {
  outline: none;
  border-color: var(--sv-brand-700, #2c78c8);
  box-shadow: 0 0 0 3px rgb(44 120 200 / 0.12);
}
.field-meta {
  font-size: 0.6875rem;
  color: rgb(148 163 184);
  margin-top: 0.25rem;
}
.field-hint-warn {
  font-size: 0.75rem;
  color: rgb(180 83 9);
  margin-top: 0.375rem;
}
.vmt-modal-root {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgb(15 23 42 / 0.45);
}
.vmt-modal-panel {
  width: 100%;
  background: #fff;
  border-radius: 0.75rem;
  border: 1px solid rgb(226 232 240);
  box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25);
  overflow: hidden;
}
.vmt-modal-header {
  padding: 1rem 1.25rem;
  border-bottom: 1px solid rgb(241 245 249);
}
.vmt-modal-title {
  font-weight: 600;
  color: rgb(15 23 42);
}
.vmt-modal-body {
  padding: 1rem 1.25rem;
}
.vmt-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 1rem 1.25rem;
  border-top: 1px solid rgb(241 245 249);
  background: rgb(248 250 252 / 0.8);
}
</style>
