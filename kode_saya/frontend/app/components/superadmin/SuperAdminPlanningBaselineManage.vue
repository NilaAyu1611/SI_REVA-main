<template>
  <div class="sa-bl space-y-5">
    <header class="sa-bl-hero">
      <h1 class="sa-bl-title">Manajemen Baseline</h1>
      <p class="sa-bl-sub">
        Injek manual baseline perencanaan. Prioritas:
        <strong>manual</strong> → capaian pemantauan tahun
        {{ acuanYear ?? "−1" }} → 0.
      </p>
    </header>

    <section class="sa-bl-filters">
      <label>
        <span>Tahun perencanaan</span>
        <select v-model.number="tahun">
          <option v-for="y in yearOptions" :key="y" :value="y">{{ y }}</option>
        </select>
      </label>
      <label>
        <span>Level</span>
        <select v-model="level">
          <option value="strategis">Sasaran Strategis</option>
          <option value="program">Sasaran Program</option>
          <option value="kegiatan">Sasaran Kegiatan</option>
        </select>
      </label>
      <label>
        <span>Unit kerja</span>
        <select v-model.number="unitFilter">
          <option :value="0">Semua unit</option>
          <option v-for="u in units" :key="u.id" :value="u.id">
            {{ u.nama }}
          </option>
        </select>
      </label>
      <button
        type="button"
        class="sa-bl-btn"
        :disabled="loading"
        @click="load()"
      >
        Muat ulang
      </button>
      <button
        type="button"
        class="sa-bl-btn sa-bl-btn--ghost"
        :disabled="lockBusy"
        @click="toggleLock"
      >
        {{ locked ? "Buka kunci" : "Kunci tahun/level" }}
      </button>
      <span v-if="locked" class="sa-bl-pill sa-bl-pill--lock">Terkunci</span>
    </section>

    <nav class="sa-bl-tabs" aria-label="Tampilan daftar">
      <button
        type="button"
        class="sa-bl-tab"
        :class="{ 'is-active': viewTab === 'override' }"
        @click="viewTab = 'override'"
      >
        Override aktif
      </button>
      <button
        type="button"
        class="sa-bl-tab"
        :class="{ 'is-active': viewTab === 'riwayat' }"
        @click="openRiwayatTab"
      >
        Riwayat perubahan
      </button>
    </nav>

    <section class="sa-bl-card">
      <h2>{{ editId ? "Ubah override" : "Tambah override manual" }}</h2>
      <p class="sa-bl-form-hint">
        Urutan: pilih <strong>unit</strong>, lalu <strong>indikator</strong> (PK
        disetujui tahun ini + indikator master untuk unit tersebut).
      </p>
      <div class="sa-bl-form">
        <label class="sa-bl-span2">
          <span>Unit kerja (pengampu)</span>
          <select
            v-model.number="form.unitKerjaId"
            class="sa-bl-input"
            @change="onFormUnitChange"
          >
            <option :value="0" disabled>Pilih unit…</option>
            <option v-for="u in units" :key="u.id" :value="u.id">
              {{ u.nama }}
            </option>
          </select>
        </label>
        <label class="sa-bl-span2">
          <span>Indikator</span>
          <select
            v-model.number="form.indikatorId"
            class="sa-bl-input"
            :disabled="!form.unitKerjaId || loadingIndikator"
          >
            <option :value="0" disabled>
              {{
                loadingIndikator
                  ? "Memuat indikator…"
                  : form.unitKerjaId
                    ? "Pilih indikator…"
                    : "Pilih unit dulu"
              }}
            </option>
            <template
              v-for="group in indikatorGroups"
              :key="group.sasaranLabel"
            >
              <optgroup :label="group.sasaranLabel">
                <option
                  v-for="opt in group.options"
                  :key="opt.indikatorId"
                  :value="opt.indikatorId"
                >
                  {{ opt.label }}{{ opt.fromPk ? " · PK disetujui" : "" }}
                </option>
              </optgroup>
            </template>
          </select>
          <p
            v-if="
              form.unitKerjaId && !loadingIndikator && !indikatorOptions.length
            "
            class="sa-bl-warn"
          >
            Tidak ada indikator untuk unit ini. Pastikan master atau PK tahun
            {{ tahun }} sudah ada.
          </p>
          <p v-if="resolvePreview" class="sa-bl-resolve">
            Nilai ter-resolve saat ini:
            <strong>{{ resolvePreview.nilai ?? "0" }}</strong>
            <span class="sa-bl-pill">{{ resolvePreviewLabel }}</span>
            <span v-if="resolvePreview.fromPemantauan" class="sa-bl-muted"
              >(pemantauan {{ acuanYear }})</span
            >
          </p>
        </label>
        <label>
          <span>Nilai baseline</span>
          <input
            v-model="form.nilai"
            type="number"
            step="any"
            class="sa-bl-input"
          />
        </label>
        <label>
          <span>Tahun acuan (info)</span>
          <input
            type="text"
            class="sa-bl-input sa-bl-input--ro"
            readonly
            :value="acuanYear ?? '—'"
          />
        </label>
        <label class="sa-bl-span2">
          <span>Catatan / alasan</span>
          <textarea
            v-model="form.catatan"
            rows="2"
            class="sa-bl-input"
            placeholder="Mis. migrasi data, belum ada laporan TW IV…"
          />
        </label>
      </div>
      <div class="sa-bl-actions">
        <button
          type="button"
          class="sa-bl-btn sa-bl-btn--primary"
          :disabled="saving"
          @click="save(false)"
        >
          {{ saving ? "Menyimpan…" : "Simpan override" }}
        </button>
        <button
          v-if="editId"
          type="button"
          class="sa-bl-btn sa-bl-btn--danger"
          :disabled="saving"
          @click="removeRow"
        >
          Hapus override
        </button>
      </div>
    </section>

    <template v-if="viewTab === 'override'">
      <section v-if="loading && !rows.length" class="sa-bl-empty">
        Memuat…
      </section>
      <section v-else-if="!rows.length" class="sa-bl-empty">
        Belum ada override untuk filter ini.
      </section>
      <div v-else class="sa-bl-table-wrap">
        <table class="sa-bl-table">
          <thead>
            <tr>
              <th>Unit</th>
              <th>Indikator</th>
              <th class="num">Nilai</th>
              <th>Sumber</th>
              <th>Catatan</th>
              <th>Diperbarui</th>
              <th />
            </tr>
          </thead>
          <tbody>
            <tr v-for="row in rows" :key="rowKey(row)">
              <td>
                {{
                  row.unitKerjaNama ?? row.unit_kerja_nama ?? row.unitKerjaId
                }}
              </td>
              <td>
                <span class="sa-bl-ind">{{
                  row.indikatorNama ?? "ID " + row.indikatorId
                }}</span>
              </td>
              <td class="num">{{ row.nilai }}</td>
              <td><span class="sa-bl-pill">manual_injection</span></td>
              <td>{{ row.catatan || "—" }}</td>
              <td class="sa-bl-muted">{{ shortWhen(row.updatedAt) }}</td>
              <td>
                <button
                  type="button"
                  class="sa-bl-link"
                  @click="startEdit(row)"
                >
                  Edit
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>

    <template v-else>
      <section v-if="riwayatLoading && !riwayatRows.length" class="sa-bl-empty">
        Memuat riwayat…
      </section>
      <section v-else-if="!riwayatRows.length" class="sa-bl-empty">
        Belum ada riwayat untuk filter ini.
      </section>
      <div v-else class="sa-bl-table-wrap">
        <table class="sa-bl-table">
          <thead>
            <tr>
              <th>Waktu</th>
              <th>Kejadian</th>
              <th>Unit</th>
              <th>Indikator</th>
              <th class="num">Lama → baru</th>
              <th>Catatan</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="ev in riwayatRows" :key="riwayatKey(ev)">
              <td class="sa-bl-muted">{{ shortWhen(ev.createdAt) }}</td>
              <td>{{ riwayatEventLabel(ev) }}</td>
              <td>{{ ev.unitKerjaId ?? "—" }}</td>
              <td>{{ ev.indikatorId ?? "—" }}</td>
              <td class="num">{{ riwayatNilaiPair(ev) }}</td>
              <td>{{ ev.catatan || "—" }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from "vue";
import {
  getRenstraDefaultYear,
  RENSTRA_YEARS,
} from "@/utils/masterSasaranDisplay";
import {
  apiDeletePlanningBaselineOverride,
  apiGetPlanningBaselineLock,
  apiListPlanningBaselineOverrides,
  apiListPlanningBaselineRiwayat,
  apiResolvePlanningBaseline,
  apiSetPlanningBaselineLock,
  apiUpsertPlanningBaselineOverride,
  type PlanningBaselineOverrideRow,
  type PlanningBaselineResolveResult,
  type PlanningBaselineRiwayatRow,
} from "@/utils/planningBaselineApi";
import type { PlanningBaselineLevel } from "@/utils/planningBaselineResolve";
import {
  fetchBaselineIndikatorOptions,
  type BaselineIndikatorOption,
} from "@/utils/planningBaselineIndikatorOptions";
import { useToast } from "#imports";

type UnitRow = { id: number; nama?: string };

const toast = useToast();
const tahun = ref(getRenstraDefaultYear());
const yearOptions = [...RENSTRA_YEARS];
const level = ref<PlanningBaselineLevel>("strategis");
const unitFilter = ref(0);
const rows = ref<PlanningBaselineOverrideRow[]>([]);
const riwayatRows = ref<PlanningBaselineRiwayatRow[]>([]);
const viewTab = ref<"override" | "riwayat">("override");
const loading = ref(false);
const riwayatLoading = ref(false);
const saving = ref(false);
const locked = ref(false);
const lockBusy = ref(false);
const editId = ref<number | null>(null);

const form = ref({
  unitKerjaId: 0,
  indikatorId: 0,
  nilai: "",
  catatan: "",
});

const units = ref<UnitRow[]>([]);
const indikatorOptions = ref<BaselineIndikatorOption[]>([]);
const loadingIndikator = ref(false);

const acuanYear = computed(() =>
  Number.isFinite(tahun.value) ? tahun.value - 1 : null,
);

const resolvePreview = ref<PlanningBaselineResolveResult | null>(null);

const resolvePreviewLabel = computed(() => {
  const s = resolvePreview.value?.sumber;
  if (s === "manual_injection") return "manual";
  if (s === "capaian_tahun_sebelumnya") return "pemantauan";
  return "default (0)";
});

async function refreshResolvePreview() {
  const uk = form.value.unitKerjaId;
  const ind = form.value.indikatorId;
  if (uk <= 0 || ind <= 0) {
    resolvePreview.value = null;
    return;
  }
  try {
    resolvePreview.value = await apiResolvePlanningBaseline({
      tahunPerencanaan: tahun.value,
      level: level.value,
      indikatorId: ind,
      unitKerjaId: uk,
    });
  } catch {
    resolvePreview.value = null;
  }
}

const indikatorGroups = computed(() => {
  const map = new Map<string, BaselineIndikatorOption[]>();
  for (const opt of indikatorOptions.value) {
    const key = opt.sasaranLabel || "Sasaran";
    if (!map.has(key)) map.set(key, []);
    map.get(key)!.push(opt);
  }
  return [...map.entries()]
    .sort(([a], [b]) => a.localeCompare(b, "id"))
    .map(([sasaranLabel, options]) => ({ sasaranLabel, options }));
});

let indikatorLoadSeq = 0;
async function refreshIndikatorOptions(preserveSelection = false) {
  const uk = form.value.unitKerjaId;
  if (uk <= 0) {
    indikatorOptions.value = [];
    if (!preserveSelection) form.value.indikatorId = 0;
    return;
  }
  const seq = ++indikatorLoadSeq;
  loadingIndikator.value = true;
  try {
    const opts = await fetchBaselineIndikatorOptions(
      level.value,
      tahun.value,
      uk,
    );
    if (seq !== indikatorLoadSeq) return;
    indikatorOptions.value = opts;
    if (!preserveSelection) {
      form.value.indikatorId = 0;
    } else if (
      form.value.indikatorId > 0 &&
      !opts.some((o) => o.indikatorId === form.value.indikatorId)
    ) {
      form.value.indikatorId = 0;
    }
  } catch {
    if (seq === indikatorLoadSeq) indikatorOptions.value = [];
  } finally {
    if (seq === indikatorLoadSeq) loadingIndikator.value = false;
  }
}

function onFormUnitChange() {
  void refreshIndikatorOptions(false);
}

function syncFormUnitFromFilter() {
  if (unitFilter.value > 0 && form.value.unitKerjaId <= 0) {
    form.value.unitKerjaId = unitFilter.value;
    void refreshIndikatorOptions(false);
  }
}

async function loadUnits() {
  try {
    const raw = await $fetch<unknown>("/api/unit-kerja");
    units.value = Array.isArray(raw) ? (raw as UnitRow[]) : [];
  } catch {
    units.value = [];
  }
}

async function loadLock() {
  try {
    const lock = await apiGetPlanningBaselineLock(tahun.value, level.value);
    locked.value = Boolean(lock?.locked);
  } catch {
    locked.value = false;
  }
}

function planningBaselineLoadHint(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e ?? "");
  if (msg.includes("404")) {
    return "Endpoint tidak ada di backend yang sedang jalan. Hentikan backend lalu: npm run backend:build && npm run backend.";
  }
  if (msg.includes("500")) {
    return "Tabel belum ada. Jalankan: npm run db:apply-planning-baseline lalu muat ulang.";
  }
  return msg || "Periksa backend port 8081.";
}

async function loadRiwayat() {
  riwayatLoading.value = true;
  try {
    riwayatRows.value = await apiListPlanningBaselineRiwayat({
      tahunPerencanaan: tahun.value,
      level: level.value,
      unitKerjaId: unitFilter.value > 0 ? unitFilter.value : null,
    });
  } catch (e) {
    toast.error("Gagal memuat riwayat", planningBaselineLoadHint(e));
    riwayatRows.value = [];
  } finally {
    riwayatLoading.value = false;
  }
}

function openRiwayatTab() {
  viewTab.value = "riwayat";
  void loadRiwayat();
}

function riwayatKey(ev: PlanningBaselineRiwayatRow) {
  return `${ev.id ?? ""}-${ev.createdAt}-${ev.indikatorId}-${ev.unitKerjaId}`;
}

function riwayatEventLabel(ev: PlanningBaselineRiwayatRow): string {
  const t = String(ev.eventType ?? ev.event_type ?? "").toLowerCase();
  if (t === "created") return "Dibuat";
  if (t === "updated") return "Diubah";
  if (t === "deleted") return "Dihapus";
  return t || "—";
}

function riwayatNilaiPair(ev: PlanningBaselineRiwayatRow): string {
  const lama = ev.nilaiLama ?? (ev as Record<string, unknown>).nilai_lama;
  const baru = ev.nilaiBaru ?? (ev as Record<string, unknown>).nilai_baru;
  if (lama == null && baru == null) return "—";
  return `${lama ?? "—"} → ${baru ?? "—"}`;
}

async function load() {
  loading.value = true;
  try {
    await loadLock();
    rows.value = await apiListPlanningBaselineOverrides({
      tahunPerencanaan: tahun.value,
      level: level.value,
      unitKerjaId: unitFilter.value > 0 ? unitFilter.value : null,
    });
    if (viewTab.value === "riwayat") await loadRiwayat();
  } catch (e) {
    toast.error("Gagal memuat", planningBaselineLoadHint(e));
    rows.value = [];
  } finally {
    loading.value = false;
  }
}

function rowKey(row: PlanningBaselineOverrideRow) {
  return `${row.id ?? ""}-${row.indikatorId}-${row.unitKerjaId}`;
}

function shortWhen(iso?: string) {
  if (!iso) return "—";
  return iso.slice(0, 16).replace("T", " ");
}

function startEdit(row: PlanningBaselineOverrideRow) {
  editId.value = row.id ?? null;
  form.value = {
    unitKerjaId: Number(row.unitKerjaId ?? 0),
    indikatorId: Number(row.indikatorId ?? 0),
    nilai: row.nilai != null ? String(row.nilai) : "",
    catatan: String(row.catatan ?? ""),
  };
  void refreshIndikatorOptions(true);
}

async function save(confirmLockBypass: boolean) {
  const nilai = Number(form.value.nilai);
  if (!Number.isFinite(nilai)) {
    toast.error("Validasi", "Nilai baseline harus angka.");
    return;
  }
  if (form.value.unitKerjaId <= 0 || form.value.indikatorId <= 0) {
    toast.error("Validasi", "Unit dan indikator ID wajib.");
    return;
  }
  saving.value = true;
  try {
    await apiUpsertPlanningBaselineOverride({
      tahunPerencanaan: tahun.value,
      level: level.value,
      unitKerjaId: form.value.unitKerjaId,
      indikatorId: form.value.indikatorId,
      nilai,
      catatan: form.value.catatan.trim(),
      confirmLockBypass,
    });
    toast.success(
      "Tersimpan",
      "Override baseline aktif di seluruh layar perencanaan.",
    );
    editId.value = null;
    form.value = { unitKerjaId: 0, indikatorId: 0, nilai: "", catatan: "" };
    await load();
    if (viewTab.value === "riwayat") await loadRiwayat();
    await refreshResolvePreview();
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (!confirmLockBypass && msg.toLowerCase().includes("dikunci")) {
      const ok = window.confirm(
        "Baseline terkunci. Tetap simpan dengan konfirmasi?",
      );
      if (ok) await save(true);
      return;
    }
    toast.error("Gagal menyimpan", msg);
  } finally {
    saving.value = false;
  }
}

async function removeRow() {
  if (form.value.unitKerjaId <= 0 || form.value.indikatorId <= 0) return;
  const ok = window.confirm(
    "Hapus override? Baseline kembali ke capaian pemantauan / 0.",
  );
  if (!ok) return;
  saving.value = true;
  try {
    await apiDeletePlanningBaselineOverride({
      tahunPerencanaan: tahun.value,
      level: level.value,
      unitKerjaId: form.value.unitKerjaId,
      indikatorId: form.value.indikatorId,
      catatan: form.value.catatan.trim() || "Dihapus Super Admin",
      confirmLockBypass: locked.value,
    });
    toast.success("Dihapus", "Override manual dihapus.");
    editId.value = null;
    form.value = { unitKerjaId: 0, indikatorId: 0, nilai: "", catatan: "" };
    await load();
  } catch (e) {
    toast.error("Gagal hapus", e instanceof Error ? e.message : "");
  } finally {
    saving.value = false;
  }
}

async function toggleLock() {
  lockBusy.value = true;
  try {
    await apiSetPlanningBaselineLock(tahun.value, level.value, !locked.value);
    locked.value = !locked.value;
    toast.success(
      locked.value ? "Dikunci" : "Dibuka",
      `Baseline ${level.value} · ${tahun.value}`,
    );
  } catch (e) {
    toast.error("Gagal ubah kunci", e instanceof Error ? e.message : "");
  } finally {
    lockBusy.value = false;
  }
}

watch([tahun, level, unitFilter], () => {
  void load();
  void refreshResolvePreview();
});

watch([tahun, level], () => {
  if (form.value.unitKerjaId > 0) void refreshIndikatorOptions(true);
});

watch(
  () =>
    [
      form.value.unitKerjaId,
      form.value.indikatorId,
      tahun.value,
      level.value,
    ] as const,
  () => void refreshResolvePreview(),
);

watch(unitFilter, () => syncFormUnitFromFilter());

onMounted(() => {
  void loadUnits();
  void load();
});
</script>

<style scoped>
.sa-bl-hero {
  padding: 0.25rem 0;
}
.sa-bl-title {
  font-size: 1.35rem;
  font-weight: 800;
  color: #0f172a;
  margin: 0;
}
.sa-bl-sub {
  margin: 0.35rem 0 0;
  font-size: 0.875rem;
  color: #475569;
  max-width: 52rem;
}
.sa-bl-filters {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: flex-end;
  padding: 0.85rem 1rem;
  border: 1px solid #dbe5f0;
  border-radius: 0.65rem;
  background: #f8fafc;
}
.sa-bl-filters label {
  display: grid;
  gap: 0.25rem;
  font-size: 0.7rem;
  font-weight: 700;
  color: #64748b;
  text-transform: uppercase;
}
.sa-bl-filters select {
  min-width: 9rem;
  padding: 0.4rem 0.5rem;
  border-radius: 0.4rem;
  border: 1px solid #cbd5e1;
}
.sa-bl-tabs {
  display: flex;
  gap: 0.35rem;
  flex-wrap: wrap;
}
.sa-bl-tab {
  padding: 0.35rem 0.75rem;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  color: #64748b;
  cursor: pointer;
}
.sa-bl-tab.is-active {
  background: #1e40af;
  border-color: #1e40af;
  color: #fff;
}
.sa-bl-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.65rem;
  padding: 1rem;
  background: #fff;
}
.sa-bl-card h2 {
  margin: 0 0 0.35rem;
  font-size: 0.95rem;
  font-weight: 800;
  color: #1e293b;
}
.sa-bl-form-hint {
  margin: 0 0 0.75rem;
  font-size: 0.8rem;
  color: #64748b;
  line-height: 1.45;
}
.sa-bl-warn {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: #b45309;
}
.sa-bl-resolve {
  margin: 0.5rem 0 0;
  font-size: 0.8rem;
  color: #334155;
  line-height: 1.45;
}
.sa-bl-resolve strong {
  font-variant-numeric: tabular-nums;
  color: #0f172a;
}
.sa-bl-input--ro {
  background: #f8fafc;
  color: #64748b;
}
.sa-bl-form {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.65rem;
  margin-bottom: 0.75rem;
}
.sa-bl-span2 {
  grid-column: 1 / -1;
}
.sa-bl-input {
  width: 100%;
  padding: 0.45rem 0.55rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.4rem;
  font-size: 0.875rem;
}
.sa-bl-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
.sa-bl-btn {
  padding: 0.45rem 0.85rem;
  border-radius: 0.45rem;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 0.8rem;
  font-weight: 700;
  cursor: pointer;
}
.sa-bl-btn--primary {
  background: #2663a3;
  border-color: #2663a3;
  color: #fff;
}
.sa-bl-btn--danger {
  border-color: #fecaca;
  color: #b91c1c;
  background: #fef2f2;
}
.sa-bl-btn--ghost {
  background: #f1f5f9;
}
.sa-bl-table-wrap {
  overflow: auto;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.sa-bl-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.sa-bl-table th,
.sa-bl-table td {
  padding: 0.5rem 0.65rem;
  border-bottom: 1px solid #f1f5f9;
  text-align: left;
}
.sa-bl-table th.num,
.sa-bl-table td.num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.sa-bl-ind {
  font-weight: 600;
  color: #334155;
}
.sa-bl-pill {
  font-size: 0.65rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.15rem 0.4rem;
  border-radius: 0.25rem;
  background: #eff6ff;
  color: #1d4ed8;
}
.sa-bl-pill--lock {
  background: #fef3c7;
  color: #92400e;
  align-self: center;
}
.sa-bl-muted {
  color: #94a3b8;
  font-size: 0.75rem;
}
.sa-bl-link {
  font-size: 0.75rem;
  font-weight: 700;
  color: #2563eb;
  background: none;
  border: none;
  cursor: pointer;
}
.sa-bl-empty {
  padding: 2rem;
  text-align: center;
  color: #64748b;
  font-size: 0.875rem;
}
.sa-bl-hint {
  font-size: 0.75rem;
  color: #64748b;
}
</style>
