<template>
  <div class="unit-laporan">
    <header class="unit-laporan-hero">
      <div class="unit-laporan-hero__row">
        <div>
          <h1 class="unit-laporan-hero__title">Laporan kinerja triwulan</h1>
          <p class="unit-laporan-hero__sub">
            {{
              isElevatedAudience
                ? browseMode === "kelompok"
                  ? "Laporan triwulan seluruh unit dalam kelompok penugasan Anda (Eselon I). Hanya pratinjau."
                  : "Daftar laporan kinerja triwulan seluruh unit kerja LAN. Hanya melihat laporan yang telah disimpan."
                : isPimpinanReadOnly
                  ? "Pratinjau laporan triwulan unit Anda (baca saja)."
                  : "Unit kerja mengisi narasi laporan; capaian mengikuti data pemantauan yang telah diverifikasi."
            }}
          </p>
        </div>
        <div v-if="!isElevatedAudience" class="unit-laporan-hero__actions">
          <FilterDropdown
            v-model="tahun"
            :options="yearOptions"
            :icon="IconCalendarEvent"
            placeholder="Tahun"
            class="unit-laporan-year"
          />
        </div>
      </div>
    </header>

    <div
      v-if="loadError"
      class="unit-laporan-alert unit-laporan-alert--warn"
      role="alert"
    >
      {{ loadError }}
      <button
        type="button"
        class="unit-laporan-btn unit-laporan-btn--ghost ml-2 mt-2"
        @click="fetchLaporan"
      >
        Coba lagi
      </button>
    </div>

    <div v-if="loading" class="unit-laporan-loading">
      <div class="unit-laporan-spinner" aria-hidden="true" />
      <span>Memuat data…</span>
    </div>

    <template v-else-if="!isElevatedAudience">
      <div
        v-if="twSlots.length"
        class="unit-laporan-stats unit-laporan-stats--duo"
      >
        <div
          v-for="block in statBlocks"
          :key="block.key"
          class="unit-laporan-stat"
          :class="block.cardClass"
        >
          <p class="unit-laporan-stat__label">{{ block.label }}</p>
          <p class="unit-laporan-stat__value">{{ block.value }}</p>
          <p v-if="block.hint" class="unit-laporan-stat__hint">
            {{ block.hint }}
          </p>
        </div>
      </div>

      <section class="unit-laporan-panel">
        <header class="unit-laporan-panel__header">
          <h2 class="unit-laporan-panel__header-title">Daftar per triwulan</h2>
        </header>
        <div class="unit-laporan-table-wrap">
          <table
            class="unit-laporan-table unit-laporan-table--tw-slots"
            aria-label="Laporan per triwulan"
          >
            <thead>
              <tr>
                <th scope="col">Triwulan</th>
                <th scope="col">Status laporan</th>
                <th scope="col">Terakhir disimpan</th>
                <th scope="col">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="slot in twSlots"
                :key="slot.tw"
                class="unit-laporan-row"
              >
                <td>
                  <div class="unit-laporan-tw">
                    <span class="unit-laporan-tw__badge">{{
                      twShort[slot.tw]
                    }}</span>
                    <span class="unit-laporan-tw__name">{{ slot.title }}</span>
                  </div>
                </td>
                <td>
                  <span
                    class="unit-laporan-status"
                    :class="statusClass(slot.laporanStatusLabel)"
                  >
                    {{ slot.laporanStatusLabel }}
                  </span>
                </td>
                <td class="unit-laporan-td-saved">
                  <time
                    v-if="slot.laporanId && slot.savedAt"
                    class="unit-laporan-saved-time"
                    :datetime="slot.savedAt"
                  >
                    {{ formatSavedAt(slot.savedAt) }}
                  </time>
                  <span v-else class="unit-laporan-saved-empty">—</span>
                </td>
                <td class="unit-laporan-td-act">
                  <div class="unit-laporan-act">
                    <template v-if="slot.laporanId">
                      <NuxtLink
                        :to="previewLaporanTo(slot)"
                        class="unit-laporan-btn unit-laporan-btn--ghost"
                      >
                        <IconEye :size="16" stroke-width="2" />
                        Lihat
                      </NuxtLink>
                      <template v-if="!isPimpinanReadOnly">
                        <NuxtLink
                          :to="editLaporanTo(slot)"
                          class="unit-laporan-btn unit-laporan-btn--ghost"
                        >
                          Edit
                        </NuxtLink>
                        <button
                          type="button"
                          class="unit-laporan-btn unit-laporan-btn--danger"
                          @click="deleteLaporan(slot.laporanId)"
                        >
                          Hapus
                        </button>
                      </template>
                    </template>
                    <template v-else-if="!isPimpinanReadOnly">
                      <NuxtLink
                        :to="buatLaporanTo(slot)"
                        class="unit-laporan-btn unit-laporan-btn--primary"
                      >
                        Isi laporan
                      </NuxtLink>
                    </template>
                    <span v-else class="unit-laporan-saved-empty"
                      >Belum ada laporan</span
                    >
                  </div>
                </td>
              </tr>
              <tr v-if="!twSlots.length && !loading">
                <td colspan="4" class="unit-laporan-empty">
                  Tidak ada baris triwulan. Muat ulang halaman atau pilih menu
                  <NuxtLink
                    :to="tahunanListHref"
                    class="unit-laporan-link inline-block mt-2"
                  >
                    Laporan tahunan
                  </NuxtLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <section
        v-if="riwayatLainTahun.length"
        class="unit-laporan-panel unit-laporan-panel--sub"
      >
        <h2 class="unit-laporan-panel__title">Riwayat tahun lain</h2>
        <div class="unit-laporan-table-wrap unit-laporan-table-wrap--plain">
          <table class="unit-laporan-table unit-laporan-table--plain">
            <thead>
              <tr>
                <th>Tahun</th>
                <th>Triwulan</th>
                <th>Status</th>
                <th class="unit-laporan-th-act">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="laporan in riwayatLainTahun" :key="laporan.id">
                <td class="tabular-nums font-semibold">{{ laporan.tahun }}</td>
                <td class="whitespace-nowrap">{{ laporan.triwulan }}</td>
                <td>
                  <span
                    class="unit-laporan-status"
                    :class="statusClass(mapStatus(laporan.status))"
                  >
                    {{ mapStatus(laporan.status) }}
                  </span>
                </td>
                <td class="unit-laporan-td-act">
                  <NuxtLink
                    :to="`/${routeSlug}/laporan/kinerja-triwulan/preview?id=${laporan.id}`"
                    class="unit-laporan-btn unit-laporan-btn--ghost"
                    title="Lihat"
                  >
                    <IconEye :size="16" stroke-width="2" />
                    Lihat
                  </NuxtLink>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>

    <LaporanKinerjaOrgTriwulanPanel
      v-else
      v-model:tahun="tahun"
      :year-options="yearOptions"
      :route-slug="routeSlug"
      :records="laporanList"
      :units="unitList"
      :loading="loading"
      :kelompok-scope="kelompokBrowseScope"
      :scope-unit-names="scopeUnitNames"
    />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

import { computed, ref, onMounted, watch } from "vue";
import { useRoute } from "vue-router";
import { IconCalendarEvent, IconEye } from "@tabler/icons-vue";
import FilterDropdown from "@/components/FilterDropdown.vue";
import { useAuthUser } from "~/composables/useAuthUser";
import {
  isLaporanOrgBrowseMode,
  isPimpinanUnitLaporanReadOnly,
  needsKelompokLaporanBrowseScope,
  resolveLaporanKinerjaBrowseMode,
  unitNamesUnderKelompokRoot,
} from "@/utils/laporanKinerjaBrowse";
import { resolveDashboardKelompokScope } from "@/utils/dashboardKelompokScope";
import {
  capaianUnitNamesFromDashboardStats,
  filterLaporanByKelompokUnitNames,
  resolveLaporanKelompokDisplayScope,
} from "@/utils/laporanKelompokDashboardScope";
import type { LaporanOrgBrowseKelompokScope } from "@/utils/laporanKinerjaOrgBrowse";
import { resolveRoleSlug } from "@/utils/roles";
import {
  getRenstraDefaultYear,
  RENSTRA_YEARS,
} from "@/utils/masterSasaranDisplay";
import { resolveUnitKinerjaScope } from "@/utils/unitKinerjaScope";
import type {
  KinerjaIntegrationLevel,
  LaporanTriwulan,
} from "@/utils/kinerjaIntegrationStore";
import {
  buildLaporanTriwulanIndexSlots,
  LAPORAN_KINERJA_TW_TRIWULAN,
  mapLaporanHeaderStatusLabel,
  slotStatusBadgeClass,
  type LaporanTriwulanHeaderRecord,
  type LaporanTriwulanIndexSlot,
} from "@/utils/laporanTriwulanIndexSlots";
import {
  triwulanLabelToRoman,
  triwulanRomanToFormLabel,
} from "@/utils/laporanTriwulanCompile";
import { PEMANTAUAN_TW_LABEL } from "@/utils/unitPemantauanTriwulan";
import LaporanKinerjaOrgTriwulanPanel from "@/components/laporan/LaporanKinerjaOrgTriwulanPanel.vue";
import { normalizeUnitList } from "@/utils/sasaranUnitFilter";
import {
  normalizeLaporanSummaryHeader,
  resolveLaporanHeaderSavedAt,
} from "@/utils/laporanHeaderSavedAt";
import { formatAppDateTime } from "@/utils/appTime";

const twShort: Record<LaporanTriwulan, string> = {
  I: "TW I",
  II: "TW II",
  III: "TW III",
  IV: "TW IV",
};

const route = useRoute();
const { authUser, role } = useAuthUser();
const laporanList = ref<LaporanTriwulanHeaderRecord[]>([]);
const kelompokBrowseScope = ref<LaporanOrgBrowseKelompokScope | null>(null);
const scopeUnitNames = ref<string[]>([]);

async function loadKelompokAllowedUnitNames(y: number): Promise<string[]> {
  if (!needsKelompokLaporanBrowseScope(authUser.value, role.value)) {
    kelompokBrowseScope.value = null;
    scopeUnitNames.value = [];
    return [];
  }
  const scope = resolveDashboardKelompokScope(authUser.value, role.value);
  const stats = await $fetch<unknown>("/api/dashboard/stats", {
    query: {
      tahun: y,
      ...(scope.unitKerjaId ? { unitKelompokId: scope.unitKerjaId } : {}),
    },
  });
  kelompokBrowseScope.value = resolveLaporanKelompokDisplayScope(
    scope.unitKerjaId,
    stats,
  );
  const fromStats = capaianUnitNamesFromDashboardStats(stats);
  const fromMaster =
    scope.unitKerjaId != null
      ? unitNamesUnderKelompokRoot(unitList.value, scope.unitKerjaId)
      : [];
  const names = [...new Set([...fromStats, ...fromMaster])];
  scopeUnitNames.value = names;
  return names;
}
const twSlots = ref<LaporanTriwulanIndexSlot[]>([]);
const loading = ref(true);
const loadError = ref("");
const tahun = ref(getRenstraDefaultYear());
const yearOptions = [...RENSTRA_YEARS];

const browseMode = computed(() =>
  resolveLaporanKinerjaBrowseMode(authUser.value, role.value),
);
const isElevatedAudience = computed(() =>
  isLaporanOrgBrowseMode(browseMode.value),
);
const isPimpinanReadOnly = computed(() =>
  isPimpinanUnitLaporanReadOnly(authUser.value, role.value),
);

const routeSlug = computed(() => {
  const fromRoute = String(route.params.slug ?? "").trim();
  if (fromRoute) return fromRoute;
  return resolveRoleSlug({ role_kode: role.value });
});

const tahunanListHref = computed(
  () => `/${routeSlug.value}/laporan/kinerja-tahunan`,
);

const primaryPemantauanLevel = computed((): KinerjaIntegrationLevel => {
  const scope = resolveUnitKinerjaScope(authUser.value);
  const keys = scope.pemantauanKeys;
  if (keys.includes("kegiatan")) return "kegiatan";
  if (keys.includes("program")) return "program";
  if (keys.includes("strategis")) return "strategis";
  return "kegiatan";
});

const { data: unitListRaw } = useFetch("/api/unit-kerja", {
  lazy: !isElevatedAudience.value,
  default: () => [],
});
const unitList = computed(() => normalizeUnitList(unitListRaw.value));

const riwayatLainTahun = computed(() =>
  laporanList.value
    .filter((l) => Number(l.tahun) !== Number(tahun.value))
    .sort((a, b) => Number(b.tahun) - Number(a.tahun)),
);

const statBlocks = computed(() => {
  const labels = twSlots.value.map((s) => s.laporanStatusLabel);
  const tersimpan = labels.filter((l) =>
    /tersimpan|draft|diajukan|disetujui/i.test(l),
  ).length;
  const belum = labels.filter((l) => /belum/i.test(l)).length;
  return [
    {
      key: "done",
      label: "Laporan Tersimpan",
      value: String(tersimpan),
      hint: "Laporan yang telah Anda simpan",
      cardClass: "unit-laporan-stat--done",
    },
    {
      key: "open",
      label: "Belum disusun",
      value: String(belum),
      hint: "Klik tombol Isi laporan untuk mulai menyusun",
      cardClass: "unit-laporan-stat--open",
    },
  ];
});

function statusClass(label: string) {
  const tailwind = slotStatusBadgeClass(label);
  if (tailwind.includes("emerald")) return "unit-laporan-status--ok";
  if (tailwind.includes("amber")) return "unit-laporan-status--draft";
  if (tailwind.includes("blue")) return "unit-laporan-status--wait";
  if (tailwind.includes("red")) return "unit-laporan-status--bad";
  return "unit-laporan-status--empty";
}

function mapStatus(raw?: string) {
  return mapLaporanHeaderStatusLabel(raw);
}

function buatLaporanTo(slot: LaporanTriwulanIndexSlot) {
  const tw = encodeURIComponent(slot.formLabel);
  const th = encodeURIComponent(String(tahun.value));
  return `/${routeSlug.value}/laporan/kinerja-triwulan/add?tw=${tw}&tahun=${th}`;
}

function editLaporanTo(slot: LaporanTriwulanIndexSlot) {
  const tw = encodeURIComponent(slot.formLabel);
  const th = encodeURIComponent(String(tahun.value));
  const id = encodeURIComponent(String(slot.laporanId ?? ""));
  return `/${routeSlug.value}/laporan/kinerja-triwulan/add?tw=${tw}&tahun=${th}&id=${id}`;
}

function previewLaporanTo(slot: LaporanTriwulanIndexSlot) {
  if (slot.laporanId != null && String(slot.laporanId).trim() !== "") {
    return `/${routeSlug.value}/laporan/kinerja-triwulan/preview?id=${slot.laporanId}`;
  }
  const tw = encodeURIComponent(slot.tw);
  const th = encodeURIComponent(String(tahun.value));
  return `/${routeSlug.value}/laporan/kinerja-triwulan/preview?mode=draft&tw=${tw}&tahun=${th}`;
}

function fallbackTwSlots(): LaporanTriwulanIndexSlot[] {
  return LAPORAN_KINERJA_TW_TRIWULAN.map((tw) => {
    const hit = laporanList.value.find(
      (r) =>
        Number(r.tahun) === Number(tahun.value) &&
        triwulanLabelToRoman(String(r.triwulan ?? "")) === tw,
    );
    const has = hit?.id != null && String(hit.id).trim() !== "";
    return {
      tw,
      formLabel: triwulanRomanToFormLabel(tw),
      title: PEMANTAUAN_TW_LABEL[tw],
      periodeHint: "",
      periodePhase: "ditutup",
      periodLocked: false,
      laporanId: has ? hit!.id! : null,
      laporanStatusLabel: has ? mapStatus(hit?.status) : "Belum dibuat",
      canBuat: !has,
      canLihat: has,
      canEdit: has,
      canHapus: has,
      savedAt: has ? resolveLaporanHeaderSavedAt(hit) : null,
    };
  });
}

function formatSavedAt(iso: string) {
  return formatAppDateTime(iso);
}

async function refreshTwSlots() {
  if (isElevatedAudience.value || !authUser.value?.unit_kerja) {
    twSlots.value = [];
    return;
  }
  try {
    twSlots.value = await buildLaporanTriwulanIndexSlots({
      tahun: Number(tahun.value),
      unitKerja: authUser.value.unit_kerja,
      level: primaryPemantauanLevel.value,
      laporanRecords: laporanList.value,
    });
  } catch {
    twSlots.value = fallbackTwSlots();
  }
}

async function fetchLaporan() {
  loadError.value = "";
  if (!isElevatedAudience.value && !authUser.value?.unit_kerja) {
    loading.value = false;
    return;
  }
  loading.value = true;
  try {
    const query: Record<string, string | number> = {
      tahun: Number(tahun.value),
    };
    if (!isElevatedAudience.value && authUser.value?.unit_kerja) {
      query.unitKerja = authUser.value.unit_kerja;
    }
    const y = Number(tahun.value);
    const [data, allowedNames] = await Promise.all([
      $fetch<unknown>("/api/laporan-kinerja-triwulan", { query }),
      isElevatedAudience.value
        ? loadKelompokAllowedUnitNames(y)
        : Promise.resolve([]),
    ]);
    let rows = (
      Array.isArray(data) ? data : ((data as { data?: unknown })?.data ?? [])
    ).map(
      (row) =>
        normalizeLaporanSummaryHeader(
          row as Record<string, unknown>,
        ) as LaporanTriwulanHeaderRecord,
    );
    if (
      isElevatedAudience.value &&
      allowedNames.length &&
      needsKelompokLaporanBrowseScope(authUser.value, role.value)
    ) {
      rows = filterLaporanByKelompokUnitNames(rows, allowedNames);
    }
    laporanList.value = rows;
    await refreshTwSlots();
  } catch {
    laporanList.value = [];
    loadError.value =
      "Gagal memuat daftar laporan. Periksa backend (port 8081) lalu coba lagi.";
    try {
      await refreshTwSlots();
    } catch {
      twSlots.value = [];
    }
  } finally {
    loading.value = false;
  }
}

async function deleteLaporan(id: number | string | null) {
  if (id == null) return;
  if (
    !confirm(
      "Yakin ingin menghapus laporan ini? Data yang dihapus tidak dapat dikembalikan.",
    )
  )
    return;
  try {
    await $fetch("/api/laporan-kinerja-triwulan", {
      method: "DELETE",
      body: { id },
    });
    await fetchLaporan();
    alert("Laporan berhasil dihapus.");
  } catch {
    alert("Gagal menghapus laporan.");
  }
}

function tryLoad() {
  if (isElevatedAudience.value) {
    void fetchLaporan();
    return;
  }
  if (authUser.value?.unit_kerja) {
    void fetchLaporan();
  } else {
    loading.value = false;
  }
}

function applyTahunFromRoute() {
  const q = Number(route.query.tahun);
  if (Number.isFinite(q) && q > 0) tahun.value = q;
}

onMounted(() => {
  applyTahunFromRoute();
  tryLoad();
});

watch(() => route.query.tahun, applyTahunFromRoute);

watch(
  () => authUser.value?.unit_kerja,
  (val) => {
    if (val) tryLoad();
  },
);

watch(tahun, () => {
  void fetchLaporan();
});
</script>

<style scoped>
.unit-laporan-stats--duo {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (max-width: 540px) {
  .unit-laporan-stats--duo {
    grid-template-columns: 1fr;
  }
}

.unit-laporan-th-act,
.unit-laporan-td-act {
  text-align: center;
}

.unit-laporan-table--tw-slots .unit-laporan-td-act .unit-laporan-act {
  justify-content: center;
}
.unit-laporan-table--plain td {
  padding: 0.65rem 0.75rem;
  border-bottom: 1px solid #f1f5f9;
  text-align: left;
  vertical-align: middle;
}
.unit-laporan-table--plain .unit-laporan-td-act {
  text-align: center;
}
.unit-laporan-meta {
  display: block;
  font-size: 0.6875rem;
  font-weight: 500;
  color: #94a3b8;
  margin-top: 0.1rem;
}
.w-no {
  width: 3rem;
  text-align: center;
}

/* Tombol aksi — di sini agar tetap tampil dengan <style scoped src="unit-laporan.css"> */
.unit-laporan-act .unit-laporan-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  min-height: 2.35rem;
  padding: 0 0.95rem;
  border-radius: 0.45rem;
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  text-decoration: none;
  cursor: pointer;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
}

.unit-laporan-act .unit-laporan-btn--primary {
  color: #fff;
  background: linear-gradient(180deg, #2f6db0 0%, #1e4f83 100%);
  border-color: #17406b;
}

.unit-laporan-act .unit-laporan-btn--ghost:hover {
  border-color: #1e4f83;
  color: #1e4f83;
  background: #f8fafc;
}

.unit-laporan-act .unit-laporan-btn--danger {
  color: #b91c1c;
  border-color: #fecaca;
  background: #fff;
}

.unit-laporan-act .unit-laporan-btn--danger:hover:not(:disabled) {
  background: #fef2f2;
}

.unit-laporan-act .unit-laporan-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  pointer-events: none;
}
</style>

<style
  scoped
  src="../../../../../../../app/assets/css/unit-laporan.css"
></style>
