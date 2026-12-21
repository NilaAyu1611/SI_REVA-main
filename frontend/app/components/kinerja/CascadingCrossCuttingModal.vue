<template>
  <Teleport to="body">
    <div
      v-if="open && rows.length"
      class="cross-cutting-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cross-cutting-modal-title"
      @click.self="emit('close')"
    >
      <div class="cross-cutting-modal">
        <header class="cross-cutting-modal__head">
          <div>
            <p id="cross-cutting-modal-title" class="cross-cutting-modal__title">Cross-cutting</p>
            <p class="cross-cutting-modal__sub">
              Pilih instansi eksternal untuk melihat satuan kerja LAN, sasaran, dan indikator yang
              menyebutkannya · Tahun {{ year }}
            </p>
          </div>
          <button type="button" class="cross-cutting-modal__close" aria-label="Tutup" @click="emit('close')">
            ×
          </button>
        </header>
        <div class="cross-cutting-modal__toolbar">
          <label class="cross-cutting-modal__search">
            <span class="sr-only">Cari instansi</span>
            <input
              v-model="query"
              type="search"
              placeholder="Cari instansi, unit, atau indikator…"
              autocomplete="off"
            />
          </label>
          <p class="cross-cutting-modal__count">{{ filteredRows.length }} dari {{ rows.length }} instansi</p>
        </div>
        <div class="cross-cutting-modal__split">
          <div class="cross-cutting-modal__nav custom-scroll">
            <p v-if="!filteredRows.length" class="cross-cutting-modal__empty">
              Tidak ada hasil untuk pencarian ini.
            </p>
            <button
              v-for="(row, idx) in filteredRows"
              :key="`${row.norm}-${idx}`"
              type="button"
              class="cross-cutting-nav-item"
              :class="{ 'cross-cutting-nav-item--active': selectedNorm === row.norm }"
              @click="selectedNorm = row.norm"
            >
              <span class="cross-cutting-nav-item__label">{{ row.label }}</span>
              <span class="cross-cutting-nav-item__meta">{{ row.meta }}</span>
            </button>
          </div>
          <div class="cross-cutting-modal__detail custom-scroll">
            <template v-if="selectedRow">
              <h3 class="cross-cutting-detail__title">{{ selectedRow.label }}</h3>
              <p class="cross-cutting-detail__hint">{{ selectedRow.meta }}</p>
              <section
                v-for="(group, gIdx) in selectedRow.groups"
                :key="`g-${gIdx}`"
                class="cross-cutting-unit-block"
              >
                <h4 class="cross-cutting-unit-block__title">
                  <span class="cross-cutting-unit-block__kicker">Pengampu LAN</span>
                  {{ group.unit }}
                </h4>
                <ul class="cross-cutting-link-list">
                  <li v-for="(link, idx) in group.links" :key="idx">
                    <span
                      class="cross-cutting-link-level"
                      :class="link.level === 'strategis' ? 'cross-cutting-link-level--is' : 'cross-cutting-link-level--ip'"
                    >
                      {{ link.level === 'strategis' ? 'IS' : 'IP' }}
                    </span>
                    <div class="cross-cutting-link-text">
                      <span class="cross-cutting-link-ind">{{ link.indikatorNama }}</span>
                      <span class="cross-cutting-link-sasaran" :title="link.sasaranNama">{{ link.sasaranNama }}</span>
                    </div>
                  </li>
                </ul>
              </section>
            </template>
            <p v-else class="cross-cutting-detail__placeholder">
              Pilih salah satu instansi di daftar kiri untuk melihat keterkaitannya.
            </p>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { InstansiCrossCuttingDetail, InstansiCrossCuttingLink } from '@/utils/instansiTerkait'

const props = defineProps<{
  open: boolean
  year: string
  rows: InstansiCrossCuttingDetail[]
  focusNorm?: string | null
}>()

const emit = defineEmits<{ close: [] }>()

const query = ref('')
const selectedNorm = ref<string | null>(null)

function unitLabel(raw: string | undefined) {
  const t = String(raw ?? '').trim()
  return t && t !== '—' ? t : 'Pengampu belum diisi'
}

function groupsForLinks(links: InstansiCrossCuttingLink[]) {
  const map = new Map<string, InstansiCrossCuttingLink[]>()
  for (const link of links) {
    const unit = unitLabel(link.unitKerja)
    const list = map.get(unit) ?? []
    list.push(link)
    map.set(unit, list)
  }
  return [...map.entries()]
    .sort((a, b) => a[0].localeCompare(b[0], 'id'))
    .map(([unit, grouped]) => ({ unit, links: grouped }))
}

function metaForLinks(links: InstansiCrossCuttingLink[]) {
  const units = new Set(links.map((l) => unitLabel(l.unitKerja)))
  const nLink = links.length
  const nUnit = units.size
  if (nUnit <= 1) return `${nLink} indikator · 1 unit LAN`
  return `${nLink} indikator · ${nUnit} unit LAN`
}

type RowView = InstansiCrossCuttingDetail & { meta: string; groups: ReturnType<typeof groupsForLinks> }

const enrichedRows = computed<RowView[]>(() =>
  props.rows.map((row) => ({
    ...row,
    meta: metaForLinks(row.links),
    groups: groupsForLinks(row.links),
  })),
)

const filteredRows = computed(() => {
  const q = query.value.trim().toLowerCase()
  if (!q) return enrichedRows.value
  return enrichedRows.value.filter((row) => {
    if (row.label.toLowerCase().includes(q)) return true
    if (row.meta.toLowerCase().includes(q)) return true
    return row.links.some(
      (l) =>
        l.indikatorNama.toLowerCase().includes(q) ||
        l.sasaranNama.toLowerCase().includes(q) ||
        unitLabel(l.unitKerja).toLowerCase().includes(q),
    )
  })
})

const selectedRow = computed(() => {
  const norm = selectedNorm.value
  if (!norm) return null
  return filteredRows.value.find((r) => r.norm === norm) ?? null
})

function syncSelection() {
  const focus = props.focusNorm?.trim().toLowerCase()
  if (focus && props.rows.some((r) => r.norm === focus)) {
    selectedNorm.value = focus
    return
  }
  const first = filteredRows.value[0]
  selectedNorm.value = first?.norm ?? null
}

watch(
  () => props.open,
  (isOpen) => {
    if (!isOpen) {
      query.value = ''
      selectedNorm.value = null
      return
    }
    syncSelection()
  },
)

watch([() => props.focusNorm, filteredRows], () => {
  if (!props.open) return
  const focus = props.focusNorm?.trim().toLowerCase()
  if (focus && filteredRows.value.some((r) => r.norm === focus)) {
    selectedNorm.value = focus
    return
  }
  if (selectedNorm.value && !filteredRows.value.some((r) => r.norm === selectedNorm.value)) {
    syncSelection()
  }
})
</script>

<style scoped>
.cross-cutting-modal-backdrop {
  position: fixed;
  inset: 0;
  z-index: 75;
  background: rgba(15, 23, 42, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
}

.cross-cutting-modal {
  width: min(920px, 100%);
  max-height: min(88vh, 720px);
  background: #fff;
  border-radius: 1rem;
  box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.35);
  display: flex;
  flex-direction: column;
  overflow: hidden;
}

.cross-cutting-modal__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.15rem;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #faf5ff, #fff);
}

.cross-cutting-modal__title {
  margin: 0;
  font-size: 1rem;
  font-weight: 900;
  color: #5b21b6;
}

.cross-cutting-modal__sub {
  margin: 0.35rem 0 0;
  font-size: 0.72rem;
  font-weight: 600;
  color: #64748b;
  line-height: 1.45;
}

.cross-cutting-modal__close {
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  font-size: 1.25rem;
  line-height: 1;
  color: #64748b;
  cursor: pointer;
}

.cross-cutting-modal__toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.65rem 1.15rem;
  border-bottom: 1px solid #f1f5f9;
}

.cross-cutting-modal__search input {
  width: min(20rem, 70vw);
  font-size: 0.8rem;
  padding: 0.4rem 0.65rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}

.cross-cutting-modal__count {
  margin: 0;
  font-size: 0.68rem;
  font-weight: 700;
  color: #94a3b8;
}

.cross-cutting-modal__split {
  display: grid;
  grid-template-columns: minmax(200px, 38%) 1fr;
  min-height: 0;
  flex: 1;
}

@media (max-width: 640px) {
  .cross-cutting-modal__split {
    grid-template-columns: 1fr;
    grid-template-rows: minmax(140px, 36%) 1fr;
  }
}

.cross-cutting-modal__nav {
  border-right: 1px solid #e2e8f0;
  overflow: auto;
  padding: 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  background: #f8fafc;
}

.cross-cutting-nav-item {
  width: 100%;
  text-align: left;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
  padding: 0.5rem 0.55rem;
  cursor: pointer;
  color: #1e293b;
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.cross-cutting-nav-item:hover {
  border-color: #c4b5fd;
  background: #faf5ff;
}

.cross-cutting-nav-item--active {
  border-color: #8b5cf6;
  background: #f5f3ff;
  box-shadow: inset 3px 0 0 #7c3aed;
}

.cross-cutting-nav-item__label {
  font-size: 0.78rem;
  font-weight: 800;
  color: #5b21b6;
  line-height: 1.35;
  word-break: break-word;
}

.cross-cutting-nav-item__meta {
  font-size: 0.62rem;
  font-weight: 700;
  color: #64748b;
}

.cross-cutting-modal__detail {
  overflow: auto;
  padding: 0.85rem 1rem 1rem;
}

.cross-cutting-detail__title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 900;
  color: #0f172a;
  line-height: 1.35;
}

.cross-cutting-detail__hint {
  margin: 0.35rem 0 0.75rem;
  font-size: 0.68rem;
  font-weight: 700;
  color: #64748b;
}

.cross-cutting-detail__placeholder {
  margin: 2rem 0.5rem;
  text-align: center;
  font-size: 0.8rem;
  font-weight: 600;
  color: #94a3b8;
  line-height: 1.5;
}

.cross-cutting-unit-block {
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  overflow: hidden;
  margin-bottom: 0.55rem;
}

.cross-cutting-unit-block__title {
  margin: 0;
  padding: 0.45rem 0.55rem;
  font-size: 0.72rem;
  font-weight: 900;
  color: #0f172a;
  background: #f8fafc;
  border-bottom: 1px solid #e2e8f0;
  line-height: 1.35;
  word-break: break-word;
}

.cross-cutting-unit-block__kicker {
  display: block;
  font-size: 0.55rem;
  font-weight: 800;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
  margin-bottom: 0.1rem;
}

.cross-cutting-link-list {
  list-style: none;
  margin: 0;
  padding: 0.45rem 0.5rem 0.5rem;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.cross-cutting-link-list li {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
  padding: 0.4rem 0.45rem;
  border-radius: 0.4rem;
  background: #faf5ff;
  border: 1px solid #f3e8ff;
}

.cross-cutting-link-level {
  flex-shrink: 0;
  font-size: 0.55rem;
  font-weight: 900;
  letter-spacing: 0.05em;
  padding: 0.15rem 0.35rem;
  border-radius: 0.25rem;
}

.cross-cutting-link-level--is {
  background: #dbeafe;
  color: #1d4ed8;
}

.cross-cutting-link-level--ip {
  background: #dcfce7;
  color: #15803d;
}

.cross-cutting-link-text {
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  min-width: 0;
}

.cross-cutting-link-ind {
  font-size: 0.75rem;
  font-weight: 800;
  color: #334155;
  line-height: 1.35;
  word-break: break-word;
}

.cross-cutting-link-sasaran {
  font-size: 0.68rem;
  font-weight: 600;
  color: #64748b;
  line-height: 1.4;
  word-break: break-word;
}

.cross-cutting-modal__empty {
  text-align: center;
  color: #94a3b8;
  font-weight: 600;
  padding: 1rem 0.5rem;
  margin: 0;
  font-size: 0.8rem;
}

.custom-scroll {
  scrollbar-width: thin;
  scrollbar-color: #cbd5e1 transparent;
}

.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
</style>