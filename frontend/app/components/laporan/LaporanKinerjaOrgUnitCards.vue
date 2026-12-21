<template>
  <div class="laporan-org-unit-stack">
    <template v-for="group in groups" :key="group.kelompokId">
      <header
        v-if="showKelompokHeaders && group.units.length"
        class="laporan-org-unit-stack__kelompok"
      >
        <span class="laporan-org-unit-stack__kelompok-badge">{{ group.kelompokShort }}</span>
        <h3 class="laporan-org-unit-stack__kelompok-name">{{ group.kelompokName }}</h3>
        <span class="laporan-org-unit-stack__kelompok-meta">{{ group.units.length }} unit</span>
      </header>

      <article
        v-for="unit in group.units"
        :key="`${group.kelompokId}:${unit.unitKerja}`"
        class="laporan-org-unit-card"
        :class="{
          'is-open': isOpen(unit.unitKerja),
          'laporan-org-unit-card--filled': summaryVariant(unit) === 'ok',
        }"
      >
        <button
          type="button"
          class="laporan-org-unit-card__head"
          @click="toggle(unit.unitKerja)"
        >
          <span class="laporan-org-unit-card__chev" aria-hidden="true">
            <IconChevronDown :size="18" stroke-width="2" />
          </span>
          <span class="laporan-org-unit-card__icon" aria-hidden="true">
            <IconBuilding :size="18" stroke-width="1.5" />
          </span>
          <span class="laporan-org-unit-card__title">{{ unit.unitKerja }}</span>
          <span
            v-if="unitSummary(unit)"
            class="laporan-org-unit-card__summary"
            :class="summaryClass(unit)"
          >{{ unitSummary(unit) }}</span>
        </button>
        <div v-show="isOpen(unit.unitKerja)" class="laporan-org-unit-card__body">
          <slot name="unit" :unit="unit" :group="group" />
        </div>
      </article>
    </template>
  </div>
</template>

<script setup lang="ts">
import { IconBuilding, IconChevronDown } from '@tabler/icons-vue'

type UnitRow = { unitKerja: string }
type Group = {
  kelompokId: number
  kelompokName: string
  kelompokShort: string
  units: UnitRow[]
}

export type LaporanOrgUnitSummaryVariant = 'ok' | 'warn' | 'muted'

const props = defineProps<{
  groups: Group[]
  openUnits: Set<string>
  showKelompokHeaders?: boolean
  unitSummary?: (unit: UnitRow) => string
  unitSummaryVariant?: (unit: UnitRow) => LaporanOrgUnitSummaryVariant | null | undefined
}>()

const emit = defineEmits<{ 'update:openUnits': [Set<string>] }>()

function isOpen(name: string) {
  return props.openUnits.has(name)
}

function toggle(name: string) {
  const next = new Set(props.openUnits)
  if (next.has(name)) next.delete(name)
  else next.add(name)
  emit('update:openUnits', next)
}

function unitSummary(unit: UnitRow) {
  return props.unitSummary?.(unit) ?? ''
}

function summaryVariant(unit: UnitRow): LaporanOrgUnitSummaryVariant {
  return props.unitSummaryVariant?.(unit) ?? 'muted'
}

function summaryClass(unit: UnitRow) {
  const v = summaryVariant(unit)
  if (v === 'ok') return 'laporan-org-unit-card__summary--ok'
  if (v === 'warn') return 'laporan-org-unit-card__summary--warn'
  return 'laporan-org-unit-card__summary--muted'
}
</script>

<style scoped>
.laporan-org-unit-stack {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
  padding: 0.75rem;
  background: #f8fafc;
  min-width: 0;
}
.laporan-org-unit-stack__kelompok {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin: 0.15rem 0 0;
  padding: 0.35rem 0.15rem 0;
}
.laporan-org-unit-stack__kelompok-badge {
  font-size: 0.6875rem;
  font-weight: 800;
  padding: 0.2rem 0.45rem;
  border-radius: 0.35rem;
  background: #e0f2fe;
  color: #0c4a6e;
}
.laporan-org-unit-stack__kelompok-name {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 800;
  color: #1e3a5f;
}
.laporan-org-unit-stack__kelompok-meta {
  margin-left: auto;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #64748b;
}

.laporan-org-unit-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  overflow: hidden;
  background: #fff;
  min-width: 0;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}
.laporan-org-unit-card__head {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding: 0.75rem 0.85rem;
  border: none;
  background: linear-gradient(90deg, #f8fafc 0%, #fff 100%);
  cursor: pointer;
  text-align: left;
  border-left: 4px solid #1e4f83;
}
.laporan-org-unit-card.is-open .laporan-org-unit-card__chev {
  transform: rotate(180deg);
}
.laporan-org-unit-card__chev {
  flex-shrink: 0;
  display: flex;
  color: #64748b;
  transition: transform 0.15s ease;
}
.laporan-org-unit-card__icon {
  flex-shrink: 0;
  display: flex;
  color: #64748b;
}
.laporan-org-unit-card__title {
  flex: 1;
  min-width: 0;
  font-size: 0.8125rem;
  font-weight: 800;
  color: #0f172a;
  line-height: 1.35;
  padding-right: 0.35rem;
}
.laporan-org-unit-card__summary {
  flex-shrink: 0;
  max-width: 42%;
  margin-left: auto;
  padding: 0.22rem 0.55rem;
  font-size: 0.6875rem;
  font-weight: 700;
  border-radius: 999px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  border: 1px solid transparent;
}
.laporan-org-unit-card__summary--ok {
  color: #166534;
  background: #ecfdf5;
  border-color: #bbf7d0;
}
.laporan-org-unit-card__summary--warn {
  color: #b45309;
  background: #fffbeb;
  border-color: #fde68a;
}
.laporan-org-unit-card__summary--muted {
  color: #64748b;
  background: #f1f5f9;
  border-color: #e2e8f0;
}
.laporan-org-unit-card--filled .laporan-org-unit-card__head {
  border-left-color: #16a34a;
  background: linear-gradient(90deg, #ecfdf5 0%, #fff 55%);
}
.laporan-org-unit-card__body {
  border-top: 1px solid #e2e8f0;
  padding: 0.65rem 0.85rem 0.85rem;
}

.laporan-org-unit-card__body :deep(.laporan-org-unit-card__row-table) {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}
.laporan-org-unit-card__body :deep(.laporan-org-unit-card__row-table th),
.laporan-org-unit-card__body :deep(.laporan-org-unit-card__row-table td) {
  padding: 0.45rem 0.35rem;
  border-bottom: 1px solid #f1f5f9;
  text-align: left;
  vertical-align: middle;
}
.laporan-org-unit-card__body :deep(.laporan-org-unit-card__row-table th) {
  width: 5.5rem;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #94a3b8;
}
.laporan-org-unit-card__body :deep(.laporan-org-unit-card__tw-grid) {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(7.5rem, 1fr));
  gap: 0.5rem;
}
.laporan-org-unit-card__body :deep(.unit-laporan-org-tw-slot) {
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  padding: 0.55rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #f8fafc;
}
.laporan-org-unit-card__body :deep(.unit-laporan-org__btn-view) {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: #1e4f83;
  text-decoration: none;
}
</style>