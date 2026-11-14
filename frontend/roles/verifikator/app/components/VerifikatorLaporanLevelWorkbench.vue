<template>
  <div class="vk-level space-y-4 pb-8">
    <!-- Sasaran kegiatan: daftar unit → rekapan lebar → halaman tinjau -->
    <template v-if="variant === 'kegiatan'">
      <details class="vk-tw-fold">
        <summary>Kelola jendela triwulan</summary>
        <PemantauanTwVerifikatorPanel level="kegiatan" :tahun="tahun" />
      </details>

      <div class="vk-stats vk-stats--inline">
        <div class="vk-stat">
          <p class="vk-stat-label">Menunggu</p>
          <p class="vk-stat-value">{{ menungguCount }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">Disetujui</p>
          <p class="vk-stat-value vk-stat-ok">{{ disetujuiCount }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">Revisi</p>
          <p class="vk-stat-value vk-stat-bad">{{ ditolakCount }}</p>
        </div>
      </div>

      <div class="vk-table-panel">
        <div class="vk-toolbar">
          <VerifikatorInputLockButton
            lock-scope="global"
            :open="allRowsOpen"
            class="vk-lock-inline"
            @update:open="onGlobalInputOpen"
          />
          <input
            v-model="searchQuery"
            type="search"
            class="vk-search"
            placeholder="Cari kode IK, indikator…"
          />
          <FilterDropdown
            v-if="kegiatanScreen === 'units'"
            v-model="unitFilter"
            :options="unitFilterOptions"
            :icon="IconBuilding"
            placeholder="Semua unit"
            class="vk-unit-dd"
          />
          <select v-model="triwulanFilter" class="vk-select">
            <option value="all">Semua TW</option>
            <option v-for="tw in twOrder" :key="tw" :value="tw">{{ twShort[tw] }}</option>
          </select>
          <select v-model="statusFilter" class="vk-select">
            <option value="all">Semua status</option>
            <option value="menunggu">Menunggu verifikasi</option>
            <option value="disetujui">Disetujui</option>
            <option value="ditolak">Perlu revisi</option>
            <option value="draft">Draft</option>
            <option value="belum">Belum dilaporkan</option>
          </select>
          <FilterDropdown
            v-model="tahun"
            :options="yearOptions"
            :icon="IconCalendarEvent"
            placeholder="Tahun"
            class="vk-year-dd"
          />
        </div>

        <nav v-if="kegiatanScreen !== 'units'" class="vk-crumb" aria-label="Navigasi">
          <button type="button" class="vk-crumb-link" @click="backToUnits">Daftar unit</button>
          <template v-if="activeUnit">
            <span class="vk-crumb-sep">/</span>
            <button
              type="button"
              class="vk-crumb-link"
              :class="{ 'is-current': kegiatanScreen === 'unit' }"
              @click="backToUnit"
            >
              {{ activeUnit.unitLabel }}
            </button>
          </template>
          <template v-if="kegiatanScreen === 'tinjau' && selectedRow">
            <span class="vk-crumb-sep">/</span>
            <span class="vk-crumb-here">{{ selectedRow.kodeIk }} · {{ selectedRow.triwulanLabel }}</span>
          </template>
        </nav>

        <div v-if="loading" class="p-10 text-center text-sm text-slate-500">Memuat…</div>
        <div v-else-if="kegiatanScreen === 'units'">
          <div v-if="!filteredGroups.length" class="p-10 text-center text-sm text-slate-500">
            Belum ada data pemantauan untuk filter ini.
          </div>
          <VerifikatorPemantauanUnitDirectory v-else :groups="filteredGroups" @open="openKegiatanUnit" />
        </div>
        <div v-else-if="kegiatanScreen === 'unit' && activeUnit" class="vk-unit-stage">
          <VerifikatorPemantauanKegiatanUnitTable
            layout="spacious"
            :rows="activeUnit.rows"
            :selected-row-key="selectedRow?.rowKey ?? null"
            @select="openKegiatanReview"
          />
        </div>
        <div v-else-if="kegiatanScreen === 'tinjau' && selectedRow" class="vk-review-stage">
          <VerifikatorPemantauanReviewPanel
            class="vk-review-panel--full"
            :row="selectedRow"
            :tahun="tahun"
            v-model:catatan="catatan"
            :acting="acting"
            @close="backToUnit"
            @approve="approve"
            @reject="reject"
          />
        </div>
      </div>
    </template>

    <template v-else>
      <details v-if="integrationLevel" class="vk-tw-fold">
        <summary>Kelola jendela triwulan</summary>
        <PemantauanTwVerifikatorPanel :level="integrationLevel" :tahun="tahun" />
      </details>

      <div class="vk-hero">
        <h1 class="vk-title">{{ config.title }}</h1>
        <VerifikatorInputLockButton
          lock-scope="global"
          :open="allRowsOpen"
          show-label
          @update:open="onGlobalInputOpen"
        />
      </div>

      <div class="vk-stats vk-stats--inline">
        <div class="vk-stat">
          <p class="vk-stat-label">Baris</p>
          <p class="vk-stat-value">{{ totalRows }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">Menunggu</p>
          <p class="vk-stat-value">{{ menungguCount }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">Disetujui</p>
          <p class="vk-stat-value vk-stat-ok">{{ disetujuiCount }}</p>
        </div>
        <div class="vk-stat">
          <p class="vk-stat-label">Revisi</p>
          <p class="vk-stat-value vk-stat-bad">{{ ditolakCount }}</p>
        </div>
      </div>

      <section class="vk-table-panel">
        <div class="vk-toolbar">
          <input
            v-model="searchQuery"
            type="search"
            class="vk-search"
            placeholder="Cari ID, unit, indikator…"
          />
          <FilterDropdown
            v-model="unitFilter"
            :options="unitFilterOptions"
            :icon="IconBuilding"
            placeholder="Semua unit"
            class="vk-unit-dd"
          />
          <select v-model="triwulanFilter" class="vk-select">
            <option value="all">Semua TW</option>
            <option v-for="tw in twOrder" :key="tw" :value="tw">{{ twShort[tw] }}</option>
          </select>
          <select v-model="statusFilter" class="vk-select">
            <option value="all">Semua status</option>
            <option value="menunggu">Menunggu verifikasi</option>
            <option value="disetujui">Disetujui</option>
            <option value="ditolak">Perlu revisi</option>
            <option value="draft">Draft</option>
            <option value="belum">Belum dilaporkan</option>
          </select>
          <FilterDropdown
            v-model="tahun"
            :options="yearOptions"
            :icon="IconCalendarEvent"
            placeholder="Tahun"
            class="vk-year-dd"
          />
          <button type="button" class="vk-btn-xs" @click="expandAll">Buka semua</button>
          <button type="button" class="vk-btn-xs" @click="collapseAll">Tutup semua</button>
        </div>

        <div v-if="loading" class="p-8 text-center text-sm text-slate-500">Memuat laporan…</div>
        <div v-else-if="!filteredGroups.length" class="p-8 text-center text-sm text-slate-500">
          Belum ada laporan pemantauan untuk tahun ini.
        </div>
        <div v-else class="unit-stack">
          <article
            v-for="group in filteredGroups"
            :key="group.groupKey"
            class="unit-card"
            :class="{ 'is-open': isExpanded(group.groupKey) }"
          >
            <button type="button" class="unit-card-header" @click="toggleGroup(group.groupKey)">
              <span class="unit-chevron"><IconChevronDown :size="20" /></span>
              <span class="unit-icon"><IconBuilding :size="20" /></span>
              <div class="unit-head-text">
                <p class="unit-name">{{ group.unitLabel }}</p>
                <p v-if="menungguInGroup(group) > 0" class="unit-meta unit-meta--wait">
                  {{ menungguInGroup(group) }} menunggu verifikasi
                </p>
              </div>
            </button>
            <div v-show="isExpanded(group.groupKey)" class="unit-card-body">
              <VerifikatorLaporanUnitTable
                :rows="group.rows"
                :selected-row-key="selectedRow?.rowKey ?? null"
                @select="onSelectRow"
              />
            </div>
          </article>
        </div>
      </section>

      <VerifikatorReviewPanel
        v-if="selectedRow"
        :title="`Tinjau laporan · ${selectedRow.unitLabel}`"
        :subtitle="`${selectedRow.sasaranKode} · ${selectedRow.indikatorLabel}`"
        :record-id="selectedRow.recordId"
        v-model:catatan="catatan"
        :acting="acting"
        @close="selectedRow = null"
        @approve="approve"
        @reject="reject"
      >
        <template #before-actions>
          <div class="grid grid-cols-3 gap-2 text-sm">
            <div class="ref-box">
              <p class="field-label">Target</p>
              <p class="font-bold">{{ selectedRow.targetDisplay }}</p>
            </div>
            <div class="ref-box">
              <p class="field-label">Realisasi</p>
              <p class="font-bold">{{ selectedRow.realisasiDisplay }}</p>
            </div>
            <div class="ref-box">
              <p class="field-label">Capaian</p>
              <p class="font-bold">{{ selectedRow.capaianPct }}%</p>
            </div>
          </div>
        </template>
      </VerifikatorReviewPanel>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted } from 'vue'
import { IconBuilding, IconCalendarEvent, IconChevronDown } from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import VerifikatorLaporanUnitTable from '@/components/verifikator/VerifikatorLaporanUnitTable.vue'
import VerifikatorPemantauanKegiatanUnitTable from '@/components/verifikator/VerifikatorPemantauanKegiatanUnitTable.vue'
import PemantauanTwVerifikatorPanel from '@/components/verifikator/PemantauanTwVerifikatorPanel.vue'
import VerifikatorPemantauanReviewPanel from '@/components/verifikator/VerifikatorPemantauanReviewPanel.vue'
import VerifikatorPemantauanUnitDirectory from '@/components/verifikator/VerifikatorPemantauanUnitDirectory.vue'
import VerifikatorReviewPanel from '@/components/verifikator/VerifikatorReviewPanel.vue'
import VerifikatorInputLockButton from '@/components/verifikator/VerifikatorInputLockButton.vue'
import { useVerifikatorLevelInputAccess } from '~/composables/useVerifikatorLevelInputAccess'
import { VERIFIKATOR_LAPORAN_APPROVE_API } from '~/composables/useVerifikatorLaporanUsulan'
import { getRenstraDefaultYear, RENSTRA_YEARS } from '@/utils/masterSasaranDisplay'
import {
  buildLaporanGroupsByUnit,
  type VerifikatorLaporanRow,
  type VerifikatorLaporanUnitGroup,
  type VerifikatorLaporanStatusBucket,
} from '@/utils/verifikatorLaporanRows'
import {
  buildKegiatanLaporanVerifikatorGroups,
  countLaporanByStatus,
} from '@/utils/buildVerifikatorLaporanGroups'
import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { PEMANTAUAN_TW_ORDER } from '@/utils/unitPemantauanTriwulan'
import { activeTriwulanForDate } from '@/utils/unitPemantauanTriwulan'
import { pemantauanSearchBlob, type PemantauanVariant } from '@/utils/pemantauanDisplay'
import { useToast } from '#imports'
import { getLevelLaporan, patchLevelLaporanStatus, saveLevelLaporan } from '@/utils/kinerjaIntegrationStore'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'

const props = defineProps<{ variant: PemantauanVariant }>()

const CONFIG: Record<PemantauanVariant, { title: string; subtitle: string; api: string }> = {
  strategis: {
    title: 'Verifikasi laporan · Sasaran strategis',
    subtitle: 'Periksa realisasi vs target PK/Renstra, link referensi, dan analisa capaian SS.',
    api: '/api/pemantauan-sasaran-strategis',
  },
  program: {
    title: 'Verifikasi laporan · Sasaran program',
    subtitle: 'Verifikasi laporan capaian indikator program per unit.',
    api: '/api/pemantauan-program',
  },
  kegiatan: {
    title: 'Verifikasi laporan · Sasaran kegiatan',
    subtitle:
      'Tinjau capaian indikator, analisa triwulan, laporan tahunan (TW IV), dan realisasi rencana aksi — satu paket per indikator.',
    api: '/api/pemantauan-kegiatan',
  },
  'rencana-aksi': {
    title: 'Verifikasi laporan · Rencana aksi',
    subtitle: 'Verifikasi capaian aktivitas rencana aksi per triwulan/tahun.',
    api: '/api/pemantauan-rencana-aksi',
  },
}

const config = computed(() => CONFIG[props.variant])
const toast = useToast()
const searchQuery = ref('')
const tahun = ref(getRenstraDefaultYear())
const yearOptions = [...RENSTRA_YEARS]
const expandedKeys = ref<Set<string>>(new Set())
const selectedRow = ref<VerifikatorLaporanRow | null>(null)
const catatan = ref('')
const acting = ref(false)
const integrationRev = ref(0)
const triwulanFilter = ref<LaporanTriwulan | 'all'>('all')
const statusFilter = ref<'all' | VerifikatorLaporanStatusBucket>('all')
const unitFilter = ref('all')
type KegiatanScreen = 'units' | 'unit' | 'tinjau'
const kegiatanScreen = ref<KegiatanScreen>('units')
const activeUnit = ref<VerifikatorLaporanUnitGroup | null>(null)
const twOrder = PEMANTAUAN_TW_ORDER
const twShort: Record<LaporanTriwulan, string> = {
  I: 'TW 1',
  II: 'TW 2',
  III: 'TW 3',
  IV: 'TW 4',
}

const integrationLevel = computed((): KinerjaIntegrationLevel | null => {
  if (props.variant === 'kegiatan') return 'kegiatan'
  if (props.variant === 'program') return 'program'
  if (props.variant === 'strategis') return 'strategis'
  return null
})

const scopeKey = computed(() => `laporan-${props.variant}-${tahun.value}`)
const {
  allRowsOpen,
  isRowInputOpen,
  setRowInputOpen,
  closeAllUnitInput,
  openAllUnitInput,
  persistGlobalAccess,
} = useVerifikatorLevelInputAccess(scopeKey)

const listApiUrl = computed(() => {
  if (props.variant === 'rencana-aksi') return config.value.api
  return `${config.value.api}?tahun=${encodeURIComponent(tahun.value)}`
})

const { data: raw, pending: loading, refresh } = useFetch(() => listApiUrl.value, {
  lazy: true,
  default: () => [],
})

const skFetchUrl = computed(() =>
  props.variant === 'kegiatan' ? '/api/sasaran-kegiatan' : null,
)
const { data: skRaw } = useFetch(skFetchUrl, {
  lazy: true,
  default: () => [],
})

useKinerjaIntegrationSync(() => {
  integrationRev.value++
})

const groups = computed(() => {
  void integrationRev.value
  if (props.variant === 'kegiatan') {
    return buildKegiatanLaporanVerifikatorGroups(skRaw.value, tahun.value, triwulanFilter.value)
  }
  return buildLaporanGroupsByUnit(raw.value, props.variant)
})

const unitFilterOptions = computed(() => {
  const units = new Set<string>()
  for (const g of groups.value) units.add(g.unitLabel)
  return ['all', ...[...units].sort((a, b) => a.localeCompare(b, 'id'))]
})

const filteredGroups = computed(() => {
  const q = searchQuery.value.trim().toLowerCase()
  return groups.value
    .filter((g) => unitFilter.value === 'all' || g.unitLabel === unitFilter.value)
    .map((g) => ({
      ...g,
      rows: g.rows.filter((r) => {
        if (statusFilter.value !== 'all' && r.status !== statusFilter.value) return false
        if (!q) return true
        return rowMatchesQuery(r, g.unitLabel, q)
      }),
    }))
    .filter((g) => g.rows.length > 0)
})

const totalRows = computed(() => filteredGroups.value.reduce((n, g) => n + g.rows.length, 0))
const menungguCount = computed(() => countLaporanByStatus(filteredGroups.value, 'menunggu'))
const disetujuiCount = computed(() => countLaporanByStatus(filteredGroups.value, 'disetujui'))
const ditolakCount = computed(() => countLaporanByStatus(filteredGroups.value, 'ditolak'))

function menungguInGroup(g: VerifikatorLaporanUnitGroup) {
  return g.rows.filter((r) => r.status === 'menunggu').length
}

function rowMatchesQuery(r: VerifikatorLaporanRow, unit: string, q: string) {
  return (
    String(r.recordId).toLowerCase().includes(q)
    || unit.toLowerCase().includes(q)
    || r.indikatorLabel.toLowerCase().includes(q)
    || r.kodeIk.toLowerCase().includes(q)
    || r.triwulanLabel.toLowerCase().includes(q)
    || pemantauanSearchBlob(r as unknown as Record<string, unknown>, props.variant).includes(q)
  )
}

function isExpanded(key: string) {
  return expandedKeys.value.has(key)
}

function toggleGroup(key: string) {
  const next = new Set(expandedKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  expandedKeys.value = next
}

function expandAll() {
  expandedKeys.value = new Set(filteredGroups.value.map((g) => g.groupKey))
}

function collapseAll() {
  expandedKeys.value = new Set()
}

function autoExpand() {
  expandedKeys.value = new Set(filteredGroups.value.slice(0, 3).map((g) => g.groupKey))
}

function onSelectRow(row: VerifikatorLaporanRow) {
  selectedRow.value = row
  const y = Number(tahun.value)
  const lap =
    integrationLevel.value != null
      ? getLevelLaporan(integrationLevel.value, row.recordId, y, row.triwulan)
      : null
  catatan.value = lap?.catatanVerifikator ?? ''
}

function openKegiatanUnit(group: VerifikatorLaporanUnitGroup) {
  activeUnit.value = group
  kegiatanScreen.value = 'unit'
  selectedRow.value = null
  catatan.value = ''
}

function openKegiatanReview(row: VerifikatorLaporanRow) {
  onSelectRow(row)
  kegiatanScreen.value = 'tinjau'
}

function backToUnits() {
  kegiatanScreen.value = 'units'
  activeUnit.value = null
  selectedRow.value = null
  catatan.value = ''
}

function backToUnit() {
  kegiatanScreen.value = 'unit'
  selectedRow.value = null
  catatan.value = ''
}

function afterKegiatanDecision() {
  if (props.variant !== 'kegiatan') return
  backToUnit()
}

async function onGlobalInputOpen(open: boolean) {
  await persistGlobalAccess(open)
  if (open) openAllUnitInput()
  else closeAllUnitInput()
}

async function approve() {
  const r = selectedRow.value
  if (!r) return
  acting.value = true
  try {
    if (!VERIFIKATOR_LAPORAN_APPROVE_API) {
      if (integrationLevel.value) {
        const level = integrationLevel.value
        const y = Number(tahun.value)
        const existing = getLevelLaporan(level, r.recordId, y, r.triwulan)
        if (!existing) {
          toast.error('Gagal', 'Laporan tidak ditemukan.')
          return
        }
        saveLevelLaporan({
          ...existing,
          status: 'approved',
          catatanVerifikator: catatan.value.trim() || undefined,
          updatedAt: new Date().toISOString(),
        })
        integrationRev.value++
        toast.success('Disetujui', `${r.triwulanLabel} · ${r.indikatorLabel}`)
        selectedRow.value = null
        afterKegiatanDecision()
        return
      }
      toast.info('Setuju', `Laporan ID ${r.recordId} — hubungkan VERIFIKATOR_LAPORAN_APPROVE_API.`)
      return
    }
    await $fetch(VERIFIKATOR_LAPORAN_APPROVE_API, {
      method: 'POST',
      body: { variant: props.variant, recordId: r.recordId, tahun: Number(tahun.value), action: 'approve' },
    })
    toast.success('Laporan disetujui', `ID ${r.recordId}`)
    selectedRow.value = null
    await refresh()
  } finally {
    acting.value = false
  }
}

async function reject() {
  const r = selectedRow.value
  if (!r || !catatan.value.trim()) {
    toast.error('Catatan wajib', 'Isi catatan saat menolak laporan.')
    return
  }
  acting.value = true
  try {
    if (!VERIFIKATOR_LAPORAN_APPROVE_API) {
      if (integrationLevel.value) {
        const level = integrationLevel.value
        const y = Number(tahun.value)
        patchLevelLaporanStatus(level, r.recordId, y, r.triwulan, {
          status: 'rejected',
          catatanVerifikator: catatan.value.trim(),
        })
        integrationRev.value++
        toast.success('Minta revisi', `${r.triwulanLabel} · ${r.indikatorLabel}`)
        selectedRow.value = null
        afterKegiatanDecision()
        return
      }
      toast.info('Tolak', `Laporan ID ${r.recordId} — hubungkan API verifikasi laporan.`)
      return
    }
    await $fetch(VERIFIKATOR_LAPORAN_APPROVE_API, {
      method: 'POST',
      body: {
        variant: props.variant,
        recordId: r.recordId,
        tahun: Number(tahun.value),
        action: 'reject',
        catatan: catatan.value.trim(),
      },
    })
    toast.success('Laporan ditolak', `ID ${r.recordId}`)
    selectedRow.value = null
    await refresh()
  } finally {
    acting.value = false
  }
}

watch(tahun, () => {
  if (props.variant === 'kegiatan') backToUnits()
  else selectedRow.value = null
  refresh()
})

watch(filteredGroups, () => {
  if (props.variant !== 'kegiatan') {
    autoExpand()
    return
  }
  if (!activeUnit.value) return
  const fresh = filteredGroups.value.find((g) => g.groupKey === activeUnit.value!.groupKey)
  if (fresh) activeUnit.value = fresh
}, { flush: 'post' })

onMounted(() => {
  refresh()
  const y = Number(tahun.value)
  const active = Number.isFinite(y) ? activeTriwulanForDate(new Date(), y) : null
  if (active) triwulanFilter.value = active
  if (props.variant !== 'kegiatan') autoExpand()
})
</script>

<style scoped>
.vk-hero {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  background: linear-gradient(135deg, #f8fafc 0%, #fff 70%);
}
.vk-eyebrow {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
}
.vk-title {
  margin: 0.25rem 0 0;
  font-size: 1.375rem;
  font-weight: 700;
}
.vk-sub {
  margin: 0.35rem 0 0;
  font-size: 0.875rem;
  font-weight: 600;
  color: #334155;
}
.vk-note {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
  max-width: 42rem;
}
.vk-tw-fold {
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
  padding: 0.35rem 0.65rem;
}
.vk-tw-fold summary {
  cursor: pointer;
  font-weight: 700;
  color: #475569;
  padding: 0.35rem 0;
}
.vk-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}
.vk-stats--inline .vk-stat {
  padding: 0.5rem 0.75rem;
}
.vk-stats--inline .vk-stat-value {
  font-size: 1.25rem;
}
.vk-stat {
  padding: 0.75rem 1rem;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vk-stat-label {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
}
.vk-stat-value {
  margin: 0.25rem 0 0;
  font-size: 1.5rem;
  font-weight: 700;
}
.vk-stat-ok {
  color: #047857;
}
.vk-stat-bad {
  color: #b91c1c;
}
.vk-select {
  font-size: 0.75rem;
  padding: 0.35rem 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
}
.vk-unit-dd {
  min-width: 9rem;
}
.vk-table-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  overflow: hidden;
}
.vk-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  padding: 0.75rem;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}
.vk-search {
  flex: 1;
  min-width: 10rem;
  padding: 0.45rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vk-year-dd {
  min-width: 7rem;
}
.unit-meta--wait {
  color: #b45309;
}
.vk-lock-inline {
  flex-shrink: 0;
}
.unit-stack {
  padding: 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  background: #f8fafc;
}
.unit-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  overflow: hidden;
  background: #fff;
}
.unit-card-header {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  border: none;
  background: linear-gradient(90deg, #f8fafc 0%, #fff 100%);
  cursor: pointer;
  text-align: left;
  border-left: 4px solid #0d9488;
}
.unit-card.is-open .unit-chevron {
  transform: rotate(180deg);
}
.unit-chevron {
  transition: transform 0.15s ease;
  color: #64748b;
}
.unit-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  background: #ecfdf5;
  color: #0d9488;
}
.unit-head-text {
  flex: 1;
  min-width: 0;
}
.unit-name {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
}
.unit-meta {
  margin: 0.15rem 0 0;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
}
.unit-card-body {
  border-top: 1px solid #e2e8f0;
}
.vk-btn-outline,
.vk-btn-xs {
  font-size: 0.8125rem;
  font-weight: 600;
  padding: 0.5rem 0.85rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  cursor: pointer;
}
.vk-btn-xs {
  font-size: 0.75rem;
  padding: 0.35rem 0.55rem;
}
.vk-main {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
}
.vk-crumb {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  padding: 0.65rem 0.85rem;
  border-bottom: 1px solid #e2e8f0;
  font-size: 0.8125rem;
  background: #fff;
}
.vk-crumb-link {
  border: none;
  background: none;
  padding: 0;
  font: inherit;
  font-weight: 600;
  color: var(--sv-brand-700, #2663a3);
  cursor: pointer;
}
.vk-crumb-link.is-current {
  color: #0f172a;
  cursor: default;
}
.vk-crumb-sep {
  color: #cbd5e1;
}
.vk-crumb-here {
  font-weight: 700;
  color: #0f172a;
}
.vk-unit-stage {
  padding: 1rem 1.15rem 1.5rem;
}
.vk-review-stage {
  padding: 0.75rem 1rem 1.5rem;
}
.vk-review-stage :deep(.vk-review-panel--full) {
  position: static;
  max-height: none;
  max-width: 52rem;
  margin: 0 auto;
}
.ref-box {
  padding: 0.5rem;
  border: 1px dashed #e2e8f0;
  border-radius: 0.5rem;
}
.field-label {
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  margin: 0 0 0.25rem;
}
</style>
