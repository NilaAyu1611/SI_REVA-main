<template>
  <div class="vk-workbench space-y-5">
    <div class="vk-hero">
      <div>
        <p v-if="audienceEyebrow" class="vk-eyebrow">{{ audienceEyebrow }}</p>
        <h1 class="vk-title">{{ audienceTitle }}</h1>
        <p v-if="audienceSubtitle" class="vk-sub">{{ audienceSubtitle }}</p>
        <p v-if="contextUnitLabel" class="vk-unit-context">
          Unit: {{ contextUnitLabel }}
          <VerifikatorInputLockButton
            v-if="contextUnitFilterUnit"
            class="vk-unit-context-lock"
            :open="isUnitInputOpen(unitInputAccessKey(contextUnitFilterUnit.id, contextUnitFilterUnit.label))"
            :unit-label="contextUnitFilterUnit.label"
            @update:open="(v) => onUnitInputOpen(contextUnitFilterUnit!.id, contextUnitFilterUnit!.label, v)"
          />
        </p>
      </div>
      <VerifikatorInputLockButton
        v-if="!isSuperAdminAudience"
        lock-scope="global"
        :open="allRowsOpen"
        show-label
        @update:open="onGlobalInputOpen"
      />
    </div>

    <div class="vk-stats">
      <div class="vk-stat">
        <p class="vk-stat-label">Menunggu verifikasi</p>
        <p class="vk-stat-value">{{ stats.menunggu }}</p>
      </div>
      <div class="vk-stat">
        <p class="vk-stat-label">Disetujui</p>
        <p class="vk-stat-value vk-stat-ok">{{ stats.disetujui }}</p>
      </div>
      <div class="vk-stat">
        <p class="vk-stat-label">Ditolak</p>
        <p class="vk-stat-value vk-stat-bad">{{ stats.ditolak }}</p>
      </div>
      <div class="vk-stat">
        <p class="vk-stat-label">Unit terkunci</p>
        <p class="vk-stat-value">{{ stats.inputDitutup }}</p>
      </div>
    </div>

    <div class="vk-main" :class="{ 'has-panel': selectedRow }">
      <section class="vk-table-panel">
        <div class="vk-toolbar" :class="{ 'vk-toolbar--sa-pk': isSuperAdminAudience }">
          <button
            v-if="isSuperAdminAudience"
            type="button"
            class="vk-btn-add-usulan vk-toolbar-sa-add"
            @click="focusManualUsulanAdd"
          >
            + Tambah usulan
          </button>
          <div class="vk-toolbar-filters">
            <input
              v-model="searchQuery"
              type="search"
              class="vk-search"
              placeholder="Cari kode IK, nama indikator, unit…"
            />
            <FilterDropdown
              v-model="unitFilter"
              :options="unitFilterOptions"
              :icon="IconBuilding"
              placeholder="Unit"
              class="vk-unit-dd"
            />
            <select v-model="statusFilter" class="vk-select">
              <option value="all">Semua yang ada usulan</option>
              <option value="master">Semua indikator (master)</option>
              <option value="diusulkan">Diusulkan</option>
              <option value="disetujui">Disetujui</option>
              <option value="ditolak">Ditolak</option>
              <option value="belum">Belum diusulkan</option>
              <option value="draft">Draft usulan</option>
            </select>
            <FilterDropdown
              v-model="tahun"
              :options="yearOptions"
              :icon="IconCalendarEvent"
              placeholder="Tahun"
              class="vk-year-dd"
            />
            <label v-if="!isSuperAdminAudience" class="vk-queue-toggle">
              <input v-model="queueOnly" type="checkbox" />
              <span>Hanya antrian</span>
            </label>
            <div class="vk-expand-btns">
              <button type="button" class="vk-btn-xs" @click="expandAll">Buka semua</button>
              <button type="button" class="vk-btn-xs" @click="collapseAll">Tutup semua</button>
            </div>
          </div>
        </div>

        <div v-if="loading" class="p-8 text-center text-sm text-slate-500">Memuat antrian…</div>
        <div v-else-if="!filteredGroups.length" class="p-8 text-center text-sm text-slate-500">
          {{
            queueOnly
              ? 'Tidak ada antrian verifikasi untuk filter ini. Matikan “Hanya antrian” atau pilih filter status lain.'
              : 'Tidak ada usulan PK untuk filter ini. Pilih «Semua indikator (master)» bila perlu melihat baris yang belum diusulkan.'
          }}
        </div>
        <div v-else class="vk-accordion">
          <article
            v-for="group in filteredGroups"
            :key="group.groupKey"
            class="ss-card"
            :class="{ 'is-open': isExpanded(group.groupKey) }"
          >
            <button
              type="button"
              class="ss-card-header"
              :aria-expanded="isExpanded(group.groupKey)"
              @click="toggleGroup(group.groupKey)"
            >
              <span class="ss-chevron" aria-hidden="true">
                <IconChevronDown :size="18" stroke-width="2" />
              </span>
              <div class="ss-card-head-inner">
                <span class="kode-badge">{{ group.kodeSs }}</span>
                <p class="ss-title">{{ group.sasaranText }}</p>
                <span class="count-badge">{{ group.rows.length }} baris</span>
              </div>
            </button>
            <div v-show="isExpanded(group.groupKey)" class="ss-card-body">
              <div
                v-if="!hideUnitColumn && unitsInGroup(group).length"
                class="ss-unit-locks"
              >
                <div
                  v-for="u in unitsInGroup(group)"
                  :key="unitInputAccessKey(u.id, u.label)"
                  class="ss-unit-lock"
                >
                  <span class="ss-unit-lock-label">{{ u.label }}</span>
                  <VerifikatorInputLockButton
                    :open="isUnitInputOpen(unitInputAccessKey(u.id, u.label))"
                    :unit-label="u.label"
                    @update:open="(v) => onUnitInputOpen(u.id, u.label, v)"
                  />
                </div>
              </div>
              <div class="overflow-x-auto">
                <table class="vk-table">
                  <thead>
                    <tr>
                      <th class="col-no">No</th>
                      <th class="col-kode">Kode</th>
                      <th class="col-ind">Indikator kinerja</th>
                      <th v-if="!hideUnitColumn" class="col-unit">Unit</th>
                      <th class="col-num">Baseline</th>
                      <th class="col-num">Target Renstra</th>
                      <th class="col-num">Target PK</th>
                      <th class="col-status">Status</th>
                      <th v-if="!isSuperAdminAudience" class="col-input">Input</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr
                      v-for="(row, rowIndex) in group.rows"
                      :key="row.rowKey"
                      class="vk-row"
                      :class="{ 'is-selected': selectedRow?.rowKey === row.rowKey }"
                      @click="selectRow(row)"
                    >
                      <td class="col-no">{{ rowIndex + 1 }}</td>
                      <td class="col-kode">
                        <span class="ik-pill">{{ row.kodeIk }}</span>
                      </td>
                      <td class="col-ind">
                        <p class="ind-title" :title="row.indikatorNama">{{ row.indikatorNama }}</p>
                      </td>
                      <td v-if="!hideUnitColumn" class="col-unit">{{ row.unitKerja }}</td>
                      <td class="col-num num">
                        {{ baselineTableCell(row) }}
                        <span v-if="baselineSumberLabel(row)" class="bl-src" :class="baselineSumberClass(row)">
                          {{ baselineSumberLabel(row) }}
                        </span>
                      </td>
                      <td class="col-num num">{{ metricRenstra(row).displayValue }}</td>
                      <td class="col-num num">{{ metricPk(row).displayValue }}</td>
                      <td class="col-status">
                        <span class="pill" :class="pillClass(row.status)">{{ statusTableLabel(row) }}</span>
                      </td>
                      <td v-if="!isSuperAdminAudience" class="col-input" @click.stop>
                        <VerifikatorInputLockButton
                          lock-scope="indikator"
                          :open="indikatorInputOpenForPkRow(row)"
                          :unit-label="row.kodeIk"
                          :icon-size="16"
                          @update:open="(v) => onIndikatorInputOpen(row, v)"
                        />
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </article>
        </div>
      </section>

      <aside v-if="selectedRow" class="vk-review-panel">
        <div class="vk-review-head">
          <h2 class="text-sm font-bold text-slate-900">
            {{ isSuperAdminAudience ? 'Usulan PK manual' : 'Tinjau usulan' }} · {{ selectedRow.unitKerja }}
          </h2>
          <p class="vk-review-kode mt-1">
            <span class="ik-pill ik-pill--sm">{{ selectedRow.kodeIk }}</span>
            <span class="vk-review-ss">{{ selectedRow.kodeSs }}</span>
          </p>
          <p class="text-xs text-slate-700 mt-1 leading-snug">{{ selectedRow.indikatorNama }}</p>
          <button type="button" class="vk-close" aria-label="Tutup panel" @click="selectedRow = null">×</button>
        </div>

        <div class="vk-review-body space-y-4">
          <div class="ref-box">
            <p class="field-label">Baseline (acuan capaian)</p>
            <p class="text-sm font-semibold text-slate-800 tabular-nums">
              {{ metricBaseline(selectedRow).empty ? '0' : metricBaseline(selectedRow).displayValue }}
            </p>
          </div>

          <div class="grid grid-cols-2 gap-2">
            <div class="ref-box">
              <p class="field-label">Target Renstra {{ tahun }}</p>
              <KinerjaTargetMetric
                variant="renstra"
                :display-value="metricRenstra(selectedRow).displayValue"
                :unit-label="metricRenstra(selectedRow).unitLabel"
                :empty="metricRenstra(selectedRow).empty"
              />
            </div>
            <div class="ref-box">
              <p class="field-label">Target PK</p>
              <KinerjaTargetMetric
                variant="pk"
                :display-value="metricPk(selectedRow).displayValue"
                :unit-label="metricPk(selectedRow).unitLabel"
                :hint="metricPk(selectedRow).hint"
                :empty="metricPk(selectedRow).empty"
              />
            </div>
          </div>

          <div>
            <label class="field-label">Working paper / link referensi</label>
            <input v-model="workingPaperUrl" type="url" class="field-input" placeholder="https://…" />
          </div>

          <div>
            <label class="field-label">Riwayat</label>
            <ul class="history-list">
              <li v-for="(h, i) in reviewHistory" :key="i">{{ h }}</li>
              <li v-if="!reviewHistory.length" class="text-slate-400">Belum ada riwayat (API audit trail).</li>
            </ul>
          </div>

          <div v-if="!isSuperAdminAudience">
            <label class="field-label">Catatan (wajib saat menolak)</label>
            <textarea v-model="catatan" rows="3" class="field-input" placeholder="Alasan penolakan atau catatan verifikator…" />
          </div>

          <template v-if="isSuperAdminAudience">
            <p v-if="selectedRow.status === 'empty'" class="text-[11px] text-blue-800 bg-blue-50 border border-blue-100 rounded px-2 py-1.5">
              Indikator belum punya usulan — isi form lalu <strong>Tambah usulan</strong> atas nama unit terkait.
            </p>
            <label class="field-label">Baseline</label>
            <input
              v-model="adminBaseline"
              type="number"
              step="any"
              class="field-input"
              placeholder="Nilai baseline"
            />
            <label class="field-label">Target PK (usulan)</label>
            <input
              v-model="adminTargetPk"
              type="number"
              step="any"
              class="field-input"
              placeholder="Nilai usulan"
            />
            <label class="field-label">Target disetujui (opsional)</label>
            <input
              v-model="adminTargetDisetujui"
              type="number"
              step="any"
              class="field-input"
              placeholder="Setelah acc"
            />
            <label class="field-label">Status usulan</label>
            <select v-model="adminStatus" class="field-input">
              <option value="draft">Draft</option>
              <option value="proposed">Diusulkan</option>
              <option value="approved">Disetujui</option>
              <option value="rejected">Ditolak</option>
            </select>
          </template>
          <div class="flex flex-wrap gap-2 pt-2">
            <template v-if="isSuperAdminAudience">
              <button
                type="button"
                class="vk-btn-approve flex-1 min-w-[7rem]"
                :disabled="acting || !canMutateRenstraData"
                @click="saveAdminPk"
              >
                {{ adminSavePkLabel }}
              </button>
              <button
                v-if="canAdminDeletePk"
                type="button"
                class="vk-btn-reject flex-1 min-w-[7rem]"
                :disabled="acting || !canMutateRenstraData"
                @click="deleteAdminPk"
              >
                Hapus usulan
              </button>
              <button
                v-if="selectedRow.status === 'proposed'"
                type="button"
                class="vk-btn-approve flex-1 min-w-[7rem]"
                :disabled="acting || !canMutateRenstraData"
                @click="approve"
              >
                Setuju
              </button>
              <button
                v-if="selectedRow.status === 'proposed'"
                type="button"
                class="vk-btn-reject flex-1 min-w-[7rem]"
                :disabled="acting || !canMutateRenstraData"
                @click="reject"
              >
                Tolak
              </button>
            </template>
            <template v-else>
              <button type="button" class="vk-btn-approve flex-1" :disabled="acting || !canMutateRenstraData" @click="approve">
                Setuju
              </button>
              <button type="button" class="vk-btn-reject flex-1" :disabled="acting || !canMutateRenstraData" @click="reject">
                Tolak
              </button>
            </template>
          </div>
        </div>
      </aside>
    </div>
  </div>

  <MasterConfirmDialog
    v-if="isSuperAdminAudience"
    v-model:open="confirm.dlg.open"
    :eyebrow="confirm.dlg.eyebrow"
    :title="confirm.dlg.title"
    :message="confirm.dlg.message"
    :hint="confirm.dlg.hint"
    :confirm-text="confirm.dlg.confirmText"
    :cancel-text="confirm.dlg.cancelText"
    :variant="confirm.dlg.variant"
    @confirm="confirm.onConfirm"
    @cancel="confirm.onCancel"
  />
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted } from 'vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import { useMasterConfirm } from '@/composables/useMasterConfirm'
import { IconBuilding, IconCalendarEvent, IconChevronDown } from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import KinerjaTargetMetric from '@/components/kinerja/KinerjaTargetMetric.vue'
import VerifikatorInputLockButton from '@/components/verifikator/VerifikatorInputLockButton.vue'
import {
  groupVerifikatorPkBySasaran,
  isVerifikatorPkQueueItem,
  isVerifikatorPkWorkflowItem,
} from '@/utils/groupVerifikatorPkBySasaran'
import { getRenstraDefaultYear } from '@/utils/masterSasaranDisplay'
import { useRenstraPeriodScope } from '@/composables/useRenstraPeriodScope'
import { usePerencanaanSsPkTargets, PERENCANAAN_SS_PK_APPROVE_API } from '~/composables/usePerencanaanSsPkTargets'
import { useVerifikatorLevelInputAccess } from '~/composables/useVerifikatorLevelInputAccess'
import { unitInputAccessKey } from '@/utils/verifikatorInputAccessKeys'
import type { VerifikatorPkSsGroup } from '@/utils/groupVerifikatorPkBySasaran'
import {
  buildVerifikatorPkQueue,
  computeVerifikatorPkStats,
  metricBaseline,
  metricPk,
  metricRenstra,
  type VerifikatorPkQueueRow,
} from '@/utils/verifikatorPkQueue'
import { fetchPemantauanCapaianStrategis } from '@/utils/verifikatorBaselineAcuan'
import { usePlanningBaselineManualOverridesAllUnits } from '@/composables/usePlanningBaselineManualOverrides'
import { resolvePlanningBaselineNilai } from '@/utils/planningBaselineResolve'
import { useToast } from '#imports'
import {
  apiAdminSaveStrategisPk,
  apiDeleteStrategisPk,
  buildStrategisPkApiBody,
} from '@/utils/strategisPkUsulanApi'
import { resolveUnitKerjaIdFromLabel, type UnitKerjaRow } from '@/utils/sasaranUnitFilter'

const props = withDefaults(
  defineProps<{ audience?: 'verifikator' | 'super_admin' }>(),
  { audience: 'verifikator' },
)
const isSuperAdminAudience = computed(() => props.audience === 'super_admin')
const audienceEyebrow = computed(() =>
  isSuperAdminAudience.value ? '' : 'Verifikator · Perencanaan · Sasaran strategis',
)
const audienceTitle = computed(() =>
  isSuperAdminAudience.value ? 'Sasaran Strategis' : 'Verifikasi usulan Target PK (SS)',
)
const audienceSubtitle = computed(() =>
  isSuperAdminAudience.value
    ? ''
    : 'Hanya tingkat sasaran strategis: tinjau usulan Target PK per indikator SS, setujui/tolak, baseline, dan buka/tutup input.',
)

const toast = useToast()
const confirm = useMasterConfirm()
const { data: unitDirectory } = useFetch<UnitKerjaRow[]>('/api/unit-kerja', {
  lazy: true,
  default: () => [],
})
const adminTargetPk = ref<string>('')
const adminTargetDisetujui = ref<string>('')
const adminBaseline = ref<string>('')
const adminStatus = ref<string>('draft')
const capaianByIndikatorId = ref<Map<number, number>>(new Map())
const baselineAcuanRev = ref(0)
const searchQuery = ref('')
const statusFilter = ref('all')
const unitFilter = ref('all')
const queueOnly = ref(true)

if (isSuperAdminAudience.value) {
  statusFilter.value = 'master'
  queueOnly.value = false
}

const expandedKeys = ref<Set<string>>(new Set())
const tahun = ref(getRenstraDefaultYear())
const tahunRef = computed(() => tahun.value)
const { manualByKey, refreshPlanningBaselineOverrides } = usePlanningBaselineManualOverridesAllUnits(
  tahunRef,
  'strategis',
)
const { yearOptions, canMutateRenstraData } = useRenstraPeriodScope()
const selectedRow = ref<VerifikatorPkQueueRow | null>(null)
const catatan = ref('')
const workingPaperUrl = ref('')
const acting = ref(false)

const scopeKey = computed(() => `strategis-${tahun.value}`)
const {
  allRowsOpen,
  isUnitInputOpen,
  isIndikatorInputOpen,
  setUnitInputOpen,
  persistIndikatorAccess,
  closeAllUnitInput,
  openAllUnitInput,
  persistGlobalAccess,
} = useVerifikatorLevelInputAccess(scopeKey)

const { data: flatRaw, pending: loading, refresh } = useFetch('/api/sasaran-strategis', {
  lazy: true,
  default: () => [],
})

const { pkByIndikatorId, refreshPk, approvePkUsulan, rejectPkUsulan } = usePerencanaanSsPkTargets(tahunRef)

const queueRows = computed(() => {
  void baselineAcuanRev.value
  return buildVerifikatorPkQueue(
    flatRaw.value,
    pkByIndikatorId.value,
    tahun.value,
    undefined,
    capaianByIndikatorId.value,
    manualByKey.value,
  )
})

async function refreshSsBaselineAcuan() {
  const y = Number(tahun.value)
  const acuan = Number.isFinite(y) ? y - 1 : NaN
  capaianByIndikatorId.value = Number.isFinite(acuan)
    ? await fetchPemantauanCapaianStrategis(acuan)
    : new Map()
  await refreshPlanningBaselineOverrides()
  baselineAcuanRev.value++
}

function baselineTableCell(row: VerifikatorPkQueueRow): string {
  const m = metricBaseline(row)
  return m.empty ? '0' : m.displayValue
}

function baselineResolved(row: VerifikatorPkQueueRow) {
  return resolvePlanningBaselineNilai(
    row.indikatorStrategisId,
    row.unitKerjaId,
    manualByKey.value,
    capaianByIndikatorId.value,
    undefined,
    row.pk?.baselineNilai ?? row.baseline ?? null,
  )
}

function baselineSumberLabel(row: VerifikatorPkQueueRow): string | null {
  const s = baselineResolved(row).sumber
  if (s === 'usulan_pk') return 'Usulan'
  if (s === 'capaian_tahun_sebelumnya') return 'Pemantauan'
  return null
}

function baselineSumberClass(row: VerifikatorPkQueueRow): string {
  return baselineResolved(row).sumber === 'usulan_pk' ? 'bl-src--manual' : 'bl-src--pm'
}

const inputClosedCount = computed(() => {
  const keys = new Set<string>()
  for (const r of queueRows.value) {
    keys.add(unitInputAccessKey(r.unitKerjaId, r.unitKerja))
  }
  let closed = 0
  for (const k of keys) {
    if (!isUnitInputOpen(k)) closed++
  }
  return closed
})

const stats = computed(() => computeVerifikatorPkStats(queueRows.value, inputClosedCount.value))

const unitFilterOptions = computed(() => {
  const names = new Set<string>()
  for (const r of queueRows.value) {
    const n = r.unitKerja.trim()
    if (n) names.add(n)
  }
  const sorted = [...names].sort((a, b) => a.localeCompare(b, 'id'))
  return [{ value: 'all', label: 'Semua unit' }, ...sorted.map((n) => ({ value: n, label: n }))]
})

const filteredRows = computed(() => {
  let list = queueRows.value
  if (statusFilter.value === 'all') {
    list = list.filter((r) => isVerifikatorPkWorkflowItem(r))
    if (queueOnly.value) {
      list = list.filter((r) => isVerifikatorPkQueueItem(r))
    }
  }
  if (unitFilter.value !== 'all') {
    list = list.filter((r) => r.unitKerja === unitFilter.value)
  }
  const q = searchQuery.value.trim().toLowerCase()
  if (q) {
    list = list.filter(
      (r) =>
        r.unitKerja.toLowerCase().includes(q)
        || r.indikatorNama.toLowerCase().includes(q)
        || r.sasaranText.toLowerCase().includes(q)
        || r.kodeIk.toLowerCase().includes(q)
        || String(r.indikatorStrategisId).includes(q),
    )
  }
  if (statusFilter.value !== 'all' && statusFilter.value !== 'master') {
    list = list.filter((r) => r.filterKey === statusFilter.value)
  }
  return list
})

const filteredGroups = computed(() => groupVerifikatorPkBySasaran(filteredRows.value))

const distinctUnitsInView = computed(() => {
  const set = new Set<string>()
  for (const r of filteredRows.value) {
    const u = r.unitKerja.trim()
    if (u) set.add(u)
  }
  return [...set]
})

/** Satu unit di filter/tampilan → kolom unit di tabel tidak diulang per baris. */
const hideUnitColumn = computed(() => distinctUnitsInView.value.length <= 1)

const contextUnitLabel = computed(() => {
  if (unitFilter.value !== 'all') return unitFilter.value
  if (distinctUnitsInView.value.length === 1) return distinctUnitsInView.value[0] ?? ''
  return ''
})

const contextUnitFilterUnit = computed((): { id: number | null; label: string } | null => {
  const label = contextUnitLabel.value.trim()
  if (!label) return null
  const row = queueRows.value.find((r) => r.unitKerja.trim() === label)
  return { id: row?.unitKerjaId ?? null, label }
})

function unitsInGroup(group: VerifikatorPkSsGroup): { id: number | null; label: string }[] {
  const map = new Map<string, { id: number | null; label: string }>()
  for (const r of group.rows) {
    const label = r.unitKerja.trim()
    if (!label) continue
    const key = unitInputAccessKey(r.unitKerjaId, label)
    if (!map.has(key)) map.set(key, { id: r.unitKerjaId, label })
  }
  return [...map.values()].sort((a, b) => a.label.localeCompare(b.label, 'id'))
}

async function onUnitInputOpen(unitKerjaId: number | null, unitLabel: string, open: boolean) {
  const key = unitInputAccessKey(unitKerjaId, unitLabel)
  if (await setUnitInputOpen(key, open, { confirm: false, unitLabel })) {
    toast.info(open ? 'Input dibuka' : 'Input dikunci', unitLabel)
  }
}

function indikatorInputOpenForPkRow(row: VerifikatorPkQueueRow): boolean {
  return isIndikatorInputOpen(row.unitKerjaId, row.unitKerja, row.indikatorStrategisId, row.rowKey)
}

function onIndikatorInputOpen(row: VerifikatorPkQueueRow, open: boolean) {
  void persistIndikatorAccess(row.indikatorStrategisId, row.rowKey, open, {
    confirm: false,
    indikatorLabel: row.kodeIk,
  })
}

async function onGlobalInputOpen(open: boolean) {
  await persistGlobalAccess(open, { confirm: false })
  if (open) {
    openAllUnitInput()
    toast.success('Input dibuka', 'Semua unit dapat mengirim usulan Target PK.')
  } else {
    closeAllUnitInput()
    toast.info('Input dikunci', 'Semua unit tidak dapat mengubah usulan.')
  }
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

const adminSavePkLabel = computed(() => {
  const r = selectedRow.value
  if (!r || r.status === 'empty') return 'Tambah usulan'
  return 'Simpan perubahan'
})

function focusManualUsulanAdd() {
  statusFilter.value = 'belum'
  queueOnly.value = false
  expandAll()
  selectedRow.value = null
  toast.info('Usulan manual', 'Pilih baris indikator yang belum diusulkan, lalu isi form di panel kanan.')
}

function autoExpandGroups() {
  const groups = filteredGroups.value
  if (!groups.length) {
    expandedKeys.value = new Set()
    return
  }
  const withQueue = groups.filter((g) => g.rows.some((r) => r.status === 'proposed'))
  const toOpen = withQueue.length ? withQueue : groups.slice(0, 2)
  expandedKeys.value = new Set(toOpen.map((g) => g.groupKey))
}

watch([queueOnly, statusFilter, unitFilter, tahun], () => {
  autoExpandGroups()
})

watch(tahun, () => {
  void refreshSsBaselineAcuan()
})

onMounted(() => {
  refresh()
  refreshPk()
  void refreshSsBaselineAcuan()
  autoExpandGroups()
})

const reviewHistory = computed(() => {
  const r = selectedRow.value
  if (!r?.pk) return []
  const lines: string[] = []
  if (r.status === 'draft') lines.push('Draft usulan dibuat unit')
  if (r.status === 'proposed') lines.push('Usulan dikirim — menunggu verifikasi')
  if (r.status === 'approved') lines.push('Disetujui verifikator · Target PK tersimpan')
  if (r.status === 'rejected') lines.push('Usulan ditolak — unit dapat revisi jika input dibuka')
  return lines
})

watch(selectedRow, (r) => {
  catatan.value = ''
  workingPaperUrl.value = r?.pk?.linkReferensi?.trim() ?? ''
  adminTargetPk.value =
    r?.pk?.targetUsulan != null && Number.isFinite(Number(r.pk.targetUsulan))
      ? String(r.pk.targetUsulan)
      : ''
  adminTargetDisetujui.value =
    r?.pk?.targetDisetujui != null && Number.isFinite(Number(r.pk.targetDisetujui))
      ? String(r.pk.targetDisetujui)
      : ''
  adminStatus.value = String(
    r?.pk?.status ?? (r?.status && r.status !== 'empty' ? r.status : 'proposed'),
  )
  const bl = r?.baseline ?? r?.pk?.baselineNilai
  adminBaseline.value =
    bl != null && Number.isFinite(Number(bl)) ? String(bl) : ''
})

const canAdminDeletePk = computed(() => {
  const r = selectedRow.value
  if (!r) return false
  return r.status !== 'empty' && r.status != null
})

watch(tahun, () => {
  selectedRow.value = null
  refresh()
  refreshPk()
})

function selectRow(row: VerifikatorPkQueueRow) {
  selectedRow.value = row
}

/** Label status ringkas di tabel (tanpa nama unit — unit sudah di filter/kolom terpisah). */
function statusTableLabel(row: VerifikatorPkQueueRow): string {
  switch (row.status) {
    case 'approved':
      return 'Disetujui'
    case 'proposed':
      return 'Diusulkan'
    case 'rejected':
      return 'Ditolak'
    case 'draft':
      return 'Draft'
    default:
      return 'Belum diusulkan'
  }
}

function pillClass(status: string) {
  if (status === 'proposed') return 'pill-warn'
  if (status === 'approved') return 'pill-ok'
  if (status === 'rejected') return 'pill-bad'
  return 'pill-muted'
}

function resolveRowUnitKerjaId(r: VerifikatorPkQueueRow): number | null {
  if (r.unitKerjaId != null && Number.isFinite(r.unitKerjaId) && r.unitKerjaId > 0) return r.unitKerjaId
  const pk = pkByIndikatorId.value.get(r.indikatorStrategisId)
  if (pk?.unitKerjaId != null && Number.isFinite(pk.unitKerjaId) && pk.unitKerjaId > 0) return pk.unitKerjaId
  return resolveUnitKerjaIdFromLabel(r.unitKerja, unitDirectory.value ?? [])
}

async function saveAdminPk() {
  const r = selectedRow.value
  if (!r) return
  const unitKerjaId = resolveRowUnitKerjaId(r)
  if (unitKerjaId == null) {
    toast.error('Data unit', 'Unit kerja tidak ditemukan.')
    return
  }
  const targetUsulan = adminTargetPk.value.trim() === '' ? null : Number(adminTargetPk.value)
  if (targetUsulan != null && !Number.isFinite(targetUsulan)) {
    toast.error('Validasi', 'Target PK harus angka.')
    return
  }
  const baselineParsed =
    adminBaseline.value.trim() === '' ? null : Number(adminBaseline.value)
  const body = buildStrategisPkApiBody(
    {
      ssId: r.sasaranStrategisId,
      unitKerjaId,
      recordId: r.indikatorStrategisId,
      indikatorStrategisId: r.indikatorStrategisId,
    },
    Number(tahun.value),
    {
      targetUsulan,
      linkReferensi: workingPaperUrl.value.trim(),
      baselineNilai:
        baselineParsed != null && Number.isFinite(baselineParsed) ? baselineParsed : r.baseline ?? null,
    },
  )
  if (!body) {
    toast.error('Validasi', 'Data indikator / SS tidak lengkap.')
    return
  }
  const targetDisetujui =
    adminTargetDisetujui.value.trim() === '' ? null : Number(adminTargetDisetujui.value)
  const wasNew = r.status === 'empty'
  if (!wasNew && r.status && r.status !== 'empty') {
    const label =
      r.status === 'proposed'
        ? 'Diusulkan'
        : r.status === 'approved'
          ? 'Disetujui'
          : r.status === 'draft'
            ? 'Draft'
            : r.status === 'rejected'
              ? 'Ditolak'
              : r.status
    const ok = await confirm.ask({
      eyebrow: 'Perhatian',
      title: 'Ganti usulan yang sudah ada?',
      message: `Unit ini sudah punya usulan PK (status: ${label}). Perubahan akan tampil sama di layar unit dan verifikator.`,
      hint: 'Sasaran Strategis · bantuan manual Super Admin.',
      confirmText: 'Ya, simpan perubahan',
      variant: 'primary',
    })
    if (!ok) return
  }
  acting.value = true
  try {
    await apiAdminSaveStrategisPk({
      ...body,
      status: adminStatus.value,
      targetDisetujui: Number.isFinite(targetDisetujui as number) ? targetDisetujui : null,
    })
    await refreshPk()
    refresh()
    toast.success(
      wasNew ? 'Ditambahkan' : 'Tersimpan',
      wasNew ? 'Usulan PK ditambahkan atas nama unit.' : 'Usulan PK diperbarui.',
    )
    selectedRow.value = null
  } catch (err: unknown) {
    toast.error('Gagal menyimpan', err instanceof Error ? err.message : 'Coba lagi.')
  } finally {
    acting.value = false
  }
}

async function deleteAdminPk() {
  const r = selectedRow.value
  if (!r) return
  const unitKerjaId = resolveRowUnitKerjaId(r)
  if (unitKerjaId == null) {
    toast.error('Data unit', 'Unit kerja tidak ditemukan.')
    return
  }
  const ok = await confirm.ask({
    eyebrow: 'Hapus data',
    title: 'Hapus usulan Target PK?',
    message: `${r.kodeIk} · ${r.indikatorNama}`,
    hint: `Sasaran Strategis · ${r.unitKerja} · tahun ${tahun.value}. Usulan dihapus dari database.`,
    confirmText: 'Ya, hapus usulan',
    variant: 'danger',
  })
  if (!ok) return
  acting.value = true
  try {
    await apiDeleteStrategisPk({
      indikatorStrategisId: r.indikatorStrategisId,
      pkUsulanId: r.pk?.pkUsulanId ?? undefined,
      unitKerjaId,
      tahun: Number(tahun.value),
    })
    await refreshPk()
    refresh()
    toast.success('Dihapus', 'Usulan PK dihapus.')
    selectedRow.value = null
  } catch (err: unknown) {
    toast.error('Gagal hapus', err instanceof Error ? err.message : 'Coba lagi.')
  } finally {
    acting.value = false
  }
}

async function approve() {
  const r = selectedRow.value
  if (!r) return
  const unitKerjaId = resolveRowUnitKerjaId(r)
  if (unitKerjaId == null) {
    toast.error('Data unit', 'unitKerjaId tidak ditemukan — muat ulang halaman atau pastikan usulan ada di database.')
    return
  }
  if (!PERENCANAAN_SS_PK_APPROVE_API) {
    toast.info(
      'Integrasi persetujuan',
      'Hubungkan PERENCANAAN_SS_PK_APPROVE_API — setelah acc, Target PK masuk database.',
    )
    return
  }
  acting.value = true
  try {
    await approvePkUsulan(r.indikatorStrategisId, Number(tahun.value), unitKerjaId)
    await refreshPk()
    toast.success('Disetujui', 'Target PK resmi tersimpan.')
    selectedRow.value = null
  } catch (e: unknown) {
    toast.error('Gagal', e instanceof Error ? e.message : 'Tidak dapat menyetujui.')
  } finally {
    acting.value = false
  }
}

async function reject() {
  const r = selectedRow.value
  if (!r) return
  const unitKerjaId = resolveRowUnitKerjaId(r)
  if (unitKerjaId == null) {
    toast.error('Data unit', 'unitKerjaId tidak ditemukan — muat ulang halaman atau pastikan usulan ada di database.')
    return
  }
  if (!catatan.value.trim()) {
    toast.error('Catatan wajib', 'Isi catatan saat menolak usulan.')
    return
  }
  if (!PERENCANAAN_SS_PK_APPROVE_API) {
    toast.info('Integrasi penolakan', 'Hubungkan PERENCANAAN_SS_PK_APPROVE_API di backend.')
    return
  }
  acting.value = true
  try {
    await rejectPkUsulan(r.indikatorStrategisId, Number(tahun.value), catatan.value, unitKerjaId)
    await refreshPk()
    toast.success('Ditolak', 'Unit dapat revisi jika input dibuka.')
    selectedRow.value = null
  } catch (e: unknown) {
    toast.error('Gagal', e instanceof Error ? e.message : 'Tidak dapat menolak.')
  } finally {
    acting.value = false
  }
}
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
  letter-spacing: 0.06em;
  color: #64748b;
}
.vk-title {
  margin: 0.25rem 0 0;
  font-size: 1.375rem;
  font-weight: 700;
  color: #0f172a;
}
.vk-sub {
  margin: 0.5rem 0 0;
  max-width: 40rem;
  font-size: 0.8125rem;
  color: #64748b;
  line-height: 1.5;
}
.vk-unit-context {
  margin: 0.5rem 0 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #2663a3;
}
.vk-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0.75rem;
}
@media (max-width: 768px) {
  .vk-stats {
    grid-template-columns: repeat(2, 1fr);
  }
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
  color: #0f172a;
}
.vk-stat-ok {
  color: #047857;
}
.vk-stat-bad {
  color: #b91c1c;
}
.vk-main {
  display: grid;
  grid-template-columns: 1fr;
  gap: 1rem;
  align-items: start;
}
.vk-main.has-panel {
  grid-template-columns: minmax(0, 1.4fr) minmax(280px, 0.9fr);
}
@media (max-width: 1024px) {
  .vk-main.has-panel {
    grid-template-columns: 1fr;
  }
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
.vk-toolbar--sa-pk {
  flex-direction: column;
  flex-wrap: nowrap;
  align-items: stretch;
  gap: 0.55rem;
  padding: 0.65rem 0.75rem 0.75rem;
}
.vk-toolbar-sa-add {
  align-self: flex-end;
  flex-shrink: 0;
}
.vk-toolbar-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  width: 100%;
  min-width: 0;
}
.vk-toolbar--sa-pk .vk-toolbar-filters {
  padding-top: 0.55rem;
  border-top: 1px solid #e2e8f0;
}
.vk-toolbar--sa-pk .vk-expand-btns {
  margin-left: auto;
}
.vk-search {
  flex: 1;
  min-width: 10rem;
  padding: 0.45rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vk-select {
  padding: 0.45rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vk-year-dd,
.vk-unit-dd {
  min-width: 7rem;
}
.vk-queue-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  cursor: pointer;
  white-space: nowrap;
}
.vk-expand-btns {
  display: flex;
  gap: 0.35rem;
  margin-left: auto;
}
.vk-accordion {
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.ss-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  overflow: hidden;
  background: #fff;
}
.ss-card-header {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.65rem 0.75rem;
  border: none;
  background: #f8fafc;
  cursor: pointer;
  text-align: left;
}
.ss-card.is-open .ss-chevron {
  transform: rotate(180deg);
}
.ss-chevron {
  flex-shrink: 0;
  margin-top: 0.15rem;
  color: #64748b;
  transition: transform 0.15s ease;
}
.ss-card-head-inner {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.kode-badge {
  font-size: 0.6875rem;
  font-weight: 800;
  font-family: ui-monospace, monospace;
  color: #2663a3;
  background: #eff6ff;
  padding: 0.15rem 0.45rem;
  border-radius: 0.35rem;
}
.ss-title {
  flex: 1;
  min-width: 8rem;
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #0f172a;
  line-height: 1.35;
}
.count-badge {
  font-size: 0.625rem;
  font-weight: 700;
  color: #64748b;
  background: #e2e8f0;
  padding: 0.2rem 0.45rem;
  border-radius: 999px;
}
.ss-card-body {
  border-top: 1px solid #e2e8f0;
}
.ss-unit-locks {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 1rem;
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid #e2e8f0;
  background: #fafbfc;
}
.ss-unit-lock {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
}
.ss-unit-lock-label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
}
.vk-unit-context-lock {
  margin-left: 0.5rem;
  vertical-align: middle;
}
.vk-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.vk-table thead {
  background: linear-gradient(
    180deg,
    var(--sv-brand-800, #1d5691) 0%,
    var(--sv-brand-900, #164a7a) 100%
  );
}
.vk-table th {
  padding: 0.55rem 0.65rem;
  text-align: center;
  vertical-align: middle;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #f8fafc;
  border-bottom: 2px solid var(--sv-brand-600, #2663a3);
}
.vk-table th + th {
  border-left: 1px solid rgb(255 255 255 / 0.12);
}
.vk-row {
  cursor: pointer;
  border-bottom: 1px solid #f1f5f9;
}
.vk-row:hover {
  background: #f8fafc;
}
.vk-row.is-selected {
  background: #eff6ff;
}
.vk-row td {
  padding: 0.65rem;
  vertical-align: middle;
}
.num {
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  color: #334155;
}
.col-no {
  width: 2.25rem;
  text-align: center;
  color: #64748b;
  font-size: 0.75rem;
  font-weight: 600;
}
.col-kode {
  width: 5.5rem;
  white-space: nowrap;
}
.col-ind {
  min-width: 12rem;
  max-width: 28rem;
  text-align: left;
}
.vk-table th.col-ind {
  text-align: center;
}
.vk-row .col-no,
.vk-row .col-kode,
.vk-row .col-unit,
.vk-row .col-num,
.vk-row .col-status,
.vk-row .col-input {
  text-align: center;
}
.ind-title {
  text-align: left;
}
.col-unit {
  min-width: 8rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #334155;
}
.col-num {
  text-align: center;
  white-space: nowrap;
}
.col-status {
  white-space: nowrap;
}
.col-input {
  width: 3.25rem;
}
.ik-pill {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #0f766e;
  background: #ecfdf5;
  border: 1px solid #99f6e4;
  padding: 0.15rem 0.45rem;
  border-radius: 0.35rem;
  line-height: 1.35;
}
.ik-pill--sm {
  font-size: 0.625rem;
  padding: 0.1rem 0.4rem;
}
.ind-title {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.4;
  color: #334155;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.vk-review-kode {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
}
.vk-review-ss {
  font-size: 0.625rem;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.pill {
  display: inline-block;
  font-size: 0.625rem;
  font-weight: 600;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
}
.pill-warn {
  background: #fffbeb;
  color: #b45309;
}
.pill-ok {
  background: #ecfdf5;
  color: #047857;
}
.pill-bad {
  background: #fef2f2;
  color: #b91c1c;
}
.pill-muted {
  background: #f1f5f9;
  color: #64748b;
}
.vk-review-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  position: sticky;
  top: 1rem;
}
.vk-review-head {
  position: relative;
  padding: 1rem;
  border-bottom: 1px solid #e2e8f0;
  background: #f8fafc;
}
.vk-close {
  position: absolute;
  top: 0.5rem;
  right: 0.5rem;
  border: none;
  background: none;
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
  color: #94a3b8;
}
.vk-review-body {
  padding: 1rem;
}
.field-label {
  display: block;
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 0.35rem;
}
.field-input {
  width: 100%;
  padding: 0.5rem 0.65rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.field-hint {
  margin: 0.35rem 0 0;
  font-size: 0.6875rem;
  color: #94a3b8;
}
.ref-box {
  padding: 0.5rem;
  border: 1px dashed #e2e8f0;
  border-radius: 0.5rem;
  text-align: center;
}
.history-list {
  margin: 0;
  padding-left: 1.1rem;
  font-size: 0.75rem;
  color: #475569;
}
.vk-btn-outline,
.vk-btn-approve,
.vk-btn-reject,
.vk-btn-xs {
  font-size: 0.8125rem;
  font-weight: 600;
  padding: 0.5rem 0.85rem;
  border-radius: 0.5rem;
  cursor: pointer;
  border: 1px solid #e2e8f0;
  background: #fff;
}
.vk-btn-approve {
  background: #047857;
  color: #fff;
  border-color: transparent;
}
.vk-btn-reject {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fff;
}
.vk-btn-xs {
  font-size: 0.75rem;
  padding: 0.35rem 0.55rem;
}
.vk-btn-add-usulan {
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.45rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #2663a3;
  background: #2663a3;
  color: #fff;
  cursor: pointer;
  white-space: nowrap;
}
.vk-btn-add-usulan:hover {
  background: #1e4f82;
}
.bl-src {
  display: block;
  margin-top: 0.15rem;
  font-size: 0.5625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.bl-src--manual {
  color: #7c3aed;
}
.bl-src--pm {
  color: #0d9488;
}
</style>
