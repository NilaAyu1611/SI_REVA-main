<template>
  <section
    class="uk-riwayat uk-riwayat-panel"
    :class="{ 'uk-riwayat-panel--embedded': embedded }"
  >
    <header v-if="!embedded" class="uk-riwayat-panel__head">
      <h3 class="uk-riwayat-panel__title">Riwayat pengajuan · {{ twLabel }}</h3>
      <button
        type="button"
        class="uk-riwayat-refresh"
        :disabled="loading"
        @click="refresh"
      >
        {{ loading ? "Memuat…" : "Muat ulang" }}
      </button>
    </header>
    <div v-else class="uk-riwayat-panel__toolbar">
      <button
        type="button"
        class="uk-riwayat-refresh"
        :disabled="loading"
        @click="refresh"
      >
        {{ loading ? "Memuat…" : "Muat ulang" }}
      </button>
    </div>
    <p class="uk-riwayat-panel__desc">
      Buka pengajuan yang memiliki arsip untuk melihat isi indikator seperti
      saat diajukan. Perbandingan perubahan ditampilkan di jendela terpisah agar
      tetap jelas baris riwayat mana yang Anda pilih.
    </p>

    <p v-if="loadError" class="uk-riwayat-empty uk-riwayat-empty--warn">
      {{ loadError }}
    </p>
    <p v-if="loading && !timeline.length" class="uk-riwayat-empty">
      Memuat riwayat…
    </p>
    <p v-else-if="!timeline.length && !loadError" class="uk-riwayat-empty">
      Belum ada riwayat pengajuan untuk indikator ini.
    </p>
    <div v-if="timeline.length" class="uk-riwayat-block">
      <ul class="uk-riwayat-timeline">
        <li
          v-for="(ev, index) in timeline"
          :key="ev.key"
          class="uk-riwayat-timeline__item"
          :class="{
            'uk-riwayat-timeline__item--picked':
              compareModalOpen && compareActiveKey === ev.key,
          }"
        >
          <time class="uk-riwayat-timeline__time">{{
            formatRiwayatWaktu(ev.at)
          }}</time>
          <p class="uk-riwayat-timeline__main">
            <span class="uk-riwayat-timeline__event">{{ ev.label }}</span>
            <span class="uk-riwayat-timeline__sep">·</span>
            <span class="uk-riwayat-timeline__who">{{
              riwayatActorLabel(ev.actor)
            }}</span>
            <span v-if="ev.localOnly" class="uk-riwayat-timeline__who">
              · Tersimpan di browser</span
            >
          </p>
          <p v-if="ev.catatan" class="uk-riwayat-timeline__note">
            {{ ev.catatan }}
          </p>
          <div v-if="ev.status === 'proposed'" class="uk-versi-card__actions">
            <button
              type="button"
              class="uk-versi-btn uk-versi-btn--primary"
              :disabled="!ev.versiId || !ev.recordId"
              @click="openVersi(ev)"
            >
              Lihat isi pengajuan
            </button>
            <button
              v-if="ev.versiId && previousVersion(index)"
              type="button"
              class="uk-versi-btn"
              :class="{
                'uk-versi-btn--active':
                  compareModalOpen && compareActiveKey === ev.key,
              }"
              :aria-expanded="
                compareModalOpen && compareActiveKey === ev.key ? true : false
              "
              @click="compareWithPrevious(index)"
            >
              {{
                compareModalOpen && compareActiveKey === ev.key
                  ? "Perubahan dibuka"
                  : "Lihat perubahan"
              }}
            </button>
          </div>
          <p
            v-if="ev.status === 'proposed' && (!ev.versiId || !ev.recordId)"
            class="uk-versi-card__meta"
          >
            Isi pengajuan ini tidak tersimpan di arsip sehingga tidak dapat
            dibuka. Riwayat status tetap dapat dilihat. Isi pengajuan berikutnya
            akan tersimpan dan dapat dibuka kembali.
          </p>
        </li>
      </ul>
    </div>
  </section>

  <Teleport to="body">
    <div
      v-if="compareModalOpen && compareLeft && compareRight"
      class="uk-versi-modal uk-compare-modal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="uk-compare-modal-title"
      @click.self="closeCompare"
    >
      <div class="uk-versi-modal__card uk-compare-modal__card" @click.stop>
        <header class="uk-versi-modal__head uk-compare-modal__head">
          <div class="uk-compare-modal__intro">
            <h3 id="uk-compare-modal-title">Perbandingan perubahan</h3>
            <p class="uk-compare-modal__hint">
              Perbedaan isi indikator antara dua pengajuan berurutan yang
              tersimpan di arsip.
            </p>
            <dl v-if="compareCaption" class="uk-compare-modal__meta">
              <div class="uk-compare-modal__meta-row">
                <dt>Sebelum</dt>
                <dd>{{ compareCaption.before }}</dd>
              </div>
              <div class="uk-compare-modal__meta-row">
                <dt>Sesudah</dt>
                <dd>{{ compareCaption.after }}</dd>
              </div>
            </dl>
          </div>
          <button
            type="button"
            class="uk-versi-modal__close"
            aria-label="Tutup perbandingan"
            @click="closeCompare"
          >
            Tutup
          </button>
        </header>
        <div class="uk-versi-modal__body uk-compare-modal__body">
          <PemantauanLaporanVersiDiff
            :left-id="compareLeft"
            :right-id="compareRight"
          />
        </div>
      </div>
    </div>
  </Teleport>

  <Teleport to="body">
    <div
      v-if="modalOpen"
      class="uk-versi-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Rekapan pengajuan"
      @click.self="closeModal"
    >
      <div class="uk-versi-modal__card" @click.stop>
        <header class="uk-versi-modal__head">
          <h3>Rekapan pengajuan</h3>
          <button
            type="button"
            class="uk-versi-modal__close"
            @click="closeModal"
          >
            Tutup
          </button>
        </header>
        <div v-if="modalLoading" class="uk-versi-modal__body uk-riwayat-empty">
          Memuat…
        </div>
        <p
          v-else-if="modalError"
          class="uk-versi-modal__body uk-riwayat-empty uk-riwayat-empty--warn"
        >
          {{ modalError }}
        </p>
        <div
          v-else-if="modalDetail && modalRecord"
          class="uk-versi-modal__body"
        >
          <PemantauanLaporanVersiDocument
            :tahun="modalDetail.tahun"
            :triwulan="modalDetail.triwulan"
            :versi-no="modalDetail.versiNo"
            :unit-label="modalDetail.snapshot?.unitKerjaNama || unitLabel"
            :captured-at="modalDetail.snapshot?.capturedAt"
            :snapshot="modalDetail.snapshot"
            :indicator-record="modalRecord"
            :indikator-label="indikatorLabel"
          />
        </div>
        <footer
          v-if="modalDetail && modalRecord && !modalLoading && !modalError"
          class="uk-versi-modal__foot"
        >
          <p
            v-if="printError"
            class="uk-riwayat-empty uk-riwayat-empty--warn"
            role="alert"
          >
            {{ printError }}
          </p>
          <button
            type="button"
            class="uk-versi-btn uk-versi-btn--primary"
            @click="printModal"
          >
            Cetak / Simpan sebagai PDF
          </button>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from "vue";
import type { LevelLaporanRiwayatEntry } from "@/utils/laporanRiwayat";
import { formatRiwayatWaktu } from "@/utils/laporanRiwayat";
import type {
  KinerjaIntegrationLevel,
  LaporanTriwulan,
  LevelLaporanRecord,
} from "@/utils/kinerjaIntegrationStore";
import PemantauanLaporanVersiDocument from "@/components/pemantauan/PemantauanLaporanVersiDocument.vue";
import PemantauanLaporanVersiDiff from "@/components/pemantauan/PemantauanLaporanVersiDiff.vue";
import {
  riwayatIndikator,
  type RiwayatIndikatorItem,
} from "@/utils/pemantauanRiwayatIndikator";
import {
  fetchPemantauanRiwayat,
  fetchPemantauanVersiDetail,
  snapshotIndicatorRecord,
  riwayatActorLabel,
  type PemantauanRiwayatRow,
} from "@/utils/pemantauanLaporanVersiApi";
import { printPemantauanVersiDocument } from "@/utils/pemantauanLaporanVersiPrint";

const props = withDefaults(
  defineProps<{
    tahun: number;
    triwulan: LaporanTriwulan;
    twLabel: string;
    unitKerjaId: number | null;
    unitLabel: string;
    level: KinerjaIntegrationLevel;
    recordId: number | string;
    indikatorLabel?: string;
    localEntries?: LevelLaporanRiwayatEntry[];
    refreshToken?: number;
    /** Di dalam dialog; judul ditangani pembungkus luar. */
    embedded?: boolean;
  }>(),
  {
    localEntries: () => [],
    refreshToken: 0,
    embedded: false,
  },
);

const emit = defineEmits<{
  versiDetailOpen: [open: boolean];
}>();

const loading = ref(false);
const loadError = ref("");
const aktivitas = ref<PemantauanRiwayatRow[]>([]);
const compareLeft = ref<number | null>(null);
const compareRight = ref<number | null>(null);
const compareModalOpen = ref(false);
const compareActiveKey = ref<string | null>(null);
const compareCaption = ref<{ before: string; after: string } | null>(null);

const modalOpen = ref(false);
const modalLoading = ref(false);
const modalError = ref("");
const printError = ref("");
const modalDetail = ref<Awaited<
  ReturnType<typeof fetchPemantauanVersiDetail>
> | null>(null);
const modalRecord = ref<LevelLaporanRecord | null>(null);
let modalSequence = 0;

const timeline = computed(() =>
  riwayatIndikator(
    aktivitas.value,
    props.localEntries,
    props.level,
    props.recordId,
    props.unitKerjaId ?? 0,
  ),
);

function previousVersion(index: number): number | null {
  for (let i = index - 1; i >= 0; i--) {
    const entry = timeline.value[i];
    if (entry?.status === "proposed" && entry.versiId) return entry.versiId;
  }
  return null;
}

function proposedEntryForVersi(versiId: number): RiwayatIndikatorItem | null {
  for (let i = timeline.value.length - 1; i >= 0; i--) {
    const entry = timeline.value[i];
    if (entry?.status === "proposed" && entry.versiId === versiId) {
      return entry;
    }
  }
  return null;
}

function compareWithPrevious(index: number) {
  const current = timeline.value[index];
  if (compareModalOpen.value && compareActiveKey.value === current?.key) {
    closeCompare();
    return;
  }
  const leftId = previousVersion(index);
  const rightId = current?.versiId ?? null;
  if (!leftId || !rightId) return;
  compareLeft.value = leftId;
  compareRight.value = rightId;
  compareActiveKey.value = current?.key ?? null;
  const prevEv = proposedEntryForVersi(leftId);
  compareCaption.value = {
    before: prevEv
      ? `${formatRiwayatWaktu(prevEv.at)} · ${prevEv.label}`
      : "Pengajuan sebelumnya",
    after: current
      ? `${formatRiwayatWaktu(current.at)} · ${current.label}`
      : "Pengajuan terpilih",
  };
  compareModalOpen.value = true;
}

function closeCompare() {
  compareLeft.value = null;
  compareRight.value = null;
  compareModalOpen.value = false;
  compareActiveKey.value = null;
  compareCaption.value = null;
}

function onCompareEscape(event: KeyboardEvent) {
  if (event.key === "Escape") closeCompare();
}

async function openVersi(event: RiwayatIndikatorItem) {
  if (!event.versiId || !event.recordId) return;
  const request = ++modalSequence;
  modalOpen.value = true;
  modalLoading.value = true;
  modalError.value = "";
  printError.value = "";
  modalDetail.value = null;
  modalRecord.value = null;
  try {
    const detail = await fetchPemantauanVersiDetail(event.versiId);
    if (request !== modalSequence) return;
    if (
      !detail ||
      detail.unitKerjaId !== props.unitKerjaId ||
      detail.tahun !== props.tahun ||
      detail.triwulan !== props.triwulan
    ) {
      modalError.value =
        "Arsip pengajuan ini tidak tersedia untuk unit dan triwulan ini.";
      return;
    }
    const record = snapshotIndicatorRecord(
      detail.snapshot,
      props.level,
      event.recordId,
    );
    if (!record) {
      modalError.value =
        "Isi indikator ini tidak ditemukan dalam arsip pengajuan tersebut.";
      return;
    }
    modalDetail.value = detail;
    modalRecord.value = record;
  } catch (e) {
    if (request !== modalSequence) return;
    modalError.value = "Gagal memuat arsip. Coba muat ulang halaman.";
    if (import.meta.dev) {
      console.warn("[pemantauan-laporan-versi-detail]", e);
    }
  } finally {
    if (request === modalSequence) modalLoading.value = false;
  }
}

function closeModal() {
  modalSequence++;
  modalOpen.value = false;
  modalDetail.value = null;
  modalRecord.value = null;
  modalError.value = "";
  printError.value = "";
}

function printModal() {
  printError.value = "";
  try {
    printPemantauanVersiDocument();
  } catch (error) {
    console.error("Gagal menyiapkan cetak pengajuan:", error);
    printError.value =
      "Dokumen gagal disiapkan untuk dicetak. Silakan coba lagi.";
  }
}

async function refresh() {
  const request = ++refreshSequence;
  aktivitas.value = [];
  closeCompare();
  if (!props.unitKerjaId) {
    loadError.value = "Unit tidak dikenali. Riwayat server tidak dapat dimuat.";
    loading.value = false;
    return;
  }
  loading.value = true;
  loadError.value = "";
  try {
    const riwayat = await fetchPemantauanRiwayat({
      tahun: props.tahun,
      unitKerjaId: props.unitKerjaId,
      triwulan: props.triwulan,
    });
    if (request !== refreshSequence) return;
    aktivitas.value = riwayat;
  } catch (e) {
    if (request !== refreshSequence) return;
    aktivitas.value = [];
    const status =
      (e as { statusCode?: number; status?: number })?.statusCode ??
      (e as { status?: number })?.status;
    if (status === 404) {
      loadError.value =
        "Layanan arsip belum tersedia di server. Minta admin menjalankan backend terbaru dan migrasi basis data.";
    } else {
      loadError.value =
        "Arsip tidak dapat dimuat. Pastikan koneksi ke server lancar, lalu klik Muat ulang.";
    }
    if (import.meta.dev) {
      console.warn("[pemantauan-laporan-versi]", e);
    }
  } finally {
    if (request === refreshSequence) loading.value = false;
  }
}

let refreshSequence = 0;

watch(
  () =>
    [
      props.tahun,
      props.triwulan,
      props.unitKerjaId,
      props.level,
      props.recordId,
      props.refreshToken,
    ] as const,
  () => {
    closeModal();
    void refresh();
  },
  { immediate: true },
);

watch(modalOpen, (open) => {
  emit("versiDetailOpen", open);
});

watch(compareModalOpen, (open) => {
  if (open) {
    window.addEventListener("keydown", onCompareEscape);
  } else {
    window.removeEventListener("keydown", onCompareEscape);
  }
});

onBeforeUnmount(() => {
  closeModal();
  closeCompare();
  window.removeEventListener("keydown", onCompareEscape);
});
</script>

<style scoped>
.uk-riwayat-panel {
  margin-top: 1rem;
  padding: 1rem 1.1rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.65rem;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 100%);
}
.uk-riwayat-panel--embedded {
  margin-top: 0;
  padding: 0;
  border: none;
  border-radius: 0;
  background: transparent;
}
.uk-riwayat-panel__toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 0.5rem;
}
.uk-riwayat-panel__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.uk-riwayat-panel__title {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 800;
  color: #0f172a;
}
.uk-riwayat-panel__desc {
  margin: 0.35rem 0 0.85rem;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #64748b;
}
.uk-riwayat-refresh {
  font-size: 0.7rem;
  font-weight: 700;
  border: 1px solid #cbd5e1;
  border-radius: 0.4rem;
  padding: 0.25rem 0.55rem;
  background: #fff;
  color: #334155;
  cursor: pointer;
}
.uk-riwayat-refresh:disabled {
  opacity: 0.6;
  cursor: wait;
}
.uk-riwayat-block {
  margin-top: 0.75rem;
  padding-top: 0.75rem;
  border-top: 1px solid #e2e8f0;
}
.uk-riwayat-block:first-of-type {
  border-top: none;
  padding-top: 0;
  margin-top: 0;
}
.uk-riwayat-block__label {
  margin: 0 0 0.45rem;
  font-size: 0.72rem;
  font-weight: 800;
  color: #475569;
}
.uk-riwayat-timeline {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.55rem;
}
.uk-riwayat-timeline__item {
  padding: 0.7rem 0.75rem;
  border-radius: 0.45rem;
  background: #fff;
  border: 1px solid #e2e8f0;
}
.uk-riwayat-timeline__item--picked {
  border-color: #93c5fd;
  box-shadow: 0 0 0 1px #dbeafe;
  background: #f8fafc;
}
.uk-riwayat-timeline__time {
  display: block;
  font-size: 0.65rem;
  color: #94a3b8;
}
.uk-riwayat-timeline__main {
  margin: 0.15rem 0 0;
  font-size: 0.78rem;
  line-height: 1.4;
  color: #0f172a;
}
.uk-riwayat-timeline__event {
  font-weight: 700;
}
.uk-riwayat-timeline__sep {
  margin: 0 0.2rem;
  color: #cbd5e1;
}
.uk-riwayat-timeline__who {
  color: #64748b;
  font-weight: 600;
}
.uk-riwayat-timeline__note {
  margin: 0.35rem 0 0;
  font-size: 0.72rem;
  color: #475569;
  background: #f1f5f9;
  border-radius: 0.35rem;
  padding: 0.35rem 0.45rem;
}
.uk-riwayat-empty {
  margin: 0;
  font-size: 0.78rem;
  line-height: 1.45;
  color: #64748b;
}
.uk-riwayat-empty--warn {
  color: #b45309;
}
.uk-versi-cards {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.uk-versi-card {
  padding: 0.65rem 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
}
.uk-versi-card--final {
  border-color: #86efac;
  background: #f0fdf4;
}
.uk-versi-card__top {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}
.uk-versi-card__no {
  font-weight: 800;
  font-size: 0.82rem;
  color: #0f172a;
}
.uk-versi-card__badge {
  font-size: 0.6rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #047857;
  background: #dcfce7;
  padding: 0.12rem 0.4rem;
  border-radius: 999px;
}
.uk-versi-card__meta {
  margin: 0.25rem 0 0.5rem;
  font-size: 0.7rem;
  color: #64748b;
}
.uk-versi-card__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.6rem;
}
.uk-versi-card__actions .uk-versi-btn {
  min-height: 2rem;
  padding: 0.4rem 0.75rem;
  line-height: 1.25;
}
.uk-versi-btn {
  font-size: 0.68rem;
  font-weight: 700;
  padding: 0.28rem 0.55rem;
  border-radius: 0.4rem;
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
  cursor: pointer;
}
.uk-versi-btn--primary {
  background: #1e4f83;
  border-color: #1e4f83;
  color: #fff;
}
.uk-versi-btn--active {
  border-color: #2563eb;
  background: #eff6ff;
  color: #1d4ed8;
  box-shadow: 0 0 0 1px #bfdbfe;
}
.uk-versi-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.uk-versi-btn:focus-visible {
  outline: 2px solid #2563eb;
  outline-offset: 2px;
}
.uk-versi-inline-link {
  margin-left: 0.25rem;
  font-size: inherit;
  font-weight: 700;
  color: #1d4ed8;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  text-decoration: underline;
}
.uk-riwayat-aktivitas {
  margin-top: 0.65rem;
  font-size: 0.72rem;
  color: #475569;
}
.uk-riwayat-aktivitas summary {
  cursor: pointer;
  font-weight: 700;
}
.uk-riwayat-timeline--compact {
  margin-top: 0.45rem;
}
.uk-compare-modal {
  z-index: 2200;
}
.uk-compare-modal__card {
  width: min(56rem, 100%);
}
.uk-compare-modal__head {
  align-items: flex-start;
  gap: 0.75rem;
}
.uk-compare-modal__intro {
  min-width: 0;
  flex: 1;
}
.uk-compare-modal__intro h3 {
  margin: 0;
}
.uk-compare-modal__hint {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #64748b;
  font-weight: 500;
}
.uk-compare-modal__meta {
  margin: 0.65rem 0 0;
  display: grid;
  gap: 0.35rem;
}
.uk-compare-modal__meta-row {
  display: grid;
  grid-template-columns: 4.25rem 1fr;
  gap: 0.5rem;
  align-items: baseline;
  font-size: 0.72rem;
  line-height: 1.4;
}
.uk-compare-modal__meta-row dt {
  margin: 0;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.03em;
  color: #475569;
}
.uk-compare-modal__meta-row dd {
  margin: 0;
  color: #0f172a;
  font-weight: 600;
}
.uk-compare-modal__body {
  padding: 0.75rem 1rem 1rem;
}
.uk-versi-modal {
  position: fixed;
  inset: 0;
  /* Di atas dialog riwayat unit (z-index 2000) */
  z-index: 2100;
  background: rgba(15, 23, 42, 0.45);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 2rem 1rem;
  overflow-y: auto;
}
.uk-versi-modal__card {
  width: min(52rem, 100%);
  background: #fff;
  border-radius: 0.75rem;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
  max-height: 90vh;
  display: flex;
  flex-direction: column;
}
.uk-versi-modal__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0.65rem 1rem;
  border-bottom: 1px solid #e2e8f0;
}
.uk-versi-modal__head h3 {
  margin: 0;
  font-size: 0.9rem;
  font-weight: 800;
}
.uk-versi-modal__close {
  border: none;
  background: none;
  font-weight: 700;
  font-size: 0.75rem;
  color: #64748b;
  cursor: pointer;
}
.uk-versi-modal__body {
  overflow-y: auto;
  flex: 1;
}
.uk-versi-modal__foot {
  padding: 0.5rem 1rem;
  border-top: 1px solid #e2e8f0;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  justify-content: flex-end;
}
</style>
