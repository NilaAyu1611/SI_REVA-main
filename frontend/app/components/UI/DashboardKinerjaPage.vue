<template>
  <div class="dashboard-page space-y-8">
    <!-- Header SI-REVA (tegas & familiar) -->
    <header class="dash-top">
      <div class="dash-top__brand">
        <h1 class="dash-top__title">Dashboard Kinerja SI-REVA</h1>
        <p class="dash-top__subtitle">
          Sistem Perencanaan dan Evaluasi Kinerja LAN RI
        </p>
        <p class="dash-top__updated">
          <IconClock :size="14" />
          Diperbarui {{ lastUpdate }}
          <span class="dash-top__dot" aria-hidden="true">·</span>
          Renstra {{ renstraLabel }}
        </p>
      </div>
      <div class="dash-top__tools">
        <span class="dash-top__year-label">Tahun capaian</span>
        <div class="dash-top__year-wrap">
          <select
            id="dash-year-select"
            v-model.number="selectedYear"
            class="dash-top__year-select"
          >
            <option v-for="y in renstraYears" :key="y" :value="y">{{ y }}</option>
          </select>
          <IconChevronDown class="dash-top__year-chevron" :size="14" />
        </div>
        <button
          type="button"
          class="dash-top__refresh"
          :disabled="statsPending"
          @click="refreshStats"
        >
          <IconRefresh :size="16" :class="{ 'animate-spin': statsPending }" />
        </button>
      </div>
    </header>

    <div v-if="statsPending && !stats" class="dash-loading" role="status">
      <div class="dash-loading__spinner" />
      <p>Memuat dashboard tahun {{ selectedYear }}…</p>
    </div>

    <!-- Blok 1: Data master (jumlah tetap) -->
    <section class="dash-block" aria-labelledby="dash-sec-master">
      <div class="dash-block__head">
        <h2 id="dash-sec-master" class="dash-block__title">Data master terdaftar</h2>
        <p class="dash-block__desc">
          Jumlah sasaran &amp; IKU di sistem — tidak berubah saat ganti tahun.
        </p>
      </div>
      <div
        class="dash-stat-grid dash-stat-grid--4"
        :class="{ 'dash-stat-grid--dim': statsPending && !stats }"
      >
        <article v-if="dashShowSs" class="dash-stat dash-stat--blue">
          <div class="dash-stat__icon"><IconTarget :size="22" stroke-width="2" /></div>
          <div class="dash-stat__body">
            <p class="dash-stat__value">{{ statNum(stats?.ss) }}</p>
            <p class="dash-stat__label">Sasaran Strategis</p>
          </div>
        </article>
        <article v-if="dashShowSp" class="dash-stat dash-stat--green">
          <div class="dash-stat__icon"><IconChartPie :size="22" stroke-width="2" /></div>
          <div class="dash-stat__body">
            <p class="dash-stat__value">{{ statNum(stats?.sp) }}</p>
            <p class="dash-stat__label">Sasaran Program</p>
          </div>
        </article>
        <article v-if="dashShowSk" class="dash-stat dash-stat--amber">
          <div class="dash-stat__icon"><IconLayoutGrid :size="22" stroke-width="2" /></div>
          <div class="dash-stat__body">
            <p class="dash-stat__value">{{ statNum(stats?.sk) }}</p>
            <p class="dash-stat__label">Sasaran Kegiatan</p>
          </div>
        </article>
        <article class="dash-stat dash-stat--violet">
          <div class="dash-stat__icon"><IconTrendingUp :size="22" stroke-width="2" /></div>
          <div class="dash-stat__body">
            <p class="dash-stat__value">{{ statNum(stats?.totalIku) }}</p>
            <p class="dash-stat__label">Total IKU</p>
          </div>
        </article>
      </div>
    </section>

    <!-- Blok 2: Capaian tahun dipilih -->
    <section class="dash-block" aria-labelledby="dash-sec-capaian">
      <div class="dash-block__head dash-block__head--row">
        <div>
          <h2 id="dash-sec-capaian" class="dash-block__title">
            Capaian kinerja tahun {{ displayYear }}
          </h2>
          <p class="dash-block__desc">
            Target &amp; realisasi dari pemantauan sasaran program &amp; kegiatan.
          </p>
        </div>
        <span class="dash-block__badge">Tahun aktif: {{ displayYear }}</span>
      </div>
      <div
        class="dash-stat-grid dash-stat-grid--3"
        :class="{ 'dash-stat-grid--dim': statsPending && !stats }"
      >
        <article class="dash-stat dash-stat--hero">
          <div class="dash-stat__icon dash-stat__icon--light">
            <IconPercentage :size="22" stroke-width="2.5" />
          </div>
          <div class="dash-stat__body">
            <p class="dash-stat__value dash-stat__value--xl">{{ statPercent(stats?.capaian) }}</p>
            <p class="dash-stat__label">Rerata capaian IKU</p>
            <p class="dash-stat__hint">Gabungan program &amp; kegiatan</p>
          </div>
        </article>
        <article v-if="dashShowSp" class="dash-stat dash-stat--teal">
          <div class="dash-stat__icon"><IconChartPie :size="22" stroke-width="2" /></div>
          <div class="dash-stat__body">
            <p class="dash-stat__value">{{ statPercent(stats?.capaianSp) }}</p>
            <p class="dash-stat__label">Capaian sasaran program</p>
          </div>
        </article>
        <article v-if="dashShowSk" class="dash-stat dash-stat--orange">
          <div class="dash-stat__icon"><IconLayoutGrid :size="22" stroke-width="2" /></div>
          <div class="dash-stat__body">
            <p class="dash-stat__value">{{ statPercent(stats?.capaianSk) }}</p>
            <p class="dash-stat__label">Capaian sasaran kegiatan</p>
          </div>
        </article>
        <article class="dash-stat dash-stat--red dash-stat-grid__wide">
          <div class="dash-stat__icon"><IconAlertCircle :size="22" stroke-width="2" /></div>
          <div class="dash-stat__body">
            <p class="dash-stat__value">{{ statNum(stats?.belumTercapai) }}</p>
            <p class="dash-stat__label">IKU belum tercapai / perlu perhatian</p>
            <p class="dash-stat__hint">
              {{
                stats?.totalIku
                  ? `${Math.round((Number(stats.belumTercapai) / Number(stats.totalIku)) * 100)}% dari total IKU`
                  : "—"
              }}
            </p>
          </div>
        </article>
      </div>
    </section>

    <!-- Blok 3: Grafik & alur -->
    <section class="dash-block" aria-labelledby="dash-sec-analisis">
      <div class="dash-block__head">
        <h2 id="dash-sec-analisis" class="dash-block__title">Analisis &amp; cascading</h2>
        <p class="dash-block__desc">
          Perbandingan antar unit kerja dan alur SS → SP → SK → IKU.
        </p>
      </div>
    <!-- Charts/Metrics Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
      <!-- Card: Capaian per Unit Kerja -->
      <div
        class="dash-panel lg:col-span-5 flex flex-col justify-between"
      >
        <div>
          <div
            class="flex items-center justify-between border-b border-slate-100 pb-4 mb-4"
          >
            <div class="flex items-center gap-2">
              <h3 class="text-base font-bold text-slate-800">
                Capaian per Unit Kerja
              </h3>
              <div class="relative group">
                <IconInfoCircle
                  :size="15"
                  class="text-slate-400 hover:text-slate-600 cursor-pointer"
                />
                <div
                  class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-800 text-white text-[10px] rounded shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-10 leading-tight"
                >
                  Menampilkan rata-rata capaian IKU untuk setiap unit kerja yang
                  dikelola.
                </div>
              </div>
            </div>

            <div class="relative">
              <select
                v-model="sortOrder"
                class="appearance-none bg-slate-50 border border-slate-200 rounded-lg pl-3 pr-7 py-1 text-xs font-semibold text-slate-600 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer min-w-[150px]"
              >
                <option value="tertinggi">Urutkan: Capaian Tertinggi</option>
                <option value="terendah">Urutkan: Capaian Terendah</option>
              </select>
              <IconChevronDown
                class="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
                :size="12"
              />
            </div>
          </div>

          <!-- Unit List -->
          <div class="space-y-3.5">
            <div
              v-for="(unit, idx) in sortedCapaianUnit.slice(0, 5)"
              :key="unit.name"
              class="flex items-center gap-3"
            >
              <span class="text-xs font-bold text-slate-400 w-5 shrink-0">{{
                unit.rank
              }}</span>
              <div class="flex-1 min-w-0">
                <div
                  class="text-xs font-semibold text-slate-700 truncate mb-1"
                  :title="unit.name"
                >
                  {{ unit.name }}
                </div>
                <div class="flex items-center gap-3">
                  <div
                    class="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden"
                  >
                    <div
                      class="dash-bar-fill h-full rounded-full transition-all duration-500"
                      :style="{ width: `${unit.value}%` }"
                    ></div>
                  </div>
                  <span
                    class="text-xs font-extrabold text-slate-800 w-9 text-right shrink-0"
                  >
                    {{ unit.value }}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Scale at the bottom -->
        <div
          class="flex justify-between text-[10px] text-slate-400 font-bold border-t border-slate-100 pt-3 mt-4 ml-8"
        >
          <span>0%</span>
          <span>50%</span>
          <span>100%</span>
        </div>

        <!-- Lihat Semua Link -->
        <button
          @click="showUnitModal = true"
          class="dash-link-btn mt-5 block text-center cursor-pointer w-full border-t border-slate-100 pt-3"
        >
          Lihat Semua <span class="ml-0.5">&gt;</span>
        </button>
      </div>

      <!-- Card: Cascading Kinerja -->
      <div class="dash-panel lg:col-span-7 flex flex-col">
        <div
          class="flex items-center gap-2 border-b border-slate-100 pb-4 mb-4"
        >
          <div>
            <h3 class="text-base font-bold text-slate-800">Cascading Kinerja</h3>
            <p class="text-xs text-slate-500 mt-0.5">
              Capaian SP/SK mengacu target tahun {{ displayYear }}
            </p>
          </div>
          <div class="relative group">
            <IconInfoCircle
              :size="15"
              class="text-slate-400 hover:text-slate-600 cursor-pointer"
            />
            <div
              class="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 p-2 bg-slate-800 text-white text-[10px] rounded shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity z-10 leading-tight"
            >
              Alur penjabaran kinerja dari level Strategis hingga IKU.
            </div>
          </div>
        </div>

        <!-- Flow Container -->
        <div
          class="flex flex-col sm:flex-row items-center justify-between gap-2 md:gap-3 flex-1 py-4"
        >
          <!-- Box 1: Sasaran Strategis -->
          <NuxtLink
            :to="cascadeLinks.ss"
            class="dash-step dash-step--ss"
          >
            <IconTarget
              :size="22"
              class="mb-2 text-[#1a73e8]"
              stroke-width="2"
            />
            <div
              class="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1"
            >
              Sasaran Strategis
            </div>
            <div class="text-3xl font-black text-slate-800">
              {{ statNum(stats?.ss) }}
            </div>
            <div
              class="text-[10px] font-bold mt-2 px-2 py-0.5 rounded-full"
              :class="
                !stats || (stats.capaianSs ?? 0) === 0
                  ? 'text-slate-400 bg-slate-100'
                  : (stats.capaianSs ?? 0) >= 100
                    ? 'text-emerald-600 bg-emerald-50'
                    : 'text-amber-600 bg-amber-50'
              "
            >
              {{ stats?.capaianSs ?? 0 }}% Capaian
            </div>
          </NuxtLink>

          <!-- Arrow 1 -->
          <div class="dash-step-arrow py-1 sm:py-0 shrink-0">
            <IconChevronRight
              class="hidden sm:block"
              :size="20"
              stroke-width="3"
            />
            <IconChevronDown
              class="block sm:hidden"
              :size="20"
              stroke-width="3"
            />
          </div>

          <!-- Box 2: Sasaran Program -->
          <NuxtLink
            :to="cascadeLinks.sp"
            class="dash-step dash-step--sp"
          >
            <IconChartPie
              :size="22"
              class="mb-2 text-[#137333]"
              stroke-width="2"
            />
            <div
              class="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1"
            >
              Sasaran Program
            </div>
            <div class="text-3xl font-black text-slate-800">
              {{ statNum(stats?.sp) }}
            </div>
            <div
              class="text-[10px] font-bold mt-2 px-2 py-0.5 rounded-full"
              :class="
                !stats || (stats.capaianSp ?? 0) === 0
                  ? 'text-slate-400 bg-slate-100'
                  : (stats.capaianSp ?? 0) >= 100
                    ? 'text-emerald-600 bg-emerald-50'
                    : 'text-amber-600 bg-amber-50'
              "
            >
              {{ stats?.capaianSp ?? 0 }}% Capaian
            </div>
          </NuxtLink>

          <!-- Arrow 2 -->
          <div class="dash-step-arrow py-1 sm:py-0 shrink-0">
            <IconChevronRight
              class="hidden sm:block"
              :size="20"
              stroke-width="3"
            />
            <IconChevronDown
              class="block sm:hidden"
              :size="20"
              stroke-width="3"
            />
          </div>

          <!-- Box 3: Sasaran Kegiatan -->
          <NuxtLink
            :to="cascadeLinks.sk"
            class="dash-step dash-step--sk"
          >
            <IconLayoutGrid
              :size="22"
              class="mb-2 text-[#b06000]"
              stroke-width="2"
            />
            <div
              class="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1"
            >
              Sasaran Kegiatan
            </div>
            <div class="text-3xl font-black text-slate-800">
              {{ statNum(stats?.sk) }}
            </div>
            <div
              class="text-[10px] font-bold mt-2 px-2 py-0.5 rounded-full"
              :class="
                !stats || (stats.capaianSk ?? 0) === 0
                  ? 'text-slate-400 bg-slate-100'
                  : (stats.capaianSk ?? 0) >= 100
                    ? 'text-emerald-600 bg-emerald-50'
                    : 'text-amber-600 bg-amber-50'
              "
            >
              {{ stats?.capaianSk ?? 0 }}% Capaian
            </div>
          </NuxtLink>

          <!-- Arrow 3 -->
          <div class="dash-step-arrow py-1 sm:py-0 shrink-0">
            <IconChevronRight
              class="hidden sm:block"
              :size="20"
              stroke-width="3"
            />
            <IconChevronDown
              class="block sm:hidden"
              :size="20"
              stroke-width="3"
            />
          </div>

          <!-- Box 4: Indikator Kinerja Utama -->
          <div class="dash-step dash-step--iku dash-step--static">
            <IconTrendingUp
              :size="22"
              class="mb-2 text-[#7c3aed]"
              stroke-width="2"
            />
            <div
              class="text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1"
            >
              Indikator Kinerja
            </div>
            <div class="text-3xl font-black text-slate-800">
              {{ statPercent(stats?.capaian) }}
            </div>
            <div class="text-[10px] font-bold text-slate-600 mt-2 bg-slate-100 px-2 py-0.5 rounded-full">
              Rerata Capaian
            </div>
          </div>
        </div>
      </div>
    </div>
    </section>

    <!-- Blok 4: IKU prioritas -->
    <section class="dash-block" aria-labelledby="dash-sec-iku">
      <div class="dash-block__head dash-block__head--row">
        <div>
          <h2 id="dash-sec-iku" class="dash-block__title">
            IKU prioritas · perlu perhatian
          </h2>
          <p class="dash-block__desc">
            Indikator di bawah target 100% untuk tahun {{ displayYear }}.
          </p>
        </div>
      </div>
    <div class="dash-panel dash-panel--table">
      <!-- Table Wrapper -->
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="bg-slate-50 border-b border-slate-100">
              <th
                class="py-3.5 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider w-12"
              >
                No.
              </th>
              <th
                class="py-3.5 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider"
              >
                IKU
              </th>
              <th
                class="py-3.5 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider"
              >
                Unit Kerja
              </th>
              <th
                class="py-3.5 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center"
              >
                Target {{ displayYear }}
              </th>
              <th
                class="py-3.5 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center"
              >
                Realisasi
              </th>
              <th
                class="py-3.5 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center"
              >
                Capaian
              </th>
              <th
                class="py-3.5 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center"
              >
                Deviasi
              </th>
              <th
                class="py-3.5 px-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-center w-36"
              >
                Status
              </th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-slate-700">
            <tr
              v-if="!(stats?.ikuPrioritas?.length)"
              class="text-center"
            >
              <td colspan="8" class="py-10 px-4 text-sm text-slate-400 font-medium">
                Belum ada IKU prioritas untuk ditampilkan.
              </td>
            </tr>
            <tr
              v-for="row in (stats?.ikuPrioritas || []).slice(0, 4)"
              :key="row.no"
              class="hover:bg-slate-50/50 transition-colors"
            >
              <td class="py-3.5 px-4 text-sm font-semibold text-slate-500">
                {{ row.no }}
              </td>
              <td
                class="py-3.5 px-4 text-sm font-bold text-slate-800 leading-normal"
              >
                {{ row.iku }}
              </td>
              <td class="py-3.5 px-4 text-xs font-semibold text-slate-600">
                {{ row.unit }}
              </td>
              <td
                class="py-3.5 px-4 text-sm font-bold text-slate-700 text-center"
              >
                {{ row.target }}
              </td>
              <td
                class="py-3.5 px-4 text-sm font-bold text-slate-700 text-center"
              >
                {{ row.realisasi }}
              </td>
              <td
                class="py-3.5 px-4 text-sm font-extrabold text-slate-800 text-center"
              >
                {{ row.capaian }}
              </td>
              <td
                class="py-3.5 px-4 text-sm font-extrabold text-center"
                :class="
                  parseFloat(row.deviasi) < 0
                    ? 'text-red-500'
                    : 'text-emerald-600'
                "
              >
                {{ row.deviasi }}
              </td>
              <td class="py-3.5 px-4 text-center">
                <span
                  class="inline-block px-2.5 py-1 rounded-md text-[10px] font-extrabold uppercase tracking-wide border"
                  :class="
                    row.status === 'Belum Tercapai'
                      ? 'bg-red-50 text-red-600 border-red-100'
                      : 'bg-amber-50 text-amber-700 border-amber-100'
                  "
                >
                  {{ row.status }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Lihat Semua IKU Prioritas -->
      <div
        class="flex items-center justify-between mt-5 border-t border-slate-100 pt-3"
      >
        <span class="text-xs text-slate-400 font-medium"
          >Menampilkan 4 dari {{ stats?.ikuPrioritas?.length ?? 0 }} IKU</span
        >
        <button
          @click="showIkuModal = true"
          class="dash-link-btn cursor-pointer"
        >
          Lihat Semua <span class="ml-0.5">&gt;</span>
        </button>
      </div>
    </div>
    </section>

    <!-- Modal: Semua Capaian per Unit Kerja -->
    <div
      v-if="showUnitModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm transition-all duration-300"
    >
      <div
        class="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden border border-slate-100 m-4 flex flex-col max-h-[85vh]"
      >
        <!-- Header -->
        <div
          class="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center"
        >
          <div class="space-y-0.5">
            <h2 class="text-base font-extrabold text-slate-800">
              Capaian Seluruh Unit Kerja
            </h2>
            <p class="text-xs text-slate-500 font-medium">
              Daftar lengkap besaran pencapaian kinerja per unit kerja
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
            class="flex items-center gap-4 py-2 border-b border-slate-50 last:border-0 hover:bg-slate-50/30 px-2 rounded-lg transition-colors"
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
                <span
                  class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[9px] font-extrabold shrink-0"
                  >Rank #{{ unit.rank }}</span
                >
              </div>
              <div class="flex items-center gap-3">
                <div
                  class="flex-1 bg-slate-100 h-2 rounded-full overflow-hidden"
                >
                  <div
                    class="h-full rounded-full transition-all duration-500"
                    :class="
                      unit.value >= 80
                        ? 'bg-[#137333]'
                        : unit.value >= 50
                          ? 'bg-[#B06000]'
                          : 'bg-[#C5221F]'
                    "
                    :style="{ width: `${unit.value}%` }"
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
            Tidak ditemukan unit kerja yang cocok dengan kata kunci.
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

    <!-- Modal: Detail IKU Belum Tercapai / Perlu Perhatian -->
    <div
      v-if="showIkuModal"
      class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm transition-all duration-300"
    >
      <div
        class="bg-white rounded-2xl shadow-xl w-full max-w-5xl overflow-hidden border border-slate-100 m-4 flex flex-col max-h-[90vh]"
      >
        <!-- Header -->
        <div
          class="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center"
        >
          <div class="space-y-0.5">
            <h2 class="text-base font-extrabold text-slate-800">
              Detail IKU Belum Tercapai / Perlu Perhatian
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
              filteredIkuPrioritas.filter((r) => r.status === 'Perlu Perhatian')
                .length > 0
            "
            class="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 text-[10px] font-extrabold border border-amber-200"
          >
            {{
              filteredIkuPrioritas.filter((r) => r.status === "Perlu Perhatian")
                .length
            }}
            Perlu Perhatian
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
                  :class="
                    parseFloat(row.capaian) >= 70
                      ? 'text-amber-600'
                      : 'text-red-600'
                  "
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
                    :class="
                      row.status === 'Belum Tercapai'
                        ? 'bg-red-50 text-red-600 border-red-100'
                        : 'bg-amber-50 text-amber-700 border-amber-100'
                    "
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
import { ref, computed } from "vue";
import { useRoute } from "vue-router";
import { useAuthUser } from "~/composables/useAuthUser";
import { resolveUnitKinerjaScope } from "@/utils/unitKinerjaScope";
import { SIDEBAR_MENU_ROUTES } from "@/constants/sidebarMenuRoutes";
import {
  defaultRenstraMonitoringYear,
  RENSTRA_MONITORING_YEARS,
} from "@/utils/pemantauanCascadeForm";
import { formatAppDateTime } from "@/utils/appTime";
import {
  IconClock,
  IconChevronDown,
  IconTarget,
  IconChartPie,
  IconLayoutGrid,
  IconTrendingUp,
  IconPercentage,
  IconAlertCircle,
  IconInfoCircle,
  IconChevronRight,
  IconSearch,
  IconRefresh,
} from "@tabler/icons-vue";

const route = useRoute();
const { role, authUser } = useAuthUser();

const unitKinerjaScope = computed(() => resolveUnitKinerjaScope(authUser.value))
const isScopedUnitRole = computed(() => {
  const r = String(role.value ?? "").toLowerCase()
  return r === "pimpinan" || r === "unit_kerja"
})
const dashShowSs = computed(() =>
  !isScopedUnitRole.value ||
  unitKinerjaScope.value.perencanaanKeys.includes("strategis") ||
  unitKinerjaScope.value.pemantauanKeys.includes("strategis"),
)
const dashShowSp = computed(() =>
  !isScopedUnitRole.value ||
  unitKinerjaScope.value.perencanaanKeys.includes("program") ||
  unitKinerjaScope.value.pemantauanKeys.includes("program"),
)
const dashShowSk = computed(() =>
  !isScopedUnitRole.value ||
  unitKinerjaScope.value.perencanaanKeys.includes("kegiatan") ||
  unitKinerjaScope.value.pemantauanKeys.includes("kegiatan"),
)

const slugBase = computed(() => `/${String(route.params.slug ?? "")}`);

const renstraYears = RENSTRA_MONITORING_YEARS;
const renstraLabel = `${renstraYears[0]}–${renstraYears[renstraYears.length - 1]}`;

const selectedYear = ref(defaultRenstraMonitoringYear());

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
  return Number.isFinite(n) ? `${n}%` : "—";
}

const {
  data: stats,
  pending: statsPending,
  refresh: refreshStats,
} = useFetch<any>("/api/dashboard/stats", {
  lazy: true,
  query: computed(() => ({ tahun: selectedYear.value })),
  watch: [selectedYear],
  onResponse() {
    touchLastUpdate();
  },
});

const displayYear = computed(
  () => stats.value?.tahun ?? selectedYear.value,
);

const cascadeLinks = computed(() => {
  const base = slugBase.value;
  return {
    ss: `${base}${SIDEBAR_MENU_ROUTES.sasaranStrategis}`,
    sp: `${base}${SIDEBAR_MENU_ROUTES.pemantauanSasaranProgram}`,
    sk: `${base}${SIDEBAR_MENU_ROUTES.pemantauanSasaranKegiatan}`,
  };
});

const sortOrder = ref("tertinggi");

const sortedCapaianUnit = computed(() => {
  const units = unitsWithRank.value;
  return [...units].sort((a, b) => {
    return sortOrder.value === "tertinggi"
      ? b.value - a.value
      : a.value - b.value;
  });
});

// Modal & Filter States for Unit Kerja Capaian
const showUnitModal = ref(false);
const searchQuery = ref("");
const modalSortOrder = ref("tertinggi");

const filteredModalUnits = computed(() => {
  const units = unitsWithRank.value;
  let result = [...units];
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

const totalUnitsCount = computed(() => stats.value?.capaianUnit?.length || 0);

// Pre-calculate absolute rank for each unit kerja based on achievement value
const unitsWithRank = computed(() => {
  const units = stats.value?.capaianUnit || [];
  const sorted = [...units].sort((a, b) => b.value - a.value);
  return units.map((u) => {
    const rank = sorted.findIndex((s) => s.name === u.name) + 1;
    return { ...u, rank };
  });
});

// Path to view all IKUs (Indikator Kinerja Utama) by user role
const ikuLihatSemuaPath = computed(() => {
  const roleStr = role.value?.toLowerCase() || "";
  const slug = route.params.slug;
  if (roleStr === "super_admin") {
    return `/${slug}/pemantauan-kinerja/sasaran-program`;
  }
  if (roleStr === "pimpinan" || roleStr === "unit_kerja") {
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

// Modal & Filter States for IKU Prioritas / Perlu Perhatian
const showIkuModal = ref(false);
const ikuSearchQuery = ref("");
const ikuSortOrder = ref("terendah");

const filteredIkuPrioritas = computed(() => {
  const all = stats.value?.ikuPrioritas || [];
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
  gap: 1.25rem;
  padding-bottom: 1.25rem;
  border-bottom: 3px solid var(--dash-brand-800);
}

@media (min-width: 768px) {
  .dash-top {
    flex-direction: row;
    align-items: flex-start;
    justify-content: space-between;
  }
}

.dash-top__title {
  font-size: clamp(1.5rem, 3vw, 1.875rem);
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.025em;
  line-height: 1.2;
}

.dash-top__subtitle {
  margin-top: 0.35rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #475569;
}

.dash-top__updated {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  margin-top: 0.65rem;
  font-size: 0.75rem;
  color: #94a3b8;
}

.dash-top__dot {
  color: #cbd5e1;
}

.dash-top__tools {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;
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
  font-size: 1.0625rem;
  font-weight: 800;
  color: var(--dash-brand-900);
  letter-spacing: -0.01em;
}

.dash-block__desc {
  margin-top: 0.25rem;
  font-size: 0.8125rem;
  color: #64748b;
  max-width: 42rem;
  line-height: 1.45;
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

.dash-stat-grid--3 {
  grid-template-columns: 1fr;
}

@media (min-width: 768px) {
  .dash-stat-grid--3 {
    grid-template-columns: repeat(3, 1fr);
  }
}

.dash-stat-grid__wide {
  grid-column: 1 / -1;
}

@media (min-width: 768px) {
  .dash-stat-grid__wide {
    grid-column: span 3;
  }
}

.dash-stat-grid--dim {
  opacity: 0.55;
  pointer-events: none;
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
