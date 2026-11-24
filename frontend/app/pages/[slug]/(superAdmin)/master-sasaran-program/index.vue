<template>
  <div class="master-sp-page w-full min-w-0 max-w-full space-y-5 pb-12">
    <div class="sp-page-hero flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Master Sasaran Program</h1>
        <p class="mt-0.5 text-sm text-slate-500 max-w-xl">
          Renstra LAN: kode <strong class="font-semibold text-slate-600">SP.01, SP.02, …</strong> per unit Eselon I
          (Setama &amp; Deputi). Politeknik &amp; unit operasional →
          <NuxtLink :to="`/${route.params.slug}/master-sasaran-kegiatan`" class="text-[var(--sv-brand-700,#2c78c8)] font-semibold hover:underline">Master Sasaran Kegiatan</NuxtLink>.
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
          :to="`/${route.params.slug}/master-sasaran-program/add`"
          class="shrink-0 btn-page-primary rounded-xl px-5 py-2.5 text-sm shadow-sm"
        >
          <IconPlus :size="18" stroke-width="2.25" />
          Tambah sasaran
        </NuxtLink>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card stat-card-total">
        <div class="stat-icon-wrap stat-icon-total" aria-hidden="true">
          <IconLayoutGrid :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Sasaran program</p>
          <p class="stat-value">{{ summary.unitSpCount }}</p>
          <p class="stat-hint">Kode SP dihitung per unit pengampu</p>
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

    <div class="sp-table-panel bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <div
        class="sp-table-toolbar px-3 py-2.5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-end gap-2.5 min-w-0"
      >
        <div class="relative flex-1 min-w-0">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari kode SP, sasaran, atau indikator..."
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
          class="sp-unit-select w-full lg:w-[min(100%,22rem)] shrink-0"
          label="Unit Eselon I"
          :icon="IconBuilding"
          placeholder="Semua unit — ketik untuk cari"
          :options="unitSelectOptions"
        />
        <div
          v-else
          class="sp-unit-select w-full lg:w-[min(100%,14rem)] shrink-0"
        >
          <span class="sp-filter-static-label">Unit Eselon I</span>
          <span class="sp-unit-static" :title="lockedUnitLabel">{{ lockedUnitLabel }}</span>
        </div>
        <div class="sp-toolbar-meta shrink-0 flex items-center gap-2 lg:pb-0.5 lg:ml-auto">
          <button
            v-if="hasSecondaryFilters"
            type="button"
            class="sp-clear-filters"
            @click="resetSecondaryFilters"
          >
            Reset filter
          </button>
          <p v-if="!loading" class="text-xs text-slate-500 tabular-nums m-0">
            {{ summary.indikatorCount }} indikator · {{ summary.unitSpCount }} sasaran program
          </p>
        </div>
      </div>

      <div
        v-if="!loading && spGroups.length > 0"
        class="sp-list-controls px-3 sm:px-4 py-2.5 flex flex-wrap items-center justify-end gap-2 border-b border-slate-200/80 bg-slate-50/80"
      >
        <div class="sp-action-bar flex flex-wrap gap-2 shrink-0">
          <button type="button" class="sp-action-btn" @click="expandAll">
            <IconChevronsDown :size="16" stroke-width="2" />
            Buka semua
          </button>
          <button type="button" class="sp-action-btn" @click="collapseAll">
            <IconChevronsUp :size="16" stroke-width="2" />
            Tutup semua
          </button>
        </div>
      </div>

      <div v-if="loading" class="p-10 text-sm text-slate-500 text-center">Memuat data…</div>
      <div v-else-if="fetchError" class="p-10 text-sm text-center space-y-2">
        <p class="text-red-700 font-semibold">Data tidak dapat dimuat.</p>
        <button type="button" class="sp-action-btn mx-auto" @click="refresh()">Coba lagi</button>
      </div>
      <div v-else-if="spGroups.length === 0" class="p-10 text-sm text-slate-500 text-center">
        {{
          searchQuery.trim() || selectedUnit
            ? 'Tidak ada data sesuai pencarian.'
            : 'Belum ada sasaran program. Gunakan tombol Tambah sasaran di atas.'
        }}
      </div>

      <div v-else class="sp-accordion-list p-3 sm:p-4">
        <div class="sp-accordion-stack space-y-2.5">
          <article
            v-for="group in paginatedGroups"
            :key="group.spGroupKey"
            class="sp-card"
            :class="{ 'is-open': isExpanded(group.spGroupKey) }"
          >
            <div class="sp-card-header-row">
              <button
                type="button"
                class="sp-card-header"
                :aria-expanded="isExpanded(group.spGroupKey)"
                @click="toggleSp(group.spGroupKey)"
              >
                <span class="sp-chevron" aria-hidden="true">
                  <IconChevronDown :size="18" stroke-width="2" />
                </span>
                <div class="sp-card-grid sp-card-grid--toggle min-w-0 flex-1">
                  <div class="sp-card-col-code">
                    <span class="sp-field-label">Kode SP</span>
                    <span class="sp-kode-badge">{{ group.kodeSp }}</span>
                  </div>
                  <div class="sp-card-col-main min-w-0">
                    <span class="sp-field-label">Sasaran program</span>
                    <p class="sp-card-title" :title="group.sasaranTitle">{{ group.sasaranTitle }}</p>
                    <p class="sp-card-meta" :title="group.unitKerja">{{ group.unitKerja }}</p>
                    <div v-if="!isExpanded(group.spGroupKey)" class="sp-iku-preview">
                      <span class="sp-preview-label">Indikator:</span>
                      <template v-if="group.indicators.length">
                        <span v-for="row in group.indicators" :key="row.rowKey" class="iku-kode-badge iku-kode-badge-sm">
                          {{ row.kodeIk }}
                        </span>
                      </template>
                      <span v-else class="text-xs text-slate-400">Belum ada</span>
                    </div>
                  </div>
                </div>
              </button>
              <div class="sp-card-col-aside" @click.stop>
                <span class="sp-stat-badge" aria-hidden="true">{{ group.indicators.length }}</span>
                <span class="sp-stat-label">Indikator</span>
                <div class="sp-card-sasaran-actions action-group" role="group" aria-label="Aksi sasaran program">
                  <NuxtLink
                    :to="spEditLink(group)"
                    class="action-btn action-btn-edit"
                    title="Ubah sasaran program"
                    aria-label="Ubah sasaran program"
                  >
                    <IconPencil :size="15" stroke-width="2" />
                  </NuxtLink>
                  <button
                    type="button"
                    class="action-btn action-btn-delete"
                    title="Hapus sasaran program"
                    aria-label="Hapus sasaran program"
                    @click="openDeleteSasaran(group)"
                  >
                    <IconTrash :size="15" stroke-width="2" />
                  </button>
                </div>
              </div>
            </div>

            <div v-show="isExpanded(group.spGroupKey)" class="sp-card-body">
              <div v-if="group.ssInduk" class="sp-ss-induk" :title="group.ssInduk">
                <span class="sp-ss-induk-label">Induk SS</span>
                <span class="sp-ss-induk-text">{{ group.ssInduk }}</span>
              </div>
              <div class="sp-inner-scroll min-w-0 overflow-x-auto">
                <div class="sp-inner-table-wrap">
                <table class="sp-inner-table w-full text-[12px] sm:text-[13px] border-collapse">
                  <thead>
                    <tr>
                      <th scope="col" class="sp-th sp-th-no">No</th>
                      <th scope="col" class="sp-th sp-th-iku">Kode</th>
                      <th scope="col" class="sp-th sp-th-ind">Indikator kinerja</th>
                      <th scope="col" class="sp-th sp-th-target">Target {{ selectedYear }}</th>
                      <th scope="col" class="sp-th sp-th-sat">Satuan</th>
                      <th scope="col" class="sp-th sp-th-act">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="!group.indicators.length">
                      <td colspan="6" class="sp-empty-ind">Belum ada indikator.</td>
                    </tr>
                    <tr v-for="row in group.indicators" :key="row.rowKey" class="sp-inner-row">
                      <td class="sp-td sp-td-no">
                        <span class="row-no">{{ row.noUrut }}</span>
                      </td>
                      <td class="sp-td sp-td-iku">
                        <span class="iku-kode-badge">{{ row.kodeIk }}</span>
                      </td>
                      <td class="sp-td sp-td-ind">
                        <span class="master-nomenklatur-text" :title="row.indikator">{{ row.indikator }}</span>
                      </td>
                      <td class="sp-td sp-td-target">
                        <span class="target-value">{{ row.target }}</span>
                      </td>
                      <td class="sp-td sp-td-sat">
                        <span class="satuan-pill">{{ row.satuan }}</span>
                      </td>
                      <td class="sp-td sp-td-act">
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
              </div>
              <div class="sp-card-footer">
                <NuxtLink :to="appendIndikatorLink(group)" class="sp-append-ind-btn">
                  <IconPlus :size="16" stroke-width="2" />
                  Tambah indikator ke {{ group.kodeSp }}
                </NuxtLink>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div
        v-if="spGroups.length > pageSize"
        class="flex flex-col sm:flex-row items-center justify-between gap-2 px-3 py-2.5 border-t border-slate-200 bg-slate-50/80 text-xs text-slate-600"
      >
        <span>Menampilkan sasaran {{ pageStart + 1 }}–{{ pageEnd }} dari {{ spGroups.length }}</span>
        <div class="inline-flex gap-1">
          <button type="button" class="page-btn" :disabled="currentPage <= 1" @click="currentPage -= 1">
            Sebelumnya
          </button>
          <span class="px-2 py-1 font-semibold tabular-nums">{{ currentPage }} / {{ totalPages }}</span>
          <button
            type="button"
            class="page-btn"
            :disabled="currentPage >= totalPages"
            @click="currentPage += 1"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>

    <MasterConfirmDialog
      v-model:open="deleteDialog.open"
      title="Hapus indikator kinerja?"
      :message="deleteDialog.message"
      hint="Target Renstra untuk indikator program ini ikut terhapus."
      confirm-text="Ya, hapus"
      :loading="deleteDialog.loading"
      @confirm="confirmDeleteIndikator"
    />

    <MasterConfirmDialog
      v-model:open="deleteSpDialog.open"
      title="Hapus sasaran program?"
      :message="deleteSpDialog.message"
      :hint="deleteSpDialog.hint"
      confirm-text="Ya, hapus sasaran"
      :loading="deleteSpDialog.loading"
      @confirm="confirmDeleteSasaran"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch, onMounted, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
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
} from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import SearchableSelect from '@/components/SearchableSelect.vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import {
  normalizeUnitList,
  unitsForSasaranProgram,
  shortenUnitNameForFilter,
  compareUnitFilterNames,
  resolveRowUnitToEselon1,
  rowMatchesEselon1Filter,
  rowUnitIsEselon1ProgramPengampu,
} from '@/utils/sasaranUnitFilter'
import type { RoleSlug } from '@/utils/roles'
import { getRenstraDefaultYear, resolveMasterIkuKode } from '@/utils/masterSasaranDisplay'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'
import {
  resolveSasaranKodeFromRow,
  sasaranLabelWithKode,
  canonicalSpGroupKey,
  officialSpKodeFromGroupKey,
  officialSpTitleFromGroupKey,
  sasaranNamaTanpaKode,
  spGroupSortIndexFromKey,
} from '@/utils/renstraLanOfficial'
import { extractApiErrorMessage } from '@/utils/apiErrorMessage'
import {
  displaySpIndikatorKode,
  parseIkspSequenceFromDbKode,
} from '@/utils/renstraIndikatorKode'
import {
  buildLocalSpDisplayBySpId,
  listRegisteredMasterSp,
} from '@/utils/masterSasaranProgramApi'
import {
  parseSasaranProgramApiList,
  prepareMasterSasaranProgramRows,
  dedupeMasterSasaranProgramDisplayRows,
  isBridgeSpRow,
  hasLinkedProgramIndikator,
  ssIndukLabel,
  type RawSasaranProgramRow,
} from '@/utils/masterSasaranProgramRows'

const route = useRoute()
const router = useRouter()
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
const expandedSpKeys = ref<Set<string>>(new Set())

const { data, pending, refresh, status: fetchStatus, error: fetchErrorRef } = useFetch('/api/sasaran-program', {
  lazy: true,
  server: false,
  default: () => [],
  getCachedData: () => undefined,
})
const { data: unitData } = useFetch('/api/unit-kerja', { lazy: true, default: () => [] })

const allUnits = computed(() => normalizeUnitList(unitData.value))
const eselon1Units = computed(() => unitsForSasaranProgram(allUnits.value))

function rowIsMasterSpEselon1(item: RawSasaranProgramRow): boolean {
  return rowUnitIsEselon1ProgramPengampu(item.unit_kerja, eselon1Units.value, allUnits.value)
}

function normalizeProgramRows(source: RawSasaranProgramRow[]): RawSasaranProgramRow[] {
  const prepared = prepareMasterSasaranProgramRows(source)
  return dedupeMasterSasaranProgramDisplayRows(prepared, eselon1Units.value)
}

/** Baris master (tanpa filter unit/search) — untuk hitung segment & dedupe. */
const basePreparedRows = computed(() => {
  const source = filterMasterSasaranRows(
    parseSasaranProgramApiList(data.value) as Record<string, unknown>[],
  ) as RawSasaranProgramRow[]
  return normalizeProgramRows(source)
})

const unitIndikatorCounts = computed(() => {
  const eselon = eselon1Units.value
  const counts = new Map<string, number>()
  for (const u of eselon) {
    const name = String(u.nama ?? '').trim()
    if (name) counts.set(name, 0)
  }
  for (const item of basePreparedRows.value) {
    const resolved = resolveRowUnitToEselon1(item.unit_kerja, eselon)
    if (resolved) counts.set(resolved, (counts.get(resolved) ?? 0) + 1)
  }
  return counts
})

/** Dropdown unit — semua Eselon I resmi, bisa diketik; skala baik jika unit/data bertambah. */
const unitSelectOptions = computed(() => {
  const total = basePreparedRows.value.length
  const all = {
    value: null as string | null,
    label: 'Semua unit',
    hint: 'Tampilkan seluruh Eselon I',
    count: total,
  }
  const items = eselon1Units.value
    .map((u) => {
      const name = String(u.nama ?? '').trim()
      if (!name) return null
      const short = shortenUnitNameForFilter(name)
      return {
        value: name,
        label: short,
        hint: short !== name ? name : undefined,
        count: unitIndikatorCounts.value.get(name) ?? 0,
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

const loading = computed(() => fetchStatus.value === 'pending')
const fetchError = computed(() => !!fetchErrorRef.value)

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
  if (route.query.saved === '1') {
    toast.success('Data tersimpan', 'Perubahan master sasaran program sudah disimpan.')
    const q = { ...route.query }
    delete q.saved
    router.replace({ path: route.path, query: q })
  }
})

interface FlatRow {
  rowKey: string
  spId: number
  indId: number | null
  spGroupKey: string
  kodeSp: string
  sasaranNama: string
  indikator: string
  unitKerja: string
  ssInduk: string
  target: string | number
  satuanDb: string
  indikatorKodeDb: string
}

function scopeRows(source: RawSasaranProgramRow[]): RawSasaranProgramRow[] {
  let rows = source.filter((item) => rowIsMasterSpEselon1(item))
  if (!canFilterByUnit.value && userUnit.value) {
    rows = rows.filter((item) => matchUserUnit(item.unit_kerja, userUnit.value!))
  } else if (canFilterByUnit.value && selectedUnit.value) {
    rows = rows.filter((item) =>
      rowMatchesEselon1Filter(item.unit_kerja, selectedUnit.value!, eselon1Units.value),
    )
  }
  return rows
}

/** Cocokkan unit baris dengan unit login (nama persis atau awalan organisasi). */
function matchUserUnit(rowUnit: string | null | undefined, loginUnit: string): boolean {
  const row = String(rowUnit || '').trim()
  const login = loginUnit.trim()
  if (!login) return true
  if (!row) return false
  if (row === login) return true
  return row.startsWith(login) || login.startsWith(row)
}

/** Semua SP dalam scope login (tanpa pencarian) — dasar nomor SP-1, SP-2 per unit. */
const programSourceForNumbering = computed((): RawSasaranProgramRow[] => {
  if (!data.value) return []
  return scopeRows(parseSasaranProgramApiList(data.value)).filter((item) => !isBridgeSpRow(item))
})

const localSpDisplayBySpId = computed(() =>
  buildLocalSpDisplayBySpId(programSourceForNumbering.value, eselon1Units.value),
)

const filteredProgramSource = computed((): RawSasaranProgramRow[] => {
  if (!data.value) return []
  let rows = [...programSourceForNumbering.value]

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase()
    rows = rows.filter((item) => {
      const spId = Number(item.id)
      const kodeLocal = localSpDisplayBySpId.value.get(spId)?.kode.toLowerCase() ?? ''
      const kodeSp = resolveSasaranKodeFromRow('SP', item as Record<string, unknown>).toLowerCase()
      const sasaran = String(item.sasaran_program_text || item.nama_sp || '').toLowerCase()
      const unit = String(item.unit_kerja || '').toLowerCase()
      const indikator = String(item.indikatorNama || '').toLowerCase()
      const ss = ssIndukLabel(item).toLowerCase()
      return (
        kodeLocal.includes(q) ||
        kodeSp.includes(q) ||
        sasaran.includes(q) ||
        unit.includes(q) ||
        indikator.includes(q) ||
        ss.includes(q)
      )
    })
  }
  return rows
})

const flatRows = computed((): FlatRow[] => {
  const indicatorRows = dedupeMasterSasaranProgramDisplayRows(
    prepareMasterSasaranProgramRows(filteredProgramSource.value),
    eselon1Units.value,
  )
  const seenSp = new Set<number>()
  const merged: RawSasaranProgramRow[] = [...indicatorRows]
  for (const item of filteredProgramSource.value) {
    const spId = Number(item.id)
    if (!Number.isFinite(spId) || seenSp.has(spId)) continue
    seenSp.add(spId)
    if (!hasLinkedProgramIndikator(item)) merged.push(item)
  }

  const yearIndex = yearOptions.value.indexOf(selectedYear.value)
  const targetKey = `target_${yearIndex + 1}` as keyof RawSasaranProgramRow

  return merged.map((item, index) => {
    const spId = Number(item.id)
    const indRaw = item.indikatorId ?? item.indikator_id
    const indId =
      indRaw != null && hasLinkedProgramIndikator(item) ? Number(indRaw) : null
    const unitResolved =
      resolveRowUnitToEselon1(item.unit_kerja, eselon1Units.value) ||
      String(item.unit_kerja ?? '').trim()
    const canonicalKey = canonicalSpGroupKey(item as Record<string, unknown>, unitResolved)
    const local = localSpDisplayBySpId.value.get(spId)
    const spGroupKey = local?.spGroupKey ?? canonicalKey
    const kodeSp =
      local?.kode ||
      officialSpKodeFromGroupKey(spGroupKey) ||
      resolveSasaranKodeFromRow('SP', item as Record<string, unknown>)
    const kodeRaw = resolveMasterIkuKode(item as Record<string, unknown>, 'SP')
    const sasaranRaw = String(item.sasaran_program_text || item.nama_sp || '—')

    return {
      rowKey: `${spGroupKey}-${indId ?? `sp-${spId}-${index}`}`,
      spId,
      indId,
      spGroupKey,
      kodeSp,
      sasaranNama: sasaranLabelWithKode('SP', item as Record<string, unknown>, sasaranRaw),
      indikator: String(item.indikatorNama || '—'),
      unitKerja: unitResolved || String(item.unit_kerja || '—'),
      ssInduk: ssIndukLabel(item),
      target: (item[targetKey] as string | number | undefined) ?? 0,
      satuanDb: String(item.satuan || ''),
      indikatorKodeDb: kodeRaw,
    }
  })
})

type TableRow = FlatRow & {
  isFirstInGroup: boolean
  sasaranTitle: string
  kodeIk: string
  /** Urutan tampilan per sasaran program (1, 2, 3…) — reset tiap SP. */
  urutInSp: number
  satuan: string
}

function ikSortNum(kodeDb: string): number {
  return parseIkspSequenceFromDbKode(kodeDb) ?? 9999
}

const tableRows = computed((): TableRow[] => {
  const byGroup = new Map<string, FlatRow[]>()
  for (const row of flatRows.value) {
    if (row.indId == null || !Number.isFinite(row.indId)) continue
    if (!byGroup.has(row.spGroupKey)) byGroup.set(row.spGroupKey, [])
    byGroup.get(row.spGroupKey)!.push(row)
  }

  const groupOrder = [...byGroup.keys()].sort((a, b) => {
    const unitA = a.split('::')[0] || ''
    const unitB = b.split('::')[0] || ''
    const byUnit = compareUnitFilterNames(unitA, unitB)
    if (byUnit !== 0) return byUnit
    const sa = spGroupSortIndexFromKey(a)
    const sb = spGroupSortIndexFromKey(b)
    if (sa !== sb) return sa - sb
    return a.localeCompare(b, 'id')
  })

  const out: TableRow[] = []

  for (const groupKey of groupOrder) {
    const items = [...byGroup.get(groupKey)!].sort(
      (a, b) => ikSortNum(a.indikatorKodeDb) - ikSortNum(b.indikatorKodeDb),
    )
    const officialTitle = officialSpTitleFromGroupKey(groupKey)
    const rawNama = items[0]?.sasaranNama || ''
    const title = officialTitle
      ? officialTitle
      : sasaranNamaTanpaKode(rawNama)

    items.forEach((item, idx) => {
      const urutInSp = idx + 1
      out.push({
        ...item,
        isFirstInGroup: idx === 0,
        sasaranTitle: title,
        urutInSp,
        kodeIk: displaySpIndikatorKode(item.kodeSp, item.indikatorKodeDb, urutInSp),
        satuan: String(item.satuanDb || '').trim() || '—',
      })
    })
  }

  return out
})

type SpIndicatorRow = {
  rowKey: string
  spId: number
  indId: number
  noUrut: number
  kodeIk: string
  indikator: string
  target: string | number
  satuan: string
}

type SpGroup = {
  spGroupKey: string
  spId: number
  kodeSp: string
  sasaranTitle: string
  unitKerja: string
  ssInduk: string
  indicators: SpIndicatorRow[]
}

const spGroups = computed((): SpGroup[] => {
  const map = new Map<string, SpGroup>()
  for (const s of listRegisteredMasterSp(
    filteredProgramSource.value,
    eselon1Units.value,
    programSourceForNumbering.value,
  )) {
    map.set(s.spGroupKey, {
      spGroupKey: s.spGroupKey,
      spId: s.spId,
      kodeSp: s.kode,
      sasaranTitle: s.sasaranText,
      unitKerja: s.unitKerja,
      ssInduk: s.ssInduk,
      indicators: [],
    })
  }
  for (const row of tableRows.value) {
    let g = map.get(row.spGroupKey)
    if (!g) {
      g = {
        spGroupKey: row.spGroupKey,
        spId: row.spId,
        kodeSp: row.kodeSp,
        sasaranTitle: row.sasaranTitle,
        unitKerja: row.unitKerja,
        ssInduk: row.ssInduk,
        indicators: [],
      }
      map.set(row.spGroupKey, g)
    }
    g.indicators.push({
      rowKey: row.rowKey,
      spId: row.spId,
      indId: row.indId!,
      noUrut: row.urutInSp,
      kodeIk: row.kodeIk,
      indikator: row.indikator,
      target: row.target,
      satuan: row.satuan,
    })
  }
  for (const g of map.values()) {
    g.indicators.sort((a, b) => a.noUrut - b.noUrut || a.indId - b.indId)
    g.indicators.forEach((ind, idx) => {
      ind.noUrut = idx + 1
    })
  }
  return [...map.values()]
})

const summary = computed(() => {
  const officialKinds = new Set(
    spGroups.value.map((g) => g.kodeSp).filter((k) => /^SP-[1-6]$/i.test(k)),
  )
  return {
    officialSpCount: officialKinds.size,
    unitSpCount: spGroups.value.length,
    indikatorCount: tableRows.value.length,
  }
})

function isExpanded(key: string) {
  return expandedSpKeys.value.has(key)
}

function toggleSp(key: string) {
  const next = new Set(expandedSpKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedSpKeys.value = next
}

function expandAll() {
  expandedSpKeys.value = new Set(spGroups.value.map((g) => g.spGroupKey))
}

function collapseAll() {
  expandedSpKeys.value = new Set()
}

function appendIndikatorLink(group: SpGroup) {
  const q = new URLSearchParams({ spId: String(group.spId) })
  return `/${route.params.slug}/master-sasaran-program/add?${q.toString()}`
}

function spEditLink(group: SpGroup) {
  const q = new URLSearchParams({ id: String(group.spId) })
  return `/${route.params.slug}/master-sasaran-program/edit?${q.toString()}`
}

const totalPages = computed(() => Math.max(1, Math.ceil(spGroups.value.length / pageSize)))
const pageStart = computed(() => (currentPage.value - 1) * pageSize)
const pageEnd = computed(() => Math.min(spGroups.value.length, pageStart.value + pageSize))
const paginatedGroups = computed(() =>
  spGroups.value.slice(pageStart.value, pageStart.value + pageSize),
)

function viewLink(row: TableRow | SpIndicatorRow) {
  const q = new URLSearchParams({ id: String(row.spId), indId: String(row.indId) })
  return `/${route.params.slug}/master-sasaran-program/view?${q.toString()}`
}

function editLink(row: TableRow | SpIndicatorRow) {
  const q = new URLSearchParams({ id: String(row.spId), indId: String(row.indId) })
  return `/${route.params.slug}/master-sasaran-program/edit?${q.toString()}`
}

const deleteDialog = reactive({
  open: false,
  loading: false,
  indId: null as number | null,
  message: '',
})

function openDeleteIndikator(row: TableRow | SpIndicatorRow) {
  const label = row.indikator.length > 72 ? `${row.indikator.slice(0, 72)}…` : row.indikator
  deleteDialog.indId = row.indId
  deleteDialog.message = `Anda akan menghapus indikator ${row.kodeIk}: «${label}».`
  deleteDialog.open = true
}

async function confirmDeleteIndikator() {
  if (deleteDialog.indId == null || deleteDialog.loading) return
  deleteDialog.loading = true
  try {
    await $fetch('/api/indikator-program', {
      method: 'DELETE',
      body: { id: deleteDialog.indId },
    })
    deleteDialog.open = false
    deleteDialog.indId = null
    await refresh()
    toast.success('Indikator dihapus', 'Data indikator program berhasil dihapus.')
  } catch {
    toast.error('Gagal menghapus', 'Indikator tidak dapat dihapus. Periksa apakah masih dipakai data lain.')
  } finally {
    deleteDialog.loading = false
  }
}

const deleteSpDialog = reactive({
  open: false,
  loading: false,
  spId: null as number | null,
  message: '',
  hint: 'Sasaran program yang sudah dihapus tidak ditampilkan lagi di master.',
})

function openDeleteSasaran(group: SpGroup) {
  if (group.indicators.length > 0) {
    toast.error(
      'Masih ada indikator',
      `Hapus dulu semua indikator pada ${group.kodeSp}, baru sasaran program bisa dihapus.`,
    )
    return
  }
  const title =
    group.sasaranTitle.length > 80 ? `${group.sasaranTitle.slice(0, 80)}…` : group.sasaranTitle
  deleteSpDialog.spId = group.spId
  deleteSpDialog.message = `Anda akan menghapus ${group.kodeSp}: «${title}».`
  deleteSpDialog.hint =
    /^SP-[1-6]$/i.test(group.kodeSp)
      ? 'Ini jenis sasaran program Renstra LAN. Hapus hanya jika data duplikat atau uji coba.'
      : 'Sasaran program yang sudah dihapus tidak ditampilkan lagi di master.'
  deleteSpDialog.open = true
}

async function confirmDeleteSasaran() {
  if (deleteSpDialog.spId == null || deleteSpDialog.loading) return
  const spId = deleteSpDialog.spId
  deleteSpDialog.loading = true
  try {
    await $fetch(`/api/sasaran-program/${spId}`, { method: 'DELETE' })
    deleteSpDialog.open = false
    deleteSpDialog.spId = null
    await refresh()
    toast.success('Sasaran dihapus', 'Sasaran program berhasil dihapus dari master.')
  } catch (error: unknown) {
    toast.error(
      'Gagal menghapus',
      extractApiErrorMessage(
        error,
        'Sasaran program tidak dapat dihapus. Mungkin masih terhubung sasaran kegiatan.',
      ),
    )
  } finally {
    deleteSpDialog.loading = false
  }
}
</script>

<style scoped>
.master-sp-page {
  padding: 0.25rem 0;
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
  margin-bottom: 0.3rem;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
}

.sp-unit-static {
  display: flex;
  align-items: center;
  min-height: 2.375rem;
  padding: 0 0.75rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--sv-brand-900, #0e3359);
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}

.sp-clear-filters {
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--sv-brand-700, #2c78c8);
  padding: 0.25rem 0.5rem;
  border-radius: 0.25rem;
}

.sp-clear-filters:hover {
  background: var(--sv-brand-50, #f3f8fc);
  text-decoration: underline;
}

.sp-toolbar-meta {
  flex-wrap: wrap;
  justify-content: flex-end;
}

.sp-table-panel {
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.06);
}

.sp-table-toolbar {
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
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

.stat-hint {
  margin: 0.2rem 0 0;
  font-size: 0.6875rem;
  color: #94a3b8;
  font-weight: 500;
  line-height: 1.3;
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

.sp-table {
  table-layout: fixed;
  width: 100%;
}

.col-no {
  width: 2.75rem;
}
.col-kode {
  width: 5.5rem;
}
.col-iku {
  width: 5rem;
}
.col-sasaran {
  width: 16%;
}
.col-indikator {
  width: auto;
}
.col-unit {
  width: 11%;
}
.col-ss {
  width: 12%;
}
.col-target {
  width: 4.75rem;
}
.col-satuan {
  width: 5.5rem;
}
.col-action {
  width: 6.5rem;
}

.sp-table th,
.sp-table td {
  padding: 0.5625rem 0.75rem;
  vertical-align: middle;
  box-sizing: border-box;
}

.sp-table-head tr {
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
}

.sp-table-head th {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #f8fafc;
  border-bottom: 2px solid #163a61;
  text-align: center;
  vertical-align: middle;
  padding: 0.65rem 0.5rem;
  line-height: 1.2;
}

.th-label {
  display: inline-block;
  text-align: center;
  line-height: 1.25;
  vertical-align: middle;
}

.th-no,
.td-no,
.th-kode,
.td-kode,
.th-iku,
.td-iku,
.th-sasaran,
.th-indikator,
.th-unit,
.th-ss,
.th-target,
.td-target,
.th-satuan,
.td-satuan,
.th-action,
.td-action {
  text-align: center;
}

.td-sasaran,
.td-indikator,
.td-unit,
.td-ss {
  text-align: left;
}

.sp-table-row:hover {
  background: #f4f8fc;
}

.sp-table tbody td {
  border-bottom: 1px solid #e8edf2;
}

.sp-group-start td {
  border-top: 2px solid #cbd5e1;
}

.td-kode {
  background: #fafbfc;
}

.sasaran-muted {
  color: #cbd5e1;
  font-size: 0.875rem;
  user-select: none;
}

.row-no {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}

.iku-kode-badge {
  display: inline-block;
  min-width: 3rem;
  padding: 0.2rem 0.45rem;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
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
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.2;
  white-space: nowrap;
  color: var(--sv-brand-900, #0e3359);
  background: var(--sv-brand-50, #f3f8fc);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.25rem;
  text-align: center;
}

.sasaran-text {
  display: -webkit-box;
  -webkit-line-clamp: 4;
  -webkit-box-orient: vertical;
  overflow: hidden;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.45;
  color: #334155;
}

.unit-text,
.ss-induk-text {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  line-height: 1.45;
  color: #475569;
  font-size: 0.8125rem;
}

.unit-text {
  font-weight: 600;
  color: #334155;
}

.ss-induk-text {
  font-size: 0.75rem;
  color: #64748b;
}

.target-value {
  font-size: 0.875rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--sv-brand-800, #1d5691);
}

.satuan-pill {
  display: inline-block;
  max-width: 100%;
  padding: 0.125rem 0.375rem;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #64748b;
  background: #f1f5f9;
  border-radius: 0.25rem;
}

.td-center {
  display: flex;
  align-items: center;
  justify-content: center;
}

.sp-td-act .action-group {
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
  padding: 0.375rem 0.75rem;
  font-size: 0.75rem;
  font-weight: 600;
  border: 1px solid #cbd5e1;
  border-radius: 0.375rem;
  background: #fff;
  color: #475569;
}

.page-btn:hover:not(:disabled) {
  background: #f8fafc;
  border-color: var(--sv-brand-100, #cbdeec);
}

.page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.sp-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  padding: 0.375rem 0.625rem;
  border-radius: 0.375rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  cursor: pointer;
  transition:
    background 0.15s ease,
    border-color 0.15s ease,
    color 0.15s ease;
}

.sp-action-btn:hover {
  background: #fff;
  border-color: var(--sv-brand-100, #cbdeec);
  color: var(--sv-brand-800, #1d5691);
}

.sp-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  background: #fff;
  overflow: hidden;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
  transition:
    border-color 0.2s ease,
    box-shadow 0.2s ease;
}

.sp-card.is-open {
  border-color: var(--sv-brand-100, #cbdeec);
  box-shadow:
    0 1px 2px rgb(15 23 42 / 0.04),
    0 4px 14px rgb(29 86 145 / 0.08);
}

.sp-card-header-row {
  display: flex;
  align-items: stretch;
  background: #fff;
}

.sp-card-header-row:hover .sp-card-header {
  background: #f8fafc;
}

.sp-card-header {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.875rem 0.75rem 0.875rem 1rem;
  text-align: left;
  background: #fff;
  border: none;
  cursor: pointer;
}

.sp-card-col-aside {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  gap: 0.2rem;
  padding: 0.75rem 0.875rem 0.75rem 0.5rem;
  border-left: 1px solid #f1f5f9;
  background: #fff;
}

.sp-card-grid--toggle {
  grid-template-columns: auto 1fr;
}

.sp-chevron {
  flex-shrink: 0;
  margin-top: 0.35rem;
  color: #64748b;
  transition: transform 0.2s ease;
}

.sp-card.is-open .sp-chevron {
  transform: rotate(180deg);
}

.sp-card-grid {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 0.75rem 1rem;
  align-items: start;
}

.sp-field-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 0.25rem;
}

.sp-card-title {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.45;
  color: #334155;
}

.sp-card-meta {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.45;
  color: #475569;
  white-space: normal;
  word-break: break-word;
}

.sp-stat-badge {
  display: block;
  font-size: 1.375rem;
  font-weight: 700;
  text-align: center;
  color: var(--sv-brand-800, #1d5691);
}

.sp-stat-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  text-align: center;
}

.sp-card-body {
  border-top: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 2.5rem);
}

.sp-ss-induk {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0.65rem;
  margin: 0.75rem 1rem 0;
  padding: 0.625rem 0.875rem;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  border-left: 3px solid var(--sv-brand-600, #3d8fd4);
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.03);
}

.sp-ss-induk-label {
  flex-shrink: 0;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--sv-brand-800, #1d5691);
}

.sp-ss-induk-text {
  flex: 1;
  min-width: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.45;
  color: #475569;
}

.sp-inner-scroll {
  padding: 0.75rem 1rem 1rem;
}

.sp-inner-table-wrap {
  overflow: hidden;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.05);
}

.sp-inner-table {
  min-width: 32rem;
  table-layout: fixed;
}

.sp-th-no {
  width: 2.75rem;
}

.sp-th-iku {
  width: 5.5rem;
}
.sp-th-target {
  width: 5.25rem;
}
.sp-th-sat {
  width: 5.5rem;
}
.sp-th-act {
  width: 6.75rem;
}

.sp-th {
  padding: 0.65rem 0.875rem;
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #f8fafc;
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
  text-align: left;
  border-bottom: 2px solid #163a61;
}

.sp-th-no,
.sp-th-ind,
.sp-th-target,
.sp-th-sat,
.sp-th-act {
  text-align: center;
}

.sp-td {
  padding: 0.6875rem 0.875rem;
  vertical-align: middle;
  border-bottom: 1px solid #eef2f6;
}

.sp-inner-row:nth-child(even) {
  background: #fafbfc;
}

.sp-inner-row:hover {
  background: #f0f7fc;
}

.sp-inner-row:last-child .sp-td {
  border-bottom: none;
}

.sp-td-no,
.sp-td-target,
.sp-td-sat,
.sp-td-act {
  text-align: center;
}

.sp-td-target .target-value {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 2.5rem;
  padding: 0.25rem 0.5rem;
  font-size: 0.875rem;
  font-weight: 700;
  border-radius: 0.375rem;
  background: var(--sv-brand-50, #f3f8fc);
  border: 1px solid var(--sv-brand-100, #cbdeec);
}

.sp-td-sat .satuan-pill {
  padding: 0.25rem 0.5rem;
  font-size: 0.6875rem;
  color: #475569;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
}

.sp-empty-ind {
  padding: 1.5rem 1rem;
  text-align: center;
  color: #64748b;
  font-size: 0.8125rem;
  background: #fafbfc;
}

.sp-card-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 0.875rem 1rem 1rem;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
}

.sp-card-sasaran-actions.action-group {
  display: inline-flex;
  align-items: center;
  margin-top: 0.35rem;
  gap: 0.35rem;
}

.sp-card-sasaran-actions .action-btn {
  width: 1.75rem;
  height: 1.75rem;
}

.sp-append-ind-btn {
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
  text-decoration: none;
  transition:
    background 0.15s ease,
    border-color 0.15s ease;
}

.sp-append-ind-btn:hover {
  background: var(--sv-brand-50, #f3f8fc);
  border-color: var(--sv-brand-200, #a8c9e4);
}

.iku-kode-badge-sm {
  font-size: 0.625rem;
  padding: 0.15rem 0.35rem;
  margin-right: 0.25rem;
}
</style>
