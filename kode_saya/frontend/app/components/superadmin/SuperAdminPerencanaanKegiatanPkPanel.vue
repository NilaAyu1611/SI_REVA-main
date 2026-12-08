<template>
  <div class="sa-pk space-y-4">
    <div class="sa-pk-hero">
      <div>
        <h2 class="sa-pk-title">Kelola usulan Target PK (semua unit)</h2>
        <p class="sa-pk-sub">
          Super Admin: ubah atau hapus usulan di database. Verifikasi setuju/tolak tetap di menu
          <strong>Verifikasi usulan</strong> (verifikator).
        </p>
      </div>
      <div class="sa-pk-filters">
        <FilterDropdown
          v-model="unitFilter"
          :options="unitOptions"
          :icon="IconBuilding"
          placeholder="Semua unit"
        />
        <FilterDropdown
          v-model="tahun"
          :options="yearOptions"
          :icon="IconCalendarEvent"
          placeholder="Tahun"
        />
        <select v-model="statusFilter" class="sa-select">
          <option value="all">Semua status</option>
          <option value="draft">Draft</option>
          <option value="proposed">Diusulkan</option>
          <option value="approved">Disetujui</option>
          <option value="rejected">Ditolak</option>
        </select>
        <button type="button" class="sa-btn" :disabled="loading" @click="load()">
          {{ loading ? 'Memuat…' : 'Muat ulang' }}
        </button>
      </div>
    </div>

    <div v-if="loading && !rows.length" class="sa-empty">Memuat usulan…</div>
    <div v-else-if="!filteredRows.length" class="sa-empty">Belum ada usulan PK untuk filter ini.</div>
    <div v-else class="sa-table-wrap">
      <table class="sa-table">
        <thead>
          <tr>
            <th>Unit</th>
            <th>Indikator</th>
            <th>Baseline</th>
            <th>Usulan</th>
            <th>Link</th>
            <th>Status</th>
            <th class="sa-col-act">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="row in filteredRows" :key="rowKey(row)">
            <td>{{ row.unitKerja ?? '—' }}</td>
            <td>
              <span class="sa-ind">{{ row.indikatorKinerja ?? row.kodeIku }}</span>
            </td>
            <td class="num">{{ row.baselineNilai ?? '—' }}</td>
            <td class="num">{{ row.targetUsulan ?? '—' }}</td>
            <td class="link-cell">
              <a
                v-if="linkOk(row.linkReferensi)"
                :href="String(row.linkReferensi)"
                target="_blank"
                rel="noopener noreferrer"
                class="sa-link"
              >Buka</a>
              <span v-else class="sa-muted">Kosong</span>
            </td>
            <td>
              <span class="sa-pill" :class="`sa-pill--${row.status}`">{{ statusLabel(row.status) }}</span>
            </td>
            <td class="sa-col-act">
              <button type="button" class="sa-icon-btn" title="Edit" @click="openEdit(row)">✎</button>
              <button type="button" class="sa-icon-btn sa-icon-btn--bad" title="Hapus" @click="confirmDelete(row)">
                🗑
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <dialog v-if="editOpen" class="sa-modal" open @click.self="editOpen = false">
      <form class="sa-modal-body" @submit.prevent="saveEdit">
        <h3 class="sa-modal-title">Edit usulan PK</h3>
        <p class="sa-modal-sub">{{ editRow?.unitKerja }} · {{ editRow?.indikatorKinerja }}</p>
        <label class="sa-label">Baseline</label>
        <input v-model="editForm.baseline" type="number" step="any" class="sa-input" />
        <label class="sa-label">Usulan PK</label>
        <input v-model="editForm.targetUsulan" type="number" step="any" class="sa-input" />
        <label class="sa-label">Target disetujui (opsional)</label>
        <input v-model="editForm.targetDisetujui" type="number" step="any" class="sa-input" />
        <label class="sa-label">Link referensi</label>
        <input v-model="editForm.linkReferensi" type="url" class="sa-input" />
        <label class="sa-label">Status</label>
        <select v-model="editForm.status" class="sa-input">
          <option value="draft">Draft</option>
          <option value="proposed">Diusulkan</option>
          <option value="approved">Disetujui</option>
          <option value="rejected">Ditolak</option>
        </select>
        <div class="sa-modal-actions">
          <button type="button" class="sa-btn sa-btn--ghost" @click="editOpen = false">Batal</button>
          <button type="submit" class="sa-btn sa-btn--primary" :disabled="saving">
            {{ saving ? 'Menyimpan…' : 'Simpan' }}
          </button>
        </div>
      </form>
    </dialog>

    <KegiatanPkUsulanRiwayat
      v-if="historyCtx"
      :indikator-kinerja-id="historyCtx.indikatorId"
      :unit-kerja-id="historyCtx.unitId"
      :tahun="historyCtx.tahun"
      :refresh-token="historyRefresh"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { IconBuilding, IconCalendarEvent } from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import KegiatanPkUsulanRiwayat from '@/components/kinerja/KegiatanPkUsulanRiwayat.vue'
import {
  apiAdminSaveKegiatanPk,
  apiDeleteKegiatanPk,
  apiListKegiatanPk,
  kegiatanPkApiMessage,
  type KegiatanPkUsulanApiRow,
} from '@/utils/kegiatanPkUsulanApi'
import { getRenstraDefaultYear, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'
import { useToast } from '#imports'

const props = defineProps<{
  unitOptions: { value: number | null; label: string }[]
}>()

const toast = useToast()
const tahun = ref(getRenstraDefaultYear())
const yearOptions = [...RENSTRA_YEARS]
const unitFilter = ref<number | null>(null)
const statusFilter = ref('all')
const loading = ref(false)
const saving = ref(false)
const rows = ref<KegiatanPkUsulanApiRow[]>([])
const editOpen = ref(false)
const editRow = ref<KegiatanPkUsulanApiRow | null>(null)
const historyRefresh = ref(0)
const historyCtx = ref<{ indikatorId: number; unitId: number; tahun: number } | null>(null)

const editForm = ref({
  baseline: '',
  targetUsulan: '',
  targetDisetujui: '',
  linkReferensi: '',
  status: 'draft',
})

const filteredRows = computed(() => {
  let list = rows.value
  if (statusFilter.value !== 'all') {
    list = list.filter((r) => String(r.status ?? '') === statusFilter.value)
  }
  return list
})

function rowKey(r: KegiatanPkUsulanApiRow) {
  return `${r.indikatorKinerjaId ?? r.indikatorId}-${r.unitKerjaId}-${r.tahun}`
}

function linkOk(link: unknown) {
  const s = String(link ?? '').trim()
  return s.length > 0 && !s.toLowerCase().startsWith('https://example.com')
}

function statusLabel(s: unknown) {
  switch (String(s ?? '')) {
    case 'proposed':
      return 'Diusulkan'
    case 'approved':
      return 'Disetujui'
    case 'rejected':
      return 'Ditolak'
    case 'draft':
      return 'Draft'
    default:
      return String(s ?? '—')
  }
}

async function load() {
  loading.value = true
  try {
    const y = Number(tahun.value)
    rows.value = await apiListKegiatanPk({
      tahun: y,
      unitKerjaId: unitFilter.value,
    })
  } catch (e) {
    toast.error('Gagal memuat', kegiatanPkApiMessage(e))
    rows.value = []
  } finally {
    loading.value = false
  }
}

function openEdit(row: KegiatanPkUsulanApiRow) {
  editRow.value = row
  editForm.value = {
    baseline: row.baselineNilai != null ? String(row.baselineNilai) : '',
    targetUsulan: row.targetUsulan != null ? String(row.targetUsulan) : '',
    targetDisetujui: row.targetDisetujui != null ? String(row.targetDisetujui) : '',
    linkReferensi: String(row.linkReferensi ?? ''),
    status: String(row.status ?? 'draft'),
  }
  const ind = Number(row.indikatorKinerjaId ?? row.indikatorId)
  const uk = Number(row.unitKerjaId)
  const y = Number(row.tahun ?? tahun.value)
  if (Number.isFinite(ind) && Number.isFinite(uk) && Number.isFinite(y)) {
    historyCtx.value = { indikatorId: ind, unitId: uk, tahun: y }
    historyRefresh.value++
  }
  editOpen.value = true
}

async function saveEdit() {
  const row = editRow.value
  if (!row) return
  const ind = Number(row.indikatorKinerjaId ?? row.indikatorId)
  const uk = Number(row.unitKerjaId)
  const y = Number(row.tahun ?? tahun.value)
  const skId = Number(row.skId)
  if (!Number.isFinite(ind) || !Number.isFinite(uk) || !Number.isFinite(skId)) {
    toast.error('Data tidak lengkap', 'Indikator / unit / SK tidak valid.')
    return
  }
  saving.value = true
  try {
    await apiAdminSaveKegiatanPk({
      indikatorKinerjaId: ind,
      skId,
      unitKerjaId: uk,
      tahun: y,
      baselineNilai: editForm.value.baseline === '' ? null : Number(editForm.value.baseline),
      targetUsulan: editForm.value.targetUsulan === '' ? null : Number(editForm.value.targetUsulan),
      targetDisetujui:
        editForm.value.targetDisetujui === '' ? null : Number(editForm.value.targetDisetujui),
      linkReferensi: editForm.value.linkReferensi.trim(),
      status: editForm.value.status,
    })
    toast.success('Tersimpan', 'Usulan PK diperbarui (super admin).')
    editOpen.value = false
    historyRefresh.value++
    await load()
  } catch (e) {
    toast.error('Gagal simpan', kegiatanPkApiMessage(e))
  } finally {
    saving.value = false
  }
}

async function confirmDelete(row: KegiatanPkUsulanApiRow) {
  const ind = Number(row.indikatorKinerjaId ?? row.indikatorId)
  const uk = Number(row.unitKerjaId)
  const y = Number(row.tahun ?? tahun.value)
  if (!window.confirm(`Hapus usulan PK indikator ${ind} · ${row.unitKerja}?`)) return
  try {
    await apiDeleteKegiatanPk({ indikatorKinerjaId: ind, unitKerjaId: uk, tahun: y })
    toast.success('Dihapus', 'Usulan PK dihapus dari database.')
    await load()
  } catch (e) {
    toast.error('Gagal hapus', kegiatanPkApiMessage(e))
  }
}

watch([tahun, unitFilter], () => void load(), { immediate: true })
</script>

<style scoped>
.sa-pk-hero {
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  justify-content: space-between;
  padding: 0 0.5rem;
}
.sa-pk-title {
  margin: 0;
  font-size: 1.125rem;
  font-weight: 800;
  color: #0f172a;
}
.sa-pk-sub {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
  max-width: 36rem;
  line-height: 1.45;
}
.sa-pk-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}
.sa-select,
.sa-input {
  padding: 0.45rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.sa-btn {
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.45rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  cursor: pointer;
}
.sa-btn--primary {
  background: #2663a3;
  color: #fff;
  border-color: #2663a3;
}
.sa-btn--ghost {
  background: #f8fafc;
}
.sa-table-wrap {
  overflow-x: auto;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  background: #fff;
}
.sa-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.sa-table th {
  text-align: left;
  padding: 0.6rem 0.75rem;
  background: #f8fafc;
  font-size: 0.625rem;
  text-transform: uppercase;
  color: #64748b;
}
.sa-table td {
  padding: 0.55rem 0.75rem;
  border-top: 1px solid #f1f5f9;
  vertical-align: middle;
}
.sa-col-act {
  width: 5rem;
  text-align: center;
}
.num {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
}
.sa-ind {
  font-weight: 600;
  color: #334155;
}
.sa-link {
  color: #1d4ed8;
  font-weight: 700;
}
.sa-muted {
  color: #94a3b8;
  font-size: 0.75rem;
}
.sa-pill {
  font-size: 0.625rem;
  font-weight: 700;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
  background: #f1f5f9;
}
.sa-pill--proposed {
  background: #fffbeb;
  color: #b45309;
}
.sa-pill--approved {
  background: #ecfdf5;
  color: #047857;
}
.sa-pill--rejected {
  background: #fef2f2;
  color: #b91c1c;
}
.sa-icon-btn {
  border: none;
  background: transparent;
  cursor: pointer;
  padding: 0.25rem;
}
.sa-icon-btn--bad:hover {
  color: #b91c1c;
}
.sa-empty {
  text-align: center;
  padding: 2rem;
  color: #94a3b8;
  font-size: 0.875rem;
}
.sa-modal {
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(15, 23, 42, 0.45);
  border: none;
  padding: 1rem;
  max-width: none;
  max-height: none;
}
.sa-modal-body {
  width: min(420px, 100%);
  background: #fff;
  border-radius: 0.75rem;
  padding: 1.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.sa-modal-title {
  margin: 0;
  font-size: 1rem;
  font-weight: 800;
}
.sa-modal-sub {
  margin: 0 0 0.5rem;
  font-size: 0.75rem;
  color: #64748b;
}
.sa-label {
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #94a3b8;
  margin-top: 0.35rem;
}
.sa-modal-actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  margin-top: 0.75rem;
}
</style>
