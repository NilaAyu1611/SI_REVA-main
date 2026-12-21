<template>
  <div class="master-sk-page w-full min-w-0 max-w-full space-y-5 pb-12">
    <div class="sp-page-hero flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="sk-page-title">Master Sasaran Kegiatan</h1>
        <p class="sk-page-subtitle">
          Sasaran kegiatan dan IKU untuk <span class="text-slate-600 font-medium">satker eselon II</span> serta unit operasional (mis. Politeknik).
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
        <FilterDropdown
          v-model="selectedYear"
          :options="yearOptions"
          :icon="IconCalendarEvent"
          placeholder="Tahun target"
          class="sp-hero-year rounded-lg border border-slate-200 bg-white text-sm shadow-sm"
        />
        <NuxtLink
          :to="`/${route.params.slug}/master-sasaran-kegiatan/add`"
          class="shrink-0 btn-page-primary rounded-xl px-5 py-2.5 text-sm shadow-sm"
        >
          <IconPlus :size="18" stroke-width="2.25" />
          Tambah data
        </NuxtLink>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card stat-card-total">
        <div class="stat-icon-wrap stat-icon-total" aria-hidden="true">
          <IconLayoutGrid :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Grup sasaran kegiatan</p>
          <p class="stat-value">{{ summary.skGroupCount }}</p>
        </div>
      </div>
      <div class="stat-card stat-card-l1">
        <div class="stat-icon-wrap stat-icon-l1" aria-hidden="true">
          <IconChartBar :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Indikator kinerja</p>
          <p class="stat-value stat-value-l1">{{ summary.indikatorCount }}</p>
        </div>
      </div>
      <div class="stat-card stat-card-l2">
        <div class="stat-icon-wrap stat-icon-l2" aria-hidden="true">
          <IconCalendarEvent :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Target ditampilkan</p>
          <p class="stat-value stat-value-l2">{{ selectedYear }}</p>
        </div>
      </div>
    </div>

    <div class="sk-list-panel bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <div class="sk-list-heading px-4 py-3 border-b border-slate-200/80">
        <h2 class="sk-list-title">Daftar indikator kinerja sasaran kegiatan</h2>
        <p class="sk-list-subtitle">Tahun anggaran {{ selectedYear }}</p>
      </div>

      <div
        class="sp-table-toolbar px-3 py-2.5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-end gap-2.5 min-w-0"
      >
        <div class="relative flex-1 min-w-0">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari sasaran, indikator, atau kode…"
            class="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
          />
          <svg
            class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
            />
          </svg>
        </div>
        <SearchableSelect
          v-if="canFilterByUnit"
          v-model="selectedUnit"
          class="sp-unit-select sp-unit-select-wide w-full lg:w-[min(100%,26rem)] shrink-0"
          label="Unit Eselon II"
          :icon="IconBuilding"
          placeholder="Semua unit — ketik untuk cari"
          :options="unitSelectOptions"
        />
        <div v-else class="sp-unit-select w-full lg:w-[min(100%,18rem)] shrink-0">
          <span class="sp-filter-static-label">Unit Eselon II</span>
          <span class="sp-unit-static" :title="lockedUnitLabel">{{ lockedUnitLabel }}</span>
        </div>
      </div>

      <div
        v-if="!loading && skGroups.length > 0"
        class="sk-list-controls px-3 sm:px-4 py-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 bg-slate-50/80"
      >
        <p class="sk-summary-line tabular-nums m-0">
          <span class="sk-summary-strong">{{ summary.indikatorCount }}</span> indikator ·
          <span class="sk-summary-strong">{{ summary.skGroupCount }}</span> sasaran kegiatan
        </p>
        <div class="sk-action-bar flex flex-wrap gap-2 shrink-0">
          <button type="button" class="sk-action-btn" @click="expandAll">
            <IconChevronsDown :size="16" stroke-width="2" />
            Buka semua
          </button>
          <button type="button" class="sk-action-btn" @click="collapseAll">
            <IconChevronsUp :size="16" stroke-width="2" />
            Tutup semua
          </button>
          <button
            v-if="hasSecondaryFilters"
            type="button"
            class="sk-action-btn sk-action-btn-reset"
            @click="resetSecondaryFilters"
          >
            <IconRotate :size="16" stroke-width="2" />
            Reset filter
          </button>
        </div>
      </div>

      <div v-if="loading" class="p-10 text-sm text-slate-500 text-center">Memuat data...</div>

      <div v-else-if="skGroups.length === 0" class="p-10 text-sm text-slate-500 text-center">
        Tidak ada data sesuai pencarian.
      </div>

      <div v-else class="sk-accordion-list p-3 sm:p-4">
        <div class="sk-list-legend" aria-hidden="true">
          <span class="sk-legend-code">Kode SK</span>
          <span class="sk-legend-main">Sasaran kegiatan · Unit · Sasaran program induk</span>
          <span class="sk-legend-stat">Indikator</span>
        </div>

        <div class="sk-accordion-stack space-y-2.5">
        <article
          v-for="group in paginatedGroups"
          :key="group.skId"
          class="sk-card"
          :class="{ 'is-open': isExpanded(group.skId) }"
        >
          <div class="sk-card-header-row">
            <button
              type="button"
              class="sk-card-header"
              :aria-expanded="isExpanded(group.skId)"
              @click="toggleSk(group.skId)"
            >
              <span class="sk-chevron" aria-hidden="true">
                <IconChevronDown :size="18" stroke-width="2" />
              </span>

              <div class="sk-card-grid sk-card-grid--toggle min-w-0 flex-1">
                <div class="sk-card-col-code">
                  <span class="sk-field-label">Kode SK</span>
                  <span class="sp-kode-badge sk-code-badge">{{ group.kodeSk }}</span>
                </div>

                <div class="sk-card-col-main min-w-0">
                  <span class="sk-field-label">Sasaran kegiatan</span>
                  <p class="sk-card-title" :title="group.sasaranTitle">{{ group.sasaranTitle }}</p>

                  <div class="sk-meta-grid">
                    <div class="sk-meta-row">
                      <IconBuilding :size="15" class="sk-meta-icon" aria-hidden="true" />
                      <div class="sk-meta-text min-w-0">
                        <span class="sk-meta-key">Unit Eselon II</span>
                        <span class="sk-meta-val" :title="group.unitKerja">{{ group.unitKerja }}</span>
                      </div>
                    </div>
                    <div class="sk-meta-row">
                      <IconTarget :size="15" class="sk-meta-icon" aria-hidden="true" />
                      <div class="sk-meta-text min-w-0">
                        <span class="sk-meta-key">Sasaran program induk</span>
                        <span class="sk-meta-sp-line">
                          <span v-if="group.spKode" class="sp-kode-badge sp-kode-badge-sm">{{ group.spKode }}</span>
                          <span class="sk-meta-val" :title="group.spNama">{{ group.spNama }}</span>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div v-if="!isExpanded(group.skId)" class="sk-iku-preview">
                    <span class="sk-preview-label">Indikator:</span>
                    <span v-for="row in group.indicators" :key="row.rowKey" class="iku-kode-badge iku-kode-badge-sm">
                      {{ row.kodeIk }}
                    </span>
                  </div>
                </div>
              </div>
            </button>
            <div class="sk-card-col-aside" @click.stop>
              <span class="sk-stat-badge" aria-hidden="true">{{ group.indicators.length }}</span>
              <span class="sk-stat-label">Indikator</span>
              <div class="sk-card-sasaran-actions action-group" role="group" aria-label="Aksi sasaran kegiatan">
                <NuxtLink
                  :to="skSasaranEditLink(group)"
                  class="action-btn action-btn-edit"
                  title="Ubah sasaran kegiatan"
                  aria-label="Ubah sasaran kegiatan"
                >
                  <IconPencil :size="15" stroke-width="2" />
                </NuxtLink>
                <button
                  type="button"
                  class="action-btn action-btn-delete"
                  title="Hapus sasaran kegiatan"
                  aria-label="Hapus sasaran kegiatan"
                  @click="openDeleteSasaran(group)"
                >
                  <IconTrash :size="15" stroke-width="2" />
                </button>
              </div>
            </div>
          </div>

          <div v-show="isExpanded(group.skId)" class="sk-card-body">
            <div class="sk-inner-scroll min-w-0 overflow-x-auto">
              <table class="sk-inner-table w-full text-[12px] sm:text-[13px] border-collapse">
                <thead>
                  <tr>
                    <th scope="col" class="sk-th sk-th-no">No</th>
                    <th scope="col" class="sk-th sk-th-iku">Kode IK</th>
                    <th scope="col" class="sk-th sk-th-ind">Indikator kinerja</th>
                    <th scope="col" class="sk-th sk-th-target">Target {{ selectedYear }}</th>
                    <th scope="col" class="sk-th sk-th-sat">Satuan</th>
                    <th scope="col" class="sk-th sk-th-act">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in group.indicators" :key="row.rowKey" class="sk-inner-row">
                    <td class="sk-td sk-td-no">
                      <span class="sk-ind-no">{{ row.noUrut }}</span>
                    </td>
                    <td class="sk-td sk-td-iku">
                      <span class="iku-kode-badge">{{ row.kodeIk }}</span>
                    </td>
                    <td class="sk-td sk-td-ind">
                      <span class="master-nomenklatur-text" :title="row.indikator">{{ row.indikator }}</span>
                    </td>
                    <td class="sk-td sk-td-target">
                      <span class="target-value">{{ row.target }}</span>
                    </td>
                    <td class="sk-td sk-td-sat">
                      <span class="satuan-pill">{{ row.satuan || '—' }}</span>
                    </td>
                    <td class="sk-td sk-td-act">
                      <div class="action-group">
                        <NuxtLink :to="viewLink(row)" class="action-btn action-btn-view" title="Lihat">
                          <IconEye :size="14" stroke-width="2" />
                        </NuxtLink>
                        <NuxtLink :to="editLink(row)" class="action-btn action-btn-edit" title="Ubah">
                          <IconPencil :size="14" stroke-width="2" />
                        </NuxtLink>
                        <button type="button" class="action-btn action-btn-delete" title="Hapus" @click="openDeleteIndikator(row)">
                          <IconTrash :size="14" stroke-width="2" />
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <ul class="sk-mobile-list">
              <li v-for="row in group.indicators" :key="row.rowKey" class="sk-mobile-item">
                <div class="sk-mobile-head">
                  <span class="sk-ind-no sk-ind-no-sm">{{ row.noUrut }}</span>
                  <span class="iku-kode-badge">{{ row.kodeIk }}</span>
                  <span class="target-value">{{ row.target }}</span>
                  <span class="satuan-pill">{{ row.satuan || '—' }}</span>
                </div>
                <p class="sk-mobile-ind master-nomenklatur-text">{{ row.indikator }}</p>
                <div class="action-group sk-mobile-actions">
                  <NuxtLink :to="viewLink(row)" class="action-btn action-btn-view" title="Lihat">
                    <IconEye :size="14" stroke-width="2" />
                  </NuxtLink>
                  <NuxtLink :to="editLink(row)" class="action-btn action-btn-edit" title="Ubah">
                    <IconPencil :size="14" stroke-width="2" />
                  </NuxtLink>
                  <button type="button" class="action-btn action-btn-delete" title="Hapus" @click="openDeleteIndikator(row)">
                    <IconTrash :size="14" stroke-width="2" />
                  </button>
                </div>
              </li>
            </ul>

            <div class="sk-card-footer">
              <NuxtLink :to="appendIndikatorLink(group)" class="sk-append-ind-btn">
                <IconPlus :size="16" stroke-width="2" />
                Tambah indikator ke {{ group.kodeSk }}
              </NuxtLink>
            </div>
          </div>
        </article>
        </div>
      </div>

      <div
        v-if="skGroups.length > pageSize"
        class="flex flex-col sm:flex-row items-center justify-between gap-2 px-3 py-2.5 border-t border-slate-200 bg-slate-50/80 text-xs text-slate-600"
      >
        <span>Menampilkan sasaran {{ pageStart + 1 }}–{{ pageEnd }} dari {{ skGroups.length }}</span>
        <div class="inline-flex gap-1">
          <button type="button" class="page-btn" :disabled="currentPage <= 1" @click="currentPage -= 1">
            Sebelumnya
          </button>
          <span class="px-2 py-1 font-semibold tabular-nums">{{ currentPage }} / {{ totalPages }}</span>
          <button type="button" class="page-btn" :disabled="currentPage >= totalPages" @click="currentPage += 1">
            Berikutnya
          </button>
        </div>
      </div>
    </div>

    <MasterConfirmDialog
      v-model:open="deleteDialog.open"
      title="Hapus indikator kinerja?"
      :message="deleteDialog.message"
      hint="Target Renstra untuk indikator kegiatan ini ikut terhapus."
      confirm-text="Ya, hapus"
      :loading="deleteDialog.loading"
      @confirm="confirmDeleteIndikator"
    />

    <MasterConfirmDialog
      v-model:open="deleteSkDialog.open"
      title="Hapus sasaran kegiatan?"
      :message="deleteSkDialog.message"
      :hint="deleteSkDialog.hint"
      confirm-text="Ya, hapus sasaran"
      :loading="deleteSkDialog.loading"
      @confirm="confirmDeleteSasaran"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch, onMounted, reactive } from 'vue'
import { useRoute } from 'vue-router'
import { useToast, useAuthUser } from '#imports'
import {
  IconPencil,
  IconTrash,
  IconPlus,
  IconEye,
  IconCalendarEvent,
  IconLayoutGrid,
  IconChartBar,
  IconBuilding,
  IconChevronDown,
  IconChevronsDown,
  IconChevronsUp,
  IconRotate,
  IconTarget,
} from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import SearchableSelect from '@/components/SearchableSelect.vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { extractApiErrorMessage } from '@/utils/apiErrorMessage'
import {
  normalizeUnitList,
  unitsForSasaranKegiatan,
  compareUnitFilterNames,
  rowUnitIsEselon2Kegiatan,
} from '@/utils/sasaranUnitFilter'
import type { RoleSlug } from '@/utils/roles'
import {
  getRenstraDefaultYear,
  masterIkuSearchText,
  resolveMasterIkuKode,
} from '@/utils/masterSasaranDisplay'
import { displaySatuanIndikator } from '@/utils/indikatorSatuan'
import { displaySkIndikatorKode, parseIkskSequenceFromDbKode } from '@/utils/renstraIndikatorKode'
import { formatKodeTampilan, normalizeSasaranKode } from '@/utils/renstraKodeStandar'
import { buildLocalSkDisplayBySkId } from '@/utils/masterSasaranKegiatanApi'
import { buildLocalSpDisplayBySpId } from '@/utils/masterSasaranProgramApi'
import { resolveSasaranKodeFromRow } from '@/utils/renstraLanOfficial'
import {
  parseSasaranKegiatanApiList,
  prepareMasterSasaranKegiatanRows,
  dedupeMasterSasaranKegiatanDisplayRows,
  sasaranKegiatanDisplayTitle,
  spIndukLabel,
  resolveSpIndukDisplay,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import { enrichSasaranKegiatanRow } from '@/utils/apiSasaranRowEnrich'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'

const route = useRoute()
const toast = useToast()
const { authUser, role } = useAuthUser()

const ROLES_WITH_UNIT_FILTER: RoleSlug[] = ['super_admin', 'pimpinan', 'user_admin']

const canFilterByUnit = computed(() => ROLES_WITH_UNIT_FILTER.includes(role.value as RoleSlug))
const userUnit = computed(() => authUser.value?.unit_kerja?.trim() || null)
const lockedUnitLabel = computed(() => userUnit.value || 'Unit Anda')

const searchQuery = ref('')
const selectedYear = ref(getRenstraDefaultYear())
const selectedUnit = ref<string | null>(null)
const {
  yearOptions,
  filterMasterSasaranRows,
  syncSelectedYear,
  onPeriodeChanged,
} = useRenstraPeriodScope()
const currentPage = ref(1)
const pageSize = 8
const expandedSkIds = ref<Set<number>>(new Set())

const { data, pending, refresh } = useFetch('/api/sasaran-kegiatan', {
  lazy: true,
  default: () => [],
  getCachedData: () => undefined,
})
const { data: unitData } = useFetch('/api/unit-kerja', { lazy: true, default: () => [] })
const { data: spData } = useFetch('/api/sasaran-program', { lazy: true, default: () => [] })

const allUnits = computed(() => normalizeUnitList(unitData.value))
const eselon2Units = computed(() => unitsForSasaranKegiatan(allUnits.value))

const spFlatSource = computed(() =>
  Array.isArray(spData.value) ? spData.value : (spData.value as { data?: unknown[] })?.data || [],
)

const localSpDisplayBySpId = computed(() =>
  buildLocalSpDisplayBySpId(spFlatSource.value, allUnits.value),
)

function normalizeKegiatanList(raw: unknown): RawSasaranKegiatanRow[] {
  return parseSasaranKegiatanApiList(raw).map((item) =>
    enrichSasaranKegiatanRow(item as Record<string, unknown>, allUnits.value) as RawSasaranKegiatanRow,
  )
}

const basePreparedRows = computed(() => {
  const scoped = filterMasterSasaranRows(
    normalizeKegiatanList(data.value) as Record<string, unknown>[],
  ) as RawSasaranKegiatanRow[]
  const source = scopeRows(scoped)
  return dedupeMasterSasaranKegiatanDisplayRows(prepareMasterSasaranKegiatanRows(source))
})

const unitIndikatorCounts = computed(() => {
  const counts = new Map<string, number>()
  for (const u of eselon2Units.value) {
    const name = String(u.nama ?? '').trim()
    if (name) counts.set(name, 0)
  }
  for (const item of basePreparedRows.value) {
    const unit = String(item.unit_kerja ?? '').trim()
    if (unit) counts.set(unit, (counts.get(unit) ?? 0) + 1)
  }
  return counts
})

const unitSelectOptions = computed(() => {
  const total = basePreparedRows.value.length
  const all = {
    value: null as string | null,
    label: 'Semua unit',
    hint: 'Tampilkan seluruh Eselon II',
    count: total,
  }
  const items = eselon2Units.value
    .map((u) => {
      const name = String(u.nama ?? '').trim()
      if (!name) return null
      const count = unitIndikatorCounts.value.get(name) ?? 0
      return {
        value: name,
        label: name,
        hint: count > 0 ? `${count} indikator kinerja` : 'Belum ada indikator',
        count,
      }
    })
    .filter((x): x is NonNullable<typeof x> => x != null)
    .sort((a, b) => compareUnitFilterNames(String(a.value), String(b.value)))
  return [all, ...items]
})

const hasSecondaryFilters = computed(
  () => Boolean(selectedUnit.value) || Boolean(searchQuery.value.trim()),
)

function resetSecondaryFilters() {
  selectedUnit.value = null
  searchQuery.value = ''
}

const loading = computed(() => pending.value && !data.value)

watch([searchQuery, selectedYear, selectedUnit], () => {
  currentPage.value = 1
})

function onPeriodeSwitched() {
  syncSelectedYear(selectedYear)
  currentPage.value = 1
  void refresh()
}

onPeriodeChanged(onPeriodeSwitched)

onMounted(async () => {
  await refresh()
})

function scopeRows(source: RawSasaranKegiatanRow[]): RawSasaranKegiatanRow[] {
  let rows = source.filter((item) =>
    rowUnitIsEselon2Kegiatan(item.unit_kerja, eselon2Units.value, allUnits.value),
  )
  if (!canFilterByUnit.value && userUnit.value) {
    rows = rows.filter((item) => matchUserUnit(item.unit_kerja, userUnit.value!))
  } else if (canFilterByUnit.value && selectedUnit.value) {
    rows = rows.filter((item) => String(item.unit_kerja ?? '').trim() === selectedUnit.value!.trim())
  }
  return rows
}

function matchUserUnit(rowUnit: string | null | undefined, loginUnit: string): boolean {
  const row = String(rowUnit || '').trim()
  const login = loginUnit.trim()
  if (!login) return true
  if (!row) return false
  if (row === login) return true
  return row.startsWith(login) || login.startsWith(row)
}

/** Semua SK dalam scope (tanpa pencarian) — dasar nomor SK-1, SK-2 per unit. */
const kegiatanSourceForNumbering = computed((): RawSasaranKegiatanRow[] =>
  scopeRows(normalizeKegiatanList(data.value)),
)

const localSkDisplayBySkId = computed(() =>
  buildLocalSkDisplayBySkId(kegiatanSourceForNumbering.value),
)

type IndicatorRow = {
  rowKey: string
  skId: number
  indId: number
  /** Urutan tampilan per SK (1, 2, 3…) — bukan disimpan di database. */
  noUrut: number
  kodeIk: string
  indikator: string
  target: string | number
  satuan: string
}

type SkGroup = {
  skId: number
  kodeSk: string
  sasaranTitle: string
  unitKerja: string
  spKode: string
  spNama: string
  indicators: IndicatorRow[]
}

function ikSortNum(kodeDb: string): number {
  return parseIkskSequenceFromDbKode(kodeDb) ?? 9999
}

const skGroups = computed((): SkGroup[] => {
  if (!data.value) return []
  let rows = [...kegiatanSourceForNumbering.value]

  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    rows = rows.filter((item) => {
      const skId = Number(item.id)
      const kodeLocal = localSkDisplayBySkId.value.get(skId)?.kode.toLowerCase() ?? ''
      const kode = masterIkuSearchText(item as Record<string, unknown>, 'SK')
      const sasaran = String(item.sasaran_kegiatan_text || item.sasaranText || '').toLowerCase()
      const unit = String(item.unit_kerja || '').toLowerCase()
      const indikator = String(item.indikatorNama || '').toLowerCase()
      const sp = spIndukLabel(item, localSpDisplayBySpId.value).toLowerCase()
      return (
        kodeLocal.includes(q) ||
        kode.includes(q) ||
        sasaran.includes(q) ||
        unit.includes(q) ||
        indikator.includes(q) ||
        sp.includes(q)
      )
    })
  }

  rows = dedupeMasterSasaranKegiatanDisplayRows(prepareMasterSasaranKegiatanRows(rows))

  const yearIndex = yearOptions.value.indexOf(selectedYear.value)
  const targetKey = `target_${yearIndex + 1}` as keyof RawSasaranKegiatanRow

  const bySk = new Map<number, RawSasaranKegiatanRow[]>()
  for (const item of rows) {
    const skId = Number(item.id)
    if (!bySk.has(skId)) bySk.set(skId, [])
    bySk.get(skId)!.push(item)
  }

  const skOrder = [...bySk.keys()].sort((a, b) => {
    const ua = String(bySk.get(a)?.[0]?.unit_kerja ?? '')
    const ub = String(bySk.get(b)?.[0]?.unit_kerja ?? '')
    const byUnit = compareUnitFilterNames(ua, ub)
    if (byUnit !== 0) return byUnit
    return a - b
  })

  const out: SkGroup[] = []

  for (const skId of skOrder) {
    const items = [...bySk.get(skId)!].sort(
      (a, b) =>
        ikSortNum(resolveMasterIkuKode(a as Record<string, unknown>, 'SK')) -
        ikSortNum(resolveMasterIkuKode(b as Record<string, unknown>, 'SK')),
    )
    const title = sasaranKegiatanDisplayTitle(items[0]!)
    const dbKode = resolveSasaranKodeFromRow('SK', items[0] as Record<string, unknown>)
    const kodeSkRaw = dbKode !== '—' ? dbKode : localSkDisplayBySkId.value.get(skId)?.kode ?? ''
    const kodeSk =
      normalizeSasaranKode('SK', kodeSkRaw, Number(items[0]?.nomorUrut) || undefined) || 'SK'
    const unitKerja = String(items[0]?.unit_kerja ?? '—')
    const spParts = resolveSpIndukDisplay(items[0]!, localSpDisplayBySpId.value)

    const indicators: IndicatorRow[] = items.map((item, idx) => {
      const indId = Number(item.indikatorId ?? item.indikator_id)
      const kodeRaw = resolveMasterIkuKode(item as Record<string, unknown>, 'SK')
      return {
        rowKey: `${skId}-${indId}`,
        skId,
        indId,
        noUrut: idx + 1,
        kodeIk: formatKodeTampilan(displaySkIndikatorKode(kodeSk, kodeRaw, idx + 1)),
        indikator: String(item.indikatorNama || '—'),
        target: (item[targetKey] as string | number | undefined) ?? 0,
        satuan: displaySatuanIndikator(String(item.indikatorNama || ''), String(item.satuan || '')),
      }
    })

    out.push({
      skId,
      kodeSk: formatKodeTampilan(kodeSk !== '—' ? kodeSk : 'SK'),
      sasaranTitle: title,
      unitKerja,
      spKode: spParts.kode,
      spNama: spParts.nama,
      indicators,
    })
  }

  return out
})

watch(
  skGroups,
  (groups) => {
    if (groups.length === 0) {
      expandedSkIds.value = new Set()
      return
    }
    if (searchQuery.value.trim()) {
      expandedSkIds.value = new Set(groups.map((g) => g.skId))
      return
    }
    const kept = groups.filter((g) => expandedSkIds.value.has(g.skId)).map((g) => g.skId)
    if (kept.length === 0) {
      expandedSkIds.value = new Set([groups[0]!.skId])
    } else {
      expandedSkIds.value = new Set(kept)
    }
  },
  { immediate: true },
)

function isExpanded(skId: number) {
  return expandedSkIds.value.has(skId)
}

function toggleSk(skId: number) {
  const next = new Set(expandedSkIds.value)
  if (next.has(skId)) next.delete(skId)
  else next.add(skId)
  expandedSkIds.value = next
}

function expandAll() {
  expandedSkIds.value = new Set(skGroups.value.map((g) => g.skId))
}

function collapseAll() {
  expandedSkIds.value = new Set()
}

const summary = computed(() => {
  const groups = skGroups.value ?? []
  return {
    skGroupCount: groups.length,
    indikatorCount: groups.reduce((n, g) => n + (g.indicators?.length ?? 0), 0),
  }
})

const totalPages = computed(() => Math.max(1, Math.ceil(skGroups.value.length / pageSize)))
const pageStart = computed(() => (currentPage.value - 1) * pageSize)
const pageEnd = computed(() => Math.min(skGroups.value.length, pageStart.value + pageSize))
const paginatedGroups = computed(() => skGroups.value.slice(pageStart.value, pageStart.value + pageSize))

function viewLink(row: IndicatorRow) {
  const q = new URLSearchParams({ id: String(row.skId), indId: String(row.indId) })
  return `/${route.params.slug}/master-sasaran-kegiatan/view?${q.toString()}`
}

function editLink(row: IndicatorRow) {
  const q = new URLSearchParams({ id: String(row.skId), indId: String(row.indId) })
  return `/${route.params.slug}/master-sasaran-kegiatan/edit?${q.toString()}`
}

function appendIndikatorLink(group: SkGroup) {
  const q = new URLSearchParams({
    skId: String(group.skId),
    kodeSk: group.kodeSk,
    unit: group.unitKerja !== '—' ? group.unitKerja : '',
  })
  return `/${route.params.slug}/master-sasaran-kegiatan/add?${q.toString()}`
}

function skSasaranEditLink(group: SkGroup) {
  const q = new URLSearchParams({ id: String(group.skId) })
  const first = group.indicators[0]
  if (first) q.set('indId', String(first.indId))
  return `/${route.params.slug}/master-sasaran-kegiatan/edit?${q.toString()}`
}

const deleteDialog = reactive({
  open: false,
  loading: false,
  indId: null as number | null,
  message: '',
})

function openDeleteIndikator(row: IndicatorRow) {
  const label = row.indikator.length > 72 ? `${row.indikator.slice(0, 72)}…` : row.indikator
  deleteDialog.indId = row.indId
  deleteDialog.message = `Anda akan menghapus indikator ${row.kodeIk}: «${label}».`
  deleteDialog.open = true
}

async function confirmDeleteIndikator() {
  if (deleteDialog.indId == null || deleteDialog.loading) return
  deleteDialog.loading = true
  try {
    await $fetch(`/api/indikator-kinerja/${deleteDialog.indId}`, { method: 'DELETE' })
    deleteDialog.open = false
    deleteDialog.indId = null
    await refresh()
    toast.success('Indikator dihapus', 'Data indikator kegiatan berhasil dihapus.')
  } catch {
    toast.error('Gagal menghapus', 'Indikator tidak dapat dihapus.')
  } finally {
    deleteDialog.loading = false
  }
}

const deleteSkDialog = reactive({
  open: false,
  loading: false,
  skId: null as number | null,
  message: '',
  hint: 'Sasaran kegiatan yang sudah dihapus tidak ditampilkan lagi di master.',
})

function openDeleteSasaran(group: SkGroup) {
  const title =
    group.sasaranTitle.length > 80 ? `${group.sasaranTitle.slice(0, 80)}…` : group.sasaranTitle
  deleteSkDialog.skId = group.skId
  deleteSkDialog.message = `Anda akan menghapus ${group.kodeSk}: «${title}».`
  deleteSkDialog.hint =
    group.indicators.length > 0
      ? `Semua ${group.indicators.length} indikator pada sasaran ini ikut dihapus dari master (soft delete).`
      : 'Sasaran kegiatan yang sudah dihapus tidak ditampilkan lagi di master.'
  deleteSkDialog.open = true
}

async function confirmDeleteSasaran() {
  if (deleteSkDialog.skId == null || deleteSkDialog.loading) return
  const skId = deleteSkDialog.skId
  deleteSkDialog.loading = true
  try {
    await $fetch(`/api/sasaran-kegiatan/${skId}`, { method: 'DELETE' })
    deleteSkDialog.open = false
    deleteSkDialog.skId = null
    await refresh()
    toast.success('Sasaran dihapus', 'Sasaran kegiatan berhasil dihapus dari master.')
  } catch (error: unknown) {
    toast.error(
      'Gagal menghapus',
      extractApiErrorMessage(error, 'Sasaran tidak dapat dihapus. Mungkin masih terhubung data lain.'),
    )
  } finally {
    deleteSkDialog.loading = false
  }
}
</script>

<style scoped>
.master-sk-page {
  padding: 0.25rem 0;
}

.sk-page-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 700;
  letter-spacing: -0.02em;
  color: var(--sv-brand-800, #1d5691);
}

.sk-page-subtitle {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: #64748b;
  max-width: 36rem;
}

.sp-page-hero {
  padding: 1rem 1.125rem;
  background: linear-gradient(135deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 60%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.sp-hero-year :deep(button) {
  min-width: 7.5rem;
  border-radius: 0.5rem;
  font-weight: 600;
}

.sp-filter-static-label {
  display: block;
  margin-bottom: 0.35rem;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: var(--sv-brand-800, #1d5691);
}

.sp-unit-static {
  display: flex;
  align-items: center;
  min-height: 2.75rem;
  padding: 0.5rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.35;
  color: var(--sv-brand-900, #0e3359);
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  word-break: break-word;
}

.sp-unit-select-wide :deep(.searchable-control) {
  min-height: 2.75rem;
  align-items: flex-start;
  padding-top: 0.4rem;
  padding-bottom: 0.4rem;
}

.sp-unit-select-wide :deep(.searchable-selected-btn) {
  font-size: 0.8125rem;
  line-height: 1.4;
}

.sk-list-panel {
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.06);
}

.sk-list-heading {
  background: linear-gradient(180deg, #f8fbff 0%, #fff 100%);
}

.sk-list-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
}

.sk-list-subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.75rem;
  font-weight: 500;
  color: #64748b;
}

.sk-summary-line {
  font-size: 0.8125rem;
  color: #64748b;
}

.sk-summary-strong {
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
}

.sk-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.4rem 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
  transition: background 0.15s, border-color 0.15s;
}

.sk-action-btn:hover {
  background: var(--sv-brand-50, #f3f8fc);
  border-color: var(--sv-brand-200, #9ec4e0);
}

.sk-action-btn-reset {
  color: #475569;
  border-color: #e2e8f0;
}

.sk-action-btn-reset:hover {
  color: #b45309;
  background: #fffbeb;
  border-color: #fcd34d;
}

.sp-table-toolbar {
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
}

.sk-list-legend {
  display: none;
  grid-template-columns: 5.5rem 1fr 5.25rem;
  gap: 0.75rem;
  align-items: end;
  padding: 0 0.75rem 0.35rem;
  margin-bottom: 0.25rem;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #94a3b8;
}

@media (min-width: 768px) {
  .sk-list-legend {
    display: grid;
  }
}

.sk-card {
  border: 1px solid #dbeafe;
  border-radius: 0.625rem;
  background: #fff;
  overflow: hidden;
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.05);
  transition: border-color 0.15s, box-shadow 0.15s;
}

.sk-card:not(.is-open):hover {
  border-color: var(--sv-brand-200, #9ec4e0);
  box-shadow: 0 2px 8px rgb(29 86 145 / 0.08);
}

.sk-card.is-open {
  border-color: var(--sv-brand-200, #9ec4e0);
  box-shadow: 0 2px 10px rgb(29 86 145 / 0.1);
}

.sk-card-header-row {
  display: flex;
  align-items: stretch;
  background: linear-gradient(180deg, #f8fbff 0%, #fff 70%);
}

.sk-card.is-open .sk-card-header-row {
  background: linear-gradient(180deg, #eef6fc 0%, #fff 100%);
  border-bottom: 1px solid #e2e8f0;
}

.sk-card-header-row:hover .sk-card-header {
  background: transparent;
}

.sk-card-header {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: stretch;
  gap: 0.5rem;
  padding: 0.75rem 0.5rem 0.75rem 0.875rem;
  text-align: left;
  cursor: pointer;
  border: none;
  background: transparent;
}

.sk-card-col-aside {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 0.2rem;
  padding: 0.65rem 0.75rem 0.65rem 0.35rem;
  border-left: 1px solid #e2e8f0;
  background: transparent;
}

.sk-card-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.65rem;
  align-items: start;
}

@media (min-width: 768px) {
  .sk-card-grid--toggle {
    grid-template-columns: 5.5rem minmax(0, 1fr);
    gap: 0.75rem;
    align-items: start;
  }
}

.sk-field-label {
  display: block;
  margin-bottom: 0.25rem;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #94a3b8;
}

@media (min-width: 768px) {
  .sk-field-label {
    display: none;
  }
}

.sk-code-badge {
  display: inline-flex;
  justify-content: center;
  min-width: 3.25rem;
}

.sk-stat-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.25rem;
  height: 2.25rem;
  padding: 0 0.5rem;
  font-size: 1.125rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--sv-brand-800, #1d5691);
  background: var(--sv-brand-50, #f3f8fc);
  border: 2px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
}

.sk-stat-label {
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #64748b;
}

.sk-meta-grid {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  margin-top: 0.5rem;
  padding: 0.5rem 0.625rem;
  background: #f8fafc;
  border: 1px solid #e8edf2;
  border-radius: 0.5rem;
}

.sk-meta-row {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
}

.sk-meta-icon {
  flex-shrink: 0;
  color: var(--sv-brand-700, #2c78c8);
  margin-top: 0.15rem;
}

.sk-meta-text {
  display: flex;
  flex-direction: column;
  gap: 0.15rem;
  min-width: 0;
}

.sk-meta-key {
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #94a3b8;
}

.sk-meta-val {
  font-size: 0.8125rem;
  color: #334155;
  font-weight: 500;
  line-height: 1.4;
  word-break: break-word;
}

.sk-meta-sp-line {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.5rem;
}

.sp-kode-badge-sm {
  padding: 0.1rem 0.35rem;
  font-size: 0.625rem;
  min-width: auto;
}

.sk-iku-preview {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin-top: 0.5rem;
  padding-top: 0.5rem;
  border-top: 1px dashed #e2e8f0;
}

.sk-preview-label {
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #94a3b8;
}

.iku-kode-badge-sm {
  font-size: 0.625rem;
  padding: 0.15rem 0.35rem;
  min-width: auto;
}

.sk-chevron {
  flex-shrink: 0;
  margin-top: 0.15rem;
  color: #64748b;
  transition: transform 0.2s ease;
}

.sk-card.is-open .sk-chevron {
  transform: rotate(0deg);
  color: var(--sv-brand-700, #2c78c8);
}

.sk-card:not(.is-open) .sk-chevron {
  transform: rotate(-90deg);
}

.sk-card-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  line-height: 1.45;
  color: #0f172a;
  min-width: 0;
}

.sk-card-body {
  border-top: 1px solid #e2e8f0;
  background: #fff;
}

.sk-card-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem 1rem;
  border-top: 1px solid #f1f5f9;
  background: #fafbfc;
}

.sk-card-sasaran-actions.action-group {
  display: inline-flex;
  align-items: center;
  margin-top: 0.35rem;
  gap: 0.35rem;
}

.sk-card-sasaran-actions .action-btn {
  width: 1.75rem;
  height: 1.75rem;
}

.sk-append-ind-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  background: #fff;
  transition: background 0.15s, border-color 0.15s;
}

.sk-append-ind-btn:hover {
  background: var(--sv-brand-50, #f3f8fc);
  border-color: var(--sv-brand-700, #2c78c8);
}

.sk-inner-table {
  min-width: 36rem;
  table-layout: fixed;
}

.sk-th {
  padding: 0.55rem 0.75rem;
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #f8fafc;
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
  border-bottom: 2px solid #163a61;
  text-align: left;
}

.sk-th-no,
.sk-th-ind,
.sk-th-target,
.sk-th-sat,
.sk-th-act {
  text-align: center;
}

.sk-td-no {
  text-align: center;
  vertical-align: middle;
  width: 2.5rem;
}

.sk-ind-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.375rem;
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--sv-brand-800, #1d5691);
}

.sk-ind-no-sm {
  font-size: 0.625rem;
  min-width: 1rem;
}

.sk-th-iku {
  width: 6.5rem;
}

.sk-th-no {
  width: 2.5rem;
}

.sk-th-target {
  width: 5.5rem;
}

.sk-th-sat {
  width: 6rem;
}

.sk-th-act {
  width: 6.5rem;
}

.sk-td {
  padding: 0.625rem 0.75rem;
  vertical-align: middle;
  border-bottom: 1px solid #f1f5f9;
}

.sk-inner-row:last-child .sk-td {
  border-bottom: none;
}

.sk-td-target,
.sk-td-sat,
.sk-td-act {
  text-align: center;
}

.sk-mobile-list {
  display: none;
  list-style: none;
  margin: 0;
  padding: 0.75rem;
  gap: 0.625rem;
}

.sk-mobile-item {
  padding: 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fafbfc;
}

.sk-mobile-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.375rem;
}

.sk-mobile-ind {
  margin: 0 0 0.5rem;
}

.sk-mobile-actions {
  justify-content: flex-end;
}

@media (max-width: 639px) {
  .sk-inner-scroll {
    display: none;
  }

  .sk-mobile-list {
    display: flex;
    flex-direction: column;
  }

  .sk-card-header {
    padding: 0.75rem;
  }

}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
}
@media (min-width: 640px) {
  .stats-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

.stat-card {
  display: flex;
  gap: 0.875rem;
  align-items: flex-start;
  padding: 1rem 1.125rem;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.stat-icon-wrap {
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon-total {
  color: var(--sv-brand-800, #1d5691);
  background: var(--sv-brand-50, #f3f8fc);
}

.stat-icon-l1 {
  color: #1d4ed8;
  background: #eff6ff;
}

.stat-icon-l2 {
  color: #475569;
  background: #f1f5f9;
}

.stat-body {
  min-width: 0;
  flex: 1;
}

.stat-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
  margin: 0;
}

.stat-value {
  margin: 0.25rem 0 0;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
}

.stat-value-l1 {
  color: #1d4ed8;
}

.stat-value-l2 {
  color: #334155;
  font-size: 1.5rem;
}

.iku-kode-badge {
  display: inline-block;
  min-width: 3rem;
  padding: 0.2rem 0.45rem;
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  white-space: nowrap;
  color: #1e40af;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 0.25rem;
}

.sp-kode-badge {
  display: inline-block;
  min-width: 3rem;
  padding: 0.25rem 0.5rem;
  font-family: ui-monospace, monospace;
  font-size: 0.75rem;
  font-weight: 700;
  white-space: nowrap;
  color: var(--sv-brand-900, #0e3359);
  background: var(--sv-brand-50, #f3f8fc);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.25rem;
}


.target-value {
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--sv-brand-800, #1d5691);
}

.satuan-pill {
  display: inline-block;
  max-width: 100%;
  padding: 0.15rem 0.4rem;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #64748b;
  background: #f1f5f9;
  border-radius: 0.25rem;
}

.sk-td-act .action-group,
.sk-mobile-actions.action-group {
  display: inline-flex;
  align-items: center;
  gap: 0.125rem;
  padding: 0.125rem;
  background: #fff;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.action-btn {
  height: 1.625rem;
  width: 1.625rem;
  border-radius: 0.375rem;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.action-btn-view,
.action-btn-edit {
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border-color: var(--sv-brand-100, #cbdeec);
}

.action-btn-view:hover,
.action-btn-edit:hover {
  color: #fff;
  background: var(--sv-brand-700, #2c78c8);
  border-color: var(--sv-brand-700, #2c78c8);
}

.action-btn-delete {
  color: #991b1b;
  background: #fff;
  border-color: #fecaca;
}

.action-btn-delete:hover {
  color: #fff;
  background: #b91c1c;
  border-color: #b91c1c;
}

.page-btn {
  padding: 0.35rem 0.65rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
}

.page-btn:hover:not(:disabled) {
  background: #f8fafc;
  border-color: #cbd5e1;
}

.page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
