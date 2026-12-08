<template>
  <div class="master-ss-page w-full min-w-0 max-w-full space-y-5 pb-12">
    <KinerjaModuleNotice feature="sasaran-strategis" scope="master" />
    <div class="ss-page-hero flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Master Sasaran Strategis</h1>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <FilterDropdown
          v-model="selectedYear"
          :options="yearOptions"
          :icon="IconCalendarEvent"
          placeholder="Tahun target"
          class="rounded-lg border border-slate-200 bg-white text-sm shadow-sm"
        />
        <NuxtLink
          :to="`/${route.params.slug}/master-sasaran-strategis/add`"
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
          <p class="stat-label">Sasaran strategis</p>
          <p class="stat-value">{{ summary.sasaranCount }}</p>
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

    <div class="ss-list-panel bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <div class="ss-list-heading px-4 py-3 border-b border-slate-200/80">
        <h2 class="ss-list-title">Daftar sasaran strategis</h2>
        <p class="ss-list-subtitle">
          Kolom target mengikuti tahun {{ selectedYear }} — semua sasaran aktif tetap ditampilkan.
        </p>
      </div>

      <div class="ss-table-toolbar px-3 py-2.5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
        <div class="relative flex-1 min-w-0">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari kode, sasaran, atau indikator…"
            class="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
          />
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
        </div>
      </div>

      <div
        v-if="!loading && ssGroups.length > 0"
        class="ss-list-controls px-3 sm:px-4 py-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 bg-slate-50/80"
      >
        <p class="ss-summary-line tabular-nums m-0">
          <span class="ss-summary-strong">{{ summary.indikatorCount }}</span> indikator ·
          <span class="ss-summary-strong">{{ summary.sasaranCount }}</span> sasaran strategis
        </p>
        <div class="ss-action-bar flex flex-wrap gap-2 shrink-0">
          <button type="button" class="ss-action-btn" @click="expandAll">
            <IconChevronsDown :size="16" stroke-width="2" />
            Buka semua
          </button>
          <button type="button" class="ss-action-btn" @click="collapseAll">
            <IconChevronsUp :size="16" stroke-width="2" />
            Tutup semua
          </button>
        </div>
      </div>

      <div v-if="loading" class="p-10 text-sm text-slate-500 text-center">Memuat data…</div>
      <div v-else-if="fetchError" class="p-10 text-sm text-center space-y-2">
        <p class="text-red-700 font-semibold">Data tidak dapat dimuat.</p>
        <p class="text-slate-500">Pastikan backend SI REVA berjalan, lalu muat ulang halaman.</p>
        <button type="button" class="ss-action-btn mx-auto mt-2" @click="refresh()">Coba lagi</button>
      </div>
      <div v-else-if="ssGroups.length === 0" class="p-10 text-sm text-slate-500 text-center">
        {{
          searchQuery.trim()
            ? 'Tidak ada data sesuai pencarian.'
            : 'Belum ada sasaran strategis. Gunakan tombol Tambah sasaran di atas.'
        }}
      </div>

      <div v-else class="ss-accordion-list p-3 sm:p-4">
        <div class="ss-accordion-stack space-y-2.5">
          <article
            v-for="group in paginatedGroups"
            :key="group.groupKey"
            class="ss-card"
            :class="{ 'is-open': isExpanded(group.groupKey) }"
          >
            <div class="ss-card-header-row">
              <button
                type="button"
                class="ss-card-header"
                :aria-expanded="isExpanded(group.groupKey)"
                @click="toggleSs(group.groupKey)"
              >
                <span class="ss-chevron" aria-hidden="true">
                  <IconChevronDown :size="18" stroke-width="2" />
                </span>
                <div class="ss-card-grid ss-card-grid--toggle min-w-0 flex-1">
                  <div class="ss-card-col-code">
                    <span class="ss-field-label">Kode SS</span>
                    <span class="ss-kode-badge">{{ group.kodeSs }}</span>
                  </div>
                  <div class="ss-card-col-main min-w-0">
                    <span class="ss-field-label">Sasaran strategis</span>
                    <p class="ss-card-title" :title="group.sasaranTitle">{{ group.sasaranTitle }}</p>
                    <div v-if="!isExpanded(group.groupKey)" class="ss-iku-preview">
                      <span class="ss-preview-label">Indikator:</span>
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
              <div class="ss-card-col-aside" @click.stop>
                <span class="ss-stat-badge" aria-hidden="true">{{ group.indicators.length }}</span>
                <span class="ss-stat-label">Indikator</span>
                <div class="ss-card-sasaran-actions action-group" role="group" aria-label="Aksi sasaran strategis">
                  <NuxtLink
                    :to="ssEditLink(group)"
                    class="action-btn action-btn-edit"
                    title="Ubah sasaran strategis"
                    aria-label="Ubah sasaran strategis"
                  >
                    <IconPencil :size="15" stroke-width="2" />
                  </NuxtLink>
                  <button
                    type="button"
                    class="action-btn action-btn-delete"
                    title="Hapus sasaran strategis"
                    aria-label="Hapus sasaran strategis"
                    @click="openDeleteSasaran(group)"
                  >
                    <IconTrash :size="15" stroke-width="2" />
                  </button>
                </div>
              </div>
            </div>

            <div v-show="isExpanded(group.groupKey)" class="ss-card-body">
              <div class="ss-inner-scroll min-w-0 overflow-x-auto">
                <table class="ss-inner-table w-full text-[12px] sm:text-[13px] border-collapse">
                  <colgroup>
                    <col class="ss-col-no" />
                    <col class="ss-col-kode" />
                    <col class="ss-col-ind" />
                    <col class="ss-col-target" />
                    <col class="ss-col-sat" />
                    <col class="ss-col-act" />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col" class="ss-th ss-th-no">No</th>
                      <th scope="col" class="ss-th ss-th-iku">Kode</th>
                      <th scope="col" class="ss-th ss-th-ind">Indikator kinerja</th>
                      <th scope="col" class="ss-th ss-th-target">Target {{ selectedYear }}</th>
                      <th scope="col" class="ss-th ss-th-sat">Satuan</th>
                      <th scope="col" class="ss-th ss-th-act">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr v-if="!group.indicators.length">
                      <td colspan="6" class="ss-empty-ind">Belum ada indikator.</td>
                    </tr>
                    <tr v-for="row in group.indicators" :key="row.rowKey" class="ss-inner-row">
                      <td class="ss-td ss-td-no">
                        <span class="ss-ind-no" :title="`Urutan tampilan pada ${group.kodeSs}`">{{ row.noUrut }}</span>
                      </td>
                      <td class="ss-td ss-td-iku">
                        <span class="iku-kode-badge">{{ row.kodeIk }}</span>
                      </td>
                      <td class="ss-td ss-td-ind">
                        <span class="master-nomenklatur-text" :title="row.indikator">{{ row.indikator }}</span>
                      </td>
                      <td class="ss-td ss-td-target">
                        <span class="target-value">{{ row.target }}</span>
                      </td>
                      <td class="ss-td ss-td-sat">
                        <span class="satuan-pill">{{ row.satuan }}</span>
                      </td>
                      <td class="ss-td ss-td-act">
                        <div class="action-group">
                          <NuxtLink :to="viewLink(row)" class="action-btn action-btn-view" title="Lihat">
                            <IconEye :size="14" stroke-width="2" />
                          </NuxtLink>
                          <NuxtLink :to="editLink(row)" class="action-btn action-btn-edit" title="Ubah">
                            <IconPencil :size="14" stroke-width="2" />
                          </NuxtLink>
                          <button
                            type="button"
                            class="action-btn action-btn-delete"
                            title="Hapus"
                            @click="openDeleteIndikator(row)"
                          >
                            <IconTrash :size="14" stroke-width="2" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div class="ss-card-footer">
                <NuxtLink :to="appendIndikatorLink(group)" class="ss-append-ind-btn">
                  <IconPlus :size="16" stroke-width="2" />
                  Tambah indikator ke {{ group.kodeSs }}
                </NuxtLink>
              </div>
            </div>
          </article>
        </div>
      </div>

      <div
        v-if="ssGroups.length > pageSize"
        class="flex flex-col sm:flex-row items-center justify-between gap-2 px-3 py-2.5 border-t border-slate-200 bg-slate-50/80 text-xs text-slate-600"
      >
        <span>Menampilkan sasaran {{ pageStart + 1 }}–{{ pageEnd }} dari {{ ssGroups.length }}</span>
        <div class="inline-flex gap-1">
          <button type="button" class="page-btn" :disabled="currentPage <= 1" @click="currentPage -= 1">Sebelumnya</button>
          <span class="px-2 py-1 font-semibold tabular-nums">{{ currentPage }} / {{ totalPages }}</span>
          <button type="button" class="page-btn" :disabled="currentPage >= totalPages" @click="currentPage += 1">Berikutnya</button>
        </div>
      </div>
    </div>

    <MasterConfirmDialog
      v-model:open="deleteDialog.open"
      title="Hapus indikator kinerja?"
      :message="deleteDialog.message"
      hint="Target Renstra untuk indikator ini ikut terhapus. Tindakan ini tidak dapat dibatalkan."
      confirm-text="Ya, hapus"
      :loading="deleteDialog.loading"
      @confirm="confirmDeleteIndikator"
    />

    <MasterConfirmDialog
      v-model:open="deleteSsDialog.open"
      title="Hapus sasaran strategis?"
      :message="deleteSsDialog.message"
      :hint="deleteSsDialog.hint"
      confirm-text="Ya, hapus sasaran"
      :loading="deleteSsDialog.loading"
      @confirm="confirmDeleteSasaran"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: 'dashboard' })

import { ref, computed, watch, onMounted, reactive } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useToast } from '#imports'
import {
  IconPencil,
  IconTrash,
  IconPlus,
  IconEye,
  IconCalendarEvent,
  IconLayoutGrid,
  IconChartBar,
  IconChevronDown,
  IconChevronsDown,
  IconChevronsUp,
} from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import KinerjaModuleNotice from '@/components/kinerja/KinerjaModuleNotice.vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { getRenstraDefaultYear, RENSTRA_DEFAULT_YEAR } from '@/utils/masterSasaranDisplay'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'
import {
  canonicalSsDisplayKode,
  listRegisteredMasterSs,
  normalizeFlatSasaranList,
} from '@/utils/sasaranStrategisApi'
import {
  canonicalLanSsGroupKey,
  officialSsTitle,
  resolveSasaranKodeFromRow,
  ssGroupSortIndex,
} from '@/utils/renstraLanOfficial'
import { displaySatuanIndikator } from '@/utils/indikatorSatuan'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import {
  displaySsIndikatorKode,
  parseIkssSequenceFromDbKode,
  parseSsSasaranSequence,
} from '@/utils/renstraIndikatorKode'
import { formatKodeTampilan } from '@/utils/renstraKodeStandar'

const route = useRoute()
const router = useRouter()
const toast = useToast()

const searchQuery = ref('')
const selectedYear = ref(getRenstraDefaultYear())
const {
  yearOptions,
  filterMasterSasaranRows,
  syncSelectedYear,
  onPeriodeChanged,
  activePeriodeLabel,
} = useRenstraPeriodScope()
const currentPage = ref(1)
const pageSize = 8
const expandedSsKeys = ref<Set<string>>(new Set())

const {
  data,
  pending,
  refresh,
  error: fetchErrorRef,
  status: fetchStatus,
} = useFetch('/api/sasaran-strategis', {
  lazy: true,
  server: false,
  default: () => [],
  getCachedData: () => undefined,
})

const flatListRaw = computed(() =>
  filterMasterSasaranRows(normalizeFlatSasaranList(data.value) as Record<string, unknown>[]),
)

const loading = computed(() => fetchStatus.value === 'pending')
const fetchError = computed(() => !!fetchErrorRef.value)

watch([searchQuery, selectedYear], () => {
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
    toast.success('Data tersimpan', 'Perubahan master sasaran strategis sudah disimpan.')
    const q = { ...route.query }
    delete q.saved
    router.replace({ path: route.path, query: q })
  }
})

interface FlatRow {
  rowKey: string
  ssId: number
  indId: number | null
  groupKey: string
  kodeSs: string
  sasaranNama: string
  indikator: string
  target: string | number
  satuanDb: string
  indikatorKodeDb: string
  renstraAnchor: string
  hasTargetForYear: boolean
  satuan?: string
}

const filteredFlatSource = computed(() => {
  let rows = flatListRaw.value
  if (!rows.length || !searchQuery.value.trim()) return rows
  const q = searchQuery.value.toLowerCase()
  return rows.filter((item: Record<string, unknown>) => {
    const kodeSs = resolveSasaranKodeFromRow('SS', item).toLowerCase()
    const indikator = String(item.indikatorNama || '').toLowerCase()
    const sasaran = String(item.sasaranText || item.namaSs || '').toLowerCase()
    return kodeSs.includes(q) || indikator.includes(q) || sasaran.includes(q)
  })
})

const flatRows = computed((): FlatRow[] => {
  const rows = filteredFlatSource.value
  if (!rows.length) return []

  return rows.map((item: Record<string, unknown>, index: number) => {
    const targetObj = (item.targets as { tahun?: number; target?: number }[] | undefined)?.find(
      (t) => Number(t.tahun) === Number(selectedYear.value),
    )
    const idParts = String(item.id).split('-')
    const ssId = Number(item.ssId ?? idParts[0])
    const indId =
      item.indikatorId != null
        ? Number(item.indikatorId)
        : idParts[1]
          ? Number(idParts[1])
          : null
    const groupKey = canonicalSsDisplayKode(canonicalLanSsGroupKey(item))

    return {
      rowKey: `${ssId}-${indId ?? index}`,
      ssId,
      indId,
      groupKey,
      kodeSs: groupKey,
      sasaranNama: String(item.sasaranText || item.namaSs || '').trim(),
      indikator: String(item.indikatorNama || '—'),
      target: targetObj?.target ?? 0,
      satuanDb: String(item.indikatorSatuan || ''),
      indikatorKodeDb: String(item.indikatorKode || ''),
      renstraAnchor: String(item.tahun ?? '2025'),
      hasTargetForYear: targetObj != null,
    }
  })
})

type TableRow = FlatRow & {
  displayNo: number
  globalIndex: number
  isFirstInGroup: boolean
  groupRowspan: number
  sasaranTitle: string
  primarySsId: number
  kodeIk: string
  urutInSs: number
}

function preferFlatRow(a: FlatRow, b: FlatRow, primarySsId: number): FlatRow {
  const score = (r: FlatRow) => {
    let s = 0
    if (r.ssId === primarySsId) s += 100
    if (r.renstraAnchor === RENSTRA_DEFAULT_YEAR) s += 30
    if (r.hasTargetForYear) s += 15
    if (r.indId != null && Number.isFinite(r.indId)) s += 50 - Math.min(r.indId, 49)
    return s
  }
  return score(a) >= score(b) ? a : b
}

/** Satu baris per nomor IKSS dalam grup SS; hindari dobel import (2025/2026). */
function flatRowDedupeKey(row: FlatRow): string {
  const hierarchical = row.indikatorKodeDb.match(/^SS[.\-]\d+\.(\d+)$/i)
  const sub = hierarchical?.[1]
  if (sub != null) return `seq:${row.groupKey}:${sub}`
  const seq = parseIkssSequenceFromDbKode(row.indikatorKodeDb)
  if (seq != null) return `seq:${row.groupKey}:${seq}`
  return `id:${row.indId}`
}

const tableRows = computed((): TableRow[] => {
  type Acc = { primarySsId: number; byKey: Map<string, FlatRow> }
  const groups = new Map<string, Acc>()

  for (const row of flatRows.value) {
    if (row.indId == null || !Number.isFinite(row.indId)) continue
    if (!groups.has(row.groupKey)) {
      groups.set(row.groupKey, { primarySsId: row.ssId, byKey: new Map() })
    }
    const g = groups.get(row.groupKey)!
    if (row.ssId < g.primarySsId) g.primarySsId = row.ssId
    const dedupeKey = flatRowDedupeKey(row)
    const prev = g.byKey.get(dedupeKey)
    const next = prev ? preferFlatRow(prev, row, g.primarySsId) : row
    g.byKey.set(dedupeKey, next)
  }

  for (const g of groups.values()) {
    for (const [key, row] of [...g.byKey.entries()]) {
      g.byKey.set(key, {
        ...row,
        satuan: displaySatuanIndikator(row.indikator, row.satuanDb),
      })
    }
  }

  const orderedKeys = [...groups.keys()].sort((a, b) => ssTableSortKey(a) - ssTableSortKey(b))

  const out: TableRow[] = []
  let displayNo = 0

  for (const key of orderedKeys) {
    const g = groups.get(key)!
    const parentSs = canonicalSsDisplayKode(key)
    const items = [...g.byKey.values()].sort(
      (a, b) => ikSortNum(a.indikatorKodeDb) - ikSortNum(b.indikatorKodeDb),
    )
    const title = officialSsTitle(parentSs) || items[0]?.sasaranNama || '—'
    const rowspan = items.length

    items.forEach((item, idx) => {
      displayNo += 1
      const urutInSs = idx + 1
      out.push({
        ...item,
        groupKey: parentSs,
        kodeSs: parentSs,
        displayNo,
        globalIndex: out.length,
        isFirstInGroup: idx === 0,
        groupRowspan: rowspan,
        sasaranTitle: title,
        primarySsId: g.primarySsId,
        urutInSs,
        kodeIk: formatKodeTampilan(
          displaySsIndikatorKode(parentSs, null, urutInSs),
        ),
      })
    })
  }

  return out
})

function ssTableSortKey(kode: string): number {
  const n = parseSsSasaranSequence(kode)
  if (n != null) return n
  return ssGroupSortIndex(kode)
}

function ikSortNum(kodeDb: string): number {
  return parseIkssSequenceFromDbKode(kodeDb) ?? 9999
}

type SsIndicatorRow = {
  rowKey: string
  ssId: number
  indId: number
  /** Urutan tampilan per sasaran (1, 2, 3…) — bukan disimpan di database. */
  noUrut: number
  kodeIk: string
  indikator: string
  target: string | number
  satuan: string
}

type SsGroup = {
  groupKey: string
  ssId: number
  kodeSs: string
  sasaranTitle: string
  indicators: SsIndicatorRow[]
}

function resolveSsGroup(map: Map<string, SsGroup>, row: { groupKey: string; kodeSs: string; primarySsId?: number; ssId?: number }): SsGroup | undefined {
  return (
    map.get(row.groupKey) ??
    map.get(row.kodeSs) ??
    [...map.values()].find((g) => g.ssId === (row.primarySsId ?? row.ssId))
  )
}

const ssGroups = computed((): SsGroup[] => {
  const map = new Map<string, SsGroup>()

  for (const s of listRegisteredMasterSs(filteredFlatSource.value)) {
    const gk = canonicalSsDisplayKode(s.kode)
    map.set(gk, {
      groupKey: gk,
      ssId: s.ssId,
      kodeSs: gk,
      sasaranTitle: officialSsTitle(gk) || s.sasaranText || '—',
      indicators: [],
    })
  }

  for (const row of flatRows.value) {
    if (row.indId != null && Number.isFinite(row.indId)) continue
    const g = resolveSsGroup(map, row)
    if (g) continue
    const gk = canonicalSsDisplayKode(row.groupKey)
    map.set(gk, {
      groupKey: gk,
      ssId: row.ssId,
      kodeSs: gk,
      sasaranTitle: officialSsTitle(gk) || row.sasaranNama || '—',
      indicators: [],
    })
  }

  for (const row of tableRows.value) {
    if (row.indId == null) continue
    let g = resolveSsGroup(map, row)
    if (!g) {
      const gk = canonicalSsDisplayKode(row.groupKey)
      g = {
        groupKey: gk,
        ssId: row.primarySsId,
        kodeSs: gk,
        sasaranTitle: row.sasaranTitle,
        indicators: [],
      }
      map.set(gk, g)
    }
    g.indicators.push({
      rowKey: row.rowKey,
      ssId: row.primarySsId,
      indId: row.indId,
      noUrut: row.urutInSs,
      kodeIk: row.kodeIk,
      indikator: row.indikator,
      target: row.target,
      satuan: row.satuan || 'NILAI',
    })
  }

  for (const g of map.values()) {
    g.indicators.sort((a, b) => a.noUrut - b.noUrut || a.indId - b.indId)
    g.indicators.forEach((ind, idx) => {
      ind.noUrut = idx + 1
    })
  }

  return [...map.values()].sort(
    (a, b) => ssTableSortKey(a.kodeSs) - ssTableSortKey(b.kodeSs),
  )
})

const summary = computed(() => ({
  sasaranCount: ssGroups.value.length,
  indikatorCount: tableRows.value.length,
}))

const totalPages = computed(() => Math.max(1, Math.ceil(ssGroups.value.length / pageSize)))
const pageStart = computed(() => (currentPage.value - 1) * pageSize)
const pageEnd = computed(() => Math.min(ssGroups.value.length, pageStart.value + pageSize))
const paginatedGroups = computed(() =>
  ssGroups.value.slice(pageStart.value, pageStart.value + pageSize),
)

function isExpanded(key: string) {
  return expandedSsKeys.value.has(key)
}

function toggleSs(key: string) {
  const next = new Set(expandedSsKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedSsKeys.value = next
}

function expandAll() {
  expandedSsKeys.value = new Set(ssGroups.value.map((g) => g.groupKey))
}

function collapseAll() {
  expandedSsKeys.value = new Set()
}

function appendIndikatorLink(group: SsGroup) {
  const q = new URLSearchParams({ ssId: String(group.ssId) })
  return `/${route.params.slug}/master-sasaran-strategis/add?${q.toString()}`
}

function ssEditLink(group: SsGroup) {
  const q = new URLSearchParams({ id: String(group.ssId) })
  return `/${route.params.slug}/master-sasaran-strategis/edit?${q.toString()}`
}

function viewLink(row: SsIndicatorRow | TableRow) {
  const q = new URLSearchParams({ id: String(row.ssId) })
  if (row.indId) q.set('indId', String(row.indId))
  return `/${route.params.slug}/master-sasaran-strategis/view?${q.toString()}`
}

function editLink(row: SsIndicatorRow | TableRow) {
  const q = new URLSearchParams({ id: String(row.ssId) })
  if (row.indId) q.set('indId', String(row.indId))
  return `/${route.params.slug}/master-sasaran-strategis/edit?${q.toString()}`
}

const deleteDialog = reactive({
  open: false,
  loading: false,
  indId: null as number | null,
  message: '',
})

function openDeleteIndikator(row: SsIndicatorRow | TableRow) {
  if (!row.indId) return
  const label = row.indikator.length > 72 ? `${row.indikator.slice(0, 72)}…` : row.indikator
  deleteDialog.indId = row.indId
  deleteDialog.message = `Anda akan menghapus indikator ${row.kodeIk}: «${label}».`
  deleteDialog.open = true
}

async function confirmDeleteIndikator() {
  if (deleteDialog.indId == null || deleteDialog.loading) return
  deleteDialog.loading = true
  try {
    await $fetch('/api/indikator-strategis', {
      method: 'DELETE',
      body: { id: deleteDialog.indId },
    })
    deleteDialog.open = false
    deleteDialog.indId = null
    await refresh()
    toast.success('Indikator dihapus', 'Data indikator berhasil dihapus dari master.')
  } catch {
    toast.error('Gagal menghapus', 'Indikator tidak dapat dihapus. Periksa apakah masih dipakai data lain.')
  } finally {
    deleteDialog.loading = false
  }
}

const deleteSsDialog = reactive({
  open: false,
  loading: false,
  ssId: null as number | null,
  message: '',
  hint: 'Sasaran tanpa indikator dan tanpa sasaran program dihapus permanen dari database. Nomor kode SS bisa dipakai lagi.',
})

function openDeleteSasaran(group: SsGroup) {
  if (group.indicators.length > 0) {
    toast.error(
      'Masih ada indikator',
      `Hapus dulu semua indikator pada ${group.kodeSs}, baru sasaran strategis bisa dihapus.`,
    )
    return
  }
  const title = group.sasaranTitle.length > 80 ? `${group.sasaranTitle.slice(0, 80)}…` : group.sasaranTitle
  deleteSsDialog.ssId = group.ssId
  deleteSsDialog.message = `Anda akan menghapus ${group.kodeSs}: «${title}».`
  deleteSsDialog.hint =
    group.kodeSs === 'SS.01' ||
    group.kodeSs === 'SS.01' ||
    group.kodeSs === 'SS.02' ||
    group.kodeSs === 'SS.02'
      ? 'Ini sasaran acuan Perban LAN. Hapus hanya jika Anda yakin data duplikat atau uji coba.'
      : 'Data uji coba akan dihapus permanen; nomor SS.03 dst bisa dipakai lagi untuk sasaran baru.'
  deleteSsDialog.open = true
}

async function confirmDeleteSasaran() {
  if (deleteSsDialog.ssId == null || deleteSsDialog.loading) return
  deleteSsDialog.loading = true
  try {
    await $fetch(`/api/sasaran-strategis/${deleteSsDialog.ssId}`, { method: 'DELETE' })
    deleteSsDialog.open = false
    deleteSsDialog.ssId = null
    await refresh()
    toast.success('Sasaran dihapus', 'Sasaran strategis berhasil dihapus dari master.')
  } catch (error: unknown) {
    toast.error(
      'Gagal menghapus',
      extractApiErrorMessage(error, 'Sasaran tidak dapat dihapus. Mungkin masih terhubung sasaran program.'),
    )
  } finally {
    deleteSsDialog.loading = false
  }
}
</script>

<style scoped>
.master-ss-page {
  padding: 0.25rem 0;
}

.ss-page-hero {
  padding: 1rem 1.125rem;
  background: linear-gradient(135deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 60%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.ss-list-panel {
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.06);
}

.ss-list-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #0f172a;
}

.ss-list-subtitle {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}

.ss-table-toolbar {
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
}

.ss-summary-line {
  font-size: 0.8125rem;
  color: #64748b;
}

.ss-summary-strong {
  font-weight: 700;
  color: #0f172a;
}

.ss-action-btn {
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
}

.ss-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  background: #fff;
  overflow: hidden;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.ss-card-header-row {
  display: flex;
  align-items: stretch;
  background: #fff;
}

.ss-card-header-row:hover .ss-card-header {
  background: #f8fafc;
}

.ss-card-header {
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

.ss-card-col-aside {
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

.ss-card-grid--toggle {
  grid-template-columns: auto 1fr;
}

.ss-chevron {
  flex-shrink: 0;
  margin-top: 0.15rem;
  color: #64748b;
  transition: transform 0.2s ease;
}

.ss-card.is-open .ss-chevron {
  transform: rotate(0deg);
  color: var(--sv-brand-700, #2c78c8);
}

.ss-card:not(.is-open) .ss-chevron {
  transform: rotate(-90deg);
}

.ss-card-grid {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 0.75rem 1rem;
  align-items: start;
}

.ss-field-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 0.25rem;
}

.ss-card-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  line-height: 1.45;
  color: #0f172a;
}

.ss-iku-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.5rem;
  align-items: center;
}

.ss-preview-label {
  font-size: 0.6875rem;
  color: #64748b;
  font-weight: 600;
}

.ss-stat-badge {
  display: inline-flex;
  min-width: 2rem;
  justify-content: center;
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
}

.ss-stat-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  text-align: center;
}

.ss-card-body {
  border-top: 1px solid #e2e8f0;
}

.ss-card-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem 1rem;
  border-top: 1px solid #f1f5f9;
  background: #fafbfc;
}

.ss-card-sasaran-actions.action-group {
  display: inline-flex;
  align-items: center;
  margin-top: 0.35rem;
  gap: 0.35rem;
}

.ss-card-sasaran-actions .action-btn {
  width: 1.75rem;
  height: 1.75rem;
}

.ss-append-ind-btn {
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
}

.ss-append-ind-btn:hover {
  background: var(--sv-brand-50, #f3f8fc);
}

.ss-inner-table {
  min-width: 36rem;
  max-width: 100%;
  table-layout: fixed;
  width: 100%;
}

.ss-col-no {
  width: 2.5rem;
}

.ss-col-kode {
  width: 6.25rem;
}
.ss-col-ind {
  width: auto;
}
.ss-col-target {
  width: 4.75rem;
}
.ss-col-sat {
  width: 6.25rem;
}
.ss-col-act {
  width: 7rem;
}

.ss-th {
  padding: 0.55rem 0.75rem;
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #f8fafc;
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
  text-align: left;
}

.ss-th-no,
.ss-th-ind,
.ss-th-target,
.ss-th-sat,
.ss-th-act {
  text-align: center;
}

.ss-td-no {
  text-align: center;
  vertical-align: middle;
}

.ss-ind-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.375rem;
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--sv-brand-800, #1d5691);
}

.ss-td {
  padding: 0.625rem 0.75rem;
  vertical-align: middle;
  border-bottom: 1px solid #f1f5f9;
}

.ss-inner-row:last-child .ss-td {
  border-bottom: none;
}

.ss-td-iku {
  white-space: nowrap;
}

.ss-td-ind {
  max-width: 0;
  overflow: hidden;
}

.ss-td-target,
.ss-td-sat,
.ss-td-act {
  text-align: center;
  white-space: nowrap;
}

.ss-td-target .target-value {
  font-size: 0.875rem;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: var(--sv-brand-800, #1d5691);
}

.ss-td-sat .satuan-pill {
  display: inline-block;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  color: #64748b;
  background: #f1f5f9;
  padding: 0.2rem 0.45rem;
  border-radius: 0.25rem;
}

.ss-th-iku {
  width: 6.25rem;
}

.ss-th-ind {
  width: auto;
}

.ss-th-target {
  width: 4.75rem;
}

.ss-th-sat {
  width: 6.25rem;
}

.ss-th-act {
  width: 7rem;
}

.ss-empty-ind {
  padding: 1.25rem 1rem;
  text-align: center;
  color: #64748b;
  font-size: 0.8125rem;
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

.stat-meta {
  margin: 0.375rem 0 0;
  font-size: 0.75rem;
  color: #94a3b8;
  line-height: 1.35;
}

.ss-table {
  table-layout: fixed;
  width: 100%;
}

.col-no {
  width: 2.75rem;
}
.col-kode {
  width: 5.75rem;
}
.col-iku {
  width: 5.25rem;
}
.col-sasaran {
  width: 22%;
}
.col-indikator {
  width: auto;
}
.col-target {
  width: 5rem;
}
.col-satuan {
  width: 6.5rem;
}
.col-action {
  width: 6.5rem;
}

.ss-table th,
.ss-table td {
  padding: 0.5625rem 0.75rem;
  vertical-align: middle;
  box-sizing: border-box;
}

.ss-table-head tr {
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
}

.ss-table-head th {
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
.th-target,
.td-target,
.th-satuan,
.td-satuan,
.th-action,
.td-action {
  text-align: center;
}

.td-sasaran,
.td-indikator {
  text-align: left;
}

.ss-table-row:hover {
  background: #f4f8fc;
}

.ss-table tbody td {
  border-bottom: 1px solid #e8edf2;
}

.ss-group-start td {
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

.ss-kode-badge {
  display: inline-block;
  min-width: 3.25rem;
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

.ss-td-act .action-group {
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

.action-btn-view {
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border-color: var(--sv-brand-100, #cbdeec);
}

.action-btn-view:hover {
  color: #fff;
  background: var(--sv-brand-700, #2c78c8);
  border-color: var(--sv-brand-700, #2c78c8);
}

.action-btn-edit {
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border-color: var(--sv-brand-100, #cbdeec);
}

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
</style>
