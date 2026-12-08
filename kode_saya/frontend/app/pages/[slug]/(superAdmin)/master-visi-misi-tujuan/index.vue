<template>
  <div class="vmt-page w-full min-w-0 max-w-full space-y-5">
    <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">
      Master Visi, Misi &amp; Tujuan
      <span class="text-base font-medium text-slate-500">· {{ activePeriodeLabel }}</span>
    </h1>

    <div class="stats-grid">
      <div class="stat-card stat-card-visi">
        <div class="stat-icon-wrap stat-icon-visi" aria-hidden="true">
          <IconEye :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Visi</p>
          <p class="stat-value">{{ summary.visi }}</p>
        </div>
      </div>
      <div class="stat-card stat-card-misi">
        <div class="stat-icon-wrap stat-icon-misi" aria-hidden="true">
          <IconTarget :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Misi</p>
          <p class="stat-value">{{ summary.misi }}</p>
        </div>
      </div>
      <div class="stat-card stat-card-tujuan">
        <div class="stat-icon-wrap stat-icon-tujuan" aria-hidden="true">
          <IconFlag :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Tujuan</p>
          <p class="stat-value">{{ summary.tujuan }}</p>
        </div>
      </div>
    </div>

    <div v-if="loading" class="p-10 text-sm text-slate-500 text-center bg-white rounded-lg border border-slate-200">
      Memuat data…
    </div>
    <div v-else-if="errorMessage" class="p-10 text-sm text-red-600 text-center bg-white rounded-lg border border-slate-200">
      {{ errorMessage }}
    </div>
    <div v-else class="space-y-6">
      <MasterVmtSection
        variant="visi"
        title="VISI"
        column-label="Nomenklatur visi"
        search-placeholder="Cari visi…"
        v-model:search="searchVisi"
        v-model:page="pageVisi"
        v-model:page-size="pageSizeVisi"
        :page="visiPage.page"
        :rows="visiPage.rows"
        :total-count="visiPage.total"
        :start-no="visiPage.startNo"
        :range-label="visiPage.rangeLabel"
        :total-pages="visiPage.totalPages"
        :slug="slug"
        :add-href="addHref('VISI')"
        @delete="openDeleteModal"
      />
      <MasterVmtSection
        variant="misi"
        title="MISI"
        column-label="Nomenklatur misi"
        search-placeholder="Cari misi…"
        v-model:search="searchMisi"
        v-model:page="pageMisi"
        v-model:page-size="pageSizeMisi"
        :page="misiPage.page"
        :rows="misiPage.rows"
        :total-count="misiPage.total"
        :start-no="misiPage.startNo"
        :range-label="misiPage.rangeLabel"
        :total-pages="misiPage.totalPages"
        :slug="slug"
        :add-href="addHref('MISI')"
        @delete="openDeleteModal"
      />
      <MasterVmtSection
        variant="tujuan"
        title="TUJUAN"
        column-label="Nomenklatur tujuan"
        search-placeholder="Cari tujuan…"
        v-model:search="searchTujuan"
        v-model:page="pageTujuan"
        v-model:page-size="pageSizeTujuan"
        :page="tujuanPage.page"
        :rows="tujuanPage.rows"
        :total-count="tujuanPage.total"
        :start-no="tujuanPage.startNo"
        :range-label="tujuanPage.rangeLabel"
        :total-pages="tujuanPage.totalPages"
        :slug="slug"
        :add-href="addHref('TUJUAN')"
        @delete="openDeleteModal"
      />
    </div>

    <Teleport to="body">
      <div
        v-if="deleteModal.open"
        class="vmt-modal-root"
        role="alertdialog"
        aria-modal="true"
        @click.self="closeDeleteModal"
      >
        <div class="vmt-modal-panel">
          <header class="vmt-modal-header vmt-modal-header-danger">
            <div>
              <p class="vmt-modal-eyebrow">Konfirmasi</p>
              <h2 class="vmt-modal-title">Hapus {{ deleteModal.tipe }}?</h2>
            </div>
            <button type="button" class="vmt-modal-close" aria-label="Tutup" @click="closeDeleteModal">
              <IconX :size="20" stroke-width="2" />
            </button>
          </header>
          <div class="vmt-modal-body">
            <p class="text-sm text-slate-700 leading-relaxed">
              Data <strong>{{ deleteModal.kode }}</strong> akan dihapus permanen.
            </p>
            <p class="mt-2 text-sm text-slate-800 line-clamp-3">{{ deleteModal.preview }}</p>
            <p v-if="deleteModal.tipe === 'VISI' && deleteModal.childMisi > 0" class="form-hint mt-3">
              {{ deleteModal.childMisi }} misi (dan tujuan di bawahnya) ikut terhapus.
            </p>
            <p v-else-if="deleteModal.tipe === 'MISI' && deleteModal.childTujuan > 0" class="form-hint mt-3">
              {{ deleteModal.childTujuan }} tujuan terkait ikut terhapus.
            </p>
          </div>
          <footer class="vmt-modal-footer">
            <button type="button" class="btn-secondary" :disabled="deleteModal.loading" @click="closeDeleteModal">
              Batal
            </button>
            <button type="button" class="btn-danger" :disabled="deleteModal.loading" @click="confirmDelete">
              {{ deleteModal.loading ? 'Menghapus…' : 'Ya, hapus' }}
            </button>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { computed, reactive, ref, watch, watchEffect } from 'vue'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'
import { useRoute } from 'vue-router'
import { IconEye, IconTarget, IconFlag, IconX } from '@tabler/icons-vue'
import { useToast } from '#imports'
import MasterVmtSection, { type VmtSectionRow } from '@/components/master/MasterVmtSection.vue'
import { buildMisiCodeMaps, buildTujuanCodeMaps, buildVisiCodeMaps } from '@/utils/visiMisiTujuanCodes'
import { formatKodeTampilan } from '@/utils/renstraKodeStandar'
import { apiErrorMessage } from '@/utils/visiMisiTujuanForm'

const route = useRoute()
const toast = useToast()
const slug = computed(() => String(route.params.slug || 'super_admin'))

const { belongsToActivePeriode, activePeriodeLabel, onPeriodeChanged } = useRenstraPeriodScope()

const searchVisi = ref('')
const searchMisi = ref('')
const searchTujuan = ref('')
const pageVisi = ref(1)
const pageMisi = ref(1)
const pageTujuan = ref(1)
const pageSizeVisi = ref(5)
const pageSizeMisi = ref(5)
const pageSizeTujuan = ref(5)

const { data: visiData, error: vError, pending: vLoading, refresh: refreshVisi } = useFetch('/api/visi', {
  lazy: true,
  default: () => ({ data: [] }),
})
const { data: misiData, error: mError, pending: mLoading, refresh: refreshMisi } = useFetch('/api/misi', {
  lazy: true,
  default: () => [],
})
const { data: tujuanData, error: tError, pending: tLoading, refresh: refreshTujuan } = useFetch('/api/tujuan', {
  lazy: true,
  default: () => [],
})

/** Hanya layar kosong saat muat pertama; jangan sembunyikan tabel saat refresh setelah hapus/simpan. */
const initialLoadDone = ref(false)
watchEffect(() => {
  if (!vLoading.value && !mLoading.value && !tLoading.value) {
    initialLoadDone.value = true
  }
})
const loading = computed(
  () => !initialLoadDone.value && (vLoading.value || mLoading.value || tLoading.value),
)
const errorMessage = computed(() => {
  if (vError.value || mError.value || tError.value) return 'Gagal memuat visi, misi, atau tujuan.'
  return ''
})

function asVisiList(raw: unknown): { id: number; periodeId?: number; kode?: string; visiText: string }[] {
  if (Array.isArray(raw)) return raw as { id: number; periodeId?: number; kode?: string; visiText: string }[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: { id: number; periodeId?: number; kode?: string; visiText: string }[] }).data
  }
  return []
}

function asList<T>(raw: unknown): T[] {
  if (Array.isArray(raw)) return raw as T[]
  if (raw && typeof raw === 'object' && Array.isArray((raw as { data?: unknown }).data)) {
    return (raw as { data: T[] }).data
  }
  return []
}

const visiListAll = computed(() => asVisiList(visiData.value))
const misiListAll = computed(() => asList<{ id: number; visiId?: number; kode?: string; misiText: string }>(misiData.value))
const tujuanListAll = computed(() => asList<{ id: number; misiId?: number; kode?: string; tujuanText: string }>(tujuanData.value))

const visiList = computed(() =>
  visiListAll.value.filter((v) => belongsToActivePeriode(v.periodeId ?? (v as { periode_id?: number }).periode_id)),
)
const visiIdSet = computed(() => new Set(visiList.value.map((v) => v.id)))
const misiList = computed(() => misiListAll.value.filter((m) => visiIdSet.value.has(Number(m.visiId))))
const misiIdSet = computed(() => new Set(misiList.value.map((m) => m.id)))
const tujuanList = computed(() => tujuanListAll.value.filter((t) => misiIdSet.value.has(Number(t.misiId))))

const visiCodeById = computed(() => buildVisiCodeMaps(visiList.value))
const misiCodeById = computed(() => buildMisiCodeMaps(visiList.value, misiList.value))
const tujuanCodeById = computed(() => buildTujuanCodeMaps(tujuanList.value))

const visiRows = computed<VmtSectionRow[]>(() =>
  [...visiList.value]
    .sort((a, b) => a.id - b.id)
    .map((v, index) => ({
      id: v.id,
      tipe: 'VISI' as const,
      kode: formatKodeTampilan(visiCodeById.value.get(v.id) || v.kode?.trim() || `V.${index + 1}`),
      text: v.visiText || '—',
    })),
)

const misiRows = computed<VmtSectionRow[]>(() =>
  [...misiList.value]
    .sort((a, b) => {
      const va = a.visiId ?? 0
      const vb = b.visiId ?? 0
      if (va !== vb) return va - vb
      return a.id - b.id
    })
    .map((m) => ({
      id: m.id,
      tipe: 'MISI' as const,
      kode: formatKodeTampilan(misiCodeById.value.get(m.id) || m.kode?.trim() || '—'),
      text: m.misiText || '—',
    })),
)

const tujuanRows = computed<VmtSectionRow[]>(() =>
  [...tujuanList.value]
    .sort((a, b) => a.id - b.id)
    .map((t) => ({
      id: t.id,
      tipe: 'TUJUAN' as const,
      kode: formatKodeTampilan(tujuanCodeById.value.get(t.id) || t.kode?.trim() || '—'),
      text: t.tujuanText || '—',
    })),
)

function paginate(rows: VmtSectionRow[], search: string, page: number, pageSize: number) {
  const q = search.trim().toLowerCase()
  const filtered = q
    ? rows.filter((r) => r.kode.toLowerCase().includes(q) || r.text.toLowerCase().includes(q))
    : rows
  const total = filtered.length
  const totalPages = Math.max(1, Math.ceil(total / pageSize))
  const safePage = Math.min(Math.max(1, page), totalPages)
  const start = (safePage - 1) * pageSize
  const slice = filtered.slice(start, start + pageSize)
  const startNo = total ? start + 1 : 0
  const end = Math.min(start + pageSize, total)
  const rangeLabel = total ? `${startNo}–${end}` : '0'
  return { rows: slice, total, totalPages, startNo, rangeLabel, safePage }
}

const visiPage = computed(() => {
  const p = paginate(visiRows.value, searchVisi.value, pageVisi.value, pageSizeVisi.value)
  return { ...p, page: p.safePage }
})
const misiPage = computed(() => {
  const p = paginate(misiRows.value, searchMisi.value, pageMisi.value, pageSizeMisi.value)
  return { ...p, page: p.safePage }
})
const tujuanPage = computed(() => {
  const p = paginate(tujuanRows.value, searchTujuan.value, pageTujuan.value, pageSizeTujuan.value)
  return { ...p, page: p.safePage }
})

watch(searchVisi, () => { pageVisi.value = 1 })
watch(searchMisi, () => { pageMisi.value = 1 })
watch(searchTujuan, () => { pageTujuan.value = 1 })
watch(pageSizeVisi, () => { pageVisi.value = 1 })
watch(pageSizeMisi, () => { pageMisi.value = 1 })
watch(pageSizeTujuan, () => { pageTujuan.value = 1 })
watch(() => visiPage.value.page, (p) => { if (p !== pageVisi.value) pageVisi.value = p })
watch(() => misiPage.value.page, (p) => { if (p !== pageMisi.value) pageMisi.value = p })
watch(() => tujuanPage.value.page, (p) => { if (p !== pageTujuan.value) pageTujuan.value = p })

const summary = computed(() => ({
  visi: visiList.value.length,
  misi: misiList.value.length,
  tujuan: tujuanList.value.length,
}))

function addHref(tipe: 'VISI' | 'MISI' | 'TUJUAN') {
  return `/${slug.value}/master-visi-misi-tujuan/add?tipe=${tipe.toLowerCase()}`
}

const deleteModal = reactive({
  open: false,
  loading: false,
  id: null as number | null,
  tipe: '' as VmtSectionRow['tipe'] | '',
  kode: '',
  preview: '',
  childMisi: 0,
  childTujuan: 0,
})

function openDeleteModal(row: VmtSectionRow) {
  deleteModal.id = row.id
  deleteModal.tipe = row.tipe
  deleteModal.kode = row.kode
  deleteModal.preview = row.text
  deleteModal.childMisi = 0
  deleteModal.childTujuan = 0
  if (row.tipe === 'VISI') {
    const misiIds = misiList.value.filter((m) => m.visiId === row.id).map((m) => m.id)
    deleteModal.childMisi = misiIds.length
    deleteModal.childTujuan = tujuanList.value.filter((t) => t.misiId != null && misiIds.includes(t.misiId)).length
  } else if (row.tipe === 'MISI') {
    deleteModal.childTujuan = tujuanList.value.filter((t) => t.misiId === row.id).length
  }
  deleteModal.open = true
  deleteModal.loading = false
}

function closeDeleteModal(force = false) {
  if (deleteModal.loading && !force) return
  deleteModal.open = false
  deleteModal.loading = false
}

function reloadForPeriode() {
  pageVisi.value = 1
  pageMisi.value = 1
  pageTujuan.value = 1
  void Promise.all([refreshVisi(), refreshMisi(), refreshTujuan()])
}

onPeriodeChanged(reloadForPeriode)

async function refreshAfterDelete(tipe: VmtSectionRow['tipe']) {
  if (tipe === 'VISI') {
    await Promise.all([refreshVisi(), refreshMisi(), refreshTujuan()])
  } else if (tipe === 'MISI') {
    await Promise.all([refreshMisi(), refreshTujuan()])
  } else {
    await refreshTujuan()
  }
}

async function confirmDelete() {
  if (deleteModal.loading || deleteModal.id == null || !deleteModal.tipe) return
  const tipe = deleteModal.tipe
  const id = deleteModal.id
  deleteModal.loading = true
  try {
    await $fetch(`/api/${tipe.toLowerCase()}`, {
      method: 'DELETE',
      body: { id },
    })
    closeDeleteModal(true)
    toast.success(`${tipe} berhasil dihapus.`)
    void refreshAfterDelete(tipe)
  } catch (err) {
    toast.error(`Gagal menghapus: ${apiErrorMessage(err)}`)
    deleteModal.loading = false
  }
}
</script>

<style scoped>
.vmt-page {
  --sv-brand-900: #0e3359;
  --sv-brand-800: #1d5691;
  --sv-brand-700: #2c78c8;
  --sv-brand-100: #cbdeec;
  --sv-brand-50: #f3f8fc;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
}
@media (min-width: 640px) {
  .stats-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
.stat-card {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  padding: 1rem 1.125rem;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}
.stat-card:hover {
  box-shadow: 0 4px 12px rgb(15 23 42 / 0.06);
  transform: translateY(-1px);
}
.stat-card-visi { border-left: 4px solid var(--sv-brand-700, #1f4f85); }
.stat-card-misi { border-left: 4px solid #2563eb; }
.stat-card-tujuan { border-left: 4px solid #d97706; }
.stat-icon-wrap {
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}
.stat-icon-visi { color: var(--sv-brand-800); background: var(--sv-brand-50); }
.stat-icon-misi { color: #1d4ed8; background: #eff6ff; }
.stat-icon-tujuan { color: #b45309; background: #fffbeb; }
.stat-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
  margin: 0;
}
.stat-value {
  font-size: 1.5rem;
  font-weight: 700;
  color: #0f172a;
  margin-top: 0.15rem;
}
.vmt-modal-root {
  position: fixed;
  inset: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgb(15 23 42 / 0.45);
}
.vmt-modal-panel {
  width: 100%;
  max-width: 28rem;
  background: #fff;
  border-radius: 0.75rem;
  overflow: hidden;
}
.vmt-modal-header {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: linear-gradient(180deg, var(--sv-brand-800) 0%, var(--sv-brand-900) 100%);
  color: #f8fafc;
}
.vmt-modal-header-danger {
  background: linear-gradient(180deg, #991b1b 0%, #7f1d1d 100%);
}
.vmt-modal-eyebrow {
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  margin: 0;
  opacity: 0.85;
}
.vmt-modal-title {
  font-size: 1.125rem;
  font-weight: 700;
  margin: 0.25rem 0 0;
}
.vmt-modal-close {
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
}
.vmt-modal-body { padding: 1.25rem; }
.vmt-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 1rem 1.25rem;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
}
.form-hint { font-size: 0.75rem; color: #64748b; }
.btn-secondary, .btn-danger {
  height: 2.375rem;
  padding: 0 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  cursor: pointer;
}
.btn-secondary {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #475569;
}
.btn-danger {
  border: 1px solid #7f1d1d;
  background: #b91c1c;
  color: #fff;
}
</style>
