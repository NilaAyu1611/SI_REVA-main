<template>
  <section
    class="ra-ik-card ra-ik-card--indikator"
    :class="{
      'ra-ik-card--collapsed': !expanded,
      'ra-ik-card--rejected-open': expanded && ind.paketStatus === 'rejected',
    }"
    :aria-labelledby="`ik-title-${ind.indikatorKinerjaId}`"
  >
    <header class="ra-ik-head">
      <button
        type="button"
        class="ra-ik-expand"
        :aria-expanded="expanded"
        :aria-controls="`ik-body-${ind.indikatorKinerjaId}`"
        :title="expanded ? 'Tutup detail indikator' : 'Buka detail indikator'"
        @click="emit('toggle')"
      >
        <IconChevronDown :size="18" stroke-width="2" class="ra-ik-expand-icon" />
      </button>
      <span v-if="parts.kode" class="ra-ik-kode">{{ parts.kode }}</span>
      <div v-if="ind.indikatorKinerjaId > 0" class="ra-ik-head-aside">
        <div class="ra-ik-head-aside-actions">
          <span class="ra-ik-status" :class="`ra-ik-status--${ind.paketStatusTone}`">
            {{ statusLabel }}
          </span>
          <button
            type="button"
            class="ra-ik-head-riwayat"
            title="Riwayat pengajuan"
            @click.stop="emit('riwayat')"
          >
            <IconHistory :size="14" stroke-width="2" aria-hidden="true" />
            Riwayat
          </button>
          <UnitInputLockChip :level="inputLockLevel" context="rencana-aksi" table />
        </div>
      </div>
      <div
        class="ra-ik-head-main ra-ik-head-main--click"
        role="button"
        tabindex="0"
        @click="emit('toggle')"
        @keydown.enter.prevent="emit('toggle')"
        @keydown.space.prevent="emit('toggle')"
      >
        <h3 :id="`ik-title-${ind.indikatorKinerjaId}`" class="ra-ik-name" :title="ind.indikatorLabel">
          <span class="ra-ik-name-text">{{ parts.nama }}</span>
        </h3>
        <p class="ra-ik-meta-line tabular-nums">
          Target PK: {{ ind.targetDisplay }} · Aktivitas:
          <template v-if="showFilteredActivityNote">
            {{ ind.activities.length }}/{{ ind.activitiesTotalBeforeFilter }}
          </template>
          <template v-else>{{ activityCountTotal }}</template>
        </p>
      </div>
    </header>

    <div v-show="expanded" :id="`ik-body-${ind.indikatorKinerjaId}`" class="ra-ik-body">
    <div v-if="ind.paketStatus === 'rejected'" class="ra-ik-alert" role="alert">
      <IconAlertTriangle :size="17" stroke-width="2" class="ra-ik-alert-icon" aria-hidden="true" />
      <span>Ditolak oleh verifikator. Perbaiki aktivitas, lalu ajukan ulang.</span>
    </div>
    <div class="ra-ik-table-wrap" :class="{ 'ra-ik-table-wrap--scroll': ind.activities.length > 6 }">
      <table class="ra-ik-table">
        <thead>
          <tr>
            <th scope="col" class="ra-ik-th ra-ik-th-no">No</th>
            <th scope="col" class="ra-ik-th ra-ik-th-uraian">Uraian aktivitas</th>
            <th scope="col" class="ra-ik-th ra-ik-th-aksi">Aksi</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="!ind.activities.length">
            <td colspan="3" class="ra-ik-empty-cell">
              <template v-if="canInput && appendHref && !ind.canEditActivities">
                Belum ada aktivitas. Input dikunci verifikator — minta pembukaan input untuk indikator ini.
              </template>
              <template v-else-if="isOrphanIndicatorBlock">
                Hapus aktivitas di tabel ini, lalu tambahkan lagi dari baris indikator di atas (mis.
                <strong>+ Tambah aktivitas</strong> pada SK.01.01 atau SK.01.02), agar tersimpan ke indikator yang
                benar.
              </template>
              <template v-else>
                Belum ada aktivitas. Gunakan tombol <strong>+ Tambah aktivitas {{ nextActivityNo }}</strong> di bawah.
              </template>
            </td>
          </tr>
          <tr v-for="act in ind.activities" :key="act.rowKey" class="ra-ik-tr">
            <td class="ra-ik-td ra-ik-td-no tabular-nums">{{ act.displayNo }}</td>
            <td class="ra-ik-td ra-ik-td-uraian">
              <button
                type="button"
                class="ra-ik-uraian-btn"
                :class="{ 'ra-ik-uraian-btn--open': isRowExpanded(act.rowKey) }"
                :title="isRowExpanded(act.rowKey) ? 'Klik untuk ringkas' : 'Klik untuk lihat lengkap'"
                @click="toggleRowExpand(act.rowKey)"
              >
                <span
                  class="ra-ik-uraian"
                  :class="{ 'ra-ik-uraian--expanded': isRowExpanded(act.rowKey) }"
                  >{{ act.title }}</span
                >
              </button>
            </td>
            <td class="ra-ik-td ra-ik-td-aksi">
              <div class="ra-ik-aksi">
                <NuxtLink
                  :to="detailHref(act.id)"
                  class="ra-ik-icon-btn ra-ik-icon-btn--view"
                  title="Lihat"
                  aria-label="Lihat aktivitas"
                >
                  <IconEye :size="15" stroke-width="2" />
                </NuxtLink>
                <NuxtLink
                  v-if="canInput && ind.canEditActivities"
                  :to="editHref(act.id)"
                  class="ra-ik-icon-btn ra-ik-icon-btn--edit"
                  title="Ubah"
                  aria-label="Ubah aktivitas"
                >
                  <IconPencil :size="15" stroke-width="2" />
                </NuxtLink>
                <button
                  v-if="canInput && ind.canEditActivities"
                  type="button"
                  class="ra-ik-icon-btn ra-ik-icon-btn--delete"
                  title="Hapus"
                  aria-label="Hapus aktivitas"
                  @click="emit('delete', act)"
                >
                  <IconTrash :size="15" stroke-width="2" />
                </button>
              </div>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <footer
      v-if="
        canInput &&
        ((appendHref && ind.canEditActivities && !isOrphanIndicatorBlock) || ind.canSubmitPaket)
      "
      class="ra-ik-foot"
    >
      <div class="ra-ik-foot-start">
        <NuxtLink
          v-if="appendHref && ind.canEditActivities && !isOrphanIndicatorBlock"
          :to="appendHref"
          class="ra-ik-foot-add"
          :title="`Menambah aktivitas nomor ${nextActivityNo}`"
        >
          <IconPlus :size="16" stroke-width="2.25" aria-hidden="true" />
          Tambah aktivitas {{ nextActivityNo }}
        </NuxtLink>
      </div>
      <div v-if="canInput && ind.canSubmitPaket" class="ra-ik-foot-end">
        <button
          type="button"
          class="ra-ik-foot-submit"
          :title="submitTitle"
          @click="emit('submit')"
        >
          {{ submitLabel }}
        </button>
      </div>
    </footer>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  IconAlertTriangle,
  IconChevronDown,
  IconEye,
  IconHistory,
  IconPencil,
  IconPlus,
  IconTrash,
} from '@tabler/icons-vue'
import type { RaPlanningActivity, RaPlanningIndikatorBlock } from '@/utils/rencanaAksiPlanningGroups'
import UnitInputLockChip from '@/components/unit/UnitInputLockChip.vue'

const props = defineProps<{
  ind: RaPlanningIndikatorBlock
  expanded?: boolean
  canInput?: boolean
  appendHref?: string
  nextActivityNo?: number
  searchActive?: boolean
  detailHref: (id: number) => string
  editHref: (id: number) => string
}>()

const expanded = computed(() => props.expanded === true)

/** Blok teknis (indikatorKinerjaId negatif) — aktivitas tanpa ID indikator di database. */
const isOrphanIndicatorBlock = computed(() => props.ind.indikatorKinerjaId <= 0)

const emit = defineEmits<{
  toggle: []
  riwayat: []
  submit: []
  delete: [act: RaPlanningActivity]
}>()

const expandedRowKeys = ref<Set<string>>(new Set())

const activityCountTotal = computed(() => {
  const before = props.ind.activitiesTotalBeforeFilter
  if (before != null && before > 0) return before
  return props.ind.activities.length
})

const showFilteredActivityNote = computed(() => {
  const before = props.ind.activitiesTotalBeforeFilter
  return before != null && before > props.ind.activities.length
})

function isRowExpanded(rowKey: string): boolean {
  return expandedRowKeys.value.has(rowKey)
}

function toggleRowExpand(rowKey: string) {
  const next = new Set(expandedRowKeys.value)
  if (next.has(rowKey)) next.delete(rowKey)
  else next.add(rowKey)
  expandedRowKeys.value = next
}

const nextActivityNo = computed(() => {
  const n = props.nextActivityNo
  if (n != null && n > 0) return n
  return props.ind.activities.length + 1
})

const canInput = computed(() => props.canInput !== false)

const parts = computed(() => parseIndikatorLabel(props.ind.indikatorLabel))

const statusLabel = computed(() => {
  const custom = String(props.ind.paketStatusLabel ?? '').trim()
  if (custom) return custom
  switch (props.ind.paketStatus) {
    case 'proposed':
      return 'Menunggu verifikator'
    case 'approved':
      return 'Disetujui'
    case 'rejected':
      return 'Ditolak'
    case 'draft':
      return 'Draft — belum diajukan'
    default:
      return props.ind.activities.length ? 'Draft — belum diajukan' : 'Belum ada aktivitas'
  }
})

const submitLabel = computed(() =>
  props.ind.paketStatus === 'rejected' ? 'Ajukan ulang' : 'Ajukan',
)

const submitTitle = computed(() => {
  const n = activityCountTotal.value
  if (props.ind.paketStatus === 'rejected') {
    return `Kirim ulang ${n} aktivitas ke verifikator`
  }
  return `Kirim ${n} aktivitas ke verifikator`
})

const inputLockLevel = computed(
  () => props.ind.inputLockLevel ?? (props.ind.verifikatorInputOpen ? 'open' : 'indikator'),
)

function parseIndikatorLabel(label: string): { kode: string; nama: string } {
  const t = label.trim()
  const idx = t.indexOf(':')
  if (idx > 0 && idx < 24) {
    return { kode: t.slice(0, idx).trim(), nama: t.slice(idx + 1).trim() }
  }
  return { kode: '', nama: t }
}
</script>

<style scoped>
.ra-ik-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.45rem;
  background: #fff;
  overflow: hidden;
}
.ra-ik-card--indikator {
  box-shadow: none;
}
.ra-ik-card--indikator .ra-ik-kode {
  background: #eef6fc;
  border-color: #b8d4eb;
  color: var(--sv-brand-800, #1d5691);
}
.ra-ik-head {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  grid-template-rows: auto auto;
  align-items: center;
  column-gap: 0.5rem;
  row-gap: 0.2rem;
  padding: 0.55rem 0.85rem 0.6rem;
  background: #fff;
  border-bottom: 1px solid #e2e8f0;
}
.ra-ik-card--rejected-open .ra-ik-head {
  border-bottom: none;
}
.ra-ik-expand {
  grid-column: 1;
  grid-row: 1 / -1;
  align-self: start;
  margin-top: 0.12rem;
  height: 1.75rem;
  width: 1.75rem;
  padding: 0;
  border: 1px solid #cbd5e1;
  border-radius: 0.4rem;
  background: #fff;
  color: #475569;
  cursor: pointer;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.ra-ik-kode {
  grid-column: 2;
  grid-row: 1;
  justify-self: start;
}
.ra-ik-head-aside {
  grid-column: 3;
  grid-row: 1 / 3;
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  justify-content: flex-start;
  gap: 0.3rem;
  max-width: min(100%, 20rem);
}
.ra-ik-head-aside-actions {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.35rem;
}
.ra-ik-head-main {
  grid-column: 2 / 4;
  grid-row: 2;
  min-width: 0;
  text-align: left;
}
.ra-ik-head-riwayat {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  margin: 0;
  padding: 0.22rem 0.5rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.35rem;
  background: #fff;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  line-height: 1.25;
  white-space: nowrap;
}
.ra-ik-head-riwayat:hover {
  color: var(--sv-brand-800, #1d5691);
  border-color: #94a3b8;
  background: #f8fafc;
}
.ra-ik-meta-line {
  margin: 0.2rem 0 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #64748b;
  line-height: 1.35;
}
.ra-ik-alert {
  display: flex;
  align-items: flex-start;
  gap: 0.4rem;
  padding: 0.5rem 0.85rem;
  background: #fef2f2;
  border-top: 1px solid #fecaca;
  border-bottom: 1px solid #fecaca;
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.4;
  color: #991b1b;
}
.ra-ik-alert-icon {
  flex-shrink: 0;
  margin-top: 0.1rem;
  color: #dc2626;
}
.ra-ik-expand:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
}
.ra-ik-expand-icon {
  transition: transform 0.15s ease;
}
.ra-ik-card--collapsed .ra-ik-expand-icon {
  transform: rotate(-90deg);
}
.ra-ik-head-main--click {
  cursor: pointer;
}
.ra-ik-card--collapsed .ra-ik-head {
  border-bottom: none;
  padding-bottom: 0.6rem;
}
.ra-ik-card--collapsed .ra-ik-expand {
  height: 1.5rem;
  width: 1.5rem;
  margin-top: 0;
}
.ra-ik-name {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  line-height: 1.35;
  color: #0f172a;
}
.ra-ik-kode {
  display: inline-flex;
  margin: 0;
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  font-weight: 800;
  padding: 0.14rem 0.5rem;
  border-radius: 0.35rem;
  flex-shrink: 0;
}
.ra-ik-name-text {
  font-weight: 700;
  font-size: 0.9375rem;
  line-height: 1.4;
  color: var(--sv-brand-900, #164a7a);
}
.ra-ik-input-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.01em;
  padding: 0.22rem 0.48rem;
  border-radius: 0.35rem;
  border: 1px solid transparent;
  white-space: nowrap;
}
.ra-ik-input-chip--open {
  background: #ecfdf5;
  color: #047857;
  border-color: #86efac;
}
.ra-ik-input-chip--closed {
  background: #fff7ed;
  color: #c2410c;
  border-color: #fdba74;
}
.ra-ik-dl {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.25rem;
  margin: 0.35rem 0 0;
}
.ra-ik-dl div {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
  font-size: 0.8125rem;
}
.ra-ik-dl dt {
  margin: 0;
  color: #64748b;
  font-weight: 600;
}
.ra-ik-dl dt::after {
  content: ':';
}
.ra-ik-dl dd {
  margin: 0;
  font-weight: 800;
  color: #0f172a;
}
.ra-ik-status {
  display: inline-flex;
  align-items: center;
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.2rem 0.5rem;
  border-radius: 0.35rem;
  border: 1px solid transparent;
  line-height: 1.25;
  white-space: nowrap;
}
.ra-ik-status--draft {
  background: #eff6ff;
  color: #1d4ed8;
  border-color: #bfdbfe;
}
.ra-ik-status--neutral {
  background: #f1f5f9;
  color: #64748b;
}
.ra-ik-status--proposed {
  background: #fef3c7;
  color: #92400e;
}
.ra-ik-status--approved {
  background: #dcfce7;
  color: #166534;
}
.ra-ik-status--rejected {
  background: #fee2e2;
  color: #991b1b;
}
.ra-ik-banner,
.ra-ik-guide {
  margin: 0;
  padding: 0.35rem 0.85rem;
  font-size: 0.75rem;
  line-height: 1.35;
  border-bottom: 1px solid #f1f5f9;
}
.ra-ik-guide {
  background: #f8fafc;
  color: #475569;
}
.ra-ik-banner--wait {
  background: #fffbeb;
  color: #78350f;
}
.ra-ik-banner--ok {
  background: #f0fdf4;
  color: #14532d;
}
.ra-ik-banner--bad {
  background: #fef2f2;
  color: #7f1d1d;
}
.ra-ik-banner--input {
  background: #fff7ed;
  color: #9a3412;
}
.ra-ik-table-wrap {
  overflow-x: auto;
}
.ra-ik-table-wrap--scroll {
  max-height: min(18rem, 42vh);
  overflow-y: auto;
}
.ra-ik-table-wrap--scroll .ra-ik-th {
  position: sticky;
  top: 0;
  z-index: 1;
}
.ra-ik-table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
}
.ra-ik-th {
  padding: 0.55rem 0.75rem;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #f8fafc;
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
}
.ra-ik-th-no {
  width: 3.25rem;
  text-align: center;
}
.ra-ik-th-aksi {
  width: 6.75rem;
  text-align: center;
}
.ra-ik-th-uraian {
  text-align: left;
}
.ra-ik-td {
  padding: 0.5rem 0.85rem;
  vertical-align: top;
  border-bottom: 1px solid #f1f5f9;
  font-size: 0.875rem;
}
.ra-ik-tr:last-child .ra-ik-td {
  border-bottom: none;
}
.ra-ik-tr:hover {
  background: #fafbfc;
}
.ra-ik-td-no {
  text-align: center;
  font-weight: 700;
  color: #64748b;
}
.ra-ik-uraian-btn {
  display: block;
  width: 100%;
  margin: 0;
  padding: 0;
  border: none;
  background: transparent;
  text-align: left;
  cursor: pointer;
  font: inherit;
}
.ra-ik-uraian-btn:focus-visible {
  outline: 2px solid var(--sv-brand-600, #3180d4);
  outline-offset: 2px;
  border-radius: 0.25rem;
}
.ra-ik-uraian {
  margin: 0;
  font-weight: 500;
  line-height: 1.45;
  color: #334155;
  text-align: left;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  word-break: break-word;
}
.ra-ik-uraian--expanded {
  display: block;
  -webkit-line-clamp: unset;
  line-clamp: unset;
  overflow: visible;
}
.ra-ik-uraian-btn:not(.ra-ik-uraian-btn--open) .ra-ik-uraian:hover {
  color: var(--sv-brand-800, #1d5691);
}
.ra-ik-td-aksi {
  text-align: center;
  vertical-align: middle;
}
.ra-ik-aksi {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  flex-wrap: nowrap;
}
.ra-ik-icon-btn {
  height: 1.625rem;
  width: 1.625rem;
  padding: 0;
  border-radius: 0.375rem;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  text-decoration: none;
  cursor: pointer;
  background: #fff;
}
.ra-ik-icon-btn--view,
.ra-ik-icon-btn--edit {
  color: var(--sv-brand-800, #1d5691);
  border-color: var(--sv-brand-100, #cbdeec);
}
.ra-ik-icon-btn--view:hover,
.ra-ik-icon-btn--edit:hover {
  color: #fff;
  background: var(--sv-brand-700, #2c78c8);
  border-color: var(--sv-brand-700, #2c78c8);
}
.ra-ik-icon-btn--delete {
  color: #991b1b;
  border-color: #fecaca;
}
.ra-ik-icon-btn--delete:hover {
  color: #fff;
  background: #b91c1c;
  border-color: #b91c1c;
}
.ra-ik-empty-cell {
  text-align: center;
  padding: 1.25rem;
  color: #64748b;
  font-size: 0.8125rem;
}
.ra-ik-foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
  padding: 0.5rem 0.85rem;
  border-top: 1px solid #e2e8f0;
  background: #fafbfc;
}
.ra-ik-foot-start {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.ra-ik-foot-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 700;
  padding: 0.45rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
  text-decoration: none;
  cursor: pointer;
}
.ra-ik-foot-btn:hover {
  background: #f1f5f9;
}
.ra-ik-foot-add {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
  text-decoration: none;
  padding: 0.45rem 0.75rem;
  border: 1px solid var(--sv-brand-200, #a8c9e4);
  border-radius: 0.5rem;
  background: var(--sv-brand-50, #f3f8fc);
  cursor: pointer;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}
.ra-ik-foot-add:hover {
  color: #fff;
  background: var(--sv-brand-700, #2c78c8);
  border-color: var(--sv-brand-700, #2c78c8);
}
.ra-ik-foot-end {
  margin-left: auto;
  text-align: right;
}
.ra-ik-foot-submit {
  font-size: 0.8125rem;
  font-weight: 800;
  padding: 0.45rem 0.85rem;
  border-radius: 0.5rem;
  border: none;
  background: #059669;
  color: #fff;
  cursor: pointer;
  box-shadow: 0 1px 2px rgb(5 150 105 / 0.25);
}
.ra-ik-foot-submit:hover {
  background: #047857;
}
@media (max-width: 480px) {
  .ra-ik-head {
    grid-template-columns: auto minmax(0, 1fr);
    row-gap: 0.35rem;
  }
  .ra-ik-kode {
    grid-column: 2;
    grid-row: 1;
  }
  .ra-ik-head-aside {
    grid-column: 2;
    grid-row: 2;
    align-items: flex-start;
    max-width: none;
  }
  .ra-ik-head-aside-actions {
    flex-wrap: wrap;
    justify-content: flex-start;
  }
  .ra-ik-head-main {
    grid-column: 2;
    grid-row: 3;
  }
  .ra-ik-expand {
    grid-row: 1 / 4;
  }
  .ra-ik-foot-end {
    margin-left: 0;
    width: 100%;
  }
  .ra-ik-foot-submit {
    width: 100%;
  }
}
</style>
