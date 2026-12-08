<template>
  <article class="unit-card" :class="{ 'is-open': open }">
    <div class="unit-card-header-row">
      <button type="button" class="unit-card-header" @click="open = !open">
        <span class="unit-chevron" aria-hidden="true"><IconChevronDown :size="20" stroke-width="2" /></span>
        <span class="unit-icon" aria-hidden="true"><IconBuilding :size="20" stroke-width="1.5" /></span>
        <div class="unit-head-text">
          <p class="unit-name">{{ group.unitLabel }}</p>
          <p class="unit-meta">
            {{ indicatorCount }} indikator · {{ sasaranCount }} sasaran · {{ triwulanLabel }}
          </p>
        </div>
        <div class="unit-head-kpi" @click.stop>
          <span v-if="menunggu > 0" class="mp-badge mp-badge--wait">{{ menunggu }} menunggu</span>
          <span v-if="revisi > 0" class="mp-badge mp-badge--rev">{{ revisi }} revisi</span>
          <div class="mp-prog-wrap">
            <span class="mp-mu">{{ disetujui }}/{{ indicatorCount }} disetujui</span>
            <div class="mp-prog"><i :style="{ width: `${progressPct}%` }" /></div>
          </div>
        </div>
      </button>
      <VerifikatorInputLockButton
        v-if="!readOnly"
        lock-scope="unit"
        :unit-label="group.unitLabel"
        :open="unitOpen"
        class="unit-lock"
        @update:open="onUnitLock"
      />
    </div>
    <div v-if="open" class="unit-card-body">
      <div v-if="multiSasaran" class="mp-sasaran-bar">
        <span class="mp-mu">{{ visibleSections.length }} sasaran · {{ indicatorCount }} indikator</span>
        <div class="mp-sasaran-actions">
          <button type="button" class="mp-link-btn" @click.stop="expandAllSasaran">Buka semua sasaran</button>
          <button type="button" class="mp-link-btn" @click.stop="collapseAllSasaran">Tutup semua sasaran</button>
        </div>
      </div>

      <template v-for="(section, si) in visibleSections" :key="section.sectionKey">
        <div
          v-if="multiSasaran"
          class="mp-sasaran"
          :class="{ 'is-open': sasaranOpen(section.sectionKey) }"
        >
          <button type="button" class="mp-sasaran-head" @click.stop="toggleSasaran(section.sectionKey)">
            <span class="unit-chevron unit-chevron--sm" aria-hidden="true"><IconChevronDown :size="16" stroke-width="2" /></span>
            <span class="vut-kode">{{ section.sasaranKode }}</span>
            <span class="vut-sasaran">{{ section.sasaranTitle }}</span>
            <span class="mp-mu">{{ section.indicators.length }} indikator</span>
            <span v-if="menungguInSection(section) > 0" class="mp-badge mp-badge--wait">
              {{ menungguInSection(section) }} menunggu
            </span>
          </button>
          <div v-show="sasaranOpen(section.sectionKey)" class="mp-table-wrap">
            <table class="vut-table">
              <colgroup>
                <col v-if="bulkSelectEnabled" class="w-chk" />
                <col class="w-no" />
                <col class="w-kode" />
                <col class="w-ind" />
                <col class="w-num" />
                <col class="w-num" />
                <col class="w-cap" />
                <col class="w-tw" />
                <col class="w-st" />
                <col class="w-act" />
                <col v-if="!readOnly" class="w-input" />
              </colgroup>
              <thead>
                <tr>
                  <th
                    v-if="bulkSelectEnabled"
                    class="w-chk"
                    scope="col"
                    title="Opsional — setuju massal via bilah di atas"
                  >
                    ✓
                  </th>
                  <th class="col-no" scope="col">No</th>
                  <th class="col-kode" scope="col">Kode</th>
                  <th class="col-ind mp-th-ind" scope="col">
                    <span class="th-stack th-stack--left"><span>Indikator</span><span>kinerja</span></span>
                  </th>
                  <th class="col-num" scope="col">
                    <span class="th-stack"><span>Target</span><span>Renstra</span></span>
                  </th>
                  <th class="col-num" scope="col">
                    <span class="th-stack"><span>Target</span><span>PK</span></span>
                  </th>
                  <th class="col-cap" scope="col">
                    <span class="th-stack"><span>Capaian</span><span>{{ triwulanShort }}</span></span>
                  </th>
                  <th class="col-tw" scope="col">
                    <span class="th-stack"><span>Progres</span><span>TW</span></span>
                  </th>
                  <th class="col-status" scope="col">Status</th>
                  <th class="col-act" scope="col">Aksi</th>
                  <th v-if="!readOnly" class="col-input" scope="col">Input</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(line, li) in section.indicators" :key="line.lineKey">
                  <td v-if="bulkSelectEnabled">
                    <input
                      v-if="isPending(line)"
                      type="checkbox"
                      :checked="selected.has(selKey(line))"
                      @change="toggleSel(line, ($event.target as HTMLInputElement).checked)"
                    />
                  </td>
                  <td class="col-no">{{ li + 1 }}</td>
                  <td><span class="ik-pill">{{ line.kodeIk }}</span></td>
                  <td class="col-ind mp-ind">{{ line.indikatorLabel }}</td>
                  <td>{{ line.targetRenstraDisplay }}</td>
                  <td><b>{{ line.targetPkDisplay }}</b></td>
                  <td>
                    <template v-if="activeRow(line)">
                      <b>{{ activeRow(line)!.realisasiDisplay }}</b>
                      <div v-if="activeRow(line)!.status !== 'belum'" class="mp-pct-stack">
                        <span class="mp-pct">{{ activeRow(line)!.capaianPct }}% <em>PK</em></span>
                        <span class="mp-pct mp-pct--rs">
                          <template v-if="activeRow(line)!.capaianPctRenstra != null">
                            {{ activeRow(line)!.capaianPctRenstra }}% <em>Renstra</em>
                          </template>
                          <template v-else>— <em>Renstra</em></template>
                        </span>
                      </div>
                      <span v-else class="mp-mu">—</span>
                    </template>
                    <span v-else class="mp-mu">—</span>
                  </td>
                  <td>
                    <span class="mp-dots" :title="'Status per triwulan'">
                      <span
                        v-for="cell in line.twCells"
                        :key="cell.tw"
                        class="mp-dot"
                        :class="[dotClass(cell), { 'is-cur': cell.tw === activeTw }]"
                        :title="`${twShort[cell.tw]}: ${dotTitle(cell)}`"
                      />
                    </span>
                  </td>
                  <td>
                    <span
                      v-if="activeRow(line)"
                      class="mp-badge"
                      :class="badgeClass(activeRow(line)!.status)"
                      :title="activeRow(line)!.statusLabel"
                    >
                      {{ statusShort(activeRow(line)!.statusLabel) }}
                    </span>
                    <span v-else class="mp-badge mp-badge--kosong">Belum</span>
                  </td>
                  <td class="col-act">
                    <div class="mp-act">
                      <button
                        type="button"
                        class="mp-btn"
                        :class="actionBtnClass(line)"
                        :disabled="!canOpen(line)"
                        :title="
                          readOnly && isSuperAdmin
                            ? 'Buka detail · edit/hapus tersedia di panel'
                            : undefined
                        "
                        @click="openRow(line)"
                      >
                        {{ actionButtonLabel(line) }}
                      </button>
                    </div>
                  </td>
                  <td v-if="!readOnly" class="col-input" @click.stop>
                    <VerifikatorInputLockButton
                      lock-scope="indikator"
                      :open="indikatorOpen(line)"
                      :icon-size="16"
                      @update:open="(v) => onIndikatorLock(line, v)"
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div v-else class="mp-table-wrap">
          <table class="vut-table">
            <colgroup>
              <col v-if="bulkSelectEnabled" class="w-chk" />
              <col class="w-no" />
              <col class="w-kode" />
              <col class="w-ind" />
              <col class="w-num" />
              <col class="w-num" />
              <col class="w-cap" />
              <col class="w-tw" />
              <col class="w-st" />
              <col class="w-act" />
              <col v-if="!readOnly" class="w-input" />
            </colgroup>
            <thead>
              <tr>
                <th
                  v-if="bulkSelectEnabled"
                  class="w-chk"
                  scope="col"
                  title="Opsional — setuju massal via bilah di atas"
                >
                  ✓
                </th>
                <th class="col-no" scope="col">No</th>
                <th class="col-kode" scope="col">Kode</th>
                <th class="col-ind mp-th-ind" scope="col">
                  <span class="th-stack th-stack--left"><span>Indikator</span><span>kinerja</span></span>
                </th>
                <th class="col-num" scope="col">
                  <span class="th-stack"><span>Target</span><span>Renstra</span></span>
                </th>
                <th class="col-num" scope="col">
                  <span class="th-stack"><span>Target</span><span>PK</span></span>
                </th>
                <th class="col-cap" scope="col">
                  <span class="th-stack"><span>Capaian</span><span>{{ triwulanShort }}</span></span>
                </th>
                <th class="col-tw" scope="col">
                  <span class="th-stack"><span>Progres</span><span>TW</span></span>
                </th>
                <th class="col-status" scope="col">Status</th>
                <th class="col-act" scope="col">Aksi</th>
                <th v-if="!readOnly" class="col-input" scope="col">Input</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="si === 0 && visibleSections.length === 1" class="vut-section-row">
                <td :colspan="tableColspan">
                  <span class="vut-kode">{{ section.sasaranKode }}</span>
                  <span class="vut-sasaran">{{ section.sasaranTitle }}</span>
                </td>
              </tr>
              <tr v-for="(line, li) in section.indicators" :key="line.lineKey">
                <td v-if="bulkSelectEnabled">
                  <input
                    v-if="isPending(line)"
                    type="checkbox"
                    :checked="selected.has(selKey(line))"
                    @change="toggleSel(line, ($event.target as HTMLInputElement).checked)"
                  />
                </td>
                <td class="col-no">{{ li + 1 }}</td>
                <td><span class="ik-pill">{{ line.kodeIk }}</span></td>
                <td class="col-ind mp-ind">{{ line.indikatorLabel }}</td>
                <td>{{ line.targetRenstraDisplay }}</td>
                <td><b>{{ line.targetPkDisplay }}</b></td>
                <td>
                  <template v-if="activeRow(line)">
                    <b>{{ activeRow(line)!.realisasiDisplay }}</b>
                    <div v-if="activeRow(line)!.status !== 'belum'" class="mp-pct-stack">
                      <span class="mp-pct">{{ activeRow(line)!.capaianPct }}% <em>PK</em></span>
                      <span class="mp-pct mp-pct--rs">
                        <template v-if="activeRow(line)!.capaianPctRenstra != null">
                          {{ activeRow(line)!.capaianPctRenstra }}% <em>Renstra</em>
                        </template>
                        <template v-else>— <em>Renstra</em></template>
                      </span>
                    </div>
                    <span v-else class="mp-mu">—</span>
                  </template>
                  <span v-else class="mp-mu">—</span>
                </td>
                <td>
                  <span class="mp-dots" :title="'Status per triwulan'">
                    <span
                      v-for="cell in line.twCells"
                      :key="cell.tw"
                      class="mp-dot"
                      :class="[dotClass(cell), { 'is-cur': cell.tw === activeTw }]"
                      :title="`${twShort[cell.tw]}: ${dotTitle(cell)}`"
                    />
                  </span>
                </td>
                <td>
                  <span
                    v-if="activeRow(line)"
                    class="mp-badge"
                    :class="badgeClass(activeRow(line)!.status)"
                    :title="activeRow(line)!.statusLabel"
                  >
                    {{ statusShort(activeRow(line)!.statusLabel) }}
                  </span>
                  <span v-else class="mp-badge mp-badge--kosong">Belum</span>
                </td>
                <td class="col-act">
                  <div class="mp-act">
                    <button
                      type="button"
                      class="mp-btn"
                      :class="actionBtnClass(line)"
                      :disabled="!canOpen(line)"
                      :title="
                        readOnly && isSuperAdmin
                          ? 'Buka detail · edit/hapus tersedia di panel'
                          : undefined
                      "
                      @click="openRow(line)"
                    >
                      {{ actionButtonLabel(line) }}
                    </button>
                  </div>
                </td>
                <td v-if="!readOnly" class="col-input" @click.stop>
                  <VerifikatorInputLockButton
                    lock-scope="indikator"
                    :open="indikatorOpen(line)"
                    :icon-size="16"
                    @update:open="(v) => onIndikatorLock(line, v)"
                  />
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </template>
    </div>
  </article>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { VerifikatorPemantauanSasaranSection } from '@/utils/verifikatorPemantauanKegiatanTable'
import { IconBuilding, IconChevronDown } from '@tabler/icons-vue'
import VerifikatorInputLockButton from '@/components/verifikator/VerifikatorInputLockButton.vue'
import type { LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import type { VerifikatorLaporanRow, VerifikatorLaporanStatusBucket } from '@/utils/verifikatorLaporanRows'
import type { VerifikatorLaporanUnitGroup } from '@/utils/verifikatorLaporanRows'
import {
  buildPemantauanKegiatanRekapSections,
  type VerifikatorPemantauanIndicatorLine,
  type VerifikatorPemantauanTwCell,
} from '@/utils/verifikatorPemantauanKegiatanTable'
const props = defineProps<{
  group: VerifikatorLaporanUnitGroup
  activeTw: LaporanTriwulan
  triwulanLabel: string
  selected: Set<string>
  unitOpen: boolean
  indikatorOpen: (line: VerifikatorPemantauanIndicatorLine) => boolean
  filterIndicator?: (line: VerifikatorPemantauanIndicatorLine) => boolean
  defaultOpen?: boolean
  /** Kolom centang hanya saat ada antrian menunggu (setuju massal). */
  bulkSelectEnabled?: boolean
  readOnly?: boolean
  /** Is user Super Admin (can edit/delete) */
  isSuperAdmin?: boolean
}>()

const tableColspan = computed(() => 10 + (props.bulkSelectEnabled ? 1 : 0) - (props.readOnly ? 1 : 0))

// DEBUG: Log props to verify they are passed correctly
console.log('[VerifikatorPemantauanKegiatanUnitAccordion] Props:', {
  readOnly: props.readOnly,
  isSuperAdmin: props.isSuperAdmin,
  group: props.group.unitLabel,
})

const emit = defineEmits<{
  'update:selected': [value: Set<string>]
  review: [row: VerifikatorLaporanRow]
  'unit-lock': [open: boolean]
  'indikator-lock': [line: VerifikatorPemantauanIndicatorLine, open: boolean]
}>()

const open = ref(props.defaultOpen ?? false)

function actionButtonLabel(line: VerifikatorPemantauanIndicatorLine): string {
  if (!props.readOnly && isPending(line)) return 'Tinjau'
  if (props.readOnly && props.isSuperAdmin) return 'Kelola'
  return 'Lihat'
}

function actionBtnClass(line: VerifikatorPemantauanIndicatorLine): Record<string, boolean> {
  if (props.readOnly && props.isSuperAdmin) return { 'mp-btn--sa': true }
  if (!props.readOnly && isPending(line)) return { 'mp-btn--pri': true }
  return {}
}

const twShort: Record<LaporanTriwulan, string> = {
  I: 'TW1',
  II: 'TW2',
  III: 'TW3',
  IV: 'TW4',
}

const triwulanShort = computed(() => twShort[props.activeTw])

const sections = computed(() => buildPemantauanKegiatanRekapSections(props.group.rows))

const visibleSections = computed(() => {
  const fn = props.filterIndicator
  if (!fn) return sections.value
  return sections.value
    .map((s) => ({
      ...s,
      indicators: s.indicators.filter(fn),
    }))
    .filter((s) => s.indicators.length > 0)
})

const indicatorCount = computed(() =>
  sections.value.reduce((n, s) => n + s.indicators.length, 0),
)

const sasaranCount = computed(() => sections.value.length)

const multiSasaran = computed(() => visibleSections.value.length > 1)
const openSasaranKeys = ref<Set<string>>(new Set())

watch(
  () =>
    [
      open.value,
      visibleSections.value.map((s) => s.sectionKey).join('\u0001'),
    ] as const,
  () => {
    if (!open.value || !multiSasaran.value) {
      openSasaranKeys.value = new Set()
      return
    }
    if (!openSasaranKeys.value.size) seedSasaranOpen()
  },
  { immediate: true },
)

function seedSasaranOpen() {
  const next = new Set<string>()
  for (const s of visibleSections.value) {
    if (menungguInSection(s) > 0) next.add(s.sectionKey)
  }
  if (!next.size) {
    visibleSections.value.slice(0, 2).forEach((s) => next.add(s.sectionKey))
  }
  openSasaranKeys.value = next
}

function sasaranOpen(key: string) {
  return openSasaranKeys.value.has(key)
}

function toggleSasaran(key: string) {
  const next = new Set(openSasaranKeys.value)
  if (next.has(key)) next.delete(key)
  else next.add(key)
  openSasaranKeys.value = next
}

function expandAllSasaran() {
  openSasaranKeys.value = new Set(visibleSections.value.map((s) => s.sectionKey))
}

function collapseAllSasaran() {
  openSasaranKeys.value = new Set()
}

function menungguInSection(section: VerifikatorPemantauanSasaranSection) {
  return section.indicators.filter((line) => isPending(line)).length
}

function activeRow(line: VerifikatorPemantauanIndicatorLine) {
  return line.twCells.find((c) => c.tw === props.activeTw)?.row ?? null
}

const menunggu = computed(() => countOnTw('menunggu'))
const revisi = computed(() => countOnTw('ditolak'))
const disetujui = computed(() => countOnTw('disetujui'))

const progressPct = computed(() =>
  indicatorCount.value ? Math.round((disetujui.value / indicatorCount.value) * 100) : 0,
)

function countOnTw(status: VerifikatorLaporanStatusBucket) {
  let n = 0
  for (const s of sections.value) {
    for (const line of s.indicators) {
      const r = activeRow(line)
      if (r?.status === status) n++
    }
  }
  return n
}

function selKey(line: VerifikatorPemantauanIndicatorLine) {
  const r = activeRow(line)
  return r?.rowKey ?? `${line.recordId}:${props.activeTw}`
}

function isPending(line: VerifikatorPemantauanIndicatorLine) {
  return activeRow(line)?.status === 'menunggu'
}

function canOpen(line: VerifikatorPemantauanIndicatorLine) {
  const r = activeRow(line)
  if (!r) return false
  if (props.readOnly) return true
  return r.status !== 'belum' || r.laporanStatus != null
}

function toggleSel(line: VerifikatorPemantauanIndicatorLine, on: boolean) {
  const key = selKey(line)
  const next = new Set(props.selected)
  if (on) next.add(key)
  else next.delete(key)
  emit('update:selected', next)
}

function openRow(line: VerifikatorPemantauanIndicatorLine) {
  const r = activeRow(line)
  if (r) emit('review', r)
}

function onUnitLock(v: boolean) {
  emit('unit-lock', v)
}

function onIndikatorLock(line: VerifikatorPemantauanIndicatorLine, v: boolean) {
  emit('indikator-lock', line, v)
}

function dotClass(cell: VerifikatorPemantauanTwCell) {
  const r = cell.row
  if (!r || r.status === 'belum') return ''
  if (r.status === 'menunggu') return 'st-A'
  if (r.status === 'ditolak') return 'st-R'
  if (r.status === 'disetujui') return 'st-S'
  return 'st-D'
}

function dotTitle(cell: VerifikatorPemantauanTwCell) {
  if (!cell.row) return 'Belum dibuka'
  return `${cell.row.statusLabel}`
}

function badgeClass(s: VerifikatorLaporanStatusBucket) {
  if (s === 'menunggu') return 'mp-badge--wait'
  if (s === 'ditolak') return 'mp-badge--rev'
  if (s === 'disetujui') return 'mp-badge--ok'
  if (s === 'draft') return 'mp-badge--draft'
  return 'mp-badge--kosong'
}

function statusShort(label: string) {
  if (label === 'Belum dilaporkan') return 'Belum'
  if (label.includes('menunggu')) return 'Menunggu'
  if (label === 'Ditolak') return 'Revisi'
  if (label === 'Disetujui') return 'Disetujui'
  if (label.length > 14) return `${label.slice(0, 13)}…`
  return label
}
</script>

<style scoped>
/* Sama pola kartu unit seperti halaman Perencanaan (verifikator). */
.unit-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  overflow: hidden;
  background: #fff;
  width: 100%;
  max-width: 100%;
  box-sizing: border-box;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.04);
}
.unit-card-header-row {
  display: flex;
  align-items: stretch;
  gap: 0;
  border-left: 4px solid #2663a3;
  background: linear-gradient(90deg, #f8fafc 0%, #fff 100%);
}
.unit-lock {
  flex-shrink: 0;
  align-self: center;
  margin-right: 0.65rem;
}
.unit-card-header {
  flex: 1;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.65rem;
  padding: 0.85rem 1rem;
  border: none;
  background: transparent;
  cursor: pointer;
  text-align: left;
  font: inherit;
  min-width: 0;
}
.unit-card.is-open .unit-chevron {
  transform: rotate(180deg);
}
.unit-chevron {
  flex-shrink: 0;
  color: #64748b;
  transition: transform 0.15s ease;
  display: flex;
}
.unit-chevron--sm {
  margin-right: 0.15rem;
}
.mp-sasaran.is-open .unit-chevron--sm {
  transform: rotate(180deg);
}
.mp-sasaran:not(.is-open) .unit-chevron--sm {
  transform: rotate(-90deg);
}
.unit-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  background: #eff6ff;
  color: #2663a3;
}
.unit-head-text {
  flex: 1;
  min-width: 0;
}
.unit-name {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.3;
}
.unit-meta {
  margin: 0.15rem 0 0;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
  letter-spacing: 0.03em;
}
.unit-head-kpi {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  margin-left: auto;
}
.mp-mu {
  color: #64748b;
  font-size: 0.75rem;
}
.mp-pct-stack {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  margin-top: 0.15rem;
}
.mp-pct {
  font-size: 0.6875rem;
  line-height: 1.25;
  color: #475569;
  font-variant-numeric: tabular-nums;
}
.mp-pct em {
  font-style: normal;
  font-weight: 600;
  font-size: 0.625rem;
  color: #94a3b8;
}
.mp-pct--rs {
  color: #64748b;
}
.unit-card-body {
  border-top: 1px solid #e2e8f0;
  padding: 0.35rem 0.35rem 0.75rem;
  min-width: 0;
  background: #fff;
  overflow-x: visible;
}
.mp-prog-wrap {
  width: 110px;
}
.mp-prog {
  height: 6px;
  background: var(--mp-gyb, #eceff4);
  border-radius: 4px;
  overflow: hidden;
  margin-top: 2px;
}
.mp-prog i {
  display: block;
  height: 100%;
  background: var(--mp-ok, #0f7a4a);
}
.mp-badge {
  display: inline-block;
  padding: 0.2rem 0.5rem;
  border-radius: 999px;
  font-size: 0.625rem;
  font-weight: 600;
  white-space: normal;
  line-height: 1.25;
  max-width: 100%;
}
.mp-badge--wait {
  background: #e5eefc;
  color: #1d5fc4;
}
.mp-badge--rev {
  background: #fde7ea;
  color: #b42335;
}
.mp-badge--ok {
  background: #e2f5ea;
  color: #0f7a4a;
}
.mp-badge--draft,
.mp-badge--kosong {
  background: #eceff4;
  color: #6a7488;
}
.mp-sasaran-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 0.25rem 0.35rem 0.5rem;
  background: #fff;
}
.mp-sasaran-actions {
  display: flex;
  gap: 12px;
  flex-wrap: wrap;
}
.mp-link-btn {
  border: none;
  background: none;
  padding: 0;
  font-size: 12px;
  font-weight: 600;
  color: var(--mp-nv, #1c4b7d);
  cursor: pointer;
  text-decoration: underline;
  text-underline-offset: 2px;
}
.mp-sasaran {
  margin-bottom: 0.35rem;
}
.mp-sasaran-head {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.5rem;
  width: 100%;
  padding: 0.5rem 0.65rem;
  text-align: left;
  border: none;
  background: linear-gradient(90deg, #f3f8fc 0%, #fff 100%);
  cursor: pointer;
  font: inherit;
  color: #334155;
}
.mp-sasaran-head .vut-sasaran {
  flex: 1;
  min-width: 8rem;
}
.unit-card.is-open {
  overflow: visible;
}
.mp-table-wrap {
  width: 100%;
  max-width: 100%;
  min-width: 0;
  box-sizing: border-box;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}
.vut-table {
  width: 100%;
  min-width: 56rem;
  border-collapse: collapse;
  font-size: 0.8125rem;
  table-layout: fixed;
}
@media (min-width: 1280px) {
  .vut-table {
    min-width: 0;
    table-layout: auto;
  }
}
.vut-table col.w-chk {
  width: 1.25%;
}
.vut-table col.w-no {
  width: 1.75%;
}
.vut-table col.w-kode {
  width: 7%;
}
.vut-table col.w-ind {
  width: 28%;
}
.vut-table col.w-num {
  width: 6%;
}
.vut-table col.w-cap {
  width: 8%;
}
.vut-table col.w-tw {
  width: 5.5%;
}
.vut-table col.w-st {
  width: 10%;
}
.vut-table col.w-act {
  width: 7.5%;
  min-width: 4.5rem;
}
.vut-table col.w-input {
  width: 5%;
}
.mp-ind {
  margin: 0;
  font-size: 0.75rem;
  line-height: 1.4;
  color: #334155;
  word-break: break-word;
}
.vut-table thead tr {
  background: linear-gradient(180deg, #1d5691 0%, #164a7a 100%);
}
.vut-table th {
  padding: 0.55rem 0.35rem;
  font-size: 0.625rem;
  font-weight: 700;
  line-height: 1.2;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #f8fafc;
  text-align: center;
  vertical-align: middle;
  border-bottom: 2px solid #2663a3;
  background: transparent;
}
.vut-table th.col-ind {
  line-height: 1.15;
}
.th-stack {
  display: inline-flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.05rem;
  line-height: 1.05;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}
.th-stack span {
  display: block;
  white-space: nowrap;
}
.th-stack--left {
  align-items: flex-start;
}
@media (max-width: 1100px) {
  .mp-ind {
    font-size: 0.6875rem;
    line-height: 1.35;
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    overflow: hidden;
  }
}
@media (min-width: 1101px) {
  .mp-ind {
    white-space: normal;
    word-break: break-word;
  }
}
.vut-table th + th {
  border-left: 1px solid rgb(255 255 255 / 0.12);
}
.vut-table th.w-chk {
  padding: 0.4rem 0.05rem;
  color: #f8fafc;
  background: transparent;
}
.vut-table td:first-child {
  padding: 0.4rem 0.05rem;
  text-align: center;
}
.vut-table th.w-chk + th.col-no {
  border-left: none;
}
.vut-table th.col-no {
  padding: 0.5rem 0.05rem;
  color: #f8fafc;
  font-size: 0.625rem;
  font-weight: 700;
  letter-spacing: 0.05em;
}
.vut-table td.col-no {
  padding: 0.45rem 0.05rem;
  text-align: center;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
  white-space: nowrap;
}
.vut-table th.mp-th-ind,
.vut-table td.col-ind {
  text-align: left;
}
.vut-table td {
  padding: 0.55rem 0.35rem;
  border-bottom: 1px solid #f1f5f9;
  color: #334155;
  vertical-align: middle;
  text-align: center;
  font-size: 0.75rem;
}
.vut-table tbody tr:hover td {
  background: #fafbfc;
}
.vut-section-row td {
  padding: 0.5rem 0.65rem;
  background: linear-gradient(90deg, #f3f8fc 0%, #fff 100%);
  border-top: 1px solid #cbdeec;
  border-bottom: 1px solid #cbdeec;
  text-align: left;
}
.vut-kode {
  font-size: 0.6875rem;
  font-weight: 800;
  font-family: ui-monospace, monospace;
  color: #1d5691;
  margin-right: 0.5rem;
}
.vut-sasaran {
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
}
.ik-pill {
  display: inline-block;
  font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #0f766e;
  background: #ecfdf5;
  border: 1px solid #99f6e4;
  padding: 0.12rem 0.4rem;
  border-radius: 0.35rem;
  line-height: 1.35;
  word-break: break-all;
}
.vut-table th.col-act,
.vut-table td.col-act {
  padding: 0.4rem 0.35rem;
  text-align: center;
  vertical-align: middle;
}
.mp-act {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  flex-wrap: nowrap;
  max-width: 100%;
}
.vut-table th.col-input,
.vut-table td.col-input {
  padding: 0.35rem 0.15rem;
  text-align: center;
  overflow: visible;
}
.vut-table td.col-input :deep(button) {
  margin: 0 auto;
}
.mp-dots {
  display: inline-flex;
  gap: 4px;
}
.mp-dot {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  background: #e2e8f0;
  border: none;
}
.mp-dot.st-S {
  background: var(--mp-ok, #0f7a4a);
  border-color: var(--mp-ok, #0f7a4a);
}
.mp-dot.st-A {
  background: var(--mp-bl, #1d5fc4);
  border-color: var(--mp-bl, #1d5fc4);
}
.mp-dot.st-R {
  background: var(--mp-er, #b42335);
  border-color: var(--mp-er, #b42335);
}
.mp-dot.is-cur {
  outline: 2px solid var(--mp-nv, #1c4b7d);
  outline-offset: 1px;
}
.mp-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.3rem 0.55rem;
  min-width: 3.15rem;
  min-height: 1.75rem;
  font-size: 0.6875rem;
  line-height: 1.2;
  border-radius: 0.4rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #334155;
  cursor: pointer;
  font-weight: 600;
  flex-shrink: 0;
  white-space: nowrap;
}
.mp-btn--sa {
  background: #1d5691;
  border-color: #164a7a;
  color: #fff;
  font-weight: 700;
  box-shadow: 0 1px 2px rgb(15 39 67 / 0.2);
}
.mp-btn--sa:hover:not(:disabled) {
  background: #164a7a;
  border-color: #123d66;
}
.mp-btn--pri {
  background: #1d5691;
  border-color: #1d5691;
  color: #fff;
}
.mp-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
</style>
