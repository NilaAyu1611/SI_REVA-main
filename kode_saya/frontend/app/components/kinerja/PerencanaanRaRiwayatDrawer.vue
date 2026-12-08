<template>
  <Teleport to="body">
    <Transition name="ra-drawer-fade">
      <div v-if="open" class="ra-drawer-backdrop" aria-hidden="true" @click="emit('close')" />
    </Transition>
    <Transition name="ra-drawer-slide">
      <aside
        v-if="open"
        class="ra-drawer"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="titleId"
      >
        <header class="ra-drawer-head">
          <div class="ra-drawer-head-text">
            <p class="ra-drawer-eyebrow">Riwayat & status verifikator</p>
            <h2 :id="titleId" class="ra-drawer-title">{{ indikatorLabel || 'Indikator' }}</h2>
            <p class="ra-drawer-sub">Tahun {{ tahun }} · {{ activityCount }} aktivitas</p>
          </div>
          <button type="button" class="ra-drawer-close" aria-label="Tutup" @click="emit('close')">×</button>
        </header>

        <div class="ra-drawer-body">
          <div class="ra-drawer-status" :class="`ra-drawer-status--${paketUi.tone}`">
            <span class="ra-drawer-status-label">Status saat ini</span>
            <strong class="ra-drawer-status-val">{{ paketUi.label }}</strong>
            <p v-if="statusHint" class="ra-drawer-status-hint">{{ statusHint }}</p>
            <p v-if="paketUi.catatanVerifikator" class="ra-drawer-catatan">
              <span class="ra-drawer-catatan-label">Catatan verifikator</span>
              {{ paketUi.catatanVerifikator }}
            </p>
          </div>

          <div class="ra-drawer-timeline">
            <div class="ra-drawer-timeline-head">
              <h3 class="ra-drawer-timeline-title">Riwayat</h3>
              <button type="button" class="ra-drawer-refresh" :disabled="busy" @click="reloadHistory">
                Muat ulang
              </button>
            </div>
            <p>Riwayat hanya tersimpan di browser ini dan tidak disinkronkan antar pengguna.</p>
            <ol v-if="history.length" class="ra-drawer-list">
              <li v-for="(row, idx) in history" :key="String(row.id ?? idx)" class="ra-drawer-item">
                <div class="ra-drawer-item-meta">
                  <time class="ra-drawer-time">{{ formatRaPaketHistoryWhen(row.createdAt) }}</time>
                  <span
                    class="ra-drawer-pill"
                    :class="`ra-drawer-pill--${raPaketHistoryEventTone(row.eventType)}`"
                  >
                    {{ raPaketHistoryEventLabel(row.eventType) }}
                  </span>
                </div>
                <p v-if="row.detail" class="ra-drawer-detail">{{ row.detail }}</p>
                <p v-if="row.catatan" class="ra-drawer-note">{{ row.catatan }}</p>
              </li>
            </ol>
            <p v-else class="ra-drawer-empty">
              Belum ada riwayat di browser ini.
            </p>
          </div>
        </div>

        <footer v-if="canSubmit" class="ra-drawer-foot">
          <button type="button" class="ra-drawer-btn-ghost" @click="emit('close')">Tutup</button>
          <button
            type="button"
            class="ra-drawer-btn-primary"
            :title="`Mengajukan ${activityCount} aktivitas`"
            @click="emit('submit')"
          >
            {{ paketUi.pkgStatus === 'rejected' ? 'Ajukan ulang' : 'Ajukan' }}
          </button>
        </footer>
        <footer v-else class="ra-drawer-foot ra-drawer-foot--single">
          <button type="button" class="ra-drawer-btn-ghost ra-drawer-btn-wide" @click="emit('close')">
            Tutup
          </button>
        </footer>
      </aside>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { raPaketStatusUiForIndikator } from '@/utils/rencanaAksiPaketIntegration'
import type { RaPlanningLevel } from '@/utils/raPaketUsulanApi'
import {
  formatRaPaketHistoryWhen,
  listRaPaketHistory,
  raPaketHistoryEventLabel,
  raPaketHistoryEventTone,
} from '@/utils/raPaketUsulanHistory'

const open = defineModel<boolean>('open', { default: false })

const props = defineProps<{
  indikatorKinerjaId: number
  indikatorLabel?: string
  tahun: number
  activityCount: number
  canSubmit?: boolean
  planningLevel: RaPlanningLevel
  unitKerjaId: number | null
}>()

const emit = defineEmits<{
  close: []
  submit: []
}>()

const titleId = 'ra-riwayat-drawer-title'
const busy = ref(false)
const historyRev = ref(0)

const paketUi = computed(() => {
  void historyRev.value
  return raPaketStatusUiForIndikator({
    indikatorKinerjaId: props.indikatorKinerjaId,
    tahun: props.tahun,
    activityCount: props.activityCount,
    pkApproved: true,
    planningLevel: props.planningLevel,
    unitKerjaId: props.unitKerjaId,
  })
})

const history = computed(() => {
  void historyRev.value
  if (!props.indikatorKinerjaId) return []
  return listRaPaketHistory(props.indikatorKinerjaId, props.tahun, {
    planningLevel: props.planningLevel, unitKerjaId: props.unitKerjaId,
  })
})

const statusHint = computed(() => {
  switch (paketUi.value.pkgStatus) {
    case 'draft':
    case undefined:
      return 'Draft: aktivitas bisa diedit. Ajukan sekali per indikator — semua aktivitas terkirim bersamaan.'
    case 'proposed':
      return 'Menunggu keputusan verifikator. Aktivitas terkunci (hanya lihat).'
    case 'approved':
      return 'Disetujui. Perubahan hanya jika verifikator membuka input lagi.'
    case 'rejected':
      return paketUi.value.catatanVerifikator?.trim()
        ? 'Lihat catatan di bawah, perbaiki aktivitas, lalu ajukan ulang.'
        : 'Perbaiki aktivitas lalu ajukan ulang.'
    default:
      return ''
  }
})

function reloadHistory() {
  busy.value = true
  historyRev.value++
  busy.value = false
}

watch(
  () => [props.open, props.indikatorKinerjaId, props.tahun] as const,
  ([isOpen, id, y]) => {
    if (isOpen && id && Number.isFinite(y)) {
      historyRev.value++
    }
  },
)
</script>

<style scoped>
.ra-drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgb(15 23 42 / 0.45);
}
.ra-drawer {
  position: fixed;
  top: 0;
  right: 0;
  z-index: 61;
  width: min(28rem, 100vw);
  height: 100vh;
  display: flex;
  flex-direction: column;
  background: #fff;
  box-shadow: -8px 0 32px rgb(15 23 42 / 0.12);
}
.ra-drawer-head {
  display: flex;
  gap: 0.75rem;
  padding: 1.1rem 1.15rem;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 100%);
}
.ra-drawer-head-text {
  flex: 1;
  min-width: 0;
}
.ra-drawer-eyebrow {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
}
.ra-drawer-title {
  margin: 0.2rem 0 0;
  font-size: 0.9375rem;
  font-weight: 800;
  line-height: 1.35;
  color: #0f172a;
}
.ra-drawer-sub {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}
.ra-drawer-close {
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border: none;
  border-radius: 0.5rem;
  background: #f1f5f9;
  color: #475569;
  font-size: 1.25rem;
  line-height: 1;
  cursor: pointer;
}
.ra-drawer-close:hover {
  background: #e2e8f0;
}
.ra-drawer-body {
  flex: 1;
  overflow-y: auto;
  padding: 1rem 1.15rem 1.25rem;
}
.ra-drawer-status {
  padding: 0.85rem 1rem;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  margin-bottom: 1rem;
}
.ra-drawer-status-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #64748b;
}
.ra-drawer-status-val {
  display: block;
  margin-top: 0.25rem;
  font-size: 1rem;
  font-weight: 800;
  color: #0f172a;
}
.ra-drawer-status-hint {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #475569;
}
.ra-drawer-status--draft {
  background: #f8fafc;
  border-color: #cbd5e1;
}
.ra-drawer-status--proposed {
  background: #fffbeb;
  border-color: #fde68a;
}
.ra-drawer-status--approved {
  background: #f0fdf4;
  border-color: #bbf7d0;
}
.ra-drawer-status--rejected {
  background: #fef2f2;
  border-color: #fecaca;
}
.ra-drawer-catatan {
  margin: 0.65rem 0 0;
  padding: 0.5rem 0.65rem;
  border-radius: 0.5rem;
  background: rgb(255 255 255 / 0.7);
  font-size: 0.8125rem;
  color: #7f1d1d;
}
.ra-drawer-catatan-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  margin-bottom: 0.2rem;
  color: #991b1b;
}
.ra-drawer-timeline-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
}
.ra-drawer-timeline-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 800;
  color: #334155;
}
.ra-drawer-refresh {
  border: none;
  background: none;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #2663a3;
  text-decoration: underline;
  cursor: pointer;
}
.ra-drawer-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.ra-drawer-item {
  padding: 0.55rem 0.65rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fafbfc;
}
.ra-drawer-item-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
}
.ra-drawer-time {
  font-size: 0.6875rem;
  color: #64748b;
}
.ra-drawer-pill {
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.12rem 0.45rem;
  border-radius: 999px;
}
.ra-drawer-pill--muted {
  background: #e2e8f0;
  color: #475569;
}
.ra-drawer-pill--warn {
  background: #fef3c7;
  color: #92400e;
}
.ra-drawer-pill--ok {
  background: #dcfce7;
  color: #166534;
}
.ra-drawer-pill--bad {
  background: #fee2e2;
  color: #991b1b;
}
.ra-drawer-detail,
.ra-drawer-note {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: #334155;
}
.ra-drawer-note {
  font-style: italic;
  color: #7f1d1d;
}
.ra-drawer-empty {
  margin: 0;
  font-size: 0.75rem;
  color: #94a3b8;
  line-height: 1.45;
}
.ra-drawer-foot {
  display: flex;
  gap: 0.5rem;
  padding: 0.85rem 1.15rem;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
}
.ra-drawer-foot--single {
  justify-content: stretch;
}
.ra-drawer-btn-ghost,
.ra-drawer-btn-primary {
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.55rem 0.85rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  cursor: pointer;
}
.ra-drawer-btn-ghost {
  background: #fff;
  border-color: #cbd5e1;
  color: #475569;
}
.ra-drawer-btn-wide {
  flex: 1;
}
.ra-drawer-btn-primary {
  flex: 1;
  background: #059669;
  color: #fff;
  border-color: #047857;
}
.ra-drawer-fade-enter-active,
.ra-drawer-fade-leave-active {
  transition: opacity 0.2s ease;
}
.ra-drawer-fade-enter-from,
.ra-drawer-fade-leave-to {
  opacity: 0;
}
.ra-drawer-slide-enter-active,
.ra-drawer-slide-leave-active {
  transition: transform 0.22s ease;
}
.ra-drawer-slide-enter-from,
.ra-drawer-slide-leave-to {
  transform: translateX(100%);
}
</style>
