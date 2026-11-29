<template>
  <div class="ra-add">
    <header class="ra-add-hero">
      <NuxtLink :to="listPath" class="ra-add-back">
        <IconArrowLeft :size="16" aria-hidden="true" />
        Kembali ke daftar rencana aksi
      </NuxtLink>
      <p class="ra-add-eyebrow">Perencanaan · Rencana Aksi</p>
      <h1>Tambah rencana aksi</h1>
      <p class="ra-add-intro">
        Tambahkan aktivitas untuk unit kerja berdasarkan indikator dengan target
        Perjanjian Kinerja (PK) yang telah disetujui.
      </p>
    </header>

    <UiAlert variant="info" title="Informasi pengajuan">
      <p class="ra-add-notice-text">
        Setiap indikator dapat memiliki lebih dari satu aktivitas. Aktivitas
        disimpan sebagai draf; pengajuan kepada verifikator dilakukan secara
        terpisah.
      </p>
    </UiAlert>

    <fieldset :disabled="saving" class="ra-add-fields">
      <section class="ra-add-card">
        <div class="ra-add-card-header">
          <span class="ra-add-step">01</span>
          <div>
            <h2>Konteks rencana aksi</h2>
            <p>
              Pilih tahun, level sasaran, unit kerja, sasaran, dan indikator
              yang sesuai.
            </p>
          </div>
        </div>
        <div class="ra-add-card-body">
          <div class="ra-add-grid">
            <label class="ra-add-field">
              <span>Tahun</span>
              <select v-model.number="year" :disabled="hasActivityText">
                <option v-for="y in years" :key="y" :value="y">{{ y }}</option>
              </select>
            </label>
            <label class="ra-add-field">
              <span>Level sasaran</span>
              <select v-model="level" :disabled="hasActivityText">
                <option value="strategis">Sasaran Strategis (SS)</option>
                <option value="program">Sasaran Program (SP)</option>
                <option value="kegiatan">Sasaran Kegiatan (SK)</option>
              </select>
            </label>
          </div>
          <p v-if="hasActivityText" class="ra-add-hint">
            Untuk mengubah pilihan konteks, kosongkan seluruh uraian aktivitas
            terlebih dahulu.
          </p>
          <p v-if="loadError" role="alert" class="ra-add-error">
            {{ loadError }}
          </p>
          <p v-else-if="loading" class="ra-add-hint" role="status">
            Memuat indikator yang telah disetujui...
          </p>
          <template v-else>
            <label class="ra-add-field">
              <span>Unit kerja</span>
              <select v-model.number="unitId" :disabled="hasActivityText">
                <option :value="0">Pilih unit kerja</option>
                <option v-for="u in units" :key="u.id" :value="u.id">
                  {{ u.label }}
                </option>
              </select>
            </label>
            <label class="ra-add-field">
              <span>Sasaran</span>
              <select
                v-model.number="sasaranId"
                :disabled="!unitId || hasActivityText"
              >
                <option :value="0">Pilih sasaran</option>
                <option v-for="s in sasaran" :key="s.id" :value="s.id">
                  {{ s.label }}
                </option>
              </select>
            </label>
            <label class="ra-add-field">
              <span>Indikator</span>
              <select
                v-model.number="indicatorId"
                :disabled="!sasaranId || hasActivityText"
              >
                <option :value="0">Pilih indikator</option>
                <option
                  v-for="i in indicators"
                  :key="i.indicatorId"
                  :value="i.indicatorId"
                >
                  {{ i.indicatorLabel }}
                </option>
              </select>
            </label>
            <p v-if="!options.length" class="ra-add-warning">
              Belum tersedia indikator dengan target PK yang disetujui pada
              level dan tahun yang dipilih.
            </p>
          </template>
          <div v-if="selected" class="ra-add-summary">
            <div class="ra-add-summary-heading">Ringkasan indikator</div>
            <div class="ra-add-summary-grid">
              <div>
                <span>Unit kerja</span><strong>{{ selected.unitLabel }}</strong>
              </div>
              <div>
                <span>Target PK</span><strong>{{ selected.target }}</strong>
              </div>
              <div>
                <span>Status paket</span>
                <strong v-if="packageLoading">Sedang diperiksa</strong>
                <strong v-else-if="packageError">Tidak dapat diperiksa</strong>
                <strong v-else-if="locked">{{
                  packageStatus === "approved"
                    ? "Disetujui"
                    : "Menunggu verifikasi"
                }}</strong>
                <strong v-else>{{
                  packageStatus === "rejected"
                    ? "Ditolak · dapat diperbaiki"
                    : "Draf"
                }}</strong>
              </div>
            </div>
            <p v-if="packageError" role="alert" class="ra-add-error">
              {{ packageError }}
            </p>
            <p v-else-if="locked" class="ra-add-warning">
              Paket yang telah diajukan atau disetujui tidak dapat diubah. Untuk
              melakukan perbaikan, verifikator perlu menolak paket terlebih
              dahulu.
            </p>
          </div>
        </div>
      </section>

      <section v-if="selected && !locked" class="ra-add-card">
        <div class="ra-add-card-header">
          <span class="ra-add-step">02</span>
          <div>
            <h2>Daftar aktivitas</h2>
            <p>
              Isi sedikitnya satu aktivitas. Setiap uraian minimal 10 karakter.
            </p>
          </div>
        </div>
        <div class="ra-add-card-body">
          <div
            v-for="(item, index) in activities"
            :key="item.id"
            class="ra-add-activity"
          >
            <div class="ra-add-activity-heading">
              <label :for="`ra-activity-${item.id}`"
                >Aktivitas {{ index + 1 }}</label
              >
              <button
                v-if="activities.length > 1"
                type="button"
                class="ra-add-remove"
                :aria-label="`Hapus aktivitas ${index + 1}`"
                @click="activities.splice(index, 1)"
              >
                <IconTrash :size="16" aria-hidden="true" />
                Hapus
              </button>
            </div>
            <textarea
              :id="`ra-activity-${item.id}`"
              v-model="item.text"
              rows="3"
              placeholder="Tuliskan uraian aktivitas secara jelas."
            />
          </div>
          <button
            type="button"
            class="ra-add-secondary ra-add-more"
            @click="addActivity"
          >
            <IconPlus :size="17" aria-hidden="true" />
            Tambah aktivitas
          </button>
        </div>
      </section>
    </fieldset>

    <div class="ra-add-actions">
      <NuxtLink :to="listPath" class="ra-add-secondary">Batal</NuxtLink>
      <button
        type="button"
        :disabled="!canSave"
        class="ra-add-primary"
        @click="save"
      >
        {{ saving ? "Menyimpan..." : "Simpan sebagai draf" }}
      </button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { IconArrowLeft, IconPlus, IconTrash } from "@tabler/icons-vue";
import { useToast } from "#imports";
import UiAlert from "@/components/UI/UiAlert.vue";
import { getRenstraDefaultYear } from "@/utils/masterSasaranDisplay";
import { extractApiErrorMessage } from "@/utils/apiErrorMessage";
import { requireRaScopedApi } from "@/utils/raScopedApiCapability";
import {
  RA_PAKET_USULAN_API,
  raPaketAnchorIndikatorId,
  type RaPaketUsulanApiRow,
  type RaPlanningLevel,
} from "@/utils/raPaketUsulanApi";

type Option = {
  unitId: number;
  unitLabel: string;
  sasaranId: number;
  sasaranLabel: string;
  indicatorId: number;
  indicatorLabel: string;
  target: string;
};

const route = useRoute();
const router = useRouter();
const toast = useToast();
const listPath = computed(
  () => `/${route.params.slug}/perencanaan/rencana-aksi`,
);
const years = [2025, 2026, 2027, 2028, 2029];
const requestedYear = Number(route.query.tahun);
const year = ref(
  years.includes(requestedYear)
    ? requestedYear
    : Number(getRenstraDefaultYear()),
);
const level = ref<RaPlanningLevel>("strategis");
const unitId = ref(0);
const sasaranId = ref(0);
const indicatorId = ref(0);
const options = ref<Option[]>([]);
const loading = ref(false);
const loadError = ref("");
const packageLoading = ref(false);
const packageError = ref("");
const packageStatus = ref("");
const saving = ref(false);
let nextActivityId = 1;
const activities = ref([{ id: nextActivityId, text: "" }]);
const hasActivityText = computed(() =>
  activities.value.some((item) => item.text.trim()),
);
function addActivity() {
  activities.value.push({ id: ++nextActivityId, text: "" });
}

const endpoints: Record<RaPlanningLevel, string> = {
  strategis: "/api/perencanaan/strategis/pk-usulan",
  program: "/api/perencanaan/program/pk-usulan",
  kegiatan: "/api/perencanaan/kegiatan/pk-usulan",
};
let loadSequence = 0;
watch(
  [level, year],
  async () => {
    const seq = ++loadSequence;
    unitId.value = 0;
    options.value = [];
    loadError.value = "";
    loading.value = true;
    try {
      const rows = await $fetch<Record<string, unknown>[]>(
        endpoints[level.value],
        { query: { tahun: year.value } },
      );
      if (seq !== loadSequence) return;
      options.value = rows.flatMap((r) => {
        const ind = Number(
          level.value === "strategis"
            ? r.indikatorStrategisId
            : level.value === "program"
              ? r.indikatorProgramId
              : r.indikatorKinerjaId,
        );
        const sid = Number(
          level.value === "strategis"
            ? r.ssId
            : level.value === "program"
              ? r.spId
              : r.skId,
        );
        const uid = Number(r.unitKerjaId);
        if (
          r.status !== "approved" ||
          Number(r.tahun) !== year.value ||
          !(ind > 0 && sid > 0 && uid > 0)
        )
          return [];
        const sasaranCode =
          level.value === "strategis"
            ? r.kodeSs
            : level.value === "program"
              ? r.kodeSp
              : r.kodeSk;
        const sasaranName =
          level.value === "strategis"
            ? r.sasaranStrategisText
            : level.value === "program"
              ? r.sasaranProgramText
              : r.sasaranKegiatanText;
        const indCode = level.value === "strategis" ? r.kodeIkss : r.kodeIku;
        const indName =
          level.value === "strategis"
            ? r.indikatorStrategis
            : level.value === "program"
              ? r.indikatorProgram
              : r.indikatorKinerja;
        return [
          {
            unitId: uid,
            unitLabel: String(r.unitKerja ?? `Unit #${uid}`),
            sasaranId: sid,
            sasaranLabel:
              [sasaranCode, sasaranName].filter(Boolean).join(" · ") ||
              `Sasaran #${sid}`,
            indicatorId: ind,
            indicatorLabel:
              [indCode, indName].filter(Boolean).join(" · ") ||
              `Indikator #${ind}`,
            target: String(r.targetDisetujui ?? r.targetUsulan ?? "—"),
          },
        ];
      });
    } catch (error) {
      if (seq === loadSequence)
        loadError.value = extractApiErrorMessage(
          error,
          "Gagal memuat indikator dari server.",
        );
    } finally {
      if (seq === loadSequence) loading.value = false;
    }
  },
  { immediate: true },
);

const unique = (values: { id: number; label: string }[]) =>
  [...new Map(values.map((v) => [v.id, v])).values()].sort((a, b) =>
    a.label.localeCompare(b.label, "id", { numeric: true }),
  );
const units = computed(() =>
  unique(options.value.map((o) => ({ id: o.unitId, label: o.unitLabel }))),
);
const sasaran = computed(() =>
  unique(
    options.value
      .filter((o) => o.unitId === unitId.value)
      .map((o) => ({ id: o.sasaranId, label: o.sasaranLabel })),
  ),
);
const indicators = computed(() =>
  options.value.filter(
    (o) => o.unitId === unitId.value && o.sasaranId === sasaranId.value,
  ),
);
const selected = computed(
  () =>
    indicators.value.find((o) => o.indicatorId === indicatorId.value) ?? null,
);
watch(unitId, () => {
  sasaranId.value = 0;
});
watch(sasaranId, () => {
  indicatorId.value = 0;
});

async function fetchPackageStatus(
  option: Option,
  selectedLevel: RaPlanningLevel,
  selectedYear: number,
): Promise<string> {
  const rows = await $fetch<RaPaketUsulanApiRow[]>(RA_PAKET_USULAN_API, {
    query: { tahun: selectedYear, unit_kerja_id: option.unitId },
  });
  return (
    rows.find(
      (r) =>
        r.planningLevel === selectedLevel &&
        Number(r.tahun) === selectedYear &&
        Number(r.unitKerjaId) === option.unitId &&
        raPaketAnchorIndikatorId(r) === option.indicatorId,
    )?.status ?? "draft"
  );
}
let packageSequence = 0;
watch(selected, async (option) => {
  const seq = ++packageSequence;
  packageStatus.value = "";
  packageError.value = "";
  if (!option) {
    packageLoading.value = false;
    return;
  }
  packageLoading.value = true;
  try {
    const status = await fetchPackageStatus(option, level.value, year.value);
    if (seq === packageSequence) packageStatus.value = status;
  } catch (error) {
    if (seq === packageSequence)
      packageError.value = extractApiErrorMessage(
        error,
        "Gagal memeriksa status paket.",
      );
  } finally {
    if (seq === packageSequence) packageLoading.value = false;
  }
});
const locked = computed(
  () =>
    packageStatus.value === "approved" || packageStatus.value === "proposed",
);
const canSave = computed(
  () =>
    !!selected.value &&
    !loading.value &&
    !packageLoading.value &&
    !packageError.value &&
    ["draft", "rejected", "empty"].includes(packageStatus.value) &&
    !saving.value,
);

async function save() {
  const option = selected.value;
  if (!option || !canSave.value) return;
  const filled = activities.value.filter((a) => a.text.trim());
  if (!filled.length || filled.some((a) => a.text.trim().length < 10)) {
    toast.error(
      "Data belum lengkap",
      "Isi sedikitnya satu aktivitas dengan uraian minimal 10 karakter.",
    );
    return;
  }
  saving.value = true;
  let saved = 0;
  try {
    await requireRaScopedApi();
    const pkRows = await $fetch<Record<string, unknown>[]>(
      endpoints[level.value],
      { query: { tahun: year.value, unit_kerja_id: option.unitId } },
    );
    const indicatorField =
      level.value === "strategis"
        ? "indikatorStrategisId"
        : level.value === "program"
          ? "indikatorProgramId"
          : "indikatorKinerjaId";
    if (
      !pkRows.some(
        (r) =>
          Number(r[indicatorField]) === option.indicatorId &&
          Number(r.unitKerjaId) === option.unitId &&
          Number(r.tahun) === year.value &&
          r.status === "approved",
      )
    ) {
      throw new Error(
        "Target PK indikator tidak lagi berstatus disetujui untuk unit dan tahun yang dipilih.",
      );
    }
    for (const item of filled) {
      const status = await fetchPackageStatus(option, level.value, year.value);
      if (!["draft", "rejected", "empty"].includes(status)) {
        packageStatus.value = status;
        throw new Error(
          "Paket telah diajukan atau disetujui sehingga aktivitas tidak dapat ditambahkan.",
        );
      }
      await $fetch("/api/rencana-aksi", {
        method: "POST",
        body: {
          planningLevel: level.value,
          [indicatorField]: option.indicatorId,
          unitKerjaId: option.unitId,
          tahun: year.value,
          namaAksi: item.text.trim(),
        },
      });
      saved++;
      activities.value = activities.value.filter((a) => a.id !== item.id);
    }
    toast.success(
      "Draf berhasil disimpan",
      `${saved} aktivitas telah disimpan. Pengajuan paket dilakukan secara terpisah.`,
    );
    await router.push(`${listPath.value}?tahun=${year.value}`);
  } catch (error) {
    toast.error(
      "Penyimpanan belum selesai",
      `${saved} aktivitas telah disimpan. ${extractApiErrorMessage(error, "Periksa koneksi server dan coba kembali.")}`,
    );
    if (!activities.value.length) addActivity();
  } finally {
    saving.value = false;
  }
}
</script>

<style scoped>
.ra-add {
  max-width: 62rem;
  margin: 0 auto;
  padding-bottom: 3rem;
  display: grid;
  gap: 1rem;
}
.ra-add-hero {
  padding: 1.5rem;
  border: 1px solid #d5e4f2;
  border-radius: 0.875rem;
  background: linear-gradient(120deg, #f1f7fc 0%, #fff 80%);
}
.ra-add-back {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  color: #245d96;
  font-size: 0.8125rem;
  font-weight: 600;
  text-decoration: none;
}
.ra-add-back:hover {
  text-decoration: underline;
}
.ra-add-eyebrow {
  margin: 1.25rem 0 0.35rem;
  color: #47749c;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}
.ra-add-hero h1 {
  margin: 0;
  color: #0f2743;
  font-size: 1.5rem;
  font-weight: 700;
}
.ra-add-intro,
.ra-add-notice-text {
  margin: 0.45rem 0 0;
  color: #475569;
  font-size: 0.875rem;
  line-height: 1.6;
}
.ra-add-notice-text {
  margin: 0;
  font-size: 0.8125rem;
}
.ra-add-notice-text--secondary {
  margin-top: 0.35rem;
}
.ra-add-fields {
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  display: grid;
  gap: 1rem;
}
.ra-add-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.875rem;
  background: #fff;
  box-shadow: 0 1px 3px rgb(15 23 42 / 4%);
  overflow: hidden;
}
.ra-add-card-header {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 1.1rem 1.25rem;
  border-bottom: 1px solid #e2e8f0;
}
.ra-add-step {
  flex: none;
  display: grid;
  place-items: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
  background: #eaf3fb;
  color: #245d96;
  font-size: 0.75rem;
  font-weight: 700;
}
.ra-add-card-header h2 {
  margin: 0;
  color: #0f172a;
  font-size: 0.9375rem;
  font-weight: 700;
}
.ra-add-card-header p {
  margin: 0.25rem 0 0;
  color: #64748b;
  font-size: 0.8125rem;
  line-height: 1.5;
}
.ra-add-card-body {
  display: grid;
  gap: 1rem;
  padding: 1.25rem;
}
.ra-add-grid,
.ra-add-summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
}
.ra-add-field {
  display: grid;
  gap: 0.4rem;
  min-width: 0;
  color: #334155;
  font-size: 0.8125rem;
  font-weight: 600;
}
.ra-add-field select,
.ra-add-activity textarea {
  width: 100%;
  min-width: 0;
  padding: 0.7rem 0.75rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  background: #fff;
  color: #0f172a;
  font-size: 0.875rem;
  font-weight: 400;
}
.ra-add-field select:focus-visible,
.ra-add-activity textarea:focus-visible {
  outline: 2px solid #60a5fa;
  outline-offset: 2px;
}
.ra-add-field select:disabled {
  background: #f8fafc;
  color: #64748b;
  cursor: not-allowed;
}
.ra-add-hint,
.ra-add-warning,
.ra-add-error {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.5;
}
.ra-add-hint {
  color: #64748b;
}
.ra-add-warning {
  color: #92400e;
}
.ra-add-error {
  color: #b91c1c;
}
.ra-add-summary {
  display: grid;
  gap: 0.75rem;
  padding: 1rem;
  border: 1px solid #dbeafe;
  border-radius: 0.625rem;
  background: #f8fbff;
}
.ra-add-summary-heading {
  color: #1e3a5f;
  font-size: 0.8125rem;
  font-weight: 700;
}
.ra-add-summary-grid {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.ra-add-summary-grid div {
  display: grid;
  gap: 0.25rem;
  min-width: 0;
}
.ra-add-summary-grid span {
  color: #64748b;
  font-size: 0.75rem;
}
.ra-add-summary-grid strong {
  color: #1e293b;
  font-size: 0.8125rem;
  overflow-wrap: anywhere;
}
.ra-add-activity {
  display: grid;
  gap: 0.5rem;
}
.ra-add-activity-heading {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  color: #334155;
  font-size: 0.8125rem;
  font-weight: 600;
}
.ra-add-activity textarea {
  resize: vertical;
  line-height: 1.5;
}
.ra-add-remove {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border: 0;
  background: transparent;
  color: #b91c1c;
  font-size: 0.75rem;
  font-weight: 600;
  cursor: pointer;
}
.ra-add-actions {
  display: flex;
  justify-content: flex-end;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.ra-add-primary,
.ra-add-secondary {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  min-height: 2.5rem;
  padding: 0.55rem 1rem;
  border-radius: 0.5rem;
  font-size: 0.8125rem;
  font-weight: 700;
  text-decoration: none;
  cursor: pointer;
}
.ra-add-primary {
  border: 1px solid #1e4f83;
  background: #1e4f83;
  color: #fff;
}
.ra-add-primary:hover:not(:disabled) {
  background: #163f6b;
}
.ra-add-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.ra-add-secondary {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #334155;
}
.ra-add-secondary:hover {
  background: #f8fafc;
}
.ra-add-more {
  justify-self: start;
  color: #245d96;
  border-color: #b9d1e8;
}
@media (max-width: 640px) {
  .ra-add-hero {
    padding: 1.15rem;
  }
  .ra-add-grid,
  .ra-add-summary-grid {
    grid-template-columns: 1fr;
  }
  .ra-add-card-header,
  .ra-add-card-body {
    padding: 1rem;
  }
}
</style>
