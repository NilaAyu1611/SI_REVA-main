<template>
  <div class="pm-page w-full min-w-0 space-y-5 pb-12">
    <KinerjaModuleNav mode="pemantauan" :active="navActive" />
    <aside class="pm-integrasi" role="note">
      <p class="pm-integrasi-title">Alur terintegrasi Renstra</p>
      <p class="pm-integrasi-text">
        Master {{ masterLabel }} → input capaian di pemantauan ini (realisasi vs target Renstra).
        Modul terkait:
        <NuxtLink :to="siblingLinks.strategis" class="pm-integrasi-link">SS</NuxtLink>
        ·
        <NuxtLink :to="siblingLinks.program" class="pm-integrasi-link">SP</NuxtLink>
        ·
        <NuxtLink :to="siblingLinks.kegiatan" class="pm-integrasi-link">SK</NuxtLink>
        ·
        <NuxtLink :to="siblingLinks.rencanaAksi" class="pm-integrasi-link">RA</NuxtLink>
      </p>
    </aside>

    <header class="pm-hero">
      <div class="pm-hero-main">
        <p class="pm-eyebrow">Pemantauan kinerja</p>
        <h1 class="pm-title">{{ config.title }}</h1>
        <p class="pm-subtitle">{{ config.subtitle }}</p>
        <p class="pm-year-hint">Acuan target Renstra: tahun {{ selectedYear }}</p>
      </div>
      <NuxtLink v-if="showAdd" :to="addLink" class="pm-btn-add">
        <IconPlus :size="17" stroke-width="2.25" />
        {{ config.addLabel }}
      </NuxtLink>
    </header>

    <div class="pm-stats">
      <div v-for="s in summaryItems" :key="s.label" class="pm-stat">
        <span class="pm-stat-label">{{ s.label }}</span>
        <div class="pm-stat-row">
          <span class="pm-stat-value tabular-nums">{{ s.value }}</span>
          <span class="pm-stat-icon" :class="s.iconClass" aria-hidden="true">
            <component :is="s.icon" :size="18" stroke-width="2" />
          </span>
        </div>
      </div>
    </div>

    <div class="pm-panel">
      <div class="pm-toolbar">
        <div class="pm-search-wrap relative flex-1 min-w-0">
          <IconSearch class="pm-search-icon" :size="16" />
          <input
            v-model="searchQuery"
            type="search"
            :placeholder="config.searchPlaceholder"
            class="pm-search-input w-full"
          />
        </div>
        <div class="pm-toolbar-right">
          <FilterDropdown
            v-model="selectedYear"
            :options="yearOptions"
            :icon="IconCalendarEvent"
            placeholder="Tahun"
            class="pm-year-filter"
          />
        </div>
      </div>

      <div v-if="loading" class="py-16 text-center text-sm text-slate-500">
        <div
          class="w-10 h-10 mx-auto rounded-full border-4 border-slate-100 border-t-[var(--sv-brand-700,#2c78c8)] animate-spin"
        />
        <p class="mt-3 font-semibold">Memuat laporan pemantauan…</p>
      </div>

      <div v-else-if="!rows.length" class="py-14 px-6 text-center">
        <p class="font-bold text-slate-700">Belum ada laporan pemantauan</p>
        <p class="text-sm text-slate-500 mt-1 max-w-md mx-auto">
          {{ config.emptyHint }}
        </p>
        <NuxtLink v-if="showAdd" :to="addLink" class="inline-flex mt-4 pm-btn-add pm-btn-add-inline">
          <IconPlus :size="16" />
          {{ config.addLabel }}
        </NuxtLink>
      </div>

      <div v-else class="overflow-x-auto">
        <table class="pm-table w-full min-w-[880px] text-[12px] sm:text-[13px]">
          <thead>
            <tr>
              <th class="pm-th pm-th-no">No</th>
              <th class="pm-th pm-th-id">ID</th>
              <th class="pm-th pm-th-subject">{{ config.subjectColumn }}</th>
              <th class="pm-th pm-th-unit">Unit / pengampu</th>
              <th class="pm-th pm-th-num">Target</th>
              <th class="pm-th pm-th-num">{{ variant === 'strategis' ? 'Capaian' : 'Realisasi' }}</th>
              <th class="pm-th pm-th-cap">Capaian</th>
              <th v-if="variant === 'rencana-aksi'" class="pm-th">Keterangan</th>
              <th class="pm-th pm-th-act">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(row, idx) in rows" :key="String(row.id)" class="pm-tr">
              <td class="pm-td pm-td-no tabular-nums">{{ idx + 1 }}</td>
              <td class="pm-td pm-td-id tabular-nums">{{ row.id }}</td>
              <td class="pm-td">
                <template v-if="variant === 'rencana-aksi'">
                  <p class="pm-subject-title" :title="String(row.rencanaAksiNama ?? '')">
                    {{ row.rencanaAksiNama || '—' }}
                  </p>
                  <p v-if="row.sasaranText" class="pm-subject-meta">{{ row.sasaranText }}</p>
                  <p class="pm-subject-meta">{{ row.indikatorNama || '—' }}</p>
                </template>
                <template v-else>
                  <p class="pm-subject-title" :title="String(row.sasaranText ?? '')">
                    {{ row.sasaranText || '—' }}
                  </p>
                  <p class="pm-subject-meta">{{ row.indikatorNama || '—' }}</p>
                  <p v-if="row.kode" class="pm-kode">{{ row.kode }}</p>
                </template>
              </td>
              <td class="pm-td">
                <span class="pm-unit-chip">{{
                  row.unitKerja ||
                  row.unit_kerja ||
                  row.unitKerjaNama ||
                  row.unit_kerja_nama ||
                  '—'
                }}</span>
              </td>
              <td class="pm-td pm-td-num">
                <span class="font-bold">{{ formatPemantauanNum(row._target) }}</span>
                <span v-if="row.satuan" class="block text-[10px] text-slate-400 uppercase">{{ row.satuan }}</span>
              </td>
              <td class="pm-td pm-td-num font-bold text-[var(--sv-brand-800,#1d5691)]">
                {{ formatPemantauanNum(row._realisasi) }}
              </td>
              <td class="pm-td">
                <div class="pm-cap-wrap">
                  <div class="pm-cap-track">
                    <div
                      class="pm-cap-fill"
                      :class="`pm-cap-fill--${row._capaianTone}`"
                      :style="{ width: `${Math.min(row._capaianPct, 100)}%` }"
                    />
                  </div>
                  <span class="pm-cap-pct tabular-nums">{{ row._capaianPct }}%</span>
                </div>
              </td>
              <td v-if="variant === 'rencana-aksi'" class="pm-td">
                <p class="pm-keterangan" :title="String(row.keterangan ?? '')">
                  {{ row.keterangan || '—' }}
                </p>
              </td>
              <td class="pm-td pm-td-act">
                <div class="flex justify-center gap-0.5">
                  <NuxtLink :to="viewLink(row.id)" class="pm-act" title="Detail">
                    <IconEye :size="15" />
                  </NuxtLink>
                  <NuxtLink v-if="showAdd" :to="editLink(row.id)" class="pm-act" title="Ubah">
                    <IconPencil :size="15" />
                  </NuxtLink>
                  <button
                    v-if="showDelete"
                    type="button"
                    class="pm-act pm-act-del"
                    title="Hapus"
                    @click="openDelete(row)"
                  >
                    <IconTrash :size="15" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
        <p class="pm-foot px-4 py-2 text-xs text-slate-500 border-t border-slate-100">
          {{ rows.length }} laporan · capaian dihitung dari realisasi ÷ target (Renstra)
        </p>
      </div>
    </div>

    <MasterConfirmDialog
      v-model:open="deleteDialog.open"
      title="Hapus laporan pemantauan?"
      :message="deleteDialog.message"
      confirm-text="Ya, hapus"
      :loading="deleteDialog.loading"
      @confirm="confirmDelete"
    />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute } from 'vue-router'
import {
  IconAlertTriangle,
  IconCalendarEvent,
  IconChartBar,
  IconCircleCheck,
  IconClock,
  IconEye,
  IconPencil,
  IconPlus,
  IconSearch,
  IconTrash,
} from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { useToast } from '#imports'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import KinerjaModuleNav from '@/components/kinerja/KinerjaModuleNav.vue'
import {
  formatPemantauanNum,
  normalizePemantauanRow,
  parsePemantauanApiList,
  pemantauanSearchBlob,
  type PemantauanVariant,
} from '@/utils/pemantauanDisplay'
import { getRenstraDefaultYear, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'

const props = withDefaults(
  defineProps<{
    variant: PemantauanVariant
    showAdd?: boolean
    showDelete?: boolean
    filterRows?: (rows: Record<string, unknown>[]) => Record<string, unknown>[]
  }>(),
  { showAdd: true, showDelete: true },
)

const route = useRoute()
const toast = useToast()
const slug = computed(() => String(route.params.slug ?? ''))

const searchQuery = ref('')
const selectedYear = ref(getRenstraDefaultYear())
const yearOptions = [...RENSTRA_YEARS]

const navActive = computed(() => {
  if (props.variant === 'rencana-aksi') return 'rencana-aksi' as const
  if (props.variant === 'strategis') return 'strategis' as const
  if (props.variant === 'program') return 'program' as const
  return 'kegiatan' as const
})

const CONFIG: Record<
  PemantauanVariant,
  {
    title: string
    subtitle: string
    addLabel: string
    searchPlaceholder: string
    subjectColumn: string
    emptyHint: string
    api: string
    masterLabel: string
  }
> = {
  strategis: {
    title: 'Pemantauan Sasaran Strategis',
    subtitle: 'Laporan capaian indikator sasaran strategis Renstra LAN.',
    addLabel: 'Input capaian strategis',
    searchPlaceholder: 'Cari SS, indikator, kode, ID…',
    subjectColumn: 'Sasaran & indikator strategis',
    emptyHint:
      'Pastikan master sasaran strategis sudah ada, lalu catat capaian dari tombol di atas.',
    api: '/api/pemantauan-sasaran-strategis',
    masterLabel: 'sasaran strategis',
  },
  program: {
    title: 'Pemantauan Sasaran Program',
    subtitle: 'Laporan realisasi indikator program (IKSP) dan analisa capaian.',
    addLabel: 'Input capaian program',
    searchPlaceholder: 'Cari sasaran program, indikator, ID…',
    subjectColumn: 'Sasaran & indikator program',
    emptyHint:
      'Pastikan master sasaran program sudah ada, lalu input capaian dari tombol di atas.',
    api: '/api/pemantauan-program',
    masterLabel: 'sasaran program',
  },
  kegiatan: {
    title: 'Pemantauan Sasaran Kegiatan',
    subtitle: 'Laporan realisasi indikator kegiatan (SK.xx.xx) per unit Eselon II.',
    addLabel: 'Input capaian kegiatan',
    searchPlaceholder: 'Cari SK, indikator, kode, ID…',
    subjectColumn: 'Sasaran & indikator kegiatan',
    emptyHint:
      'Pastikan master sasaran kegiatan sudah ada, lalu input capaian dari tombol di atas.',
    api: '/api/pemantauan-kegiatan',
    masterLabel: 'sasaran kegiatan',
  },
  'rencana-aksi': {
    title: 'Pemantauan Rencana Aksi',
    subtitle: 'Capaian aktivitas rencana aksi terhadap target master (terhubung SK & unit).',
    addLabel: 'Input pemantauan RA',
    searchPlaceholder: 'Cari rencana aksi, SK, unit, ID…',
    subjectColumn: 'Rencana aksi & sasaran kegiatan',
    emptyHint:
      'Pastikan master rencana aksi sudah diisi, lalu catat capaian triwulan di sini.',
    api: '/api/pemantauan-rencana-aksi',
    masterLabel: 'rencana aksi',
  },
}

const config = computed(() => CONFIG[props.variant])
const masterLabel = computed(() => config.value.masterLabel)

const basePath = computed(() => {
  if (props.variant === 'rencana-aksi') return `/${slug.value}/pemantauan-kinerja/rencana-aksi`
  return `/${slug.value}/pemantauan-kinerja/sasaran-${props.variant}`
})

const siblingLinks = computed(() => ({
  strategis: `/${slug.value}/pemantauan-kinerja/sasaran-strategis`,
  program: `/${slug.value}/pemantauan-kinerja/sasaran-program`,
  kegiatan: `/${slug.value}/pemantauan-kinerja/sasaran-kegiatan`,
  rencanaAksi: `/${slug.value}/pemantauan-kinerja/rencana-aksi`,
}))

const addLink = computed(() => `${basePath.value}/add`)
const viewLink = (id: unknown) => `${basePath.value}/view?id=${id}`
const editLink = (id: unknown) => `${basePath.value}/edit?id=${id}`

const listApiUrl = computed(() => {
  const base = config.value.api
  if (props.variant === 'rencana-aksi') return base
  return `${base}?tahun=${encodeURIComponent(selectedYear.value)}`
})

const { data: rawData, pending: loading, refresh } = await useFetch(
  () => listApiUrl.value,
  { lazy: true, default: () => [], watch: [listApiUrl] },
)

const rows = computed(() => {
  let list = parsePemantauanApiList(rawData.value).map((r) => normalizePemantauanRow(r))
  if (props.filterRows) list = props.filterRows(list) as typeof list
  const q = searchQuery.value.trim().toLowerCase()
  if (q) list = list.filter((r) => pemantauanSearchBlob(r, props.variant).includes(q))
  return list
})

const summaryItems = computed(() => {
  const list = rows.value
  return [
    {
      label: 'Total laporan',
      value: list.length,
      icon: IconChartBar,
      iconClass: 'pm-stat-icon--blue',
    },
    {
      label: 'Tercapai (≥100%)',
      value: list.filter((r) => r._capaianPct >= 100).length,
      icon: IconCircleCheck,
      iconClass: 'pm-stat-icon--green',
    },
    {
      label: 'Dalam progres',
      value: list.filter((r) => r._capaianPct > 0 && r._capaianPct < 100).length,
      icon: IconClock,
      iconClass: 'pm-stat-icon--amber',
    },
    {
      label: 'Belum realisasi',
      value: list.filter((r) => r._realisasi <= 0).length,
      icon: IconAlertTriangle,
      iconClass: 'pm-stat-icon--red',
    },
  ]
})

const deleteDialog = reactive({
  open: false,
  loading: false,
  id: null as number | null,
  message: '',
})

function openDelete(row: Record<string, unknown>) {
  deleteDialog.id = Number(row.id)
  deleteDialog.message = `Hapus laporan ID ${row.id}? Tindakan ini tidak mengubah data master.`
  deleteDialog.open = true
}

async function confirmDelete() {
  if (deleteDialog.id == null || deleteDialog.loading) return
  deleteDialog.loading = true
  try {
    const res = await $fetch<{ success?: boolean; message?: string }>(
      `${config.value.api}?id=${deleteDialog.id}`,
      { method: 'DELETE' },
    )
    if (res?.success === false) {
      toast.error('Gagal menghapus', res.message || 'Laporan tidak dapat dihapus.')
      return
    }
    deleteDialog.open = false
    toast.success('Laporan dihapus')
    await refresh()
  } catch (e: unknown) {
    toast.error('Gagal menghapus', extractApiErrorMessage(e, 'Terjadi kesalahan.'))
  } finally {
    deleteDialog.loading = false
  }
}
</script>

<style scoped>
.pm-integrasi {
  padding: 0.75rem 1rem;
  border-radius: 0.5rem;
  border: 1px solid #bbf7d0;
  background: linear-gradient(90deg, #f0fdf4 0%, #f8fafc 100%);
}

.pm-integrasi-title {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #15803d;
}

.pm-integrasi-text {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #475569;
}

.pm-integrasi-link {
  font-weight: 600;
  color: var(--sv-brand-700, #2c78c8);
}

.pm-hero {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.25rem 1.375rem;
  background: linear-gradient(118deg, #f0fdf4 0%, #fff 55%);
  border: 1px solid #bbf7d0;
  border-radius: 0.75rem;
}

@media (min-width: 640px) {
  .pm-hero {
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
  }
}

.pm-eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #15803d;
}

.pm-title {
  margin: 0.25rem 0 0;
  font-size: 1.375rem;
  font-weight: 800;
  color: var(--sv-brand-900, #164a7a);
}

.pm-subtitle {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
}

.pm-year-hint {
  margin: 0.35rem 0 0;
  font-size: 0.6875rem;
  color: #94a3b8;
}

.pm-btn-add {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
  padding: 0.625rem 1rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #fff;
  background: var(--sv-brand-800, #1d5691);
  border-radius: 0.5rem;
  white-space: nowrap;
  shrink: 0;
}

.pm-btn-add:hover {
  background: var(--sv-brand-900, #164a7a);
}

.pm-btn-add-inline {
  font-size: 0.75rem;
}

.pm-stats {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.75rem;
}

@media (min-width: 768px) {
  .pm-stats {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.pm-stat {
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  padding: 0.875rem 1rem;
}

.pm-stat-label {
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #94a3b8;
}

.pm-stat-row {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  margin-top: 0.25rem;
}

.pm-stat-value {
  font-size: 1.375rem;
  font-weight: 800;
  color: #1e293b;
}

.pm-stat-icon {
  padding: 0.35rem;
  border-radius: 0.375rem;
}

.pm-stat-icon--blue {
  background: var(--sv-brand-50, #f3f8fc);
  color: var(--sv-brand-700, #2c78c8);
}
.pm-stat-icon--green {
  background: #ecfdf5;
  color: #059669;
}
.pm-stat-icon--amber {
  background: #fffbeb;
  color: #d97706;
}
.pm-stat-icon--red {
  background: #fef2f2;
  color: #dc2626;
}

.pm-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  overflow: hidden;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.pm-toolbar {
  display: flex;
  flex-direction: column;
  gap: 0.625rem;
  padding: 0.875rem 1rem;
  border-bottom: 1px solid var(--sv-brand-100, #cbdeec);
  background: var(--sv-brand-50, #f3f8fc);
}

@media (min-width: 768px) {
  .pm-toolbar {
    flex-direction: row;
    align-items: center;
  }
}

.pm-toolbar-right {
  margin-left: auto;
  shrink: 0;
}

.pm-search-input {
  padding: 0.625rem 0.75rem 0.625rem 2.25rem;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  font-size: 0.8125rem;
}

.pm-search-icon {
  position: absolute;
  left: 0.75rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  pointer-events: none;
}

.pm-th {
  padding: 0.55rem 0.75rem;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #f8fafc;
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
  border-bottom: 2px solid #163a61;
  text-align: left;
}

.pm-th-no,
.pm-th-id,
.pm-th-num,
.pm-th-act {
  text-align: center;
}

.pm-th-id {
  width: 3.5rem;
}

.pm-th-num {
  width: 5rem;
}

.pm-th-cap {
  min-width: 8rem;
}

.pm-td {
  padding: 0.625rem 0.75rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: top;
}

.pm-td-no,
.pm-td-id {
  text-align: center;
  color: #94a3b8;
  font-weight: 600;
}

.pm-td-num {
  text-align: center;
  font-variant-numeric: tabular-nums;
}

.pm-subject-title {
  margin: 0;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.4;
}

.pm-subject-meta {
  margin: 0.2rem 0 0;
  font-size: 0.6875rem;
  color: #64748b;
  line-height: 1.35;
}

.pm-kode {
  margin: 0.25rem 0 0;
  font-family: ui-monospace, monospace;
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--sv-brand-700, #2c78c8);
}

.pm-unit-chip {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #475569;
}

.pm-keterangan {
  margin: 0;
  font-size: 0.75rem;
  color: #64748b;
  line-clamp: 2;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.pm-cap-wrap {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.pm-cap-track {
  flex: 1;
  height: 0.4rem;
  background: #f1f5f9;
  border-radius: 999px;
  overflow: hidden;
  min-width: 3rem;
}

.pm-cap-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.4s ease;
}

.pm-cap-fill--success {
  background: #10b981;
}
.pm-cap-fill--good {
  background: var(--sv-brand-600, #3d85c6);
}
.pm-cap-fill--warn {
  background: #f59e0b;
}
.pm-cap-fill--danger {
  background: #ef4444;
}
.pm-cap-fill--muted {
  background: #cbd5e1;
}

.pm-cap-pct {
  font-size: 0.6875rem;
  font-weight: 800;
  color: #334155;
  min-width: 2.25rem;
  text-align: right;
}

.pm-act {
  padding: 0.35rem;
  border-radius: 0.375rem;
  color: #64748b;
}

.pm-act:hover {
  color: var(--sv-brand-700, #2c78c8);
  background: var(--sv-brand-50, #f3f8fc);
}

.pm-act-del:hover {
  color: #dc2626;
  background: #fef2f2;
}

.pm-tr:hover {
  background: color-mix(in srgb, var(--sv-brand-50, #f3f8fc) 50%, #fff);
}
</style>
