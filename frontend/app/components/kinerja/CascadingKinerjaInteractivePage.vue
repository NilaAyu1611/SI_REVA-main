<template>
  <div
    class="cascading-page"
    :class="{ 'cascading-page--public': isPublicMode }"
    :data-scroll-mode="isPublicMode || viewMode === 'tree' ? 'panel' : 'page'"
  >
    <!-- ===================== PUBLIC (beranda → halaman) ===================== -->
    <template v-if="isPublicMode">
      <div class="cascade-public-bar bg-white border-b border-slate-200 shadow-sm shrink-0">
        <div class="cascade-public-bar__heading">
          <h1 class="cascade-public-bar__title">Cascading Lembaga Administrasi Negara</h1>
          <p class="cascade-public-bar__subtitle">Tahun {{ selectedYear }} · Renstra &amp; capaian kinerja</p>
        </div>
        <div class="cascade-public-bar__controls">
          <div class="cascade-public-bar__filter">
            <p class="cascade-public-bar__label">Filter satuan kerja</p>
            <FilterDropdown
              v-model="filterUnit"
              :options="unitFilterOptions"
              :icon="IconBuilding"
            />
          </div>
          <div class="cascade-public-bar__actions">
            <FilterDropdown
              v-model="selectedYear"
              :options="renstraYearOptions"
              :icon="IconCalendar"
            />
            <button
              type="button"
              class="cascade-public-btn cascade-public-btn--primary"
              :disabled="printLoading || exportLoading"
              @click="renderTreePreview"
            >
              {{ treeFitActive ? 'Render ulang' : 'Render gambar' }}
            </button>
            <button
              v-if="treeFitActive"
              type="button"
              class="cascade-public-btn cascade-public-btn--ghost"
              @click="resetTreeScrollMode"
            >
              Mode gulir
            </button>
            <button
              type="button"
              class="cascade-public-btn cascade-public-btn--export"
              :disabled="exportLoading || printLoading"
              title="Unduh satu PNG sesuai filter satker &amp; tahun aktif"
              @click="exportTreePng"
            >
              <IconPhoto :size="16" />
              Export
            </button>
            <button
              type="button"
              class="cascade-public-btn cascade-public-btn--ghost"
              :disabled="printLoading"
              @click="printCascading"
            >
              Cetak / PDF
            </button>
            <div class="cascade-zoom" role="group" aria-label="Zoom tampilan" title="Ctrl + scroll pada pohon">
              <button type="button" class="cascade-zoom__btn" @click="adjustUserZoom(-0.2)">−</button>
              <span class="cascade-zoom__label">{{ zoomPercent }}%</span>
              <button type="button" class="cascade-zoom__btn" @click="adjustUserZoom(0.2)">+</button>
            </div>
            <button
              type="button"
              class="cascade-public-btn cascade-public-btn--icon"
              title="Layar penuh"
              @click="toggleCaptureFullscreen"
            >
              <IconMaximize :size="18" />
            </button>
          </div>
        </div>
      </div>
    </template>

    <!-- ===================== TOP BAR (dalam aplikasi) ===================== -->
    <div
      v-else
      class="cascading-page__toolbar bg-white border-b border-slate-200 shadow-sm"
      :class="viewMode !== 'tree' ? 'sticky top-0 z-30' : ''"
    >
      <div
        class="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <!-- Breadcrumb -->
        <div class="flex items-center gap-1.5 flex-wrap min-w-0">
          <button
            @click="drillTo('ss', null)"
            class="flex items-center gap-1.5 text-sm font-bold text-blue-700 hover:text-blue-900 transition-colors shrink-0"
          >
            <IconHierarchy2 :size="16" />
            <span>Cascading Kinerja</span>
          </button>

          <template v-if="selectedSS">
            <IconChevronRight :size="14" class="text-slate-300 shrink-0" />
            <button
              @click="drillTo('is', null)"
              :class="[
                'text-sm font-bold transition-colors truncate max-w-xs',
                selectedIS
                  ? 'text-blue-700 hover:text-blue-900'
                  : 'text-slate-700 cursor-default',
              ]"
            >
              {{ selectedSS.sasaranText }}
            </button>
          </template>

          <template v-if="selectedIS">
            <IconChevronRight :size="14" class="text-slate-300 shrink-0" />
            <button
              @click="drillTo('sp', null)"
              :class="[
                'text-sm font-bold transition-colors truncate max-w-xs',
                selectedSP
                  ? 'text-amber-600 hover:text-amber-800'
                  : 'text-slate-700 cursor-default',
              ]"
            >
              {{ selectedIS.nama }}
            </button>
          </template>

          <template v-if="selectedSP">
            <IconChevronRight :size="14" class="text-slate-300 shrink-0" />
            <span class="text-sm font-bold text-slate-700 truncate max-w-xs">
              {{ selectedSP.sasaranText }}
            </span>
          </template>
        </div>

        <!-- Controls -->
        <div class="flex flex-wrap items-center gap-2 shrink-0">
          <div
            class="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5"
            role="tablist"
            aria-label="Tampilan cascading"
          >
            <button
              type="button"
              role="tab"
              :aria-selected="viewMode === 'tree'"
              :class="viewTabClass('tree')"
              @click="viewMode = 'tree'"
            >
              Pohon hirarki
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="viewMode === 'table'"
              :class="viewTabClass('table')"
              @click="viewMode = 'table'"
            >
              Tabel mikro
            </button>
            <button
              type="button"
              role="tab"
              :aria-selected="viewMode === 'explore'"
              :class="viewTabClass('explore')"
              @click="viewMode = 'explore'"
            >
              Jelajah per level
            </button>
          </div>
          <FilterDropdown
            v-model="selectedYear"
            :options="renstraYearOptions"
            :icon="IconCalendar"
          />
          <button
            @click="printCascading"
            :disabled="printLoading"
            class="px-4 py-2 bg-blue-700 text-white rounded-xl font-bold text-xs shadow-md shadow-blue-700/20 hover:bg-blue-800 transition-all flex items-center gap-2 disabled:opacity-60 disabled:cursor-wait"
          >
            <span
              v-if="printLoading"
              class="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin"
            ></span>
            <IconDownload v-else :size="14" />
            {{ printLoading ? "Menyiapkan..." : "Cetak / PDF" }}
          </button>
        </div>
      </div>

      <!-- Level Indicator Pills (mode jelajah saja) -->
      <div v-if="viewMode === 'explore'" class="px-6 pb-3 flex items-center gap-2">
        <span
          :class="[
            'px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer',
            !selectedSS
              ? 'bg-blue-700 text-white shadow-md shadow-blue-700/30'
              : 'bg-slate-100 text-slate-500 hover:bg-slate-200',
          ]"
          @click="drillTo('ss', null)"
        >
          Sasaran Strategis
        </span>
        <IconChevronRight :size="12" class="text-slate-300" />
        <span
          :class="[
            'px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider transition-all',
            selectedSS && !selectedIS
              ? 'bg-amber-500 text-white shadow-md shadow-amber-500/30'
              : 'bg-slate-100 text-slate-400',
          ]"
        >
          Indikator Strategis
        </span>
        <IconChevronRight :size="12" class="text-slate-300" />
        <span
          :class="[
            'px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider transition-all',
            selectedIS && !selectedSP
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/30'
              : 'bg-slate-100 text-slate-400',
          ]"
        >
          Sasaran Program
        </span>
        <IconChevronRight :size="12" class="text-slate-300" />
        <span
          :class="[
            'px-3 py-1 rounded-full text-[11px] font-black uppercase tracking-wider transition-all',
            selectedSP
              ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
              : 'bg-slate-100 text-slate-400',
          ]"
        >
          Sasaran Kegiatan
        </span>
      </div>
    </div>

    <!-- ===================== CONTENT AREA ===================== -->
    <div
      ref="captureRef"
      class="cascading-page__body"
      :class="{
        'cascading-page__body--public': isPublicMode,
        'cascading-page__body--app': !isPublicMode,
      }"
    >
      <!-- Loading -->
      <div
        v-if="loading"
        class="flex flex-col items-center justify-center gap-4"
        :class="isPublicMode ? 'py-16' : 'py-32'"
      >
        <div
          class="w-12 h-12 rounded-full border-4 border-blue-100 border-t-blue-700 animate-spin"
        ></div>
        <p class="text-slate-400 font-bold text-xs uppercase tracking-widest">
          Menyusun Hirarki Kinerja...
        </p>
      </div>

      <template v-else>
        <div
          v-if="isPublicMode || viewMode === 'tree'"
          :class="isPublicMode ? 'cascade-public-tree-zone' : 'space-y-4 pb-8'"
        >
          <div
            v-if="!isPublicMode"
            class="flex flex-wrap items-center justify-center gap-4 text-[11px] font-bold text-slate-500"
          >
            <span class="inline-flex items-center gap-1.5"
              ><i class="dot dot-ss" aria-hidden="true" /> Sasaran strategis</span
            >
            <span class="inline-flex items-center gap-1.5"
              ><i class="dot dot-sp" aria-hidden="true" /> Sasaran program</span
            >
            <span class="inline-flex items-center gap-1.5"
              ><i class="dot dot-sk" aria-hidden="true" /> Sasaran kegiatan &amp; IKU</span
            >
          </div>
          <div
            v-if="!isPublicMode"
            class="cascade-filter-bar rounded-xl border border-slate-200 bg-slate-50/80 px-4 py-3"
          >
            <div class="cascade-filter-bar__unit min-w-0 w-full max-w-2xl">
              <p class="text-[10px] font-black uppercase tracking-wider text-slate-500 mb-1">
                Filter satuan kerja
              </p>
              <FilterDropdown
                v-model="filterUnit"
                :options="unitFilterOptions"
                :icon="IconBuilding"
                full-width
              />
            </div>
            <div
              v-if="viewMode === 'tree' && crossCuttingDetails.length"
              class="cascade-filter-bar__cross"
            >
              <div class="cascade-cross-toggle">
                <button
                  type="button"
                  role="switch"
                  class="status-switch"
                  :class="showCrossCutting ? 'status-switch-on' : 'status-switch-off'"
                  :aria-checked="showCrossCutting"
                  aria-label="Tampilkan cross cutting"
                  @click="showCrossCutting = !showCrossCutting"
                >
                  <span class="status-switch-knob" />
                </button>
                <span class="cascade-cross-toggle__label">Tampilkan cross cutting</span>
              </div>
              <button
                v-if="showCrossCutting"
                type="button"
                class="cascade-cross-open-btn"
                @click="openCrossCuttingModal()"
              >
                Lihat keterkaitan ({{ crossCuttingDetails.length }})
              </button>
            </div>
          </div>
          <div
            v-if="isPublicMode && crossCuttingDetails.length"
            class="cascade-public-cross-bar"
          >
            <div class="cascade-cross-toggle">
              <button
                type="button"
                role="switch"
                class="status-switch"
                :class="showCrossCutting ? 'status-switch-on' : 'status-switch-off'"
                :aria-checked="showCrossCutting"
                aria-label="Tampilkan cross cutting"
                @click="showCrossCutting = !showCrossCutting"
              >
                <span class="status-switch-knob" />
              </button>
              <span class="cascade-cross-toggle__label">Tampilkan cross cutting</span>
            </div>
            <button
              v-if="showCrossCutting"
              type="button"
              class="cascade-cross-open-btn"
              @click="openCrossCuttingModal()"
            >
              Lihat keterkaitan ({{ crossCuttingDetails.length }})
            </button>
          </div>
          <div
            v-if="isPublicMode"
            class="cascade-public-legend"
            role="note"
            aria-label="Keterangan warna"
          >
            <span><i class="dot dot-ss" /> Sasaran strategis</span>
            <span><i class="dot dot-sp" /> Sasaran program</span>
            <span><i class="dot dot-sk" /> Sasaran kegiatan</span>
          </div>
          <CascadingKinerjaTree
            :key="treeRenderKey"
            :year="selectedYear"
            :sasaran-strategis="treeSasaranStrategis"
            :programs="treePrograms"
            :kegiatan="treeKegiatan"
            :indikator-strategis="allIndikatorStrategisMapped"
            :indikator-program="allIndikatorProgramMapped"
            :load-error="cascadingLoadError"
            :fit-scale="Math.abs(displayZoom - 1) < 0.008 ? null : displayZoom"
            :fitted-height-px="treeFittedHeightPx"
            :allow-zoom-pan="isPublicMode || !treeFitActive || zoomPercent > 101"
            :readable="isPublicMode"
            :show-cross-cutting="showCrossCutting"
            :cross-cutting-norms="crossCuttingNorms"
            @detail="openCascadeDetail"
            @cross-instansi="openCrossCuttingModal"
          />
        </div>

        <CascadingKinerjaMikroTable
          v-else-if="!isPublicMode && viewMode === 'table'"
          :year="selectedYear"
          :sasaran-strategis="uniqueStrategis"
          :programs="uniqueProgram"
          :kegiatan="uniqueKegiatan"
          :indikator-strategis="allIndikatorStrategisMapped"
        />

        <div v-else-if="!isPublicMode" key="explore-mode">
        <!-- ===== LEVEL 1: SASARAN STRATEGIS ===== -->
        <Transition name="slide-up" mode="out-in">
          <div v-if="!selectedSS" key="level-ss">
            <div class="mb-6">
              <h2 class="text-lg font-black text-slate-800">
                Sasaran Strategis
              </h2>
              <p class="text-sm text-slate-500 mt-1">
                Klik pada salah satu sasaran strategis untuk melihat cascading
                program di bawahnya.
              </p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              <div
                v-for="ss in uniqueStrategis"
                :key="ss.id"
                @click="drillTo('is', ss)"
                class="group relative bg-white rounded-2xl border-2 border-slate-200 hover:border-blue-500 shadow-sm hover:shadow-xl hover:shadow-blue-500/10 transition-all duration-300 cursor-pointer overflow-hidden"
              >
                <!-- Top accent bar -->
                <div
                  class="h-1.5 bg-gradient-to-r from-blue-600 to-indigo-500"
                ></div>

                <div class="p-6">
                  <!-- Badge -->
                  <div class="flex items-center justify-between mb-4">
                    <span
                      class="px-2.5 py-1 bg-blue-50 border border-blue-200 text-blue-700 text-[10px] font-black rounded-lg uppercase tracking-wider"
                    >
                      Sasaran Strategis
                    </span>
                    <div
                      class="w-9 h-9 rounded-xl bg-blue-700 group-hover:scale-110 transition-transform flex items-center justify-center shadow-lg shadow-blue-700/30"
                    >
                      <IconStar :size="18" class="text-yellow-300" />
                    </div>
                  </div>

                  <!-- Title -->
                  <p
                    class="font-bold text-slate-800 leading-snug text-base mb-5 min-h-[3rem] group-hover:text-blue-700 transition-colors line-clamp-3"
                  >
                    {{ ss.sasaranText }}
                  </p>

                  <!-- Stats -->
                  <div
                    class="flex items-center gap-4 pt-4 border-t border-slate-100"
                  >
                    <div class="text-center">
                      <p class="text-2xl font-black text-blue-700">
                        {{ getChildrenProgram(ss.id).length }}
                      </p>
                      <p
                        class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5"
                      >
                        Program
                      </p>
                    </div>
                    <div class="h-8 w-px bg-slate-200"></div>
                    <div class="text-center">
                      <p class="text-2xl font-black text-indigo-600">
                        {{ getTotalKegiatan(ss.id) }}
                      </p>
                      <p
                        class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5"
                      >
                        Kegiatan
                      </p>
                    </div>
                    <div
                      class="ml-auto flex items-center gap-1.5 text-xs font-bold text-blue-600 group-hover:translate-x-1 transition-transform"
                    >
                      Lihat Detail <IconChevronRight :size="14" />
                    </div>
                  </div>
                </div>
              </div>

              <!-- Empty State -->
              <div
                v-if="uniqueStrategis.length === 0"
                class="col-span-3 py-20 text-center text-slate-400"
              >
                <IconHierarchy2
                  :size="40"
                  class="mx-auto mb-3 text-slate-300"
                />
                <p class="font-bold">Belum ada data sasaran strategis</p>
              </div>
            </div>
          </div>
        </Transition>

        <!-- ===== LEVEL 2: INDIKATOR STRATEGIS ===== -->
        <Transition name="slide-up" mode="out-in">
          <div v-if="selectedSS && !selectedIS" key="level-is">
            <!-- Parent SS Summary Card -->
            <div
              class="mb-6 bg-blue-700 text-white rounded-2xl p-5 flex items-start gap-4"
            >
              <div
                class="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0"
              >
                <IconStar :size="20" class="text-yellow-300" />
              </div>
              <div class="min-w-0">
                <p
                  class="text-blue-200 text-[11px] font-black uppercase tracking-widest mb-1"
                >
                  Sasaran Strategis
                </p>
                <h2 class="font-black text-base leading-snug">
                  {{ selectedSS.sasaranText }}
                </h2>
              </div>
            </div>

            <div class="mb-4 flex items-center justify-between">
              <div>
                <h3 class="text-base font-black text-slate-800">
                  Indikator Strategis ({{ isDrilled.length }})
                </h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  Klik indikator untuk melihat Sasaran Program di bawahnya.
                </p>
              </div>
              <button
                @click="drillTo('ss', null)"
                class="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 transition-colors"
              >
                <IconChevronLeft :size="14" /> Kembali
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              <div
                v-for="is in isDrilled"
                :key="is.id"
                @click="drillTo('sp', is)"
                class="group bg-white rounded-2xl border-2 border-slate-200 hover:border-amber-400 shadow-sm hover:shadow-xl hover:shadow-amber-400/10 transition-all duration-300 cursor-pointer overflow-hidden"
              >
                <div
                  class="h-1.5 bg-gradient-to-r from-amber-400 to-orange-400"
                ></div>

                <div class="p-6">
                  <div class="flex items-center justify-between mb-4">
                    <span
                      class="px-2.5 py-1 bg-amber-50 border border-amber-200 text-amber-700 text-[10px] font-black rounded-lg uppercase tracking-wider"
                    >
                      Indikator Strategis
                    </span>
                    <div
                      class="w-8 h-8 rounded-xl bg-amber-500 group-hover:scale-110 transition-transform flex items-center justify-center shadow-lg shadow-amber-500/30"
                    >
                      <IconChartBar :size="15" class="text-white" />
                    </div>
                  </div>

                  <p
                    class="font-bold text-slate-800 leading-snug text-sm mb-3 min-h-[3rem] group-hover:text-amber-700 transition-colors line-clamp-3"
                  >
                    {{ is.nama }}
                  </p>

                  <div
                    class="flex items-center gap-3 pt-4 border-t border-slate-100"
                  >
                    <div
                      v-if="is.satuan"
                      class="text-[10px] font-bold text-amber-600 bg-amber-50 px-2 py-1 rounded-lg border border-amber-100"
                    >
                      {{ is.satuan }}
                    </div>
                    <div
                      v-if="is.kode"
                      class="text-[10px] font-bold text-slate-500 bg-slate-50 px-2 py-1 rounded-lg border border-slate-100"
                    >
                      {{ is.kode }}
                    </div>
                    <div
                      class="ml-auto flex items-center gap-1 text-xs font-bold text-amber-600 group-hover:translate-x-1 transition-transform"
                    >
                      <IconChevronRight :size="14" />
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-if="isDrilled.length === 0"
                class="col-span-3 py-16 text-center text-slate-400"
              >
                <IconChartBar :size="36" class="mx-auto mb-3 text-slate-300" />
                <p class="font-bold">
                  Belum ada Indikator Strategis untuk Sasaran Strategis ini
                </p>
              </div>
            </div>
          </div>
        </Transition>

        <!-- ===== LEVEL 3: SASARAN PROGRAM ===== -->
        <Transition name="slide-up" mode="out-in">
          <div v-if="selectedIS && !selectedSP" key="level-sp">
            <!-- Parent SS + IS Summary -->
            <div
              class="mb-4 bg-blue-700 text-white rounded-2xl p-4 flex items-center gap-3"
            >
              <IconStar :size="16" class="text-yellow-300 shrink-0" />
              <span class="text-blue-200 text-xs font-bold truncate">{{
                selectedSS?.sasaranText
              }}</span>
            </div>
            <div
              class="mb-6 bg-amber-500 text-white rounded-2xl p-5 flex items-start gap-4"
            >
              <div
                class="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0"
              >
                <IconChartBar :size="20" class="text-white" />
              </div>
              <div class="min-w-0">
                <p
                  class="text-amber-100 text-[11px] font-black uppercase tracking-widest mb-1"
                >
                  Indikator Strategis
                </p>
                <h2 class="font-black text-base leading-snug">
                  {{ selectedIS.nama }}
                </h2>
                <span v-if="selectedIS.satuan" class="text-amber-200 text-xs"
                  >Satuan: {{ selectedIS.satuan }}</span
                >
              </div>
            </div>

            <div class="mb-4 flex items-center justify-between">
              <div>
                <h3 class="text-base font-black text-slate-800">
                  Sasaran Program ({{ programDrilled.length }})
                </h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  Klik program untuk melihat Sasaran Kegiatan di bawahnya.
                </p>
              </div>
              <button
                @click="drillTo('is', null)"
                class="text-xs font-bold text-amber-600 hover:text-amber-800 flex items-center gap-1 transition-colors"
              >
                <IconChevronLeft :size="14" /> Kembali ke Indikator
              </button>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
              <div
                v-for="sp in programDrilled"
                :key="sp.id"
                @click="drillTo('sk', sp)"
                class="group bg-white rounded-2xl border-2 border-slate-200 hover:border-orange-500 shadow-sm hover:shadow-xl hover:shadow-orange-500/10 transition-all duration-300 cursor-pointer overflow-hidden"
              >
                <div
                  class="h-1.5 bg-gradient-to-r from-orange-500 to-amber-500"
                ></div>

                <div class="p-6">
                  <div class="flex items-center justify-between mb-4">
                    <span
                      class="px-2.5 py-1 bg-orange-50 border border-orange-200 text-orange-800 text-[10px] font-black rounded-lg uppercase tracking-wider"
                    >
                      Sasaran Program
                    </span>
                    <div
                      class="w-8 h-8 rounded-xl bg-orange-600 group-hover:scale-110 transition-transform flex items-center justify-center shadow-lg shadow-orange-600/30"
                    >
                      <IconBuilding :size="15" class="text-white" />
                    </div>
                  </div>

                  <p
                    class="font-bold text-slate-800 leading-snug text-sm mb-5 min-h-[3rem] group-hover:text-orange-700 transition-colors line-clamp-3"
                  >
                    {{ sp.sasaranText }}
                  </p>

                  <div
                    class="flex items-center gap-4 pt-4 border-t border-slate-100"
                  >
                    <div class="text-center">
                      <p class="text-xl font-black text-orange-600">
                        {{ getChildrenKegiatan(sp.id).length }}
                      </p>
                      <p
                        class="text-[10px] font-bold text-slate-400 uppercase tracking-wider mt-0.5"
                      >
                        Kegiatan
                      </p>
                    </div>
                    <div class="h-8 w-px bg-slate-200"></div>
                    <div
                      class="flex items-center gap-1.5 text-[10px] font-bold text-slate-500 truncate flex-1"
                    >
                      <IconUsers :size="11" class="shrink-0" />
                      {{ sp.unitKerja || "Semua Unit" }}
                    </div>
                    <div
                      class="flex items-center gap-1 text-xs font-bold text-orange-600 group-hover:translate-x-1 transition-transform shrink-0"
                    >
                      <IconChevronRight :size="14" />
                    </div>
                  </div>
                </div>
              </div>

              <div
                v-if="programDrilled.length === 0"
                class="col-span-3 py-16 text-center text-slate-400"
              >
                <IconBuilding :size="36" class="mx-auto mb-3 text-slate-300" />
                <p class="font-bold">
                  Belum ada Sasaran Program untuk Indikator ini
                </p>
              </div>
            </div>
          </div>
        </Transition>

        <!-- ===== LEVEL 4: SASARAN KEGIATAN ===== -->
        <Transition name="slide-up" mode="out-in">
          <div v-if="selectedSP" key="level-sk">
            <!-- SP Summary Card -->
            <div
              class="mb-6 bg-orange-600 text-white rounded-2xl p-5 flex items-start gap-4"
            >
              <div
                class="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0"
              >
                <IconBuilding :size="20" class="text-white" />
              </div>
              <div class="min-w-0">
                <p
                  class="text-orange-100 text-[11px] font-black uppercase tracking-widest mb-1"
                >
                  Sasaran Program
                </p>
                <h2 class="font-black text-base leading-snug">
                  {{ selectedSP.sasaranText }}
                </h2>
                <div
                  class="flex items-center gap-1.5 mt-2 text-orange-100 text-xs font-bold"
                >
                  <IconUsers :size="12" />
                  {{ selectedSP.unitKerja || "Semua Unit" }}
                </div>
              </div>
            </div>

            <div class="mb-4 flex items-center justify-between">
              <div>
                <h3 class="text-base font-black text-slate-800">
                  Sasaran Kegiatan & Indikator ({{ kegiatanDrilled.length }})
                </h3>
                <p class="text-xs text-slate-500 mt-0.5">
                  Klik kartu untuk melihat detail lengkap Sasaran Kegiatan.
                </p>
              </div>
              <button
                @click="drillTo('sp', null)"
                class="text-xs font-bold text-orange-600 hover:text-orange-800 flex items-center gap-1 transition-colors"
              >
                <IconChevronLeft :size="14" /> Kembali ke Program
              </button>
            </div>

            <!-- SK Cards Grid -->
            <div class="grid grid-cols-1 lg:grid-cols-2 gap-5">
              <div
                v-for="sk in kegiatanDrilled"
                :key="sk.id"
                @click="
                  router.push(
                    `/${route.params.slug}/sasaran-kegiatan/view?id=${sk.id}`,
                  )
                "
                class="group bg-white rounded-2xl border-2 border-slate-200 hover:border-emerald-500 shadow-sm hover:shadow-xl hover:shadow-emerald-500/10 transition-all duration-300 cursor-pointer overflow-hidden flex flex-col"
              >
                <div
                  class="h-1.5 bg-gradient-to-r from-emerald-400 to-teal-500"
                ></div>

                <!-- SK Header -->
                <div class="p-5 border-b border-slate-100">
                  <div class="flex items-start gap-3">
                    <div
                      class="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center shrink-0 mt-0.5 group-hover:scale-110 transition-transform shadow-md shadow-emerald-600/30"
                    >
                      <IconTarget :size="15" class="text-white" />
                    </div>
                    <div class="min-w-0">
                      <span
                        class="text-[10px] font-black text-emerald-600 uppercase tracking-wider"
                        >Sasaran Kegiatan</span
                      >
                      <p
                        class="font-bold text-slate-800 text-sm leading-snug group-hover:text-emerald-700 transition-colors mt-0.5"
                      >
                        {{ sk.sasaranText }}
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Indicators Table -->
                <div class="flex-1 divide-y divide-slate-100">
                  <div
                    v-for="ind in sk.indicators"
                    :key="ind.id"
                    class="flex items-center px-5 py-3 gap-4 hover:bg-slate-50 transition-colors"
                  >
                    <div
                      class="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                    ></div>
                    <p
                      class="text-xs font-medium text-slate-600 flex-1 leading-snug"
                    >
                      {{ ind.nama }}
                    </p>
                    <div class="shrink-0 text-right">
                      <p
                        class="text-[10px] font-black text-slate-400 uppercase tracking-wider"
                      >
                        Target {{ selectedYear }}
                      </p>
                      <p class="text-sm font-black text-emerald-600">
                        {{ ind.target ?? "-" }}
                      </p>
                    </div>
                  </div>

                  <div
                    v-if="sk.indicators.length === 0"
                    class="px-5 py-4 text-xs text-slate-400 italic text-center"
                  >
                    Belum ada Indikator Kinerja
                  </div>
                </div>

                <!-- Footer -->
                <div
                  class="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-between"
                >
                  <div
                    class="flex items-center gap-1.5 text-xs font-bold text-slate-600"
                  >
                    <IconBuilding :size="12" class="text-slate-400" />
                    <span class="truncate max-w-[200px]">{{
                      sk.unitKerja
                    }}</span>
                  </div>
                  <span
                    class="text-[10px] font-bold text-emerald-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform"
                  >
                    Detail <IconChevronRight :size="12" />
                  </span>
                </div>
              </div>

              <div
                v-if="kegiatanDrilled.length === 0"
                class="col-span-2 py-16 text-center text-slate-400"
              >
                <IconTargetArrow
                  :size="36"
                  class="mx-auto mb-3 text-slate-300"
                />
                <p class="font-bold">
                  Belum ada Sasaran Kegiatan untuk Program ini
                </p>
              </div>
            </div>
          </div>
        </Transition>
        </div>
      </template>
    </div>

    <CascadingCrossCuttingModal
      :open="crossCuttingOpen"
      :year="selectedYear"
      :rows="crossCuttingDetails"
      :focus-norm="crossCuttingFocusNorm"
      @close="crossCuttingOpen = false"
    />

    <CascadingKinerjaDetailModal
      :open="detailOpen"
      :year="selectedYear"
      :context="detailContext"
      :indikator-lines="detailIndikatorLines"
      :ra-rows="detailRaRows"
      :capaian-rows="detailCapaianRows"
      @close="detailOpen = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from "vue";

const props = withDefaults(defineProps<{ mode?: "app" | "public" }>(), {
  mode: "app",
});
const isPublicMode = computed(() => props.mode === "public");
import { useRouter, useRoute } from "vue-router";
import {
  printCascading as printCascadingUtil,
  exportCascadingPng,
} from "~/utils/printCascading.js";
import { buildCascadeSsItemsHtml } from "@/utils/cascadingPrintHtml";
import {
  IconHierarchy2,
  IconCalendar,
  IconDownload,
  IconStar,
  IconBuilding,
  IconUsers,
  IconChevronRight,
  IconChevronLeft,
  IconTarget,
  IconChartBar,
  IconTargetArrow,
  IconBuildingBank,
  IconPhoto,
  IconMaximize,
} from "@tabler/icons-vue";
import FilterDropdown from "@/components/FilterDropdown.vue";
import { useAuthUser } from "~/composables/useAuthUser";
import {
  getRenstraDefaultYear,
  listRenstraYears,
  targetForYear,
} from "@/utils/masterSasaranDisplay";
import { listCrossCuttingWithLinks, pickInstansiTerkait } from "@/utils/instansiTerkait";
import CascadingKinerjaTree, {
  type CascadingDetailEmit,
} from "@/components/kinerja/CascadingKinerjaTree.vue";
import CascadingKinerjaMikroTable from "@/components/kinerja/CascadingKinerjaMikroTable.vue";
import CascadingCrossCuttingModal from "@/components/kinerja/CascadingCrossCuttingModal.vue";
import CascadingKinerjaDetailModal from "@/components/kinerja/CascadingKinerjaDetailModal.vue";
import { rencanaAksiApiUrl } from "@/utils/rencanaAksiApiQuery";
import { parsePemantauanApiList } from "@/utils/pemantauanDisplay";
import {
  capaianDetailRowsForContext,
  coerceCascadingLevelLaporanPool,
  filterTreeByUnit,
  isInstitutionWideUnitName,
  normalizeUnitKey,
  raRowsForContext,
  type CascadingDetailContext,
  type CascadingIndikatorLine,
} from "@/utils/cascadingInteractiveScope";
import { hydrateLevelLaporanFromServer } from "@/utils/levelLaporanApi";
import { hydrateStrategisPkFromApi } from "@/utils/strategisPkUsulanApi";
import {
  cascadingApiErrorMessage,
  cascadingPublicUseFetchOptions,
} from "@/utils/cascadingPublicFetch";
import {
  captureCascadeTreePngSmart,
  computeCascadeTreeFitScale,
} from "@/utils/cascadingTreeCapture";

const publicCascadingFetch = <T>(defaultValue: () => T) => ({
  ...cascadingPublicUseFetchOptions(defaultValue),
  /** Mode login: muat data segera; publik tetap lazy. */
  lazy: isPublicMode.value,
});

type CascadingViewMode = "tree" | "table" | "explore";
const viewMode = ref<CascadingViewMode>(isPublicMode.value ? "tree" : "tree");

const captureRef = ref<HTMLElement | null>(null);
const treeRenderKey = ref(0);
const exportLoading = ref(false);
const treeFitActive = ref(false);
const treeFitScale = ref<number | null>(null);
const treeFittedHeightPx = ref<number | null>(null);
/** Zoom tampilan pohon: 100% = ukuran asli (gulir); −/+. tanpa batas bawah kaku, maks. 800%. */
const zoomPercent = ref(100);
const treeNaturalHeightPx = ref(0);

const displayZoom = computed(() => zoomPercent.value / 100);

const renstraYearOptions = computed(() => {
  const ys = listRenstraYears();
  return ys.length ? ys : ["2025", "2026", "2027", "2028", "2029"];
});

function viewTabClass(mode: CascadingViewMode) {
  const active = viewMode.value === mode;
  return [
    "px-3 py-1.5 rounded-lg text-xs font-bold transition-all",
    active
      ? "bg-white text-blue-800 shadow-sm border border-slate-200"
      : "text-slate-600 hover:text-slate-900",
  ];
}

/**
 * Cascading Kinerja — Interactive Drill-Down Edition
 * Hirarki 4 Level:
 * Sasaran Strategis → Indikator Strategis → Sasaran Program → Sasaran Kegiatan
 */

const { role, authUser } = useAuthUser();
const normalizedRole = computed(() =>
  String(role.value || "")
    .toLowerCase()
    .replace(/\s+/g, "_"),
);
const isSuperAdmin = computed(() => normalizedRole.value === "super_admin");
const isAdmin = computed(() => normalizedRole.value === "admin");
const isUser = computed(() => normalizedRole.value === "unit_kerja");
/** Hanya peran lintas unit / kepala institusi; pimpinan & unit kerja mengikuti satuan login. */
const showAllUnitsCascading = computed(() => {
  if (["super_admin", "user_admin"].includes(normalizedRole.value)) return true;
  return isInstitutionWideUnitName(loggedUnitKerjaName.value);
});
const loggedUnitKerjaName = computed(() =>
  String(authUser.value?.unit_kerja || "").trim(),
);

// ──────────────────── State ────────────────────
const selectedYear = ref(getRenstraDefaultYear());
const selectedSS = ref<any>(null);
const selectedIS = ref<any>(null); // Indikator Strategis
const selectedSP = ref<any>(null);
const router = useRouter();
const route = useRoute();

// ──────────────────── Data Fetching ────────────────────
// Fetch Indikator Strategis berdasarkan SS yang dipilih
const { data: isRaw } = useFetch(
  () =>
    selectedSS.value?.id
      ? `/api/indikator-strategis?sasaranStrategisId=${selectedSS.value.id}`
      : (null as any),
  publicCascadingFetch(() => []),
);

const { data: strategisList, error: strategisFetchError } = useFetch(
  "/api/sasaran-strategis",
  publicCascadingFetch(() => []),
);
const { data: programList, error: programFetchError } = useFetch(
  "/api/sasaran-program",
  publicCascadingFetch(() => []),
);
const { data: kegiatanList, error: kegiatanFetchError } = useFetch(
  "/api/sasaran-kegiatan",
  publicCascadingFetch(() => []),
);

const { data: allIndikatorStrategisRaw } = useFetch(
  "/api/indikator-strategis",
  publicCascadingFetch(() => []),
);

const tahunNum = computed(() => Number(selectedYear.value));

const { data: rencanaAksiRaw } = useFetch(
  () => rencanaAksiApiUrl({ tahun: tahunNum.value }),
  publicCascadingFetch(() => []),
);

const { data: pemantauanSsRaw } = useFetch(
  () => `/api/pemantauan-sasaran-strategis?tahun=${selectedYear.value}`,
  publicCascadingFetch(() => []),
);
const { data: pemantauanSpRaw } = useFetch(
  () => `/api/pemantauan-program?tahun=${selectedYear.value}`,
  publicCascadingFetch(() => []),
);
const { data: pemantauanSkRaw } = useFetch(
  () => `/api/pemantauan-kegiatan?tahun=${selectedYear.value}`,
  publicCascadingFetch(() => []),
);
const { data: pemantauanRaLaporanRaw } = useFetch(
  "/api/pemantauan-rencana-aksi",
  publicCascadingFetch(() => []),
);

/** Sumber yang sama dengan dashboard: laporan triwulan disetujui (+ capaian RA di payload). */
const { data: levelLaporanRaw } = useFetch(
  () => `/api/kinerja-level-laporan?tahun=${selectedYear.value}`,
  publicCascadingFetch(() => []),
);

const { data: indikatorProgramRaw } = useFetch(
  "/api/indikator-program",
  publicCascadingFetch(() => []),
);

const { data: unitDirectoryRaw } = useFetch(
  "/api/unit-kerja",
  publicCascadingFetch(() => []),
);

const cascadingLoadError = computed(
  () =>
    cascadingApiErrorMessage(strategisFetchError.value) ??
    cascadingApiErrorMessage(programFetchError.value) ??
    cascadingApiErrorMessage(kegiatanFetchError.value),
);

const allIndikatorStrategisMapped = computed(() => {
  const raw = allIndikatorStrategisRaw.value;
  if (!raw) return [];
  const list = Array.isArray(raw) ? raw : [];
  return list.map((item: Record<string, unknown>) => ({
    id: Number(item.id),
    ssId: Number(item.sasaranStrategisId ?? item.sasaran_strategis_id),
    nama: String(item.nama ?? "-"),
    kode: String(item.kode ?? ""),
    instansiTerkait: pickInstansiTerkait(item),
  }));
});

const loading = computed(
  () => !strategisList.value || !programList.value || !kegiatanList.value,
);

const allIndikatorProgramMapped = computed(() => {
  const raw = indikatorProgramRaw.value;
  const year = String(selectedYear.value);
  if (!raw || !Array.isArray(raw)) return [];
  return raw.map((item: Record<string, unknown>) => {
    const target = targetForYear(item, year, "SP");
    return {
      id: Number(item.id),
      spId: Number(item.sasaranProgramId ?? item.sasaran_program_id),
      nama: String(item.nama ?? "-"),
      kode: String(item.kode ?? ""),
      satuan: String(item.satuan ?? ""),
      target: target === 0 || target === "0" ? null : target,
      instansiTerkait: pickInstansiTerkait(item),
    };
  });
});

// ──────────────────── Drill-Down Navigation ────────────────────
function drillTo(level: "ss" | "is" | "sp" | "sk", item: any) {
  if (level === "ss") {
    selectedSS.value = null;
    selectedIS.value = null;
    selectedSP.value = null;
  } else if (level === "is") {
    // Klik SS → tampilkan IS level
    if (item !== null) selectedSS.value = item;
    selectedIS.value = null;
    selectedSP.value = null;
  } else if (level === "sp") {
    // Klik IS → tampilkan SP level
    if (item !== null) selectedIS.value = item;
    selectedSP.value = null;
  } else if (level === "sk") {
    selectedSP.value = item;
  }
}

// ──────────────────── Computed Lists ────────────────────
const allUniqueStrategis = computed(() => {
  if (!strategisList.value) return [];
  // Handle error response object
  const val = strategisList.value as any;
  if (val?.success === false) {
    console.warn("[cascading] /api/sasaran-strategis error:", val.message);
    return [];
  }
  const raw = Array.isArray(val) ? val : val?.data || val?.rows || [];
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.reduce((acc: any[], item: any) => {
    const id = Number(item.ssId ?? item.ss_id ?? 0);
    if (!Number.isFinite(id) || id <= 0 || seen.has(id)) return acc;
    seen.add(id);
    acc.push({
      id,
      sasaranText: item.sasaranText || item.namaSs,
      unitKerja: item.unit_kerja || item.pengampu || "",
      instansiTerkait: String(
        item.instansiTerkait ?? item.instansi_terkait ?? "",
      ).trim(),
    });
    return acc;
  }, []);
});

// Indikator Strategis untuk SS yang dipilih
const isDrilled = computed(() => {
  if (!isRaw.value) return [];
  const raw = Array.isArray(isRaw.value) ? isRaw.value : [];
  return raw.map((item: any) => ({
    id: item.id,
    nama: item.nama || "-",
    kode: item.kode || "",
    satuan: item.satuan || "",
    ssId: item.sasaranStrategisId || item.sasaran_strategis_id,
  }));
});

const allUniqueProgram = computed(() => {
  if (!programList.value) return [];
  const val = programList.value as any;
  if (val?.success === false) return [];
  const raw = Array.isArray(val) ? val : val?.data || val?.rows || [];
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.reduce((acc: any[], item: any) => {
    const spId = Number(item.id);
    if (spId && !seen.has(spId)) {
      seen.add(spId);
      acc.push({
        id: spId,
        ssId: Number(item.ssId),
        sasaranText: item.sasaran_program_text || item.namaSp,
        unitKerja: item.unit_kerja || item.unitKerjaNama || "",
        instansiTerkait: String(
          item.instansiTerkait ?? item.instansi_terkait ?? "",
        ).trim(),
      });
    }
    return acc;
  }, []);
});

const allUniqueKegiatan = computed(() => {
  if (!kegiatanList.value) return [];
  const val = kegiatanList.value as any;
  if (val?.success === false) return [];
  const raw = Array.isArray(val) ? val : val?.data || val?.rows || [];
  if (!Array.isArray(raw)) return [];
  const map = new Map();
  raw.forEach((item: any) => {
    const id = Number(item.id);
    if (!id) return;
    if (!map.has(id)) {
      map.set(id, {
        id,
        spId: Number(item.spId),
        sasaranText:
          item.sasaran_kegiatan_text || item.sasaranText || item.namaSk,
        unitKerja: item.unit_kerja || item.unitKerjaNama || "-",
        programUnitKerja: item.programUnitKerja || "",
        indicators: [],
      });
    }
    if (item.indikatorId) {
      const years = renstraYearOptions.value;
      const yearIdx = years.indexOf(String(selectedYear.value));
      const targetKey = `target_${yearIdx + 1}`;
      const entry = map.get(id);
      if (!entry.indicators.find((i: any) => i.id === item.indikatorId)) {
        entry.indicators.push({
          id: item.indikatorId,
          nama: item.indikator_kinerja || item.indikatorNama,
          target: item[targetKey] ?? null,
        });
      }
    }
  });
  return Array.from(map.values());
});

// ──────────────────── Filter satuan kerja (default = unit login) ────────────────────
const filterUnit = ref("");

function pickUnitFilterLabel(rawName: string, optionValues: string[]): string {
  const key = normalizeUnitKey(rawName);
  if (!key) return "";
  for (const value of optionValues) {
    const vk = normalizeUnitKey(value);
    if (!vk) continue;
    if (vk === key || vk.includes(key) || key.includes(vk)) return value;
  }
  return rawName.trim();
}

const unitFilterOptionValues = computed(() => {
  const names = new Set<string>();
  const dir = unitDirectoryRaw.value;
  if (Array.isArray(dir)) {
    for (const row of dir as Record<string, unknown>[]) {
      const n = String(row.nama ?? row.name ?? "").trim();
      if (n) names.add(n);
    }
  }
  for (const s of allUniqueStrategis.value) {
    const n = String(s.unitKerja ?? "").trim();
    if (n) names.add(n);
  }
  for (const p of allUniqueProgram.value) {
    const n = String(p.unitKerja ?? "").trim();
    if (n) names.add(n);
  }
  for (const k of allUniqueKegiatan.value) {
    const n = String(k.unitKerja ?? "").trim();
    if (n) names.add(n);
    const prog = String(k.programUnitKerja ?? "").trim();
    if (prog) names.add(prog);
  }
  return Array.from(names).filter(Boolean).sort((a, b) => a.localeCompare(b, "id"));
});

const unitFilterOptions = computed(() => {
  const values = unitFilterOptionValues.value;
  return [
    { value: "", label: "Semua satuan kerja" },
    ...values.map((n) => ({ value: n, label: n })),
  ];
});

/** Unit efektif untuk pohon: default unit login; kosong = tampilkan semua. */
const effectiveUnitFilter = computed(() => {
  const manual = filterUnit.value.trim();
  if (isPublicMode.value) return manual;
  if (manual) return manual;
  if (showAllUnitsCascading.value) return "";
  if (defaultUnitFilterApplied.value) return "";
  return loggedUnitKerjaName.value.trim();
});

const defaultUnitFilterApplied = ref(false);

const homeUnitFilterLabel = computed(() => {
  const name = loggedUnitKerjaName.value.trim();
  if (!name) return "";
  return pickUnitFilterLabel(name, unitFilterOptionValues.value) || name;
});

const treeFiltered = computed(() =>
  filterTreeByUnit(
    allUniqueStrategis.value,
    allUniqueProgram.value,
    allUniqueKegiatan.value,
    effectiveUnitFilter.value,
  ),
);

const uniqueStrategis = computed(() =>
  effectiveUnitFilter.value ? treeFiltered.value.ss : allUniqueStrategis.value,
);
const uniqueProgram = computed(() =>
  effectiveUnitFilter.value ? treeFiltered.value.sp : allUniqueProgram.value,
);
const uniqueKegiatan = computed(() =>
  effectiveUnitFilter.value ? treeFiltered.value.sk : allUniqueKegiatan.value,
);

function applyDefaultUnitFilterOnce() {
  if (isPublicMode.value || showAllUnitsCascading.value) return;
  if (defaultUnitFilterApplied.value) return;
  const label = homeUnitFilterLabel.value;
  if (!label) return;
  if (!unitFilterOptionValues.value.length) return;
  filterUnit.value = label;
  defaultUnitFilterApplied.value = true;
}

watch(
  () => authUser.value?.id,
  () => {
    defaultUnitFilterApplied.value = false;
    filterUnit.value = "";
  },
);

watch(
  [homeUnitFilterLabel, showAllUnitsCascading, unitFilterOptionValues],
  () => {
    applyDefaultUnitFilterOnce();
  },
  { immediate: true },
);

const treeSasaranStrategis = computed(() => treeFiltered.value.ss);
const treePrograms = computed(() => treeFiltered.value.sp);
const treeKegiatan = computed(() => treeFiltered.value.sk);

const detailOpen = ref(false);
const detailContext = ref<CascadingDetailContext | null>(null);
const showCrossCutting = ref(false);
const crossCuttingOpen = ref(false);
const crossCuttingFocusNorm = ref<string | null>(null);

const crossCuttingDetails = computed(() => {
  const nodes: import("@/utils/instansiTerkait").CrossCuttingSourceNode[] = [];
  for (const is of allIndikatorStrategisMapped.value) {
    const ss = uniqueStrategis.value.find((s) => s.id === is.ssId);
    nodes.push({
      nodeKey: `is-${is.id}`,
      instansiTerkait: is.instansiTerkait,
      indikatorNama: is.nama,
      sasaranNama: ss?.sasaranText ?? "Sasaran strategis",
      unitKerja: ss?.unitKerja ?? "",
      level: "strategis",
    });
  }
  for (const ip of allIndikatorProgramMapped.value) {
    const sp = uniqueProgram.value.find((p) => p.id === ip.spId);
    nodes.push({
      nodeKey: `ip-${ip.id}`,
      instansiTerkait: ip.instansiTerkait,
      indikatorNama: ip.nama,
      sasaranNama: sp?.sasaranText ?? "Sasaran program",
      unitKerja: sp?.unitKerja ?? "",
      level: "program",
    });
  }
  return listCrossCuttingWithLinks(nodes);
});

const crossCuttingNorms = computed(() => crossCuttingDetails.value.map((r) => r.norm));

function openCrossCuttingModal(instansiLabel?: string) {
  crossCuttingFocusNorm.value = instansiLabel?.trim().toLowerCase() ?? null;
  crossCuttingOpen.value = true;
}

function openCascadeDetail(payload: CascadingDetailEmit) {
  detailContext.value = {
    kind: payload.kind,
    level: payload.level,
    title: payload.title,
    sasaranLabel: payload.sasaranLabel,
    ssId: payload.ssId,
    spId: payload.spId,
    skId: payload.skId,
    indikatorIds: payload.indikatorIds,
    unitHint: payload.unitHint,
  };
  detailOpen.value = true;
}

const detailIndikatorLines = computed((): CascadingIndikatorLine[] => {
  const ctx = detailContext.value;
  if (!ctx || ctx.kind !== "indikator") return [];
  const ids = new Set((ctx.indikatorIds ?? []).map(Number));
  if (ctx.level === "strategis") {
    return allIndikatorStrategisMapped.value
      .filter((i) => ids.has(i.id))
      .map((i) => ({
        id: i.id,
        kode: i.kode,
        nama: i.nama,
      }));
  }
  if (ctx.level === "program") {
    return allIndikatorProgramMapped.value
      .filter((i) => ids.has(i.id))
      .map((i) => ({
        id: i.id,
        kode: i.kode,
        nama: i.nama,
        satuan: i.satuan,
      }));
  }
  if (ctx.skId) {
    const sk = uniqueKegiatan.value.find((k) => k.id === ctx.skId);
    return (sk?.indicators ?? [])
      .filter((ind: { id: number }) => ids.has(ind.id) || !ids.size)
      .map((ind: { id: number; nama: string }) => ({
        id: ind.id,
        nama: ind.nama,
      }));
  }
  return [];
});

const levelLaporanMerged = computed(() =>
  coerceCascadingLevelLaporanPool(levelLaporanRaw.value, selectedYear.value),
);

watch(
  selectedYear,
  (y) => {
    const tahun = Number(y);
    if (!Number.isFinite(tahun)) return;
    void (async () => {
      // PK usulan hanya untuk sesi login; halaman publik pakai data cascading GET yang sudah terbuka.
      if (!isPublicMode.value) {
        await hydrateStrategisPkFromApi({ tahun });
      }
      for (const level of ["strategis", "program", "kegiatan"] as const) {
        await hydrateLevelLaporanFromServer({ tahun, level }, { force: false });
      }
    })();
  },
  { immediate: true },
);

const cascadingIndikatorLabelMap = computed(() => {
  const m = new Map<number, { nama: string; satuan?: string }>();
  for (const i of allIndikatorStrategisMapped.value) {
    m.set(i.id, { nama: i.nama });
  }
  for (const i of allIndikatorProgramMapped.value) {
    m.set(i.id, { nama: i.nama, satuan: i.satuan });
  }
  for (const sk of uniqueKegiatan.value) {
    for (const ind of sk.indicators ?? []) {
      m.set(ind.id, { nama: ind.nama });
    }
  }
  return m;
});

const detailRaRows = computed(() => {
  const ctx = detailContext.value;
  if (!ctx || ctx.kind !== "ra") return [];
  return raRowsForContext(
    rencanaAksiRaw.value,
    ctx,
    selectedYear.value,
    levelLaporanMerged.value,
    pemantauanRaLaporanRaw.value,
    ctx.title,
    cascadingIndikatorLabelMap.value,
  );
});

const detailCapaianRows = computed(() => {
  const ctx = detailContext.value;
  if (!ctx || ctx.kind !== "capaian") return [];
  return capaianDetailRowsForContext(
    rencanaAksiRaw.value,
    ctx,
    selectedYear.value,
    levelLaporanMerged.value,
    pemantauanRaLaporanRaw.value,
    ctx.title,
    cascadingIndikatorLabelMap.value,
  );
});

// ──────────────────── Filtered for drill-down ────────────────────
// SP difilter berdasarkan SS yang dipilih (relasi IS→SP belum ada di DB)
const programDrilled = computed(() =>
  uniqueProgram.value.filter((p) => p.ssId === Number(selectedSS.value?.id)),
);
const kegiatanDrilled = computed(() =>
  uniqueKegiatan.value.filter((k) => k.spId === Number(selectedSP.value?.id)),
);

// ──────────────────── Helpers ────────────────────
const getChildrenProgram = (ssId: number) =>
  uniqueProgram.value.filter((p) => p.ssId === Number(ssId));
const getChildrenKegiatan = (spId: number) =>
  uniqueKegiatan.value.filter((k) => k.spId === Number(spId));
const getTotalKegiatan = (ssId: number) => {
  const pIds = getChildrenProgram(ssId).map((p: any) => p.id);
  return uniqueKegiatan.value.filter((k) => pIds.includes(k.spId)).length;
};
// Print / Export PDF
const printLoading = ref(false);

function getTreeViewportEl(): HTMLElement | null {
  return captureRef.value?.querySelector(".cascade-tree-wrap") as HTMLElement | null;
}

function getTreeEl(): HTMLElement | null {
  return captureRef.value?.querySelector(".cascade-tree") as HTMLElement | null;
}

async function updateTreeFitScale() {
  await nextTick();
  await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
  const viewport = getTreeViewportEl();
  const tree = getTreeEl();
  if (!viewport || !tree) return;
  const prevTreeZoom = tree.style.zoom;
  tree.style.zoom = "1";
  const { scale, naturalHeight } = computeCascadeTreeFitScale(tree, viewport);
  tree.style.zoom = prevTreeZoom;
  treeNaturalHeightPx.value = naturalHeight;
  treeFitScale.value = scale;
  syncFittedHeightPx();
}

function syncFittedHeightPx() {
  if (displayZoom.value > 1.02 || !treeNaturalHeightPx.value) {
    treeFittedHeightPx.value = null;
    return;
  }
  treeFittedHeightPx.value = Math.ceil(treeNaturalHeightPx.value * displayZoom.value);
}

/** delta dalam “langkah” persen (tombol ±20, scroll ±15). */
function adjustUserZoom(delta: number) {
  const step = Math.round(delta * 100);
  zoomPercent.value = Math.min(800, Math.max(1, zoomPercent.value + step));
  syncFittedHeightPx();
}

function onPublicWheelZoom(e: WheelEvent) {
  if (!isPublicMode.value) return;
  if (!e.ctrlKey && !e.metaKey) return;
  const wrap = getTreeViewportEl();
  const target = e.target;
  if (!wrap || !(target instanceof Node) || !wrap.contains(target)) return;
  e.preventDefault();
  adjustUserZoom(e.deltaY < 0 ? 0.15 : -0.15);
}

function buildFilteredTreeHtml() {
  const spIds = new Set(treePrograms.value.map((p) => p.id));
  const ikp = allIndikatorProgramMapped.value.filter((ip) => spIds.has(ip.spId));
  return buildCascadeSsItemsHtml(
    treeSasaranStrategis.value,
    treePrograms.value,
    treeKegiatan.value,
    String(selectedYear.value),
    ikp,
  );
}

function resetTreeScrollMode() {
  treeFitActive.value = false;
  treeFitScale.value = null;
  treeFittedHeightPx.value = null;
  zoomPercent.value = 100;
  treeNaturalHeightPx.value = 0;
}

async function renderTreePreview() {
  treeFitActive.value = true;
  treeRenderKey.value += 1;
  await nextTick();
  if (!loading.value) {
    await updateTreeFitScale();
    const fitPct = Math.round((treeFitScale.value ?? 1) * 100);
    zoomPercent.value = Math.min(800, Math.max(1, fitPct));
    syncFittedHeightPx();
  }
  getTreeViewportEl()?.scrollTo({ top: 0, left: 0, behavior: "smooth" });
}

async function exportTreePng() {
  if (exportLoading.value) return;
  exportLoading.value = true;
  const unit = filterUnit.value?.replace(/[^\w\s-]/g, "").trim() || "semua-satker";
  const fileName = `cascading-lan-${selectedYear.value}-${unit}.png`;
  const prevFit = treeFitActive.value;
  const prevZoom = zoomPercent.value;
  treeFitActive.value = false;
  zoomPercent.value = 100;
  treeFittedHeightPx.value = null;
  try {
    await nextTick();
    const tree = getTreeEl();
    const viewport = getTreeViewportEl();
    if (tree) {
      tree.style.zoom = "1";
      tree.style.transform = "none";
    }
    if (viewport) {
      viewport.scrollLeft = 0;
      viewport.scrollTop = 0;
    }
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
    await new Promise<void>((r) => setTimeout(r, 80));
    if (tree?.querySelector(".ss-level")) {
      await captureCascadeTreePngSmart(tree, { fileName });
    } else {
      await exportCascadingPng(buildFilteredTreeHtml(), String(selectedYear.value), fileName);
    }
  } catch (err) {
    console.error("[cascading] export PNG live gagal, fallback cetak:", err);
    try {
      await exportCascadingPng(buildFilteredTreeHtml(), String(selectedYear.value), fileName);
    } catch (err2) {
      console.error("[cascading] export PNG gagal — coba Cetak / PDF:", err2);
    }
  } finally {
    treeFitActive.value = prevFit;
    zoomPercent.value = prevZoom;
    if (prevFit) void updateTreeFitScale();
    exportLoading.value = false;
  }
}

watch(
  () => [
    treeSasaranStrategis.value.length,
    selectedYear.value,
    filterUnit.value,
  ],
  () => {
    if (treeFitActive.value && !loading.value) {
      void updateTreeFitScale();
    }
  },
);

watch(loading, (busy) => {
  if (!busy && treeFitActive.value) {
    void updateTreeFitScale();
  }
});

function onWindowResize() {
  if (treeFitActive.value && !loading.value) {
    const beforeFit = Math.round((treeFitScale.value ?? 1) * 100);
    void updateTreeFitScale().then(() => {
      const afterFit = Math.round((treeFitScale.value ?? 1) * 100);
      if (Math.abs(zoomPercent.value - beforeFit) <= 2) {
        zoomPercent.value = Math.min(800, Math.max(1, afterFit));
        syncFittedHeightPx();
      }
    });
  }
}

onMounted(() => {
  if (isPublicMode.value) {
    window.addEventListener("resize", onWindowResize);
    document.addEventListener("fullscreenchange", onFullscreenChange);
    window.addEventListener("wheel", onPublicWheelZoom, { passive: false });
  }
});

onUnmounted(() => {
  window.removeEventListener("resize", onWindowResize);
  document.removeEventListener("fullscreenchange", onFullscreenChange);
  window.removeEventListener("wheel", onPublicWheelZoom);
});

async function toggleCaptureFullscreen() {
  const wrap = getTreeViewportEl();
  if (!wrap) return;
  if (!document.fullscreenElement) {
    if (!treeFitActive.value) {
      treeFitActive.value = true;
      zoomPercent.value = 100;
      await updateTreeFitScale();
    }
    void wrap.requestFullscreen?.();
  } else {
    void document.exitFullscreen?.();
  }
}

function onFullscreenChange() {
  void updateTreeFitScale();
}

const printCascading = async () => {
  if (printLoading.value) return;
  printLoading.value = true;
  try {
    const year = selectedYear.value;
    printCascadingUtil(buildFilteredTreeHtml(), year);
  } finally {
    printLoading.value = false;
  }
};
</script>

<style scoped>
/* Mode pohon: scroll hanya di panel konten, toolbar tidak menumpuk kartu SS/SP/SK. */
.cascading-page[data-scroll-mode="panel"]:not(.cascading-page--public) {
  display: flex;
  flex-direction: column;
  height: calc(100dvh - 15rem);
  max-height: calc(100dvh - 15rem);
  min-height: 20rem;
}

.cascading-page--public[data-scroll-mode="panel"] {
  display: flex;
  flex-direction: column;
  height: 100%;
  max-height: none;
  min-height: 0;
}

.cascading-page[data-scroll-mode="panel"] .cascading-page__toolbar {
  flex-shrink: 0;
}

.cascading-page[data-scroll-mode="panel"] .cascading-page__body {
  flex: 1;
  min-height: 0;
  overflow: auto;
  overscroll-behavior: contain;
}

.slide-up-enter-active,
.slide-up-leave-active {
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.slide-up-enter-from {
  opacity: 0;
  transform: translateY(16px);
}
.slide-up-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

.dot {
  display: inline-block;
  width: 0.55rem;
  height: 0.55rem;
  border-radius: 9999px;
}
.dot-ss {
  background: var(--cascade-ss);
}
.dot-sp {
  background: var(--cascade-sp);
}
.dot-sk {
  background: var(--cascade-sk);
}

.cascading-page--public {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
  background: #fff;
}

.cascading-page__body--public {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  padding: 0;
}

.cascading-page__body--app {
  padding: 1.5rem 1rem 5rem;
}

.cascade-public-tree-zone {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  padding: 0 0.75rem 0.5rem;
}

.cascade-public-tree-zone :deep(.cascade-tree-wrap) {
  flex: 1;
  min-height: 0;
}

.cascade-public-legend {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 0.75rem 1.25rem;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #64748b;
  padding: 0.35rem 0 0.5rem;
}

.cascade-public-legend span {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
}

.cascade-public-bar__heading {
  text-align: center;
  padding: 0.65rem 1rem 0.15rem;
}

.cascade-public-bar__title {
  font-size: 1rem;
  font-weight: 800;
  color: #1e3a8a;
  letter-spacing: 0.02em;
}

.cascade-public-bar__subtitle {
  margin-top: 0.2rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.cascade-public-bar__controls {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
  max-width: 80rem;
  margin: 0 auto;
  padding: 0.35rem 1rem 0.65rem;
  border-top: 1px solid #f1f5f9;
}

.cascade-public-bar__filter {
  min-width: 220px;
  flex: 1 1 240px;
  max-width: 420px;
}

.cascade-public-bar__label {
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  margin-bottom: 0.35rem;
}

.cascade-public-bar__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
  justify-content: flex-end;
  flex: 1 1 280px;
}

.cascade-public-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.45rem 0.85rem;
  border-radius: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 700;
  border: 1px solid transparent;
  transition: background 0.15s, opacity 0.15s;
}

.cascade-public-btn:disabled {
  opacity: 0.55;
  cursor: wait;
}

.cascade-public-btn--primary {
  background: #2563eb;
  color: #fff;
}

.cascade-public-btn--primary:hover:not(:disabled) {
  background: #1d4ed8;
}

.cascade-public-btn--export {
  background: #16a34a;
  color: #fff;
}

.cascade-public-btn--export:hover:not(:disabled) {
  background: #15803d;
}

.cascade-filter-bar {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.75rem;
}

.cascade-filter-bar__unit {
  flex: 0 1 auto;
}

.cascade-filter-bar__cross {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.65rem 1rem;
  width: 100%;
  padding-top: 0.65rem;
  border-top: 1px solid #e2e8f0;
}

.cascade-cross-toggle {
  display: inline-flex;
  align-items: center;
  gap: 0.55rem;
  flex-shrink: 0;
}

.cascade-cross-toggle__label {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #475569;
}

.cascade-cross-open-btn {
  font-size: 0.75rem;
  font-weight: 800;
  color: #6d28d9;
  background: #f5f3ff;
  border: 1px solid #ddd6fe;
  border-radius: 999px;
  padding: 0.35rem 0.75rem;
  cursor: pointer;
}

.cascade-cross-open-btn:hover {
  background: #ede9fe;
}

.cascade-public-cross-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 0.25rem 0;
}

.status-switch {
  position: relative;
  width: 2.5rem;
  height: 1.35rem;
  border-radius: 999px;
  border: 1px solid #cbd5e1;
  padding: 0;
  cursor: pointer;
  transition: background 0.15s;
}

.status-switch-on {
  background: #3b82f6;
  border-color: #2563eb;
}

.status-switch-off {
  background: #e2e8f0;
}

.status-switch-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 1rem;
  height: 1rem;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
  transition: transform 0.15s;
}

.status-switch-on .status-switch-knob {
  transform: translateX(1.1rem);
}

.cascade-public-btn--ghost {
  background: #fff;
  color: #334155;
  border-color: #cbd5e1;
}

.cascade-public-btn--icon {
  background: #fff;
  border-color: #cbd5e1;
  color: #475569;
  padding: 0.45rem;
}

.cascade-zoom {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  padding: 0.15rem 0.35rem;
  background: #fff;
}

.cascade-zoom__btn {
  width: 1.65rem;
  height: 1.65rem;
  font-weight: 800;
  font-size: 0.9rem;
  color: #334155;
  border-radius: 0.25rem;
}

.cascade-zoom__btn:hover {
  background: #f1f5f9;
}

.cascade-zoom__label {
  min-width: 2.75rem;
  text-align: center;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #475569;
}
</style>
