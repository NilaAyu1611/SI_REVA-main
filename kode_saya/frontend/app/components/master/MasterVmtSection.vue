<template>
  <section
    class="vmt-section bg-white rounded-xl border border-slate-200/90 shadow-sm overflow-hidden"
    :class="variant ? `vmt-section--${variant}` : ''"
  >
    <div class="vmt-section-head">
      <div class="vmt-section-title-wrap">
        <span class="vmt-section-accent" aria-hidden="true" />
        <h2 class="vmt-section-title">{{ title }}</h2>
      </div>
      <NuxtLink v-if="addHref" :to="addHref" class="vmt-section-add">
        <IconPlus :size="17" stroke-width="2.25" />
        Tambah
      </NuxtLink>
    </div>
    <div class="vmt-search-wrap">
      <div class="relative">
        <input
          :value="search"
          type="search"
          :placeholder="searchPlaceholder"
          class="vmt-search-input"
          @input="emit('update:search', ($event.target as HTMLInputElement).value)"
        />
        <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
        </svg>
      </div>
    </div>
    <div class="min-w-0 overflow-x-auto">
      <table class="vmt-table w-full text-[12px] sm:text-[13px] border-collapse">
        <colgroup>
          <col class="col-no" />
          <col class="col-kode" />
          <col class="col-text" />
          <col class="col-action" />
        </colgroup>
        <thead class="vmt-table-head">
          <tr>
            <th class="th-no">No</th>
            <th class="th-kode">Kode</th>
            <th class="th-text">{{ columnLabel }}</th>
            <th class="th-action">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!rows.length">
            <td colspan="4" class="empty-cell">Tidak ada data.</td>
          </tr>
          <tr v-for="(row, index) in rows" :key="row.id" class="vmt-table-row">
            <td class="td-no"><span class="row-no">{{ startNo + index }}</span></td>
            <td class="td-kode"><span class="kode-mono">{{ formatKodeTampilan(row.kode) }}</span></td>
            <td class="td-text">
              <span class="master-nomenklatur-text" :title="row.text">{{ row.text }}</span>
            </td>
            <td class="td-action">
              <div class="td-center action-group">
                <NuxtLink
                  :to="editHref(row)"
                  class="action-btn action-btn-edit"
                  title="Ubah"
                >
                  <IconPencil :size="14" stroke-width="2" />
                </NuxtLink>
                <button type="button" class="action-btn action-btn-delete" title="Hapus" @click="emit('delete', row)">
                  <IconTrash :size="14" stroke-width="2" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div
      v-if="totalCount > 0"
      class="vmt-footer"
    >
      <span>Menampilkan {{ rangeLabel }} dari {{ totalCount }} entri</span>
      <div class="flex items-center gap-2">
        <label class="flex items-center gap-1">
          Per halaman
          <select :value="pageSize" class="page-size-select" @change="onPageSizeChange">
            <option v-for="n in pageSizeOptions" :key="n" :value="n">{{ n }}</option>
          </select>
        </label>
        <button type="button" class="page-btn" :disabled="page <= 1" @click="emit('update:page', page - 1)">Prev</button>
        <span class="tabular-nums">{{ page }} / {{ totalPages }}</span>
        <button type="button" class="page-btn" :disabled="page >= totalPages" @click="emit('update:page', page + 1)">Next</button>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { IconPencil, IconTrash, IconPlus } from '@tabler/icons-vue'
import { formatKodeTampilan } from '@/utils/renstraKodeStandar'

export type VmtSectionRow = {
  id: number
  kode: string
  text: string
  tipe: 'VISI' | 'MISI' | 'TUJUAN'
}

const props = withDefaults(
  defineProps<{
    title: string
    columnLabel: string
    searchPlaceholder?: string
    search: string
    rows: VmtSectionRow[]
    totalCount: number
    page: number
    pageSize: number
    startNo: number
    rangeLabel: string
    totalPages: number
    addHref?: string
    slug: string
    pageSizeOptions?: number[]
    /** visi | misi | tujuan — aksen warna di header */
    variant?: 'visi' | 'misi' | 'tujuan'
  }>(),
  {
    searchPlaceholder: 'Cari…',
    pageSizeOptions: () => [5, 10, 15],
    variant: undefined,
  },
)

const emit = defineEmits<{
  'update:search': [value: string]
  'update:page': [value: number]
  'update:pageSize': [value: number]
  delete: [row: VmtSectionRow]
}>()

function editHref(row: VmtSectionRow) {
  return `/${props.slug}/master-visi-misi-tujuan/edit?id=${row.id}&tipe=${row.tipe.toLowerCase()}`
}

function onPageSizeChange(e: Event) {
  emit('update:pageSize', Number((e.target as HTMLSelectElement).value))
}
</script>

<style scoped>
.vmt-section {
  --vmt-accent: var(--sv-brand-700, #2c78c8);
}
.vmt-section--visi { --vmt-accent: var(--sv-brand-700, #2c78c8); }
.vmt-section--misi { --vmt-accent: #2563eb; }
.vmt-section--tujuan { --vmt-accent: #d97706; }

.vmt-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.875rem 1rem 0.875rem 0.875rem;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(105deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 42%);
}
.vmt-section-title-wrap {
  display: flex;
  align-items: center;
  gap: 0.625rem;
  min-width: 0;
}
.vmt-section-accent {
  width: 4px;
  align-self: stretch;
  min-height: 1.75rem;
  border-radius: 999px;
  background: linear-gradient(180deg, var(--vmt-accent) 0%, var(--sv-brand-900, #0e3359) 100%);
  flex-shrink: 0;
}
.vmt-section-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--sv-brand-900, #0e3359);
}
.vmt-section-add {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #fff;
  padding: 0.5rem 0.9375rem;
  border-radius: 0.5rem;
  border: 1px solid var(--sv-brand-800, #1d5691);
  background: linear-gradient(180deg, var(--sv-brand-700, #2c78c8) 0%, var(--sv-brand-800, #1d5691) 100%);
  box-shadow: 0 1px 2px rgb(14 51 89 / 0.18), 0 1px 3px rgb(14 51 89 / 0.12);
  transition: transform 0.15s ease, box-shadow 0.15s ease, filter 0.15s ease;
  flex-shrink: 0;
  text-decoration: none;
}
.vmt-section-add:hover {
  filter: brightness(1.05);
  box-shadow: 0 4px 14px rgb(14 51 89 / 0.22);
  transform: translateY(-1px);
}
.vmt-section-add:active {
  transform: translateY(0);
  box-shadow: 0 1px 2px rgb(14 51 89 / 0.15);
}

.vmt-search-wrap {
  padding: 0.625rem 1rem;
  border-bottom: 1px solid #e8edf2;
  background: #f8fafc;
}
.vmt-search-input {
  width: 100%;
  padding: 0.5rem 0.75rem 0.5rem 2.25rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
  color: #334155;
  transition: border-color 0.15s, box-shadow 0.15s;
}
.vmt-search-input::placeholder {
  color: #94a3b8;
}
.vmt-search-input:focus {
  outline: none;
  border-color: var(--sv-brand-700, #2c78c8);
  box-shadow: 0 0 0 3px rgb(44 120 200 / 0.15);
}

.vmt-table {
  table-layout: fixed;
  width: 100%;
}
.col-no { width: 3rem; }
.col-kode { width: 6.25rem; }
.col-action { width: 5.5rem; }

.vmt-table th,
.vmt-table td {
  padding: 0.5625rem 0.75rem;
  vertical-align: middle;
}
.vmt-table-head tr {
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
}
.vmt-table-head th {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.045em;
  text-transform: uppercase;
  color: #f8fafc;
}
.th-no,
.th-kode,
.th-text,
.th-action {
  text-align: center;
}

.td-no,
.td-kode,
.td-action {
  text-align: center;
}

.td-text {
  text-align: left;
}

.vmt-table-row:hover { background: #f4f8fc; }
.vmt-table tbody td { border-bottom: 1px solid #e8edf2; }

.empty-cell {
  padding: 2rem 1rem;
  text-align: center;
  color: #64748b;
}
.row-no {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}
.kode-mono {
  display: inline-block;
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--sv-brand-900, #0e3359);
  padding: 0.2rem 0.5rem;
  border-radius: 0.375rem;
  background: linear-gradient(180deg, #fff 0%, var(--sv-brand-50, #f3f8fc) 100%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
}
.td-center {
  display: flex;
  align-items: center;
  justify-content: center;
}
.action-group {
  display: inline-flex;
  gap: 0.25rem;
}
.action-btn {
  height: 1.75rem;
  width: 1.75rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: background 0.15s, color 0.15s, border-color 0.15s, transform 0.12s;
  cursor: pointer;
}
.action-btn:active {
  transform: scale(0.96);
}
.action-btn-edit {
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border-color: var(--sv-brand-100, #cbdeec);
}
.action-btn-edit:hover {
  color: #fff;
  background: var(--sv-brand-700, #2c78c8);
}
.action-btn-delete {
  color: #991b1b;
  background: #fff;
  border-color: #fecaca;
}
.action-btn-delete:hover {
  color: #fff;
  background: #b91c1c;
}
.vmt-footer {
  padding: 0.625rem 1rem;
  border-top: 1px solid #e8edf2;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 100%);
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  font-size: 0.75rem;
  color: #64748b;
}
@media (min-width: 640px) {
  .vmt-footer {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
  }
}
.page-btn {
  padding: 0.3125rem 0.75rem;
  border-radius: 0.375rem;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  background: #fff;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--sv-brand-800, #1d5691);
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s;
}
.page-btn:hover:not(:disabled) {
  background: var(--sv-brand-50, #f3f8fc);
  border-color: var(--sv-brand-700, #2c78c8);
}
.page-btn:disabled {
  opacity: 0.35;
  cursor: not-allowed;
}
.page-size-select {
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  font-size: 0.75rem;
  padding: 0.1875rem 0.375rem;
  color: #475569;
  background: #fff;
}
</style>
