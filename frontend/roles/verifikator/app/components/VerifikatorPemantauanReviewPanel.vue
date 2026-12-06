<template>
  <section class="vr-shell" :class="{ 'vr-shell--page': layout === 'page' }">
    <header v-if="layout === 'page'" class="vr-topbar">
      <button type="button" class="vr-back" @click="$emit('close')">
        ← Kembali ke daftar
      </button>
      <div v-if="queueLabel" class="vr-queue">
        <span class="vr-mu">{{ queueLabel }}</span>
        <button
          type="button"
          class="vr-nav"
          :disabled="!queuePrev"
          @click="$emit('queue-prev')"
        >
          ‹ Sebelumnya
        </button>
        <button
          type="button"
          class="vr-nav"
          :disabled="!queueNext"
          @click="$emit('queue-next')"
        >
          Berikutnya ›
        </button>
      </div>
    </header>

    <VerifikatorPemantauanEditModal
      :is-open="showEditModal"
      :row="row"
      :tahun="tahun"
      :level="level"
      :laporan="laporan"
      @close="showEditModal = false"
      @save="onModalSave"
    />
    <div class="vr-panel" :class="{ 'vr-panel--page': layout === 'page' }">
      <header class="vr-head">
        <button
          v-if="layout !== 'page'"
          type="button"
          class="vr-close"
          aria-label="Tutup"
          @click="$emit('close')"
        >
          ×
        </button>
        <nav class="vr-flow" aria-label="Konteks laporan">
          <span>{{ row.unitLabel }}</span>
          <span class="vr-sep">›</span>
          <span>{{ row.sasaranKode }}</span>
          <span class="vr-sep">›</span>
          <span>{{ row.kodeIk }}</span>
          <span class="vr-sep">›</span>
          <strong>{{ row.triwulanLabel }}</strong>
        </nav>
        <p class="vr-sas-title">{{ row.sasaranTitle }}</p>
        <p class="vr-ik-title">{{ row.indikatorLabel }}</p>
        <p class="vr-status" :class="`vr-status--${row.status}`">
          {{ row.statusLabel }} · Tahun {{ tahun }}
        </p>
      </header>

      <div v-if="!laporan" class="vr-body vr-empty">
        <template v-if="readOnly">
          Belum ada laporan di server untuk triwulan ini. Buka halaman verifikator (tahun &amp; TW sama),
          tunggu notifikasi sinkron, lalu Ctrl+F5 di super admin.
        </template>
        <template v-else> Unit belum mengisi atau mengajukan laporan triwulan ini. </template>
      </div>
      <div
        v-else
        class="vr-body"
        :class="{ 'vr-body--split': layout === 'page' }"
      >
        <div class="vr-main">
          <ul class="vr-tw-timeline" aria-label="Status laporan per triwulan">
            <li
              v-for="item in twTimeline"
              :key="item.tw"
              class="vr-tw-timeline-item"
              :class="{
                'is-here': item.tw === row.triwulan,
                [`st--${item.bucket}`]: true,
              }"
            >
              <span class="vr-tw-tl-label">{{ item.label }}</span>
              <span class="vr-tw-tl-val">{{ item.summary }}</span>
            </li>
          </ul>

          <section class="vr-sec vr-sec--ringkas">
            <h3 class="vr-sec-title">Ringkasan capaian</h3>
            <div class="vr-g4">
              <div class="vr-box">
                <span class="vr-mu">Realisasi</span
                ><b>{{ row.realisasiDisplay }}</b>
              </div>
              <div class="vr-box">
                <span class="vr-mu">Target PK</span
                ><b>{{ row.targetDisplay }}</b>
              </div>
              <div class="vr-box">
                <span class="vr-mu">Target Renstra</span
                ><b>{{ row.targetRenstraDisplay ?? "—" }}</b>
              </div>
              <div class="vr-box vr-box--capaian">
                <span class="vr-mu">Capaian</span>
                <div class="vr-pct-stack">
                  <p class="vr-pct-line">
                    <b>{{ row.capaianPct }}%</b>
                    <span class="vr-pct-tag">terhadap PK</span>
                  </p>
                  <p class="vr-pct-line vr-pct-line--sub">
                    <b>{{ row.capaianPctRenstra != null ? `${row.capaianPctRenstra}%` : "—" }}</b>
                    <span class="vr-pct-tag">terhadap Renstra</span>
                  </p>
                </div>
              </div>
            </div>
          </section>

          <section v-if="laporan.linkReferensi" class="vr-sec">
            <h3 class="vr-sec-title">Kertas kerja / bukti</h3>
            <a
              v-if="isUrl(laporan.linkReferensi)"
              :href="laporan.linkReferensi"
              target="_blank"
              rel="noopener"
              class="vr-link"
              >{{ laporan.linkReferensi }}</a
            >
            <p v-else class="vr-text">{{ laporan.linkReferensi }}</p>
          </section>

          <section v-if="row.triwulan !== 'IV'" class="vr-sec">
            <h3 class="vr-sec-title">Analisa triwulan (TW I–III)</h3>
            <div v-if="laporan.analisaPencapaian" class="vr-field">
              <p class="vr-label">Pencapaian</p>
              <p class="vr-text">{{ laporan.analisaPencapaian }}</p>
            </div>
            <div v-if="laporan.analisaPermasalahan" class="vr-field">
              <p class="vr-label">Permasalahan</p>
              <p class="vr-text">{{ laporan.analisaPermasalahan }}</p>
            </div>
            <div v-if="laporan.rencanaTindakLanjut" class="vr-field">
              <p class="vr-label">Tindak lanjut</p>
              <p class="vr-text">{{ laporan.rencanaTindakLanjut }}</p>
            </div>
            <p
              v-if="
                !laporan.analisaPencapaian &&
                !laporan.analisaPermasalahan &&
                !laporan.rencanaTindakLanjut
              "
              class="vr-muted"
            >
              Belum ada narasi analisa.
            </p>
          </section>

          <section v-if="row.triwulan === 'IV'" class="vr-sec">
            <h3 class="vr-sec-title">Analisis capaian kinerja tahunan</h3>
            <ol v-if="analisisPoints.length" class="vr-analisis">
              <li v-for="(text, i) in analisisPoints" :key="i">
                <span class="vr-n">{{ i + 1 }}.</span>
                <div>
                  <p class="vr-an-label">{{ tw4Labels[i] }}</p>
                  <p class="vr-text">{{ text || "—" }}</p>
                </div>
              </li>
            </ol>
            <div
              v-if="laporan.usulanTargetTahunDepan != null"
              class="vr-usulan"
            >
              <p class="vr-label">{{ usulanLabel }}</p>
              <p class="vr-text">
                <strong>{{ laporan.usulanTargetTahunDepan }}</strong>
                <template v-if="laporan.usulanTargetAlasan">
                  — {{ laporan.usulanTargetAlasan }}</template
                >
              </p>
            </div>
          </section>

          <section class="vr-sec vr-sec--ra">
            <h3 class="vr-sec-title">Realisasi rencana aksi</h3>
            <p class="vr-muted vr-ra-note">
              Aktivitas dan realisasi berikut berasal dari laporan yang
              tersimpan, dan dapat berbeda dari rencana aksi terbaru.
            </p>
            <table v-if="laporan.capaianAksi?.length" class="vr-ra">
              <thead>
                <tr>
                  <th>Aktivitas (perencanaan)</th>
                  <th>Capaian / realisasi TW</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="line in laporan.capaianAksi" :key="line.id">
                  <td>{{ line.uraian }}</td>
                  <td>{{ line.capaian?.trim() ? line.capaian : "—" }}</td>
                </tr>
              </tbody>
            </table>
            <p v-else class="vr-muted">Belum ada entri realisasi aktivitas.</p>
          </section>
          <PemantauanLaporanRiwayatPanel
            :tahun="Number(tahun)"
            :triwulan="row.triwulan"
            :tw-label="row.triwulanLabel"
            :unit-kerja-id="row.unitKerjaId ?? unitKerjaIdFromRecordId(row.recordId)"
            :unit-label="row.unitLabel"
            :level="level"
            :record-id="row.recordId"
            :indikator-label="`${row.kodeIk} · ${row.indikatorLabel}`"
            :local-entries="laporan.riwayat ?? []"
            :refresh-token="historyRefresh"
          />
        </div>

        <aside class="vr-aside">
          <section
            v-if="!readOnly || (readOnly && isSuperAdmin)"
            class="vr-sec vr-sec--act vr-card"
          >
            <h3 class="vr-sec-title">
              {{ readOnly && isSuperAdmin ? "Kelola laporan" : "Keputusan" }}
            </h3>
            <p
              v-if="laporan.catatanVerifikator && !readOnly"
              class="vr-catatan-prev"
            >
              <strong>Catatan sebelumnya:</strong>
              {{ laporan.catatanVerifikator }}
            </p>
            <label v-if="!readOnly" class="vr-label">Catatan verifikator</label>
            <textarea
              v-if="!readOnly"
              :value="catatan"
              rows="3"
              class="vr-input"
              :placeholder="
                canAct
                  ? 'Wajib diisi jika minta revisi'
                  : 'Hanya baca — menunggu pengajuan unit'
              "
              :disabled="!canAct"
              @input="
                $emit(
                  'update:catatan',
                  ($event.target as HTMLTextAreaElement).value,
                )
              "
            />
            <div class="vr-actions vr-actions--col">
              <template v-if="readOnly && isSuperAdmin">
                <button
                  type="button"
                  class="vr-btn vr-btn--ok"
                  :disabled="acting"
                  @click="showEditModal = true"
                >
                  ✎ Edit
                </button>
                <button
                  type="button"
                  class="vr-btn vr-btn--no"
                  :disabled="acting"
                  @click="$emit('delete')"
                >
                  🗑 Hapus
                </button>
              </template>
              <template v-else>
                <button
                  type="button"
                  class="vr-btn vr-btn--ok"
                  :disabled="acting || !canAct"
                  @click="$emit('approve')"
                >
                  Setujui
                </button>
                <button
                  type="button"
                  class="vr-btn vr-btn--no"
                  :disabled="acting || !canAct"
                  @click="$emit('reject')"
                >
                  Tolak / Revisi
                </button>
              </template>
            </div>
            <p v-if="!canAct && !readOnly" class="vr-hint">
              {{
                row.status === "menunggu"
                  ? "Menunggu pengajuan unit."
                  : row.status === "ditolak"
                    ? "Dikembalikan ke unit."
                    : row.status === "disetujui"
                      ? "Sudah disetujui."
                      : "Unit belum mengajukan."
              }}
            </p>
          </section>

          <section v-if="laporan.updatedAt" class="vr-sec vr-card">
            <h3 class="vr-sec-title">Status saat ini</h3>
            <ul class="vr-history">
              <li>
                <span>Terakhir diperbarui unit</span>
                <time>{{ formatTime(laporan.updatedAt) }}</time>
              </li>
              <li v-if="laporan.status === 'proposed'">
                <span>Menunggu keputusan verifikator</span>
              </li>
              <li v-else-if="laporan.status === 'approved'">
                <span>Disetujui verifikator</span>
              </li>
              <li v-else-if="laporan.status === 'rejected'">
                <span>Diminta revisi</span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { fetchLevelLaporanRowForReview } from "@/utils/levelLaporanApi";
import Alert from "@/components/UI/UiAlert.vue";
import VerifikatorPemantauanEditModal from "./VerifikatorPemantauanEditModal.vue";
import PemantauanLaporanRiwayatPanel from "@/components/pemantauan/PemantauanLaporanRiwayatPanel.vue";
import type {
  KinerjaIntegrationLevel,
  LaporanTriwulan,
} from "@/utils/kinerjaIntegrationStore";
import {
  getLevelLaporan,
  pickRichestLevelLaporan,
  listLevelLaporan,
} from "@/utils/kinerjaIntegrationStore";
import {
  PEMANTAUAN_ANALISIS_TW4_LABELS,
  PEMANTAUAN_USULAN_TARGET_LABEL,
} from "@/utils/pemantauanAnalisisTw4";
import { PEMANTAUAN_TW_ORDER } from "@/utils/unitPemantauanTriwulan";
import {
  verifikatorLaporanStatusBucket,
  verifikatorLaporanStatusLabel,
  verifikatorTriwulanShort,
  type VerifikatorLaporanRow,
} from "@/utils/verifikatorLaporanRows";
import { formatPemantauanNum } from "@/utils/pemantauanDisplay";

const props = withDefaults(
  defineProps<{
    row: VerifikatorLaporanRow;
    tahun: string | number;
    catatan: string;
    acting?: boolean;
    layout?: "aside" | "page";
    queueLabel?: string;
    queuePrev?: boolean;
    queueNext?: boolean;
    readOnly?: boolean;
    isSuperAdmin?: boolean;
  }>(),
  { layout: "aside", queuePrev: false, queueNext: false },
);

const emit = defineEmits<{
  close: [];
  approve: [];
  reject: [];
  "update:catatan": [value: string];
  "queue-prev": [];
  "queue-next": [];
  edit: [];
  delete: [];
  "laporan-updated": [];
}>();

const level = computed(
  (): KinerjaIntegrationLevel => props.row.integrationLevel ?? "kegiatan",
);
const tw4Labels = PEMANTAUAN_ANALISIS_TW4_LABELS;
const usulanLabel = PEMANTAUAN_USULAN_TARGET_LABEL;
const showEditModal = ref(false);
const serverDetailRev = ref(0);
const historyRefresh = ref(0);

watch(() => props.acting, (acting, wasActing) => {
  if (wasActing && !acting) historyRefresh.value++;
});

watch(
  () => [props.row.rowKey, props.tahun, props.readOnly] as const,
  async () => {
    if (!props.readOnly) return;
    const y = Number(props.tahun);
    if (!Number.isFinite(y)) return;
    await fetchLevelLaporanRowForReview({
      level: level.value,
      recordId: props.row.recordId,
      tahun: y,
      triwulan: props.row.triwulan,
    });
    serverDetailRev.value++;
  },
  { immediate: true },
);

function unitKerjaIdFromRecordId(recordId: number | string): number | null {
  const m = String(recordId).match(/^(\d+)@(\d+)$/);
  if (!m) return null;
  const uk = Number(m[2]);
  return Number.isFinite(uk) && uk > 0 ? uk : null;
}

const laporan = computed(() => {
  void serverDetailRev.value;
  const y = Number(props.tahun);
  if (!Number.isFinite(y)) return null;
  const uk = unitKerjaIdFromRecordId(props.row.recordId);
  return (
    pickRichestLevelLaporan(level.value, props.row.recordId, y, props.row.triwulan, uk) ??
    getLevelLaporan(level.value, props.row.recordId, y, props.row.triwulan)
  );
});

const canAct = computed(
  () => props.row.status === "menunggu" && laporan.value?.status === "proposed",
);

const analisisPoints = computed(() => {
  const lap = laporan.value;
  if (!lap?.analisisCapaianKinerja?.length) return [];
  return PEMANTAUAN_ANALISIS_TW4_LABELS.map(
    (_, i) => lap.analisisCapaianKinerja?.[i]?.trim() ?? "",
  );
});

const twTimeline = computed(() => {
  const y = Number(props.tahun);
  if (!Number.isFinite(y)) return [];
  const all = listLevelLaporan().filter(
    (r) =>
      r.level === level.value &&
      String(r.recordId) === String(props.row.recordId) &&
      r.tahun === y,
  );
  return PEMANTAUAN_TW_ORDER.map((tw: LaporanTriwulan) => {
    const lap =
      all.find((r) => r.triwulan === tw) ??
      getLevelLaporan(level.value, props.row.recordId, y, tw);
    const hasRealisasi = lap?.realisasi != null;
    const bucket = verifikatorLaporanStatusBucket(lap?.status, hasRealisasi);
    const cap =
      hasRealisasi && lap?.realisasi != null
        ? formatPemantauanNum(lap.realisasi)
        : "—";
    return {
      tw,
      label: verifikatorTriwulanShort(tw),
      bucket,
      summary: `${cap} · ${verifikatorLaporanStatusLabel(bucket)}`,
    };
  });
});

function isUrl(s: string) {
  return /^https?:\/\//i.test(s.trim());
}

function onModalSave() {
  showEditModal.value = false;
  emit("laporan-updated");
}

function formatTime(iso: string) {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
</script>

<style scoped>
.vr-shell--page {
  max-width: 1200px;
  margin: 0 auto;
}
.vr-topbar {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 0.75rem;
  margin-bottom: 0.65rem;
  font-size: 0.8125rem;
}
.vr-back {
  border: none;
  background: none;
  padding: 0;
  font: inherit;
  font-weight: 600;
  color: var(--sv-brand-700, #1c4b7d);
  cursor: pointer;
}
.vr-queue {
  display: flex;
  align-items: center;
  gap: 0.35rem;
  flex-wrap: wrap;
}
.vr-mu {
  color: #6a7488;
  font-size: 12px;
}
.vr-nav {
  font-size: 0.75rem;
  padding: 0.25rem 0.5rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
  cursor: pointer;
}
.vr-nav:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.vr-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  position: sticky;
  top: 1rem;
  max-height: calc(100vh - 2rem);
  overflow: auto;
}
.vr-panel--page {
  position: static;
  max-height: none;
  border-radius: 12px;
  border-color: #e3e7ee;
}
.vr-body--split {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 14px;
  align-items: start;
}
@media (max-width: 920px) {
  .vr-body--split {
    grid-template-columns: 1fr;
  }
}
.vr-g4 {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}
@media (max-width: 600px) {
  .vr-g4 {
    grid-template-columns: repeat(2, 1fr);
  }
}
.vr-box {
  background: #f3f5f9;
  border-radius: 10px;
  padding: 8px 12px;
}
.vr-box b {
  font-size: 18px;
  display: block;
}
.vr-box--capaian .vr-pct-stack {
  margin-top: 0.15rem;
}
.vr-pct-line {
  margin: 0;
  line-height: 1.35;
}
.vr-pct-line--sub b {
  font-size: 1rem;
  font-weight: 700;
  color: #334155;
}
.vr-pct-tag {
  display: block;
  font-size: 0.625rem;
  font-weight: 600;
  color: #64748b;
  margin-top: 0.1rem;
}
.vr-card {
  border: 1px solid #e3e7ee;
  border-radius: 12px;
  padding: 12px 14px;
  margin-bottom: 12px;
}
.vr-actions--col {
  flex-direction: column;
}
.vr-aside {
  position: sticky;
  top: 10px;
}
@media (max-width: 920px) {
  .vr-aside {
    position: static;
  }
}
.vr-head {
  position: relative;
  padding: 1rem 1.1rem;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 100%);
}
.vr-close {
  position: absolute;
  top: 0.45rem;
  right: 0.45rem;
  border: none;
  background: none;
  font-size: 1.35rem;
  line-height: 1;
  color: #94a3b8;
  cursor: pointer;
}
.vr-flow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
}
.vr-sep {
  color: #cbd5e1;
}
.vr-sas-title {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  line-height: 1.35;
}
.vr-ik-title {
  margin: 0.35rem 0 0;
  font-size: 0.9375rem;
  font-weight: 800;
  line-height: 1.35;
}
.vr-status {
  display: inline-block;
  margin: 0.5rem 0 0;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}
.vr-status--menunggu {
  background: #fef3c7;
  color: #b45309;
}
.vr-status--disetujui {
  background: #dcfce7;
  color: #166534;
}
.vr-status--ditolak {
  background: #fee2e2;
  color: #991b1b;
}
.vr-status--draft,
.vr-status--belum {
  background: #f1f5f9;
  color: #64748b;
}
.vr-body {
  padding: 0.85rem 1.1rem 1.15rem;
}
.vr-empty {
  font-size: 0.8125rem;
  color: #64748b;
}
.vr-tw-timeline {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.35rem;
  list-style: none;
  margin: 0 0 0.85rem;
  padding: 0;
}
.vr-tw-timeline-item {
  padding: 0.35rem 0.25rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.45rem;
  text-align: center;
  font-size: 0.5625rem;
}
.vr-tw-timeline-item.is-here {
  border-color: #2563eb;
  box-shadow: 0 0 0 1px #2563eb;
  background: #eff6ff;
}
.vr-tw-tl-label {
  display: block;
  font-weight: 800;
  color: #334155;
}
.vr-tw-tl-val {
  display: block;
  margin-top: 0.15rem;
  color: #64748b;
  line-height: 1.25;
}
.vr-sec {
  margin-bottom: 0.85rem;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid #f1f5f9;
}
.vr-sec--act {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}
.vr-sec-title {
  margin: 0 0 0.45rem;
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #334155;
}
.vr-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 0;
}
.vr-metrics dt {
  margin: 0;
  font-size: 0.5625rem;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
}
.vr-metrics dd {
  margin: 0.1rem 0 0;
  font-size: 0.8125rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.vr-pb {
  margin-top: 0.5rem;
  height: 0.35rem;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
}
.vr-pb i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #0d9488, #2563eb);
  border-radius: inherit;
}
.vr-pb-cap {
  margin: 0.25rem 0 0;
  font-size: 0.6875rem;
  color: #64748b;
  font-weight: 600;
}
.vr-label {
  margin: 0 0 0.2rem;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #94a3b8;
}
.vr-text {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: #334155;
  white-space: pre-wrap;
}
.vr-muted {
  margin: 0;
  font-size: 0.75rem;
  color: #94a3b8;
}
.vr-ra-note {
  margin-bottom: 0.45rem;
}
.vr-link {
  font-size: 0.8125rem;
  color: var(--sv-brand-700, #2663a3);
  word-break: break-all;
}
.vr-ra {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}
.vr-ra th,
.vr-ra td {
  border-bottom: 1px solid #f1f5f9;
  padding: 0.4rem 0.25rem;
  text-align: left;
  vertical-align: top;
}
.vr-analisis {
  margin: 0;
  padding: 0;
  list-style: none;
}
.vr-analisis li {
  display: grid;
  grid-template-columns: 1.25rem 1fr;
  gap: 0.35rem;
  margin-bottom: 0.55rem;
}
.vr-n {
  font-weight: 800;
  color: #64748b;
}
.vr-an-label {
  margin: 0 0 0.15rem;
  font-size: 0.625rem;
  font-weight: 700;
  color: #64748b;
}
.vr-history {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 0.75rem;
}
.vr-history li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.25rem 0;
  border-bottom: 1px dashed #f1f5f9;
  color: #475569;
}
.vr-catatan-prev {
  margin: 0.5rem 0 0;
  padding: 0.45rem 0.55rem;
  border-radius: 0.45rem;
  background: #fef2f2;
  font-size: 0.75rem;
  color: #991b1b;
}
.vr-input {
  width: 100%;
  margin-top: 0.25rem;
  padding: 0.5rem 0.6rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vr-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.65rem;
}
.vr-btn {
  flex: 1;
  padding: 0.5rem 0.65rem;
  font-size: 0.8125rem;
  font-weight: 700;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  cursor: pointer;
}
.vr-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.vr-btn--ok {
  background: #047857;
  color: #fff;
}
.vr-btn--no {
  background: #fff;
  border-color: #fecaca;
  color: #b91c1c;
}
.vr-hint {
  margin: 0.5rem 0 0;
  font-size: 0.6875rem;
  color: #94a3b8;
}
</style>
