<template>
  <div class="vmt-form-page w-full min-w-0 max-w-3xl mx-auto pb-16 space-y-5">
    <div>
      <button
        type="button"
        class="text-sm font-medium text-[var(--sv-brand-700,#1f4f85)] hover:underline mb-2"
        @click="goBack"
      >
        ← Kembali ke daftar
      </button>
      <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Ubah {{ tipeLabel }}</h1>
    </div>

    <div v-if="loading" class="p-12 text-center bg-white rounded-lg border border-slate-200 text-sm text-slate-500">
      Memuat data…
    </div>

    <div v-else-if="!isValidRoute || notFound" class="p-12 text-center bg-white rounded-lg border border-slate-200">
      <p class="text-slate-700 font-medium">Data tidak ditemukan atau parameter tidak valid.</p>
      <button type="button" class="mt-4 text-sm font-semibold text-[var(--sv-brand-700)] hover:underline" @click="router.push(listPath)">
        Kembali ke daftar
      </button>
    </div>

    <form v-else @submit.prevent="handleSubmit" class="space-y-4">
      <div class="bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
        <div class="p-4 sm:p-5 space-y-5">
          <div v-if="displayKode">
            <label class="field-label">Kode</label>
            <p class="field-kode-readonly">{{ displayKode }}</p>
          </div>

          <div v-if="tipe !== 'visi'">
            <label class="field-label">
              {{ tipe === 'misi' ? 'Visi induk' : 'Misi induk' }}
              <span class="text-red-600">*</span>
            </label>
            <select v-model="form.parentId" class="field-input" :disabled="parentList.length === 0">
              <option :value="null" disabled>— Pilih —</option>
              <option v-for="item in parentList" :key="item.id" :value="item.id">
                {{ truncate(item.text, 120) }}
              </option>
            </select>
            <p v-if="parentList.length === 0" class="field-hint-warn">Belum ada data induk.</p>
          </div>

          <div>
            <label class="field-label">Nomenklatur <span class="text-red-600">*</span></label>
            <textarea
              v-model="form.text"
              maxlength="2000"
              rows="5"
              class="field-input resize-y min-h-[120px]"
            />
            <p class="field-meta">{{ form.text.length }}/2000</p>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-center justify-end gap-3">
        <button type="button" class="btn-secondary" @click="goBack">Batal</button>
        <button type="submit" class="btn-page-primary rounded-lg px-5 py-2.5 text-sm inline-flex items-center gap-2" :disabled="submitting">
          <div v-if="submitting" class="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          <IconDeviceFloppy v-else :size="18" stroke-width="2" />
          Simpan perubahan
        </button>
      </div>
    </form>

    <Teleport to="body">
      <div v-if="cancelModal.open" class="vmt-modal-root" role="alertdialog" aria-modal="true" @click.self="cancelModal.open = false">
        <div class="vmt-modal-panel max-w-md">
          <header class="vmt-modal-header">
            <h2 class="vmt-modal-title text-base">Batalkan perubahan?</h2>
          </header>
          <div class="vmt-modal-body">
            <p class="text-sm text-slate-600">Perubahan yang belum disimpan akan hilang.</p>
          </div>
          <footer class="vmt-modal-footer">
            <button type="button" class="btn-secondary" @click="cancelModal.open = false">Lanjut edit</button>
            <button type="button" class="btn-page-primary rounded-lg px-4 py-2 text-sm" @click="confirmLeave">Ya, keluar</button>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch, reactive } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { IconDeviceFloppy } from '@tabler/icons-vue'
import { useToast } from '#imports'
import { validateVmtForm, apiErrorMessage, type VmtFormTipe } from '@/utils/visiMisiTujuanForm'
import { buildMisiCodeMaps, buildTujuanCodeMaps, buildVisiCodeMaps } from '@/utils/visiMisiTujuanCodes'

const router = useRouter()
const toast = useToast()
const route = useRoute()
const submitting = ref(false)
const cancelModal = reactive({ open: false })

const id = computed(() => Number(route.query.id))
const tipe = computed(() => String(route.query.tipe || '').toLowerCase())
const validTipes = ['visi', 'misi', 'tujuan']
const isValidRoute = computed(() => Number.isFinite(id.value) && id.value > 0 && validTipes.includes(tipe.value))
const tipeLabel = computed(() => {
  if (tipe.value === 'misi') return 'Misi'
  if (tipe.value === 'tujuan') return 'Tujuan'
  return 'Visi'
})
const listPath = computed(() => `/${route.params.slug}/master-visi-misi-tujuan`)

const { data: visiData, pending: vPending } = useFetch('/api/visi', { default: () => ({ data: [] }) })
const { data: misiData, pending: mPending } = useFetch('/api/misi', { default: () => [] })
const { data: tujuanData, pending: tPending } = useFetch('/api/tujuan', { default: () => [] })

const loading = computed(() => vPending.value || mPending.value || tPending.value)

const form = ref({
  parentId: null as number | null,
  text: '',
})
const initialSnapshot = ref('')

function snapshotForm() {
  return JSON.stringify({
    parentId: form.value.parentId,
    text: form.value.text,
  })
}

const displayKode = computed(() => {
  const d = detail.value
  if (!d) return ''
  const tid = id.value
  if (tipe.value === 'visi') {
    const list = Array.isArray(visiData.value) ? visiData.value : (visiData.value?.data || [])
    const map = buildVisiCodeMaps(list)
    const fromDb = (d as { kode?: string }).kode?.trim()
    return fromDb || map.get(tid) || ''
  }
  if (tipe.value === 'misi') {
    const visiList = Array.isArray(visiData.value) ? visiData.value : (visiData.value?.data || [])
    const misiList = Array.isArray(misiData.value) ? misiData.value : (misiData.value?.data || [])
    const map = buildMisiCodeMaps(visiList, misiList)
    const fromDb = (d as { kode?: string }).kode?.trim()
    return fromDb || map.get(tid) || '—'
  }
  const tujuanList = Array.isArray(tujuanData.value) ? tujuanData.value : (tujuanData.value?.data || [])
  const map = buildTujuanCodeMaps(tujuanList)
  const fromDb = (d as { kode?: string }).kode?.trim()
  return fromDb || map.get(tid) || '—'
})

const detail = computed(() => {
  const tid = id.value
  const tp = tipe.value
  if (tp === 'visi') {
    const list = Array.isArray(visiData.value) ? visiData.value : (visiData.value?.data || [])
    return list.find((v: { id: number }) => v.id === tid)
  }
  if (tp === 'misi') {
    const list = Array.isArray(misiData.value) ? misiData.value : (misiData.value?.data || [])
    return list.find((m: { id: number }) => m.id === tid)
  }
  if (tp === 'tujuan') {
    const list = Array.isArray(tujuanData.value) ? tujuanData.value : (tujuanData.value?.data || [])
    return list.find((t: { id: number }) => t.id === tid)
  }
  return null
})

const notFound = computed(() => isValidRoute.value && !loading.value && !detail.value)

watch(
  detail,
  (d) => {
    if (!d) return
    const tp = tipe.value
    if (tp === 'visi') {
      form.value.text = (d as { visiText?: string }).visiText || ''
      form.value.parentId = null
    } else if (tp === 'misi') {
      form.value.text = (d as { misiText?: string }).misiText || ''
      form.value.parentId = (d as { visiId?: number }).visiId ?? null
    } else {
      form.value.text = (d as { tujuanText?: string }).tujuanText || ''
      form.value.parentId = (d as { misiId?: number }).misiId ?? null
    }
    initialSnapshot.value = snapshotForm()
  },
  { immediate: true },
)

const isDirty = computed(() => initialSnapshot.value !== '' && snapshotForm() !== initialSnapshot.value)

const parentList = computed(() => {
  if (tipe.value === 'misi') {
    const list = Array.isArray(visiData.value) ? visiData.value : (visiData.value?.data || [])
    return list.map((v: { id: number; visiText: string }) => ({ id: v.id, text: v.visiText }))
  }
  if (tipe.value === 'tujuan') {
    const list = Array.isArray(misiData.value) ? misiData.value : (misiData.value?.data || [])
    return list.map((m: { id: number; misiText: string }) => ({ id: m.id, text: m.misiText }))
  }
  return []
})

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
  if (submitting.value || !isValidRoute.value) return

  const formTipe = tipe.value.toUpperCase() as VmtFormTipe
  const validationError = validateVmtForm({
    tipe: formTipe,
    text: form.value.text,
    parentId: form.value.parentId,
    parentOptionsCount: parentList.value.length,
  })
  if (validationError) {
    toast.error(validationError)
    return
  }

  submitting.value = true
  try {
    const endpoint = `/api/${tipe.value}`
    const body: Record<string, unknown> = { id: id.value }
    const text = form.value.text.trim()

    if (tipe.value === 'visi') {
      body.visiText = text
    } else if (tipe.value === 'misi') {
      body.misiText = text
      body.visiId = form.value.parentId
    } else {
      body.tujuanText = text
      body.misiId = form.value.parentId
    }

    await $fetch(endpoint, { method: 'PUT', body })
    toast.success('Perubahan berhasil disimpan.')
    router.push(listPath.value)
  } catch (error: unknown) {
    console.error('Error saving:', error)
    toast.error(`Gagal memperbarui: ${apiErrorMessage(error)}`)
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.btn-page-primary {
  background: var(--sv-brand-700, #1f4f85);
  color: #fff;
  font-weight: 600;
}
.btn-page-primary:hover:not(:disabled) {
  background: var(--sv-brand-800, #1a3d66);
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
  border-color: var(--sv-brand-700, #1f4f85);
}
.field-meta {
  font-size: 0.6875rem;
  color: rgb(148 163 184);
  margin-top: 0.25rem;
}
.field-kode-readonly {
  margin: 0;
  font-family: ui-monospace, monospace;
  font-size: 0.9375rem;
  font-weight: 700;
  color: rgb(51 65 85);
  padding: 0.5rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid rgb(226 232 240);
  background: rgb(248 250 252);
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
