<template>
  <div class="dashboard-page space-y-4" :class="{ 'dashboard-page--unit': isScopedDashboardRole }">
    <header class="dash-top">
      <div class="dash-top__brand">
        <p class="dash-top__kicker">SI-REVA · LAN RI</p>
        <h1 class="dash-top__title">Dashboard Kinerja</h1>
        <p v-if="isScopedDashboardRole && authUser?.unit_kerja" class="dash-top__subtitle">
          {{ authUser.unit_kerja }}
        </p>
        <p v-else-if="dashboardKelompokLabel" class="dash-top__subtitle">
          {{ dashboardKelompokLabel }}
        </p>
        <p v-else-if="isKelompokDashboardView" class="dash-top__subtitle">
          Dashboard per kelompok
        </p>
        <p v-else class="dash-top__subtitle">
          Sistem Perencanaan dan Evaluasi Kinerja
        </p>
        <ul class="dash-top__meta" aria-label="Informasi data">
          <li class="dash-top__meta-item">
            <IconClock :size="13" aria-hidden="true" />
            <span>Diperbarui {{ lastUpdate }}</span>
          </li>
          <li class="dash-top__meta-item dash-top__meta-item--accent">
            Renstra {{ renstraLabel }}
          </li>
        </ul>
      </div>
      <div class="dash-top__tools" aria-label="Filter tahun capaian">
        <span class="dash-top__year-label">Tahun capaian</span>
        <div class="dash-top__year-wrap">
          <select
            id="dash-year-select"
            v-model.number="selectedYear"
            class="dash-top__year-select"
          >
            <option v-for="y in renstraYearOptions" :key="y" :value="y">{{ y }}</option>
          </select>
          <IconChevronDown class="dash-top__year-chevron" :size="14" />
        </div>
        <button
          type="button"
          class="dash-top__refresh"
          title="Muat ulang data"
          :disabled="statsPending"
          @click="refreshStats"
        >
          <IconRefresh :size="16" :class="{ 'animate-spin': statsPending }" />
        </button>
      </div>
    </header>

    <div v-if="isScopedDashboardRole" class="dash-unit-deadline-below">
      <UnitDashboardBerandaRow :tahun="selectedYear" :slug-base="slugBase" :read-only="isPimpinanRole" />
    </div>

    <div
      v-if="statsFetchError"
      class="dash-alert dash-alert--error"
      role="alert"
    >
      <p class="dash-alert__title">Data dashboard tidak dapat dimuat</p>
      <p v-if="isPimpinanRole" class="dash-alert__text">
        Periksa koneksi dan unit penugasan pimpinan, lalu coba lagi.
      </p>
      <p v-else class="dash-alert__text">
        Backend API tidak merespons (pastikan layanan backend berjalan di port
        8081). Nomor di bawah menampilkan “—” sampai koneksi berhasil.
      </p>
      <button
        type="button"
        class="dash-alert__btn"
        :disabled="statsPending"
        @click="refreshStats"
      >
        Coba lagi
      </button>
    </div>

    <div v-else-if="statsUiBusy && !yearStats" class="dash-loading" role="status">
      <div class="dash-loading__spinner" />
      <p>Memuat dashboard tahun {{ selectedYear }}…</p>
    </div>

    <!-- Blok 1: Ringkasan capaian tahun berjalan -->
  <section class="dash-block dash-block--capaian" aria-labelledby="dash-sec-capaian">
      <header class="dash-capaian-head">
        <h2 id="dash-sec-capaian" class="dash-capaian-head__title">Capaian {{ selectedYear }}</h2>
      </header>

      <div
        class="dash-kpi-board"
        :class="{ 'dash-stat-grid--dim': initialStatsLoad }"
      >
        <article
          class="dash-kpi-card dash-kpi-card--orange"
          aria-labelledby="dash-kpi-iku"
        >
          <div class="dash-kpi-card__decor" aria-hidden="true" />
          <h3 id="dash-kpi-iku" class="dash-kpi-card__title">Jumlah Indikator Kinerja</h3>
          <div class="dash-kpi-card__rule" aria-hidden="true" />
          <div class="dash-kpi-card__main dash-kpi-card__main--stack">
            <p class="dash-kpi-card__pct dash-kpi-card__pct--num">{{ ikuScopeTotalDisplay }}</p>
            <p class="dash-kpi-card__hint">{{ ikuTotalCaption }}</p>
          </div>
        </article>

        <article class="dash-kpi-card dash-kpi-card--blue" aria-labelledby="dash-kpi-capaian">
          <div class="dash-kpi-card__decor" aria-hidden="true" />
          <h3 id="dash-kpi-capaian" class="dash-kpi-card__title">Rata-rata capaian PK</h3>
          <div class="dash-kpi-card__rule" aria-hidden="true" />
          <div class="dash-kpi-card__main dash-kpi-card__main--stack">
            <p class="dash-kpi-card__pct">{{ capaianHeroPercent }}</p>
            <p class="dash-kpi-card__hint">Berdasarkan data tervalidasi.</p>
          </div>
        </article>

        <article
          class="dash-kpi-card dash-kpi-card--gold"
          aria-labelledby="dash-kpi-laporan"
        >
          <div class="dash-kpi-card__decor" aria-hidden="true" />
          <h3 id="dash-kpi-laporan" class="dash-kpi-card__title">Kelengkapan pengisian</h3>
          <div class="dash-kpi-card__rule" aria-hidden="true" />
          <div class="dash-kpi-card__main dash-kpi-card__main--kelengkapan">
            <p v-if="ikuKelengkapanSummary" class="dash-kpi-card__kelengkapan-lead">
              {{ ikuKelengkapanSummary }}
            </p>
            <p v-else class="dash-kpi-card__kelengkapan-lead dash-kpi-card__kelengkapan-lead--muted">—</p>
            <dl v-if="ikuKelengkapan" class="dash-kpi-card__facts dash-kpi-card__facts--status">
              <div class="dash-kpi-card__row dash-kpi-card__row--status">
                <dt>Disetujui</dt>
                <dd>{{ statNum(ikuKelengkapan.disetujui) }}</dd>
              </div>
              <div class="dash-kpi-card__row dash-kpi-card__row--status">
                <dt>Menunggu validasi</dt>
                <dd>{{ statNum(ikuKelengkapan.menunggu) }}</dd>
              </div>
              <div class="dash-kpi-card__row dash-kpi-card__row--status">
                <dt>Draft</dt>
                <dd>{{ statNum(ikuKelengkapan.draft) }}</dd>
              </div>
              <div class="dash-kpi-card__row dash-kpi-card__row--status">
                <dt>Belum terisi</dt>
                <dd>{{ statNum(ikuKelengkapan.belum) }}</dd>
              </div>
            </dl>
          </div>
        </article>

        <button
          type="button"
          class="dash-kpi-card dash-kpi-card--coral dash-kpi-card--action"
          aria-label="Buka daftar IKU prioritas"
          @click="scrollToIkuPrioritas"
        >
          <div class="dash-kpi-card__decor" aria-hidden="true" />
          <h3 class="dash-kpi-card__title">IKU prioritas</h3>
          <div class="dash-kpi-card__rule" aria-hidden="true" />
          <div class="dash-kpi-card__main dash-kpi-card__main--stack">
            <p class="dash-kpi-card__lead">Indikator belum mencapai 100%.</p>
            <p class="dash-kpi-card__cta dash-kpi-card__link">Buka daftar</p>
          </div>
        </button>
      </div>
    </section>

    <!-- Blok 2: Grafik capaian (data API) -->
    <section class="dash-block dash-block--charts" aria-labelledby="dash-sec-charts">
      <div class="dash-block__head">
        <h2 id="dash-sec-charts" class="dash-block__title">Visualisasi</h2>
        <p class="dash-block__desc">{{ chartsBlockDesc }}</p>
      </div>
      <ClientOnly>
        <DashboardKinerjaCharts
          v-model:unit-sort="sortOrder"
          :stats="effectiveStats"
          :tahun="selectedYear"
          :show-ss="dashShowSs"
          :show-sp="dashShowSp"
          :show-sk="dashShowSk"
          :show-all-units="role === 'verifikator'"
          :unit-preview-limit="role === 'super_admin' ? 5 : 3"
          @open-unit-series="openUnitSeriesModal"
          @scroll-to-iku-prioritas="scrollToIkuPrioritasFromChart"
        />
      </ClientOnly>
      <DashboardUnitCapaianLineModal
        :open="showUnitSeriesModal"
        :unit-name="unitSeriesName"
        :tahun="selectedYear"
        @close="showUnitSeriesModal = false"
      />
      <div class="dash-unit-cta dash-unit-cta--link-only">
        <button
          type="button"
          class="dash-link-btn"
          @click="showUnitModal = true"
        >
          Lihat daftar unit <span class="ml-0.5">&gt;</span>
        </button>
      </div>
    </section>

    <!-- Blok 4: IKU prioritas -->
    <section
      id="dash-sec-iku"
      class="dash-block dash-block--iku-prioritas"
      :class="{ 'dash-block--iku-prioritas-pulse': ikuPrioritasScrollPulse }"
      aria-labelledby="dash-sec-iku-title"
    >
      <div class="dash-block__head dash-block__head--row">
        <div>
          <h2 id="dash-sec-iku-title" class="dash-block__title">
            Daftar IKU prioritas di bawah target
          </h2>
          <p class="dash-block__desc">
            Indikator yang belum mencapai 100%, termasuk status
            <strong>Perlu Akselerasi</strong> dan <strong>Belum Tercapai</strong>.
          </p>
        </div>
      </div>
    <div class="dash-panel dash-prioritas">
      <div class="dash-prioritas__scroll">
        <table class="dash-prioritas__table">
          <thead>
            <tr>
              <th class="dash-prioritas__th dash-prioritas__th--no" scope="col">No.</th>
              <th class="dash-prioritas__th" scope="col">Indikator</th>
              <th class="dash-prioritas__th dash-prioritas__th--unit" scope="col">Unit kerja</th>
              <th class="dash-prioritas__th dash-prioritas__th--num dash-prioritas__hide-sm" scope="col">
                Target {{ selectedYear }}
              </th>
              <th class="dash-prioritas__th dash-prioritas__th--num dash-prioritas__hide-sm" scope="col">
                Realisasi
              </th>
              <th class="dash-prioritas__th dash-prioritas__th--cap" scope="col">Capaian</th>
              <th class="dash-prioritas__th dash-prioritas__th--status" scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!prioritasPreviewRows.length">
              <td colspan="7" class="dash-prioritas__empty">
                Belum ada indikator di bawah 100% untuk ditampilkan.
              </td>
            </tr>
            <tr
              v-for="row in prioritasPreviewRows"
              :key="row.no"
              class="dash-prioritas__row"
            >
              <td class="dash-prioritas__td dash-prioritas__td--no">
                {{ row.no }}
              </td>
              <td class="dash-prioritas__td dash-prioritas__td--iku">
                <span class="dash-prioritas__iku" :title="row.iku">{{ row.iku }}</span>
              </td>
              <td class="dash-prioritas__td dash-prioritas__td--unit">
                <span class="dash-prioritas__unit" :title="row.unit">{{ row.unit }}</span>
              </td>
              <td class="dash-prioritas__td dash-prioritas__td--num dash-prioritas__hide-sm">
                {{ row.target }}
              </td>
              <td class="dash-prioritas__td dash-prioritas__td--num dash-prioritas__hide-sm">
                {{ row.realisasi }}
              </td>
              <td class="dash-prioritas__td dash-prioritas__td--cap">
                <div class="dash-prioritas__cap">
                  <div class="dash-prioritas__bar-wrap" role="presentation">
                    <div
                      class="dash-prioritas__bar"
                      :style="prioritasBarStyle(row)"
                    />
                  </div>
                  <span class="dash-prioritas__pct">{{ row.capaian }}</span>
                </div>
              </td>
              <td class="dash-prioritas__td dash-prioritas__td--status">
                <span
                  class="dash-prioritas__badge"
                  :class="prioritasStatusBadgeClass(row)"
                >
                  {{ prioritasStatusLabel(row) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <footer class="dash-prioritas__foot">
        <span class="dash-prioritas__foot-text">{{ ikuPrioritasFooterLine }}</span>
        <button type="button" class="dash-link-btn dash-prioritas__foot-btn" @click="showIkuModal = true">
          Lihat semua
        </button>
      </footer>
    </div>
    </section>

    <!-- Modal: Semua Capaian per Unit Kerja -->
    <div
      v-if="showUnitModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 transition-opacity duration-200"
      @click.self="showUnitModal = false"
    >
      <div
        class="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-100 m-4 flex flex-col max-h-[85vh]"
        @click.stop
      >
        <!-- Header -->
        <div
          class="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center"
        >
          <div class="space-y-0.5">
            <h2 class="text-base font-extrabold text-slate-800">
              {{ unitModalTitle }}
            </h2>
            <p class="text-xs text-slate-500 font-medium">
              {{ unitModalSubtitle }}
            </p>
          </div>
          <button
            @click="showUnitModal = false"
            class="text-slate-400 hover:text-slate-600 transition-colors text-2xl font-semibold leading-none"
          >
            &times;
          </button>
        </div>

        <!-- Filter & Search Controls -->
        <div
          class="px-6 py-4 border-b border-slate-100 bg-white grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div class="relative">
            <input
              v-model="searchQuery"
              type="text"
              placeholder="Cari unit kerja..."
              class="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all font-medium placeholder:text-slate-400"
            />
            <IconSearch
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              :size="16"
            />
          </div>
          <div class="relative">
            <select
              v-model="modalSortOrder"
              class="appearance-none w-full bg-white border border-slate-200 rounded-xl pl-4 pr-10 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500 transition-all cursor-pointer"
            >
              <option value="tertinggi">Urutkan: Capaian Tertinggi</option>
              <option value="terendah">Urutkan: Capaian Terendah</option>
              <option value="abjad">Urutkan: Nama Unit Kerja (A-Z)</option>
            </select>
            <IconChevronDown
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              :size="16"
            />
          </div>
        </div>

        <!-- Scrollable List -->
        <div class="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          <div
            v-for="(unit, idx) in filteredModalUnits"
            :key="unit.name"
            role="button"
            tabindex="0"
            class="flex items-center gap-4 py-2 border-b border-slate-50 last:border-0 hover:bg-slate-50/30 px-2 rounded-lg transition-colors cursor-pointer"
            @click="openUnitSeriesModal(unit)"
            @keydown.enter="openUnitSeriesModal(unit)"
          >
            <span
              class="text-xs font-bold text-slate-400 w-6 shrink-0 text-center"
              >{{ idx + 1 }}</span
            >
            <div class="flex-1 min-w-0">
              <div
                class="text-xs font-bold text-slate-800 truncate mb-1.5 flex items-center gap-2"
                :title="unit.name"
              >
                <span class="truncate">{{ unit.name }}</span>
              </div>
              <div class="flex items-center gap-3">
                <div
                  class="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden"
                >
                  <div
                    class="h-full rounded-full transition-all duration-500"
                    :style="unitModalBarStyle(unit.value)"
                  ></div>
                </div>
                <span
                  class="text-xs font-extrabold text-slate-800 w-12 text-right shrink-0"
                  >{{ unit.value }}%</span
                >
              </div>
            </div>
          </div>
          <div
            v-if="filteredModalUnits.length === 0"
            class="text-center py-8 text-sm text-slate-400 font-medium"
          >
            <template v-if="searchQuery.trim()">
              Tidak ditemukan unit kerja yang cocok dengan kata kunci.
            </template>
            <template v-else-if="modalCapaianUnits.length === 0">
              Belum ada unit kerja dalam daftar capaian kelompok ini.
            </template>
            <template v-else>
              Tidak ada baris yang ditampilkan.
            </template>
          </div>
        </div>

        <div
          class="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end"
        >
          <button
            @click="showUnitModal = false"
            class="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-sm transition-all shadow-sm"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>

    <!-- Modal: Detail IKU Belum Tercapai / Perlu Akselerasi -->
    <div
      v-if="showIkuModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 transition-opacity duration-200"
      @click.self="showIkuModal = false"
    >
      <div
        class="bg-white rounded-2xl shadow-xl w-full max-w-5xl overflow-hidden border border-slate-100 m-4 flex flex-col max-h-[90vh]"
        @click.stop
      >
        <!-- Header -->
        <div
          class="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center"
        >
          <div class="space-y-0.5">
            <h2 class="text-base font-extrabold text-slate-800">
              Detail IKU Belum Tercapai / Perlu Akselerasi
            </h2>
            <p class="text-xs text-slate-500 font-medium">
              Seluruh Indikator Kinerja yang pencapaiannya belum memenuhi target
              (di bawah 100%)
            </p>
          </div>
          <button
            @click="showIkuModal = false"
            class="text-slate-400 hover:text-slate-600 transition-colors text-2xl font-semibold leading-none"
          >
            &times;
          </button>
        </div>

        <!-- Search & Sort Controls -->
        <div
          class="px-6 py-3 border-b border-slate-100 bg-white grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          <div class="relative">
            <input
              v-model="ikuSearchQuery"
              type="text"
              placeholder="Cari nama IKU atau unit kerja..."
              class="w-full pl-9 pr-4 py-2 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-red-100 focus:border-red-400 transition-all font-medium placeholder:text-slate-400"
            />
            <IconSearch
              class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              :size="16"
            />
          </div>
          <div class="relative">
            <select
              v-model="ikuSortOrder"
              class="appearance-none w-full bg-white border border-slate-200 rounded-xl pl-4 pr-10 py-2 text-sm font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-red-100 focus:border-red-400 transition-all cursor-pointer"
            >
              <option value="terendah">Urutkan: Capaian Terendah</option>
              <option value="tertinggi">Urutkan: Capaian Tertinggi</option>
              <option value="abjad_iku">Urutkan: Nama IKU (A-Z)</option>
              <option value="abjad_unit">Urutkan: Unit Kerja (A-Z)</option>
            </select>
            <IconChevronDown
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
              :size="16"
            />
          </div>
        </div>

        <!-- Summary badges -->
        <div
          class="px-6 py-3 border-b border-slate-100 bg-red-50/40 flex items-center gap-4 flex-wrap"
        >
          <span class="text-xs font-semibold text-slate-600"
            >Total ditemukan:
            <span class="font-extrabold text-red-600">{{
              filteredIkuPrioritas.length
            }}</span>
            IKU</span
          >
          <span
            v-if="
              filteredIkuPrioritas.filter((r) => r.status === 'Belum Tercapai')
                .length > 0
            "
            class="px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-extrabold border border-red-200"
          >
            {{
              filteredIkuPrioritas.filter((r) => r.status === "Belum Tercapai")
                .length
            }}
            Belum Tercapai
          </span>
          <span
            v-if="
              filteredIkuPrioritas.filter((r) => isPerluAkselerasiStatus(r.status))
                .length > 0
            "
            class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-extrabold border border-amber-200"
          >
            {{
              filteredIkuPrioritas.filter((r) => isPerluAkselerasiStatus(r.status))
                .length
            }}
            Perlu Akselerasi
          </span>
        </div>

        <!-- Scrollable Table -->
        <div class="flex-1 overflow-y-auto">
          <table class="w-full text-left border-collapse">
            <thead class="sticky top-0 z-10">
              <tr class="bg-slate-50 border-b border-slate-200">
                <th
                  class="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider w-10"
                >
                  No.
                </th>
                <th
                  class="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  Indikator Kinerja
                </th>
                <th
                  class="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider"
                >
                  Unit Kerja
                </th>
                <th
                  class="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center"
                >
                  Target
                </th>
                <th
                  class="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center"
                >
                  Realisasi
                </th>
                <th
                  class="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center"
                >
                  Capaian
                </th>
                <th
                  class="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center"
                >
                  Deviasi
                </th>
                <th
                  class="py-3 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center w-32"
                >
                  Status
                </th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-slate-700">
              <tr
                v-for="(row, idx) in filteredIkuPrioritas"
                :key="row.no"
                class="hover:bg-slate-50/60 transition-colors"
              >
                <td class="py-3 px-4 text-sm font-semibold text-slate-400">
                  {{ idx + 1 }}
                </td>
                <td
                  class="py-3 px-4 text-sm font-bold text-slate-800 leading-snug max-w-xs"
                >
                  {{ row.iku }}
                </td>
                <td class="py-3 px-4 text-xs font-semibold text-slate-500">
                  {{ row.unit }}
                </td>
                <td
                  class="py-3 px-4 text-sm font-bold text-slate-700 text-center"
                >
                  {{ row.target }}
                </td>
                <td
                  class="py-3 px-4 text-sm font-bold text-slate-700 text-center"
                >
                  {{ row.realisasi }}
                </td>
                <td
                  class="py-3 px-4 text-sm font-extrabold text-center"
                  :class="ikuCapaianCellClass(row.capaian)"
                >
                  {{ row.capaian }}
                </td>
                <td
                  class="py-3 px-4 text-sm font-extrabold text-center"
                  :class="
                    parseFloat(row.deviasi) < 0
                      ? 'text-red-500'
                      : 'text-emerald-600'
                  "
                >
                  {{ row.deviasi }}
                </td>
                <td class="py-3 px-4 text-center">
                  <span
                    class="inline-block px-2 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wide border"
                    :class="ikuStatusBadgeClass(row.status)"
                    >{{ row.status }}</span
                  >
                </td>
              </tr>
            </tbody>
          </table>
          <div
            v-if="filteredIkuPrioritas.length === 0"
            class="text-center py-12 text-sm text-slate-400 font-medium"
          >
            Tidak ditemukan IKU yang cocok dengan pencarian.
          </div>
        </div>

        <!-- Footer -->
        <div
          class="px-6 py-4 border-t border-slate-100 bg-slate-50/50 flex justify-end"
        >
          <button
            @click="showIkuModal = false"
            class="px-4 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-sm transition-all shadow-sm"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from "vue";
import { useRoute } from "vue-router";
import { useAuthUser } from "~/composables/useAuthUser";
import { resolveUnitKinerjaScope } from "@/utils/unitKinerjaScope";
import { SIDEBAR_MENU_ROUTES } from "@/constants/sidebarMenuRoutes";
import { getRenstraDefaultYear, listRenstraYears } from "@/utils/masterSasaranDisplay";
import { useKinerjaIntegrationSync } from "@/composables/useKinerjaIntegrationSync";
import { useMasterIkuTotals } from "@/composables/useMasterIkuTotals";
import {
  capaianOverallRadialValue,
  capaianReportedTotal,
  ikuPkAktifAvailable,
  ikuPkAktifTotal,
} from "@/utils/dashboardCapaianTransparency";
import {
  capaianPctStatusColor,
  capaianPctStatusKey,
  capaianPctStatusLabel,
} from "@/utils/dashboardIkuStatus";
import { formatAppDateTime } from "@/utils/appTime";
import DashboardKinerjaCharts from "@/components/UI/DashboardKinerjaCharts.vue";
import DashboardUnitCapaianLineModal from "@/components/UI/DashboardUnitCapaianLineModal.vue";
import UnitDashboardBerandaRow from "@/components/unit/UnitDashboardBerandaRow.vue";
import {
  IconClock,
  IconChevronDown,
  IconSearch,
  IconRefresh,
} from "@tabler/icons-vue";
import {
  isKelompokDashboardRole,
  isUnitKerjaDashboardRole,
} from "@/utils/kinerjaOrgAudience";
import { isGlobalDashboardRole, resolveDashboardKelompokScope } from "@/utils/dashboardKelompokScope";

const route = useRoute();
const { role, authUser, refreshAuthProfile } = useAuthUser();

const unitKinerjaScope = computed(() => resolveUnitKinerjaScope(authUser.value))
/** Panel deadline + filter API per nama unit — hanya role `unit_kerja`. */
const isScopedUnitRole = computed(() => isUnitKerjaDashboardRole(role.value))
const isPimpinanRole = computed(() => role.value === "pimpinan")
const isScopedDashboardRole = computed(() => isScopedUnitRole.value || isPimpinanRole.value)

/** Pimpinan dan user admin memakai tampilan kelompok. */
const isKelompokDashboardView = computed(
  () => isKelompokDashboardRole(role.value) && !isGlobalDashboardRole(role.value),
)

const dashboardKelompokScope = computed(() =>
  resolveDashboardKelompokScope(authUser.value, role.value),
);

const dashboardKelompokId = computed(() => dashboardKelompokScope.value.unitKerjaId);

const dashboardKelompokLabel = computed(() => {
  if (isGlobalDashboardRole(role.value)) return "";
  const groupName = String(yearStats.value?.kelompokUnitKerjaNama ?? "").trim();
  if (groupName) return groupName;
  const fromUser = String(authUser.value?.unit_kerja ?? "").trim();
  if (fromUser) return fromUser;
  const fromPenugasan = String(
    yearStats.value?.kelompokPenugasanUnitNama ?? "",
  ).trim();
  if (fromPenugasan) return fromPenugasan;
  const fromScope = dashboardKelompokScope.value.unitLabel;
  if (fromScope) return fromScope;
  return "";
});

const chartsBlockDesc =
  "Distribusi capaian indikator kinerja dan unit kerja.";

function isPerluAkselerasiStatus(status?: string) {
  return status === "Perlu Akselerasi" || status === "Perlu Perhatian";
}

function ikuCapaianCellClass(capaian: string | number | undefined) {
  const key = capaianPctStatusKey(parseFloat(String(capaian ?? "")));
  if (key === "tercapai") return "text-emerald-600";
  if (key === "perlu") return "text-amber-600";
  return "text-red-600";
}

function unitModalBarStyle(value: number) {
  const n = Math.min(100, Math.max(0, Number(value) || 0));
  return {
    width: n <= 0 ? "4%" : `${n}%`,
    backgroundColor: capaianPctStatusColor(value),
  };
}

function ikuStatusBadgeClass(status?: string) {
  if (status === "Tercapai") {
    return "bg-emerald-50 text-emerald-700 border-emerald-100";
  }
  if (status === "Belum Tercapai") {
    return "bg-red-50 text-red-600 border-red-100";
  }
  if (isPerluAkselerasiStatus(status)) {
    return "bg-amber-50 text-amber-700 border-amber-100";
  }
  return "bg-slate-50 text-slate-600 border-slate-100";
}
const dashShowSs = computed(() =>
  !isScopedDashboardRole.value ||
  unitKinerjaScope.value.perencanaanKeys.includes("strategis") ||
  unitKinerjaScope.value.pemantauanKeys.includes("strategis"),
)
const dashShowSp = computed(() =>
  !isScopedDashboardRole.value ||
  unitKinerjaScope.value.perencanaanKeys.includes("program") ||
  unitKinerjaScope.value.pemantauanKeys.includes("program"),
)
const dashShowSk = computed(() =>
  !isScopedDashboardRole.value ||
  unitKinerjaScope.value.perencanaanKeys.includes("kegiatan") ||
  unitKinerjaScope.value.pemantauanKeys.includes("kegiatan"),
)

const slugBase = computed(() => `/${String(route.params.slug ?? "")}`);

const FALLBACK_YEARS = [2025, 2026, 2027, 2028, 2029];

const renstraYearOptions = computed(() => {
  const ys = listRenstraYears().map((y) => Number(y));
  return ys.length ? ys : FALLBACK_YEARS;
});

const renstraLabel = computed(() => {
  const ys = renstraYearOptions.value;
  return ys.length ? `${ys[0]}–${ys[ys.length - 1]}` : "—";
});

const selectedYear = ref(Number(getRenstraDefaultYear()));

const unitKerjaQueryName = computed(() => {
  if (!isScopedUnitRole.value) return undefined;
  const name = String(authUser.value?.unit_kerja ?? "").trim();
  return name || undefined;
});

const lastUpdate = ref(formatAppDateTime(new Date(), { withSeconds: false }));

function touchLastUpdate() {
  lastUpdate.value = formatAppDateTime(new Date(), { withSeconds: false });
}

function statNum(v: unknown): number | string {
  if (v === null || v === undefined) return "—";
  const n = Number(v);
  return Number.isFinite(n) ? n : "—";
}

function statPercent(v: unknown): string {
  if (v === null || v === undefined) return "—";
  const n = Number(v);
  if (!Number.isFinite(n)) return "—";
  const rounded = Math.round(n * 10) / 10;
  return `${rounded}%`;
}

const { totals: masterIkuTotals, pending: masterIkuPending, refresh: refreshMasterIku } =
  useMasterIkuTotals()

/** Data stats hanya dipakai UI jika `tahun` respons sama dengan filter. */
function isStatsForYear(
  raw: Record<string, unknown> | null | undefined,
  year: number,
): boolean {
  if (!raw) return false
  const t = Number(raw.tahun)
  if (!Number.isFinite(t)) return true
  return t === year
}

const dashboardScopedStats = computed(
  () =>
    isScopedUnitRole.value ||
    !!unitKerjaQueryName.value ||
    (isKelompokDashboardView.value && !!dashboardKelompokId.value),
)

/** Total IKU Renstra global (152) hanya bila tidak ada filter unit/kelompok. */
const effectiveStats = computed(() => {
  const s = stats.value
  if (!s || !isStatsForYear(s, selectedYear.value)) return undefined
  if (dashboardScopedStats.value) return s
  if (String(s.totalIkuSumber ?? '') === 'master_level_scope' && Number(s.totalIku) > 0) {
    return s
  }
  const m = masterIkuTotals.value
  if (masterIkuPending.value || m.total <= 0) return s
  return {
    ...s,
    totalIku: m.total,
    totalIkuStrategis: m.strategis,
    totalIkuProgram: m.program,
    totalIkuKegiatan: m.kegiatan,
    totalIkuSumber: m.sumber,
  }
})

const capaianHeroPercent = computed(() => {
  const s = effectiveStats.value
  if (!s) return "—"
  return statPercent(capaianOverallRadialValue(s) ?? s.capaian)
})

function kelengkapanCoerce(v: unknown): number | null {
  if (v === null || v === undefined) return null
  const n = Number(v)
  return Number.isFinite(n) ? n : null
}

/** Status laporan per indikator katalog unit (sinkron dengan drill-down modal). */
const ikuKelengkapan = computed(() => {
  const s = yearStats.value as Record<string, unknown> | null | undefined
  if (!s) return null
  const total = kelengkapanCoerce(s.ikuScopeIndikatorTotal ?? s.ikuPkAktifTotal)
  if (total == null || total <= 0) return null

  const hasScopeBreakdown =
    kelengkapanCoerce(s.ikuScopeLaporanDisetujui) != null ||
    kelengkapanCoerce(s.ikuScopeMenungguValidasi) != null ||
    kelengkapanCoerce(s.ikuScopeDraft) != null ||
    kelengkapanCoerce(s.ikuScopeBelumTerisi) != null

  let disetujui = kelengkapanCoerce(s.ikuScopeLaporanDisetujui)
  let menunggu = kelengkapanCoerce(s.ikuScopeMenungguValidasi)
  let draft = kelengkapanCoerce(s.ikuScopeDraft)
  let belum = kelengkapanCoerce(s.ikuScopeBelumTerisi)

  if (!hasScopeBreakdown) {
    disetujui = kelengkapanCoerce(s.capaianReportedTotal) ?? 0
    menunggu = 0
    draft = 0
    belum = Math.max(0, total - disetujui)
  } else {
    disetujui = disetujui ?? 0
    menunggu = menunggu ?? 0
    draft = draft ?? 0
    belum = belum ?? Math.max(0, total - disetujui - menunggu - draft)
  }

  const tercapai =
    kelengkapanCoerce(s.ikuScopeTercapai) ??
    kelengkapanCoerce(s.ikuStatusTercapai) ??
    0

  return {
    total,
    disetujui,
    menunggu,
    draft,
    belum,
    tercapai,
    fraction: `${disetujui}/${total}`,
  }
})

const ikuScopeTotalDisplay = computed(() => {
  const k = ikuKelengkapan.value
  if (k?.total != null) return k.total
  const s = yearStats.value
  const n = Number(s?.ikuScopeIndikatorTotal ?? s?.ikuPkAktifTotal)
  return Number.isFinite(n) && n >= 0 ? n : "—"
})

const ikuTotalCaption = computed(() => {
  const k = ikuKelengkapan.value
  const n =
    k?.total ??
    kelengkapanCoerce(
      typeof ikuScopeTotalDisplay.value === "number"
        ? ikuScopeTotalDisplay.value
        : null,
    )
  if (n == null || n < 0) return `Total IKU · tahun ${selectedYear.value}`
  return `Total ${n} IKU · tahun ${selectedYear.value}`
})

const ikuKelengkapanSummary = computed(() => {
  const k = ikuKelengkapan.value
  if (!k) return ""
  return `${k.disetujui} dari ${k.total} indikator · laporan disetujui`
})

const capaianLaporanFractionScoped = computed(
  () => ikuKelengkapan.value?.fraction ?? "—",
)

const capaianLaporanFraction = computed(() => capaianLaporanFractionScoped.value)

const capaianBelumTerlapor = computed(() => {
  const reported = capaianReportedTotal(effectiveStats.value ?? null)
  const op = ikuPkAktifTotal(effectiveStats.value ?? null)
  if (reported === null || !Number.isFinite(op) || op <= 0) return null
  return Math.max(0, op - reported)
})

const capaianPkCoveragePct = computed(() => {
  const s = effectiveStats.value
  const op = ikuPkAktifTotal(s)
  const master = Number(s?.totalIku)
  if (!ikuPkAktifAvailable(s) || op <= 0 || !Number.isFinite(master) || master <= 0) return "—"
  return `${Math.round((op / master) * 10000) / 100}%`
})

type IkuPrioritasRow = {
  no?: number
  iku?: string
  unit?: string
  target?: string | number
  realisasi?: string | number
  capaian?: string
  capNum?: number
  status?: string
}

const PRIORITAS_PREVIEW = 4

const prioritasPreviewRows = computed(() => {
  const list = (yearStats.value?.ikuPrioritas as IkuPrioritasRow[] | undefined) ?? []
  return list.slice(0, PRIORITAS_PREVIEW)
})

function prioritasCapPct(row: IkuPrioritasRow): number {
  const n = Number(row.capNum)
  if (Number.isFinite(n)) return Math.max(0, n)
  const parsed = parseFloat(String(row.capaian ?? '').replace('%', ''))
  return Number.isFinite(parsed) ? Math.max(0, parsed) : 0
}

function prioritasBarStyle(row: IkuPrioritasRow) {
  const pct = prioritasCapPct(row)
  const width = pct <= 0 ? 4 : Math.min(100, pct)
  return {
    width: `${width}%`,
    background: capaianPctStatusColor(pct),
  }
}

function prioritasStatusLabel(row: IkuPrioritasRow): string {
  return capaianPctStatusLabel(prioritasCapPct(row))
}

function prioritasStatusBadgeClass(row: IkuPrioritasRow): string {
  const key = capaianPctStatusKey(prioritasCapPct(row))
  if (key === 'belum') return 'dash-prioritas__badge--crit'
  if (key === 'perlu') return 'dash-prioritas__badge--warn'
  return 'dash-prioritas__badge--ok'
}

const ikuPrioritasFooterLine = computed(() => {
  const n = effectiveStats.value?.ikuPrioritas?.length ?? 0
  const shown = Math.min(PRIORITAS_PREVIEW, n)
  if (n <= 0) return 'Tidak ada indikator di bawah 100%.'
  return `Menampilkan ${shown} dari ${n} indikator belum tercapai penuh`
})

const ikuDilaporkanDisplay = computed(() => {
  const n = capaianReportedTotal(effectiveStats.value ?? null)
  return n == null ? '—' : n
})

const ikuTidakDilaksanakanShow = computed(() => {
  const n = Number(effectiveStats.value?.ikuTidakDilaksanakanTotal)
  return Number.isFinite(n) && n > 0
})

function findVerticalScrollParent(el: HTMLElement): HTMLElement | null {
  let node: HTMLElement | null = el.parentElement
  while (node) {
    const oy = window.getComputedStyle(node).overflowY
    if ((oy === 'auto' || oy === 'scroll') && node.scrollHeight > node.clientHeight + 4) {
      return node
    }
    node = node.parentElement
  }
  const main = document.querySelector('.custom-content-scroll')
  return main instanceof HTMLElement ? main : null
}

function scrollToIkuPrioritas() {
  if (!import.meta.client) return
  const target = document.getElementById('dash-sec-iku')
  if (!target) return

  const scroller = findVerticalScrollParent(target)
  if (scroller) {
    const scTop = scroller.getBoundingClientRect().top
    const tTop = target.getBoundingClientRect().top
    const top = scroller.scrollTop + (tTop - scTop) - 20
    scroller.scrollTo({ top: Math.max(0, top), behavior: 'smooth' })
    return
  }
  target.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

const ikuPrioritasScrollPulse = ref(false)

function scrollToIkuPrioritasFromChart() {
  scrollToIkuPrioritas()
  ikuPrioritasScrollPulse.value = true
  window.setTimeout(() => {
    ikuPrioritasScrollPulse.value = false
  }, 2200)
}

const {
  data: stats,
  pending: statsPending,
  error: statsFetchError,
  refresh: refreshStats,
} = useFetch<any>("/api/dashboard/stats", {
  lazy: true,
  server: false,
  credentials: "include",
  key: computed(
    () =>
      `dashboard-stats-${selectedYear.value}-${unitKerjaQueryName.value ?? ""}-${dashboardKelompokId.value ?? "all"}`,
  ),
  query: computed(() => ({
    tahun: selectedYear.value,
    ...(unitKerjaQueryName.value ? { unitKerja: unitKerjaQueryName.value } : {}),
    ...(dashboardKelompokId.value
      ? { unitKelompokId: dashboardKelompokId.value }
      : {}),
  })),
  watch: [selectedYear, unitKerjaQueryName, dashboardKelompokId],
  onResponse({ response }) {
    if (response.ok) touchLastUpdate();
  },
});

const yearStats = computed(() =>
  isStatsForYear(stats.value, selectedYear.value) ? stats.value : null,
);

const statsUiBusy = computed(
  () => statsPending.value || !isStatsForYear(stats.value, selectedYear.value),
);

/** Hanya saat muat pertama — jangan kunci interaksi saat refresh data di belakang layar. */
const initialStatsLoad = computed(() => !yearStats.value && statsPending.value);

function doRefreshStats() {
  void refreshStats();
  void refreshMasterIku();
}

useKinerjaIntegrationSync(doRefreshStats);

function onDashboardResync() {
  doRefreshStats();
}

function onVisibilityChange() {
  if (document.visibilityState === "visible") onDashboardResync();
}

let dashboardPollTimer: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  if (!import.meta.client) return;
  if (!isScopedUnitRole.value) {
    void refreshAuthProfile().then(() => refreshStats());
  }
  void refreshMasterIku();
  window.addEventListener("focus", onDashboardResync);
  document.addEventListener("visibilitychange", onVisibilityChange);
  dashboardPollTimer = setInterval(() => {
    if (document.visibilityState === "visible") onDashboardResync();
  }, 90_000);
});

onUnmounted(() => {
  if (!import.meta.client) return;
  window.removeEventListener("focus", onDashboardResync);
  document.removeEventListener("visibilitychange", onVisibilityChange);
  if (dashboardPollTimer) clearInterval(dashboardPollTimer);
});

const sortOrder = ref("tertinggi");

// Modal & Filter States for Unit Kerja Capaian
const showUnitModal = ref(false);
const showUnitSeriesModal = ref(false);
const unitSeriesName = ref("");
const searchQuery = ref("");
const modalSortOrder = ref("tertinggi");

type UnitCapaianRow = { name: string; value: number };

const unitModalTitle = computed(() => {
  if (dashboardKelompokId.value && dashboardKelompokLabel.value) {
    return `Capaian Unit Kerja — ${dashboardKelompokLabel.value}`;
  }
  return "Capaian Unit Kerja";
});

const unitModalSubtitle = computed(() => {
  if (dashboardKelompokId.value) {
    return "klik baris untuk melihat grafik (Renstra · PK · realisasi)";
  }
  return "Daftar capaian per unit — klik baris untuk melihat grafik (Renstra · PK · realisasi)";
});

function openUnitSeriesModal(unit: UnitCapaianRow) {
  unitSeriesName.value = unit.name;
  showUnitSeriesModal.value = true;
}

const modalCapaianUnits = computed(() => {
  const units = (yearStats.value?.capaianUnit as UnitCapaianRow[] | undefined) ?? [];
  return units.filter((u) => String(u?.name ?? "").trim().length > 0);
});

const filteredModalUnits = computed(() => {
  let result = [...modalCapaianUnits.value];
  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase();
    result = result.filter((u) => u.name.toLowerCase().includes(q));
  }
  if (modalSortOrder.value === "tertinggi") {
    result.sort((a, b) => b.value - a.value);
  } else if (modalSortOrder.value === "terendah") {
    result.sort((a, b) => a.value - b.value);
  } else if (modalSortOrder.value === "abjad") {
    result.sort((a, b) =>
      a.name.localeCompare(b.name, "id", { sensitivity: "base" }),
    );
  }
  return result;
});

const totalUnitsCount = computed(() => yearStats.value?.capaianUnit?.length || 0);

// Path to view all IKUs (Indikator Kinerja Utama) by user role
const ikuLihatSemuaPath = computed(() => {
  const roleStr = role.value?.toLowerCase() || "";
  const slug = route.params.slug;
  if (roleStr === "super_admin") {
    return `/${slug}/pemantauan-kinerja/sasaran-program`;
  }
  if (roleStr === "pimpinan") {
    return `/${slug}/cascading`;
  }
  if (roleStr === "unit_kerja") {
    const keys = unitKinerjaScope.value.pemantauanKeys;
    if (keys.includes("strategis")) {
      return `/${slug}${SIDEBAR_MENU_ROUTES.pemantauanSasaranStrategis}`;
    }
    if (keys.includes("program")) {
      return `/${slug}${SIDEBAR_MENU_ROUTES.pemantauanSasaranProgram}`;
    }
    return `/${slug}${SIDEBAR_MENU_ROUTES.pemantauanSasaranKegiatan}`;
  }
  return `/${slug}/pemantauan-kinerja/sasaran-kegiatan`;
});

// Modal & Filter States for IKU Prioritas / Perlu Akselerasi
const showIkuModal = ref(false);
const ikuSearchQuery = ref("");
const ikuSortOrder = ref("terendah");

const filteredIkuPrioritas = computed(() => {
  const all = yearStats.value?.ikuPrioritas || [];
  let result = [...all];

  // Filter by search query (IKU name or unit name)
  if (ikuSearchQuery.value.trim()) {
    const q = ikuSearchQuery.value.toLowerCase();
    result = result.filter(
      (r) =>
        r.iku?.toLowerCase().includes(q) || r.unit?.toLowerCase().includes(q),
    );
  }

  // Sort
  if (ikuSortOrder.value === "terendah") {
    result.sort((a, b) => (a.capNum ?? 0) - (b.capNum ?? 0));
  } else if (ikuSortOrder.value === "tertinggi") {
    result.sort((a, b) => (b.capNum ?? 0) - (a.capNum ?? 0));
  } else if (ikuSortOrder.value === "abjad_iku") {
    result.sort(
      (a, b) => a.iku?.localeCompare(b.iku, "id", { sensitivity: "base" }) ?? 0,
    );
  } else if (ikuSortOrder.value === "abjad_unit") {
    result.sort(
      (a, b) =>
        a.unit?.localeCompare(b.unit, "id", { sensitivity: "base" }) ?? 0,
    );
  }

  return result;
});
</script>

<style scoped>
.dashboard-page {
  --dash-brand-50: var(--sv-brand-50, #f3f8fc);
  --dash-brand-100: var(--sv-brand-100, #cbdeec);
  --dash-brand-700: var(--sv-brand-700, #2c78c8);
  --dash-brand-800: var(--sv-brand-800, #1d5691);
  --dash-brand-900: var(--sv-brand-900, #164a7a);
}

/* —— Header SI-REVA —— */
.dash-top {
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1rem 1.1rem 1.05rem;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  background: linear-gradient(
    135deg,
    #ffffff 0%,
    var(--dash-brand-50) 55%,
    #f8fafc 100%
  );
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.06);
  border-left: 4px solid var(--dash-brand-800);
}

@media (min-width: 768px) {
  .dash-top {
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    gap: 1.25rem;
  }
}

.dash-unit-deadline-below {
  margin-top: -0.35rem;
  width: 100%;
}

.dash-top__kicker {
  margin: 0 0 0.15rem;
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--dash-brand-700);
}

.dash-top__title {
  margin: 0;
  font-size: clamp(1.25rem, 2.5vw, 1.5rem);
  font-weight: 800;
  color: var(--dash-brand-900);
  letter-spacing: -0.02em;
  line-height: 1.2;
}

.dash-top__subtitle {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #475569;
  line-height: 1.4;
  max-width: 36rem;
}

.dash-top__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
  margin: 0.65rem 0 0;
  padding: 0;
  list-style: none;
}

.dash-top__meta-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  padding: 0.28rem 0.55rem;
  border-radius: 999px;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid #e2e8f0;
}

.dash-top__meta-item--accent {
  color: var(--dash-brand-800);
  border-color: var(--dash-brand-100);
  background: #fff;
}

.dash-unit-cta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid #e2e8f0;
}

.dash-unit-cta--link-only {
  justify-content: flex-end;
}

.dash-top__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
  padding: 0.45rem 0.55rem;
  border-radius: 0.6rem;
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid #e2e8f0;
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.9);
}

.dash-top__year-label {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.08em;
  color: #64748b;
}

.dash-top__year-wrap {
  position: relative;
  min-width: 5.5rem;
}

.dash-top__year-select {
  appearance: none;
  width: 100%;
  padding: 0.5rem 2rem 0.5rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #cbd5e1;
  background: #fff;
  font-size: 0.875rem;
  font-weight: 800;
  color: var(--dash-brand-900);
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  cursor: pointer;
}

.dash-top__year-chevron {
  position: absolute;
  right: 0.5rem;
  top: 50%;
  transform: translateY(-50%);
  color: #94a3b8;
  pointer-events: none;
}

.dash-top__refresh {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2.25rem;
  height: 2.25rem;
  border-radius: 0.5rem;
  border: 1px solid var(--dash-brand-100);
  background: var(--dash-brand-50);
  color: var(--dash-brand-800);
  cursor: pointer;
}

.dash-top__refresh:hover:not(:disabled) {
  border-color: var(--dash-brand-700);
  background: #fff;
}

.dash-top__refresh:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

/* —— Section blocks —— */
.dash-block--iku-prioritas {
  scroll-margin-top: 1.25rem;
}

.dash-block--iku-prioritas-pulse .dash-prioritas {
  box-shadow: 0 0 0 3px rgba(234, 179, 8, 0.45);
  transition: box-shadow 0.35s ease;
}

.dash-block__head {
  margin-bottom: 1rem;
}

.dash-block__head--row {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

@media (min-width: 768px) {
  .dash-block__head--row {
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
  }
}

.dash-block__title {
  font-size: 0.9375rem;
  font-weight: 700;
  color: #1e293b;
  letter-spacing: 0;
}

.dash-block__desc {
  margin-top: 0.4rem;
  font-size: 0.75rem;
  font-weight: 500;
  color: #64748b;
  max-width: 36rem;
  line-height: 1.5;
}

.dash-block__badge {
  flex-shrink: 0;
  padding: 0.35rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--dash-brand-800);
  background: var(--dash-brand-50);
  border: 1px solid var(--dash-brand-100);
}

.dash-block--capaian {
  margin-bottom: 1.5rem;
}

.dash-block--charts {
  margin-top: 0.25rem;
}

.dash-block--charts .dash-block__head {
  margin-bottom: 1.15rem;
}

.dash-capaian-head {
  margin-bottom: 0.85rem;
}

.dash-capaian-head__title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #1e293b;
  letter-spacing: 0.01em;
  text-transform: uppercase;
}

.dash-kpi-board {
  display: grid;
  gap: 0.65rem;
  margin-bottom: 0.25rem;
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

@media (min-width: 720px) {
  .dash-kpi-board {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}

.dash-kpi-card {
  position: relative;
  overflow: hidden;
  margin: 0;
  padding: 0.85rem 1rem 0.95rem;
  min-height: 7.25rem;
  border: none;
  border-radius: 0.65rem;
  text-align: left;
  color: #fff;
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.12);
}

.dash-kpi-card--action {
  cursor: pointer;
  width: 100%;
  font: inherit;
  transition: transform 0.15s ease, box-shadow 0.15s ease;
}

.dash-kpi-card--action:hover {
  transform: translateY(-1px);
  box-shadow: 0 8px 22px rgba(15, 23, 42, 0.16);
}

.dash-kpi-card--blue {
  background: linear-gradient(135deg, #1a56a8 0%, #0e3d7a 55%, #0a2f5e 100%);
}

.dash-kpi-card--orange {
  background: linear-gradient(135deg, #e07a32 0%, #c45f1f 55%, #9a4a14 100%);
}

.dash-kpi-card--gold {
  background: linear-gradient(135deg, #e8b820 0%, #c9940e 55%, #a67c08 100%);
}

.dash-kpi-card--amber {
  background: linear-gradient(135deg, #f0b429 0%, #d97706 55%, #b45309 100%);
}

.dash-kpi-card--coral {
  background: linear-gradient(135deg, #e85d6a 0%, #c93b4a 55%, #9f2533 100%);
}

.dash-kpi-card__decor {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0.55;
  background-image:
    radial-gradient(ellipse 85% 70% at 108% 22%, rgba(255, 255, 255, 0.35) 0%, transparent 58%),
    radial-gradient(ellipse 70% 55% at -8% 88%, rgba(255, 255, 255, 0.22) 0%, transparent 52%),
  repeating-linear-gradient(
      125deg,
      rgba(255, 255, 255, 0.04) 0 2px,
      transparent 2px 9px
    );
}

.dash-kpi-card__decor::after {
  content: "";
  position: absolute;
  right: -12%;
  bottom: -28%;
  width: 72%;
  height: 72%;
  border-radius: 42% 58% 65% 35% / 45% 40% 60% 55%;
  background: rgba(255, 255, 255, 0.14);
  transform: rotate(-12deg);
}

.dash-kpi-card__title {
  position: relative;
  z-index: 1;
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.25;
  letter-spacing: 0.01em;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
}

.dash-kpi-card__rule {
  position: relative;
  z-index: 1;
  margin: 0.4rem 0 0.55rem;
  height: 1px;
  background: linear-gradient(
    90deg,
    rgba(255, 255, 255, 0.65) 0%,
    rgba(255, 255, 255, 0.15) 100%
  );
}

.dash-kpi-card__main {
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem 0.75rem;
}

.dash-kpi-card__pct {
  margin: 0;
  flex: 0 0 auto;
  font-size: clamp(1.35rem, 2.2vw, 1.65rem);
  font-weight: 800;
  line-height: 1.05;
  letter-spacing: -0.02em;
  font-variant-numeric: tabular-nums;
  text-shadow: 0 1px 3px rgba(0, 0, 0, 0.15);
}

.dash-kpi-card__pct--num {
  font-size: clamp(1.45rem, 2.4vw, 1.75rem);
}

.dash-kpi-card__pct--frac {
  font-size: clamp(1.25rem, 2vw, 1.5rem);
  letter-spacing: 0.02em;
}

.dash-kpi-card__main--stack {
  flex-direction: column;
  align-items: stretch;
  gap: 0.5rem;
}

.dash-kpi-card__hint {
  margin: 0.35rem 0 0;
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.45;
  opacity: 0.92;
}

.dash-kpi-card__main--kelengkapan {
  flex-direction: column;
  align-items: stretch;
  gap: 0.45rem;
}

.dash-kpi-card__kelengkapan-lead {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1.4;
  letter-spacing: 0.01em;
  opacity: 0.96;
}

.dash-kpi-card__kelengkapan-lead--muted {
  opacity: 0.75;
}

.dash-kpi-card__facts--status {
  margin: 0;
  padding-top: 0.35rem;
  border-top: 1px solid rgba(255, 255, 255, 0.28);
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
}

.dash-kpi-card__row--status {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.5rem;
  font-size: 0.6875rem;
  line-height: 1.35;
}

.dash-kpi-card__row--status dt {
  font-weight: 600;
  opacity: 0.92;
}

.dash-kpi-card__row--status dd {
  margin: 0;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  font-size: 0.8125rem;
}

.dash-kpi-card__lead {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 500;
  line-height: 1.45;
  opacity: 0.92;
}

.dash-kpi-card__cta {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 800;
  text-align: right;
}

.dash-kpi-card__facts {
  margin: 0;
  flex: 1 1 auto;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}

.dash-kpi-card__row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 0.35rem;
  font-size: 0.6875rem;
  line-height: 1.25;
}

.dash-kpi-card__row dt {
  margin: 0;
  font-weight: 600;
  opacity: 0.9;
}

.dash-kpi-card__row dd {
  margin: 0;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  text-align: right;
  white-space: nowrap;
}

.dash-kpi-card__link {
  text-decoration: underline;
  text-underline-offset: 2px;
}

.dash-iku-ladder__step--muted .dash-iku-ladder__value {
  color: #b45309;
}

.dash-iku-selisih {
  margin: -0.25rem 0 1rem;
  font-size: 0.75rem;
  color: #64748b;
  line-height: 1.45;
}

.dash-iku-ladder__value {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 800;
  line-height: 1.2;
  color: #0f172a;
}

.dash-iku-ladder__label {
  margin: 0.25rem 0 0;
  font-size: 0.75rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #475569;
}

.dash-iku-ladder__hint {
  margin: 0.15rem 0 0;
  font-size: 0.6875rem;
  color: #64748b;
  line-height: 1.35;
}

.dash-iku-ladder__arrow {
  display: none;
  align-self: center;
  font-size: 1.25rem;
  font-weight: 700;
  color: #94a3b8;
}

@media (min-width: 768px) {
  .dash-iku-ladder__arrow {
    display: block;
  }
}

/* —— Stat cards (gaya dashboard lama, lebih rapi) —— */
.dash-stat-grid {
  display: grid;
  gap: 1rem;
}

.dash-stat-grid--4 {
  grid-template-columns: 1fr;
}

@media (min-width: 640px) {
  .dash-stat-grid--4 {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1280px) {
  .dash-stat-grid--4 {
    grid-template-columns: repeat(4, 1fr);
  }
}

.dash-stat-grid--2 {
  grid-template-columns: 1fr;
}

@media (min-width: 768px) {
  .dash-stat-grid--2 {
    grid-template-columns: repeat(2, 1fr);
  }
}

.dash-master-card {
  padding: 1.25rem 1.5rem;
  background: linear-gradient(135deg, #faf5ff 0%, #fff 45%);
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}

.dash-master-card__main {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
}

.dash-master-card__sasaran {
  margin: 1rem 0 0;
  padding-top: 0.85rem;
  border-top: 1px solid #e2e8f0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #64748b;
  line-height: 1.5;
}

.dash-quick-links {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  align-items: center;
}

.dash-quick-links__item {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  padding: 0.35rem 0.65rem;
  border-radius: 0.375rem;
  border: 1px solid #cbd5e1;
  color: #1f4f85;
  background: #fff;
  text-decoration: none;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.dash-quick-links__item:hover {
  background: #f1f5f9;
  border-color: #94a3b8;
}

.dash-stat-grid--dim {
  opacity: 0.7;
}

.dash-stat {
  display: flex;
  align-items: center;
  gap: 1rem;
  padding: 1rem 1.15rem;
  background: #fff;
  border-radius: 0.75rem;
  border: 1px solid #e2e8f0;
  box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
  transition: box-shadow 0.15s ease, transform 0.15s ease;
}

.dash-stat:hover {
  box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
  transform: translateY(-1px);
}

.dash-stat__icon {
  flex-shrink: 0;
  width: 3rem;
  height: 3rem;
  border-radius: 9999px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.dash-stat__body {
  min-width: 0;
}

.dash-stat__value {
  font-size: 1.75rem;
  font-weight: 800;
  line-height: 1;
  color: #0f172a;
}

.dash-stat__value--xl {
  font-size: 2rem;
}

.dash-stat__label {
  margin-top: 0.35rem;
  font-size: 0.75rem;
  font-weight: 700;
  color: #334155;
  line-height: 1.3;
}

.dash-stat__hint {
  margin-top: 0.2rem;
  font-size: 0.6875rem;
  color: #94a3b8;
}

.dash-stat--blue .dash-stat__icon {
  background: #e8f0fe;
  color: #1a73e8;
}
.dash-stat--blue .dash-stat__value {
  color: #1a73e8;
}

.dash-stat--green .dash-stat__icon {
  background: #e6f4ea;
  color: #137333;
}
.dash-stat--green .dash-stat__value {
  color: #137333;
}

.dash-stat--amber .dash-stat__icon {
  background: #fef7e0;
  color: #b06000;
}
.dash-stat--amber .dash-stat__value {
  color: #b06000;
}

.dash-stat--violet .dash-stat__icon {
  background: #f3e8ff;
  color: #7c3aed;
}
.dash-stat--violet .dash-stat__value {
  color: #7c3aed;
}

.dash-stat--teal .dash-stat__icon {
  background: #e6fffa;
  color: #0d9488;
}
.dash-stat--teal .dash-stat__value {
  color: #0d9488;
}

.dash-stat--orange .dash-stat__icon {
  background: #fff7ed;
  color: #c2410c;
}
.dash-stat--orange .dash-stat__value {
  color: #c2410c;
}

.dash-stat--red .dash-stat__icon {
  background: #fce8e6;
  color: #c5221f;
}
.dash-stat--red .dash-stat__value {
  color: #c5221f;
}

.dash-stat--jump {
  cursor: pointer;
  transition:
    box-shadow 0.15s ease,
    transform 0.15s ease;
}

.dash-stat--jump:hover,
.dash-stat--jump:focus-visible {
  box-shadow: 0 0 0 2px rgba(197, 34, 31, 0.25);
  transform: translateY(-1px);
  outline: none;
}

.dash-stat__hint--action {
  margin-top: 0.35rem;
  font-weight: 600;
  color: #b91c1c;
}

.dash-stat--hero {
  background: linear-gradient(135deg, var(--dash-brand-800), var(--dash-brand-900));
  border-color: transparent;
  color: #fff;
}

.dash-stat--hero .dash-stat__value,
.dash-stat--hero .dash-stat__label {
  color: #fff;
}

.dash-stat--hero .dash-stat__hint {
  color: rgba(255, 255, 255, 0.75);
}

.dash-stat__icon--light {
  background: rgba(255, 255, 255, 0.2) !important;
  color: #fff !important;
}

.dash-link-btn {
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: var(--dash-brand-700);
  transition: color 0.15s ease;
}

.dash-link-btn:hover {
  color: var(--dash-brand-900);
}

.dash-panel {
  background: #fff;
  border: 1px solid var(--dash-brand-100);
  border-radius: 0.75rem;
  padding: 1.25rem 1.5rem;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.04);
}

.dash-prioritas {
  padding: 0;
  overflow: hidden;
}

.dash-prioritas__scroll {
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

.dash-prioritas__table {
  width: 100%;
  border-collapse: separate;
  border-spacing: 0;
  min-width: 36rem;
}

.dash-prioritas__th {
  padding: 0.65rem 0.85rem;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.07em;
  color: #64748b;
  text-align: left;
  background: linear-gradient(180deg, #f8fafc 0%, #f1f5f9 100%);
  border-bottom: 1px solid #e2e8f0;
  white-space: nowrap;
}

.dash-prioritas__th--no {
  width: 2.75rem;
  text-align: center;
}

.dash-prioritas__th--num,
.dash-prioritas__td--num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}

.dash-prioritas__th--cap,
.dash-prioritas__td--cap {
  width: 7.5rem;
}

.dash-prioritas__th--status,
.dash-prioritas__td--status {
  text-align: center;
  width: 8.5rem;
}

.dash-prioritas__th--unit {
  min-width: 9rem;
}

@media (max-width: 767px) {
  .dash-prioritas__hide-sm {
    display: none;
  }

  .dash-prioritas__table {
    min-width: 0;
  }
}

.dash-prioritas__row {
  transition: background 0.12s ease;
}

.dash-prioritas__row:hover {
  background: #f8fafc;
}

.dash-prioritas__td {
  padding: 0.7rem 0.85rem;
  vertical-align: middle;
  border-bottom: 1px solid #f1f5f9;
  font-size: 0.8125rem;
  color: #334155;
}

.dash-prioritas__row:last-child .dash-prioritas__td {
  border-bottom: none;
}

.dash-prioritas__td--no {
  text-align: center;
  font-size: 0.75rem;
  font-weight: 700;
  color: #94a3b8;
  font-variant-numeric: tabular-nums;
}

.dash-prioritas__iku {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  overflow: hidden;
  font-size: 0.8125rem;
  font-weight: 700;
  line-height: 1.4;
  color: #0f172a;
}

.dash-prioritas__unit {
  display: block;
  max-width: 11rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
}

.dash-prioritas__td--num {
  font-weight: 700;
  color: #475569;
}

.dash-prioritas__cap {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.3rem;
  min-width: 5.5rem;
}

.dash-prioritas__bar-wrap {
  height: 0.45rem;
  border-radius: 999px;
  background: #e8edf2;
  overflow: hidden;
}

.dash-prioritas__bar {
  height: 100%;
  border-radius: 999px;
  min-width: 2px;
  transition: width 0.25s ease;
}

.dash-prioritas__pct {
  font-size: 0.8125rem;
  font-weight: 800;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
  text-align: right;
}

.dash-prioritas__badge {
  display: inline-block;
  padding: 0.28rem 0.55rem;
  border-radius: 999px;
  font-size: 0.625rem;
  font-weight: 800;
  letter-spacing: 0.04em;
  text-transform: uppercase;
  border: 1px solid transparent;
  white-space: nowrap;
}

.dash-prioritas__badge--warn {
  color: #b45309;
  background: #fffbeb;
  border-color: #fde68a;
}

.dash-prioritas__badge--crit {
  color: #b91c1c;
  background: #fef2f2;
  border-color: #fecaca;
}

.dash-prioritas__badge--ok {
  color: #166534;
  background: #ecfdf5;
  border-color: #bbf7d0;
}

.dash-prioritas__empty {
  padding: 2.5rem 1rem;
  text-align: center;
  font-size: 0.8125rem;
  font-weight: 500;
  color: #94a3b8;
}

.dash-prioritas__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
  padding: 0.75rem 1rem;
  background: #fafbfc;
  border-top: 1px solid #e8edf2;
}

.dash-prioritas__foot-text {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
}

.dash-prioritas__foot-btn {
  flex-shrink: 0;
}

.dash-bar-fill {
  background: var(--dash-brand-700);
}

.dash-step {
  border: 1px solid #e2e8f0;
  background: #fff;
  border-radius: 0.75rem;
  padding: 1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  width: 100%;
  min-height: 9.5rem;
  transition: box-shadow 0.15s ease, border-color 0.15s ease;
}

a.dash-step:hover {
  border-color: var(--dash-brand-700);
  box-shadow: 0 4px 14px rgba(44, 120, 200, 0.12);
}

.dash-step--ss {
  border-color: #93c5fd;
  background: #f8fbff;
}
.dash-step--sp {
  border-color: #86efac;
  background: #f6fdf8;
}
.dash-step--sk {
  border-color: #fcd34d;
  background: #fffdf5;
}
.dash-step--iku {
  border-color: #d8b4fe;
  background: #faf5ff;
}

.dash-step-arrow {
  color: var(--dash-brand-700);
  font-weight: 800;
}

.dash-alert {
  padding: 1rem 1.25rem;
  border-radius: 0.75rem;
  border: 1px solid #fecaca;
  background: #fef2f2;
  margin-bottom: 0.5rem;
}

.dash-alert__title {
  font-size: 0.875rem;
  font-weight: 800;
  color: #991b1b;
}

.dash-alert__text {
  margin-top: 0.35rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #b91c1c;
  line-height: 1.45;
  max-width: 52rem;
}

.dash-alert__btn {
  margin-top: 0.75rem;
  padding: 0.45rem 1rem;
  font-size: 0.8125rem;
  font-weight: 800;
  color: #fff;
  background: #dc2626;
  border: none;
  border-radius: 0.5rem;
  cursor: pointer;
}

.dash-alert__btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.dash-loading {
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: 0.75rem 1rem;
  border-radius: 0.75rem;
  background: var(--dash-brand-50, #f3f8fc);
  border: 1px dashed var(--dash-brand-100, #cbdeec);
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--dash-brand-800, #1d5691);
}

.dash-loading__spinner {
  width: 1.25rem;
  height: 1.25rem;
  border-radius: 9999px;
  border: 2px solid var(--dash-brand-100, #cbdeec);
  border-top-color: var(--dash-brand-700, #2c78c8);
  animation: dash-spin 0.7s linear infinite;
}

@keyframes dash-spin {
  to {
    transform: rotate(360deg);
  }
}
</style>
