<template>
  <div
    class="w-full min-w-0 max-w-full pb-12"
    :class="[
      scope === 'perencanaan' ? 'space-y-3 planning-ra-page' : 'space-y-5 master-ra-page',
    ]"
  >
    <KinerjaModuleNotice
      v-if="scope !== 'perencanaan'"
      feature="rencana-aksi"
      :scope="scope"
    />

    <div class="ra-page-hero flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <p v-if="scope !== 'perencanaan'" class="ra-module-eyebrow">{{ copy.eyebrow }}</p>
        <h1 class="ra-page-title">
          {{
            superAdminManage
              ? 'Kelola Rencana Aksi'
              : scope === 'perencanaan'
                ? 'Rencana Aksi'
                : copy.listTitle
          }}
        </h1>
        <p v-if="superAdminManage" class="ra-page-subtitle">
          Seluruh aktivitas rencana aksi lintas unit · sasaran strategis, program, dan kegiatan.
        </p>
        <p v-else-if="scope !== 'perencanaan'" class="ra-page-subtitle">{{ copy.listSubtitle }}</p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
        <FilterDropdown
          v-model="selectedYear"
          :options="yearOptions"
          :icon="IconCalendarEvent"
          placeholder="Tahun"
          class="rounded-lg border border-slate-200 bg-white text-sm shadow-sm"
        />
        <NuxtLink
          v-if="canInput && !isPerencanaan"
          :to="addLink"
          class="shrink-0 btn-page-primary rounded-xl px-5 py-2.5 text-sm shadow-sm"
        >
          <IconPlus :size="18" stroke-width="2.25" />
          Tambah rencana aksi
        </NuxtLink>
      </div>
    </div>

    <UnitInputLockBanner
      v-if="isPerencanaan"
      :scope-key="inputAccessScopeKey"
      :unit-kerja-id="unitKerjaId"
      :unit-label="loggedUnit"
      context="rencana-aksi"
    />

    <div class="stats-grid" :class="{ 'stats-grid--plan': isPerencanaan }">
      <div class="stat-card stat-card-total">
        <div class="stat-icon-wrap stat-icon-total" aria-hidden="true">
          <IconLayoutGrid :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">{{ statPrimaryLabel }}</p>
          <p class="stat-value">{{ raPageSummary.skGroupCount }}</p>
        </div>
      </div>
      <div class="stat-card stat-card-l1">
        <div class="stat-icon-wrap stat-icon-l1" aria-hidden="true">
          <IconListDetails :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Aktivitas</p>
          <p class="stat-value stat-value-l1">{{ raPageSummary.raCount }}</p>
        </div>
      </div>
      <div v-if="isPerencanaan" class="stat-card stat-card-l2">
        <div class="stat-icon-wrap stat-icon-l2" aria-hidden="true">
          <IconClockHour4 :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Menunggu verifikator</p>
          <p class="stat-value stat-value-l2 text-amber-700! tabular-nums">{{ paketSummary.menunggu }}</p>
        </div>
      </div>
      <div v-else class="stat-card stat-card-l2">
        <div class="stat-icon-wrap stat-icon-l2" aria-hidden="true">
          <IconCalendarEvent :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Tahun (filter)</p>
          <p class="stat-value stat-value-l2 text-base!">{{ raPageSummary.yearLabel }}</p>
        </div>
      </div>
      <div v-if="isPerencanaan" class="stat-card stat-card-verify">
        <div class="stat-icon-wrap stat-icon-verify" aria-hidden="true">
          <IconShieldCheck :size="22" stroke-width="1.75" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Status verifikasi (per indikator)</p>
          <p class="stat-value stat-value-verify text-sm! leading-snug">
            <span v-if="paketSummary.disetujui" class="text-emerald-700">{{ paketSummary.disetujui }} disetujui</span>
            <span v-if="paketSummary.ditolak" class="text-red-700">
              {{ paketSummary.disetujui ? ' · ' : '' }}{{ paketSummary.ditolak }} ditolak
            </span>
            <span v-if="paketSummary.belumDiajukan" class="text-slate-600">
              {{ paketSummary.disetujui || paketSummary.ditolak ? ' · ' : ''
              }}{{ paketSummary.belumDiajukan }} belum diajukan
            </span>
            <span
              v-if="!paketSummary.disetujui && !paketSummary.ditolak && !paketSummary.belumDiajukan"
              class="text-slate-500"
              >—</span
            >
          </p>
        </div>
      </div>
    </div>

    <div
      class="ra-list-panel bg-white rounded-lg border border-slate-200/90 overflow-hidden"
      :class="isPerencanaan ? 'ra-list-panel--plan shadow-sm' : 'shadow-sm'"
    >
      <div
        v-if="isPerencanaan"
        class="ra-plan-panel-head"
      >
        <div class="ra-plan-head-top">
          <h2 class="ra-list-title m-0 min-w-0">
            Daftar rencana aksi
            <span v-if="selectedYear" class="ra-list-title-year">· {{ selectedYear }}</span>
          </h2>
          <div
            v-if="!loading && listGroups.length > 0"
            class="ra-plan-expand-bar"
            aria-label="Buka atau tutup sasaran kegiatan dan indikator"
          >
            <button type="button" class="ra-seg-btn ra-seg-btn--icon" @click="expandAll">
              <IconChevronsDown :size="15" stroke-width="2" aria-hidden="true" />
              Buka semua
            </button>
            <button type="button" class="ra-seg-btn ra-seg-btn--icon" @click="collapseAll">
              <IconChevronsUp :size="15" stroke-width="2" aria-hidden="true" />
              Tutup semua
            </button>
          </div>
        </div>
        <div class="ra-plan-toolbar-row">
          <div class="relative ra-plan-search">
            <input
              v-model="searchQuery"
              type="search"
              :placeholder="searchPlaceholder"
              class="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
            />
            <svg
              class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="2"
                d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
              />
            </svg>
          </div>
          <SearchableSelect
            v-if="canFilterByUnit"
            v-model="selectedUnit"
            class="ra-unit-select ra-plan-unit shrink-0"
            :icon="IconBuilding"
            placeholder="Unit — semua"
            :options="unitSelectOptions"
          />
        </div>
        <p v-if="loading && !listGroups.length" class="ra-plan-inline-status m-0" role="status">
          Memuat daftar…
        </p>
      </div>

      <div
        v-else
        class="ra-list-heading px-4 py-3 border-b border-slate-200/80"
      >
        <h2 class="ra-list-title">
          Daftar rencana aksi
        </h2>
        <p class="ra-list-subtitle">
          {{ superAdminManage ? 'Satu kartu per unit dan sasaran (SS, SP, atau SK)' : 'Satu kartu per sasaran kegiatan (SK) — aktivitas rencana aksi di dalamnya' }}
          <template v-if="selectedYear"> · tahun {{ selectedYear }}</template>
        </p>
      </div>

      <div
        v-if="!isPerencanaan"
        class="ra-table-toolbar px-3 py-2.5 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-end gap-2.5 min-w-0"
      >
        <div class="relative flex-1 min-w-0">
          <input
            v-model="searchQuery"
            type="search"
            :placeholder="searchPlaceholder"
            class="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[var(--sv-brand-700,#2c78c8)]"
          />
          <svg
            class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z"
            />
          </svg>
        </div>
        <SearchableSelect
          v-if="canFilterByUnit"
          v-model="selectedUnit"
          class="ra-unit-select w-full lg:w-[min(100%,22rem)] shrink-0"
          :label="superAdminManage ? 'Unit kerja' : 'Unit Eselon II'"
          :icon="IconBuilding"
          placeholder="Semua unit"
          :options="unitSelectOptions"
        />
        <div
          v-if="superAdminManage"
          class="flex flex-wrap gap-1.5 shrink-0"
          role="group"
          aria-label="Filter tingkat sasaran"
        >
          <button
            v-for="opt in superAdminLevelOptions"
            :key="opt.value"
            type="button"
            class="ra-level-chip"
            :class="{ 'ra-level-chip--active': superAdminLevelFilter === opt.value }"
            @click="superAdminLevelFilter = opt.value"
          >
            {{ opt.label }}
          </button>
        </div>
      </div>

      <p v-if="isPerencanaan && searchQuery.trim()" class="ra-plan-search-hint m-0">
        Filter pencarian aktif — kosongkan kolom cari untuk tampilan lengkap.
      </p>

      <div
        v-if="!isPerencanaan && !loading && listGroups.length > 0"
        class="ra-list-controls px-3 sm:px-4 py-2.5 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between border-b border-slate-200/80 bg-slate-50/80"
      >
        <p class="ra-summary-line tabular-nums m-0">
          <span class="ra-summary-strong">{{ raPageSummary.raCount }}</span> aktivitas ·
          <span class="ra-summary-strong">{{ raPageSummary.skGroupCount }}</span>
          {{ superAdminManage ? 'kelompok tampilan' : 'sasaran kegiatan' }}
        </p>
        <div class="ra-action-bar flex flex-wrap gap-2 shrink-0">
          <button type="button" class="ra-action-btn" @click="expandAll">
            <IconChevronsDown :size="16" stroke-width="2" />
            Buka semua
          </button>
          <button type="button" class="ra-action-btn" @click="collapseAll">
            <IconChevronsUp :size="16" stroke-width="2" />
            Tutup semua
          </button>
        </div>
      </div>

      <div
        v-if="!isPerencanaan && loading && !listGroups.length"
        class="py-20 text-center text-sm text-slate-500"
      >
        <div
          class="w-10 h-10 mx-auto rounded-full border-4 border-slate-100 border-t-[var(--sv-brand-700,#2c78c8)] animate-spin"
        />
        <p class="mt-4 font-semibold">Memuat data…</p>
      </div>

      <div
        v-else-if="!listGroups.length && !(isPerencanaan && loading)"
        class="text-center"
        :class="isPerencanaan ? 'ra-plan-empty px-3 py-6' : 'py-16 px-4'"
      >
        <IconFolderSearch :size="40" class="mx-auto text-slate-300 mb-3" />
        <p class="font-bold text-slate-700">
          {{
            isPerencanaan && !hiddenByUnitFilter
              ? 'Tidak ada indikator rencana aksi'
              : hiddenByUnitFilter
                ? 'Tidak ada rencana aksi untuk unit ini'
                : 'Belum ada rencana aksi'
          }}
        </p>
        <p class="text-sm text-slate-500 mt-1 max-w-md mx-auto leading-relaxed">
          <template v-if="isPerencanaan && !hiddenByUnitFilter">
            <span
              v-if="planningGroupsResult.error"
              class="text-red-700"
            >Daftar rencana aksi gagal disusun. Silakan hubungi administrator.</span>
            <span
              v-else-if="pkSyncFailed"
              class="text-red-700"
            >Data target PK tidak dapat dimuat. Klik <strong>Perbarui data rencana aksi</strong> atau hubungi administrator.</span>
            <span
              v-else-if="pkPlanningHint?.proposedThisYear && !pkPlanningHint.approvedThisYear"
              class="text-amber-800"
            >{{ pkPlanningHint.proposedThisYear }} target PK tahun {{ selectedYear }} masih menunggu persetujuan verifikator.</span>
            <span
              v-else-if="pkPlanningHint?.approvedOtherYears?.length"
              class="text-[var(--sv-brand-800,#1d5691)]"
            >Target PK telah disetujui untuk tahun {{ pkPlanningHint.approvedOtherYears.join(', ') }}. Sesuaikan filter tahun, lalu klik <strong>Perbarui data rencana aksi</strong>.</span>
            <span
              v-else-if="pkPlanningHint?.approvedThisYear && pkPlanningHint.approvedThisYear > 0"
              class="text-amber-800"
            >{{ pkPlanningHint.approvedThisYear }} target PK sudah disetujui di server, tetapi daftar belum tersusun. Klik <strong>Perbarui data rencana aksi</strong> (hard refresh Ctrl+F5 jika perlu).</span>
            <span v-else>Indikator ditampilkan setelah target PK tahun {{ selectedYear || 'terpilih' }} disetujui verifikator.</span>
          </template>
          <template v-else-if="hiddenByUnitFilter">
            Ubah filter unit atau pilih <strong>Semua unit Eselon II</strong>.
          </template>
          <template v-else>Lengkapi master sasaran kegiatan, lalu tambahkan rencana aksi dari unit terkait.</template>
        </p>
        <div v-if="isPerencanaan" class="flex flex-wrap gap-2 justify-center mt-4">
          <button type="button" class="ra-reload-pk-btn" :disabled="pkSyncing" @click="syncPkForPlanningList">
            {{ pkSyncing ? 'Memperbarui…' : 'Perbarui data rencana aksi' }}
          </button>
        </div>
        <NuxtLink
          v-else-if="canInput && !isPerencanaan"
          :to="addLink"
          class="inline-flex mt-4 btn-brand-soft rounded-lg px-4 py-2 text-sm font-semibold"
        >
          Tambah rencana aksi
        </NuxtLink>
      </div>

      <div
        v-else
        class="ra-accordion-list"
        :class="isPerencanaan ? 'ra-accordion-list--plan' : 'p-3 sm:p-4'"
      >
        <div class="ra-accordion-stack" :class="isPerencanaan ? 'ra-accordion-stack--plan' : 'space-y-2.5'">
          <article
            v-for="group in paginatedGroups"
            :key="group.skId"
            class="ra-acc-card"
            :class="{
              'is-open': isExpanded(group.skId),
              'ra-acc-card--sk-plan': isPerencanaan,
            }"
          >
            <button
              type="button"
              class="ra-acc-header"
              :aria-expanded="isExpanded(group.skId)"
              @click="toggleSk(group.skId)"
            >
              <span class="ra-acc-chevron" aria-hidden="true">
                <IconChevronDown :size="18" stroke-width="2" />
              </span>
              <div
                class="min-w-0 flex-1"
                :class="isPerencanaan ? 'ra-acc-grid ra-acc-grid--plan' : 'ra-acc-grid'"
              >
                <template v-if="isPerencanaan">
                  <div class="ra-acc-plan-lead min-w-0">
                    <span class="ra-kode-badge shrink-0" :title="superAdminManage ? groupKodeLabel(group) : accordionKodeLabel">{{
                      accordionKodeValue(group)
                    }}</span>
                    <p class="ra-acc-title ra-acc-title--plan" :title="accordionSasaranTitle(group)">
                      {{ accordionSasaranTitle(group) }}
                    </p>
                  </div>
                  <p class="ra-acc-plan-stat tabular-nums">
                    <strong>{{
                      group.indicators?.length ? group.indicators.length : group.activities.length
                    }}</strong>
                    {{ group.indicators?.length ? 'indikator' : 'aktivitas' }}
                  </p>
                </template>
                <template v-else>
                <div class="ra-acc-col-code">
                  <span class="ra-acc-field-label">{{ superAdminManage ? groupKodeLabel(group) : accordionKodeLabel }}</span>
                  <span class="ra-kode-badge">{{ accordionKodeValue(group) }}</span>
                </div>
                <div class="ra-acc-col-main min-w-0">
                  <span class="ra-acc-field-label">{{ superAdminManage ? groupSasaranLabel(group) : accordionSasaranLabel }}</span>
                  <p class="ra-acc-title" :title="accordionSasaranTitle(group)">
                    {{ accordionSasaranTitle(group) }}
                  </p>
                  <div class="ra-acc-meta-grid">
                    <div v-if="superAdminManage || !anchorByProgram" class="ra-acc-meta-row">
                      <IconBuilding :size="15" class="ra-acc-meta-icon" aria-hidden="true" />
                      <div class="ra-acc-meta-text min-w-0">
                        <span class="ra-acc-meta-key">{{ superAdminManage ? 'Unit kerja' : 'Unit Eselon II' }}</span>
                        <span class="ra-acc-meta-val" :title="group.unitKerja">{{ group.unitKerja }}</span>
                      </div>
                    </div>
                    <div v-if="superAdminManage ? group.level === 'kegiatan' && !!group.spNama : (!anchorByProgram || group.kodeSk)" class="ra-acc-meta-row">
                      <IconTarget :size="15" class="ra-acc-meta-icon" aria-hidden="true" />
                      <div class="ra-acc-meta-text min-w-0">
                        <span class="ra-acc-meta-key">{{
                          !superAdminManage && anchorByProgram ? 'Sasaran kegiatan (penjabaran)' : 'Sasaran program induk'
                        }}</span>
                        <span class="ra-acc-sp-line">
                          <span
                            v-if="!superAdminManage && anchorByProgram && group.kodeSk"
                            class="ra-kode-badge ra-kode-badge-sm"
                            >{{ group.kodeSk }}</span
                          >
                          <span
                            v-else-if="(superAdminManage || !anchorByProgram) && group.spKode"
                            class="ra-kode-badge ra-kode-badge-sm"
                            >{{ group.spKode }}</span
                          >
                          <span
                            class="ra-acc-meta-val"
                            :title="!superAdminManage && anchorByProgram ? group.sasaranTitle : group.spNama"
                            >{{ !superAdminManage && anchorByProgram ? group.sasaranTitle : group.spNama }}</span
                          >
                        </span>
                      </div>
                    </div>
                  </div>
                  <div
                    v-if="!isExpanded(group.skId)"
                    class="ra-acc-preview"
                  >
                    <span class="ra-acc-preview-label">Aktivitas:</span>
                    <template v-if="group.activities.length">
                      <span
                        v-for="act in group.activities.slice(0, 4)"
                        :key="act.rowKey"
                        class="ra-act-chip"
                        :title="act.title"
                      >
                        {{ truncateText(act.title, 28) }}
                      </span>
                      <span v-if="group.activities.length > 4" class="text-xs text-slate-400">
                        +{{ group.activities.length - 4 }}
                      </span>
                    </template>
                    <span v-else class="text-xs text-slate-400">Belum ada</span>
                  </div>
                </div>
                <div class="ra-acc-col-stat">
                  <span class="ra-acc-stat-badge">{{ group.activities.length }}</span>
                  <span class="ra-acc-stat-label">Aktivitas</span>
                </div>
                </template>
              </div>
              <span
                v-if="isPerencanaan && group.indicators?.length"
                class="ra-acc-head-lock shrink-0"
                @click.stop
              >
                <UnitInputLockChip :level="raGroupInputLockLevel(group)" table />
              </span>
            </button>

            <div
              v-show="isExpanded(group.skId)"
              class="ra-acc-body"
              :class="{ 'ra-acc-body--plan': isPerencanaan }"
            >
              <div v-if="isPerencanaan && group.indicators?.length" class="ra-ik-stack">
                <PerencanaanRaIndikatorCard
                  v-for="ind in group.indicators"
                  :key="ind.indikatorKinerjaId"
                  :ind="ind"
                  :expanded="isIndikatorExpanded(group, ind.indikatorKinerjaId)"
                  :search-active="!!searchQuery.trim()"
                  :can-input="canInput"
                  @toggle="toggleIndikatorExpanded(group, ind.indikatorKinerjaId)"
                  :append-href="appendRaLink(group, ind.indikatorKinerjaId)"
                  :next-activity-no="(ind.activitiesTotalBeforeFilter ?? ind.activities.length) + 1"
                  :detail-href="viewLink"
                  :edit-href="editLink"
                  @riwayat="openRiwayatDrawer(group, ind)"
                  @submit="openSubmitDialog(group, ind)"
                  @delete="(act) => openDeleteDialog(act, group, ind.indikatorLabel)"
                />
              </div>
              <p
                v-else-if="isPerencanaan && !group.indicators?.length"
                class="ra-ik-stack-empty text-sm text-slate-500 px-2 py-4"
              >
                Tidak ada indikator PK disetujui.
              </p>
              <template v-else-if="!isPerencanaan">
                <div class="ra-acc-inner-scroll min-w-0 overflow-x-auto">
                  <table class="ra-acc-inner-table w-full text-[12px] sm:text-[13px] border-collapse">
                    <colgroup>
                      <col class="ra-col-no" />
                      <col class="ra-col-ind" />
                      <col class="ra-col-act" />
                    </colgroup>
                    <thead>
                      <tr>
                        <th scope="col" class="ra-acc-th ra-acc-th-no">No</th>
                        <th scope="col" class="ra-acc-th ra-acc-th-ind">Rencana aksi / aktivitas</th>
                        <th scope="col" class="ra-acc-th ra-acc-th-act">Aksi</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr v-if="!group.activities.length">
                        <td colspan="3" class="ra-acc-empty">Belum ada rencana aksi pada SK ini.</td>
                      </tr>
                      <tr v-for="act in group.activities" :key="act.rowKey" class="ra-acc-inner-row">
                        <td class="ra-acc-td ra-acc-td-no tabular-nums">{{ act.displayNo }}</td>
                        <td class="ra-acc-td ra-acc-td-ind">
                          <p class="ra-activity-text" :title="act.title">{{ act.title }}</p>
                        </td>
                        <td class="ra-acc-td ra-acc-td-act">
                          <div class="action-group">
                            <NuxtLink :to="viewLink(act.id)" class="action-btn action-btn-view" title="Lihat">
                              <IconEye :size="14" stroke-width="2" />
                            </NuxtLink>
                            <NuxtLink v-if="canInput && !superAdminManage" :to="editLink(act.id)" class="action-btn action-btn-edit" title="Ubah">
                              <IconPencil :size="14" stroke-width="2" />
                            </NuxtLink>
                            <button
                              v-if="canDeleteRencanaAksi && !superAdminManage"
                              type="button"
                              class="action-btn action-btn-delete"
                              title="Hapus"
                              @click="openDeleteDialog(act, group)"
                            >
                              <IconTrash :size="14" stroke-width="2" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
                <div v-if="canInput" class="ra-acc-footer">
                  <NuxtLink :to="superAdminManage ? addLink : appendRaLink(group)" class="ra-append-btn">
                    <IconPlus :size="16" stroke-width="2" />
                    {{ superAdminManage ? 'Tambah aktivitas' : `Tambah aktivitas ke ${group.kodeSk}` }}
                  </NuxtLink>
                </div>
              </template>
            </div>
          </article>
        </div>
      </div>

      <div
        v-if="listGroups.length > groupsPageSize"
        class="px-4 py-3 border-t border-slate-100 flex items-center justify-between text-sm"
      >
        <span class="text-slate-500 tabular-nums">
          SK {{ groupPageStart }}–{{ groupPageEnd }} dari {{ listGroups.length }}
        </span>
        <div class="flex gap-2">
          <button type="button" class="ra-page-btn" :disabled="currentPage <= 1" @click="currentPage--">
            Sebelumnya
          </button>
          <button
            type="button"
            class="ra-page-btn"
            :disabled="currentPage >= totalPages"
            @click="currentPage++"
          >
            Berikutnya
          </button>
        </div>
      </div>
    </div>

    <PerencanaanRaRiwayatDrawer
      v-model:open="riwayatDrawer.open"
      :indikator-kinerja-id="riwayatDrawer.indikatorKinerjaId"
      :indikator-label="riwayatDrawer.indikatorLabel"
      :tahun="riwayatDrawer.tahun"
      :activity-count="riwayatDrawer.activityCount"
      :can-submit="riwayatDrawer.canSubmit"
      :planning-level="planningAnchor"
      :unit-kerja-id="unitKerjaId"
      @close="closeRiwayatDrawer"
      @submit="onRiwayatDrawerSubmit"
    />

    <MasterConfirmDialog
      v-model:open="submitDialog.open"
      title="Ajukan ke verifikator?"
      confirm-text="Ya, ajukan"
      :loading="submitDialog.loading"
      @confirm="confirmSubmitIndikator"
      @cancel="resetSubmitDialog"
    >
      <p class="text-sm text-slate-700 leading-relaxed m-0">
        Seluruh <strong>{{ submitDialog.activityCount }} aktivitas</strong> pada indikator ini akan diajukan
        bersamaan. Setelah diajukan, aktivitas tidak bisa diedit sampai verifikator menyetujui atau menolak.
      </p>
      <p v-if="submitDialog.meta" class="text-xs font-semibold text-[var(--sv-brand-800,#1d5691)] mt-2 mb-0">
        {{ submitDialog.meta }}
      </p>
    </MasterConfirmDialog>

    <MasterConfirmDialog
      v-model:open="deleteDialog.open"
      title="Hapus rencana aksi?"
      hint="Entri pemantauan/laporan yang terhubung ke rencana aksi ini ikut terhapus dari sistem."
      confirm-text="Ya, hapus"
      :loading="deleteDialog.loading"
      @confirm="confirmDeleteRencanaAksi"
      @cancel="resetDeleteDialog"
    >
      <p class="text-sm text-slate-700 leading-relaxed m-0">{{ deleteDialog.message }}</p>
      <p v-if="deleteDialog.meta" class="text-xs font-semibold text-[var(--sv-brand-800,#1d5691)] mt-2 mb-0">
        {{ deleteDialog.meta }}
      </p>
    </MasterConfirmDialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { KinerjaModuleScope } from '@/constants/kinerjaModules'
import KinerjaModuleNav from '@/components/kinerja/KinerjaModuleNav.vue'
import KinerjaModuleNotice from '@/components/kinerja/KinerjaModuleNotice.vue'
import { useRencanaAksiModule } from '@/composables/useRencanaAksiModule'
import {
  IconBuilding,
  IconCalendarEvent,
  IconChevronDown,
  IconChevronsDown,
  IconChevronsUp,
  IconClockHour4,
  IconEye,
  IconFolderSearch,
  IconLayoutGrid,
  IconListDetails,
  IconLock,
  IconLockOpen,
  IconPencil,
  IconPlus,
  IconShieldCheck,
  IconTarget,
  IconTrash,
} from '@tabler/icons-vue'
import FilterDropdown from '@/components/FilterDropdown.vue'
import SearchableSelect from '@/components/SearchableSelect.vue'
import MasterConfirmDialog from '@/components/UI/MasterConfirmDialog.vue'
import PerencanaanRaIndikatorCard from '@/components/kinerja/PerencanaanRaIndikatorCard.vue'
import UnitInputLockBanner from '@/components/unit/UnitInputLockBanner.vue'
import UnitInputLockChip from '@/components/unit/UnitInputLockChip.vue'
import PerencanaanRaRiwayatDrawer from '@/components/kinerja/PerencanaanRaRiwayatDrawer.vue'
import { extractApiErrorMessage } from '~/utils/apiErrorMessage'
import { useAuthUser } from '~/composables/useAuthUser'
import { useCookie, useToast } from '#imports'
import {
  clampRenstraYear,
  getRenstraDefaultYear,
  RENSTRA_YEARS as RENSTRA_YEAR_STRINGS,
} from '@/utils/masterSasaranDisplay'
import {
  compareUnitFilterNames,
  normalizeUnitList,
  unitsForSasaranKegiatan,
} from '@/utils/sasaranUnitFilter'
import {
  displayKodeSk,
  createRaSasaranLookup,
  enrichRencanaAksiListFromSkMaster,
  filterRencanaAksiRowsForPlanningLevel,
  parseRencanaAksiApiList,
  prepareMasterRencanaAksiRows,
  rencanaAksiAnchorKind,
  rencanaAksiIndikatorProgramId,
  rencanaAksiIndikatorStrategisId,
  rencanaAksiSkId,
  rencanaAksiSasaranLabel,
  rencanaAksiTitle,
  spIndukFromRaRow,
  type RawRencanaAksiRow,
} from '@/utils/masterRencanaAksiRows'
import { resolveSkDisplayKode } from '@/utils/masterSasaranKegiatanApi'
import {
  parseSasaranKegiatanApiList,
  resolveSpIndukDisplay,
  sasaranKegiatanDisplayTitle,
  type RawSasaranKegiatanRow,
} from '@/utils/masterSasaranKegiatanRows'
import { sasaranNamaTanpaKode } from '@/utils/renstraLanOfficial'
import {
  submitRaPaketForIndikator,
} from '@/utils/rencanaAksiPaketIntegration'
import { hydrateRaPaketFromApi } from '@/utils/raPaketUsulanApi'
import { raPaketStoreRecordId } from '@/utils/raPaketRecordId'
import { apiListKegiatanPk, hydrateKegiatanPkFromApi } from '@/utils/kegiatanPkUsulanApi'
import { useKinerjaIntegrationSync } from '~/composables/useKinerjaIntegrationSync'
import { useVerifikatorLevelInputAccess } from '~/composables/useVerifikatorLevelInputAccess'
import { unitInputAccessKey } from '@/utils/verifikatorInputAccessKeys'
import { resolveGroupInputLockLevel, resolveUnitInputLockLevel } from '@/utils/unitInputLockDisplay'
import {
  buildRencanaAksiPlanningGroups,
  buildRencanaAksiPlanningGroupsFromProgram,
  buildRencanaAksiPlanningGroupsFromStrategis,
  type RaPlanningIndikatorBlock,
  type RaPlanningSkGroup,
} from '@/utils/rencanaAksiPlanningGroups'
import {
  apiListProgramPk,
  hydrateProgramPkFromApi,
} from '@/utils/programPkUsulanApi'
import {
  apiListStrategisPk,
  hydrateStrategisPkFromApi,
} from '@/utils/strategisPkUsulanApi'
import { resolveUnitKinerjaScope } from '@/utils/unitKinerjaScope'
import { resolveRoleSlug } from '@/utils/roles'
import { rencanaAksiApiUrl, scopedRencanaAksiQuery } from '@/utils/rencanaAksiApiQuery'

const props = withDefaults(
  defineProps<{
    scope?: KinerjaModuleScope
    /** Super Admin: daftar master lintas unit (SS/SP/SK) dengan CRUD penuh. */
    superAdminManage?: boolean
  }>(),
  { scope: 'master', superAdminManage: false },
)

const superAdminManage = computed(() => props.superAdminManage === true)

const { copy, routes, isMaster, isPerencanaan } = useRencanaAksiModule(props.scope)

const route = useRoute()
const router = useRouter()
const toast = useToast()

const RENSTRA_YEARS = [2025, 2026, 2027, 2028, 2029] as const
const LS_RA_PLANNING_TAHUN = 'sireva_perencanaan_ra_tahun_v1'

const planningTahunCookie = useCookie<string | null>(LS_RA_PLANNING_TAHUN, {
  maxAge: 60 * 60 * 24 * 400,
  sameSite: 'lax',
})

function isValidRenstraYearStr(value: string): boolean {
  return (RENSTRA_YEAR_STRINGS as readonly string[]).includes(value)
}

/** Tahun filter: URL → cookie → localStorage → tahun kalender berjalan (Renstra). */
function resolveInitialSelectedYear(): string {
  const fromQuery = String(route.query.tahun ?? '').trim()
  if (fromQuery && isValidRenstraYearStr(fromQuery)) return fromQuery
  const fromCookie = String(planningTahunCookie.value ?? '').trim()
  if (fromCookie && isValidRenstraYearStr(fromCookie)) return fromCookie
  if (import.meta.client) {
    const stored = localStorage.getItem(LS_RA_PLANNING_TAHUN)
    if (stored && isValidRenstraYearStr(stored)) {
      planningTahunCookie.value = stored
      return stored
    }
  }
  return getRenstraDefaultYear()
}

const searchQuery = ref('')
const selectedUnit = ref('')
const selectedYear = ref(resolveInitialSelectedYear())
let syncingYearToRoute = false
const currentPage = ref(1)
const groupsPageSize = 8
const expandedSkIds = ref<Set<number>>(new Set())
/** Indikator yang dibuka (tabel aktivitas) per skId. */
const expandedIndikatorBySk = ref<Map<number, Set<number>>>(new Map())
const pkIntegrationRev = ref(0)
const pkSyncing = ref(false)
const pkSyncFailed = ref(false)
const pkPlanningHint = ref<{
  approvedThisYear: number
  proposedThisYear: number
  approvedOtherYears: number[]
} | null>(null)

const yearOptions = computed(() => [
  { value: '', label: 'Semua tahun' },
  ...RENSTRA_YEARS.map((y) => ({ value: String(y), label: String(y) })),
])

const { authUser, role } = useAuthUser()
const { data: unitData } = await useFetch('/api/unit-kerja', { default: () => [] })
const apiListPath = computed(() => copy.value?.apiPath ?? '/api/rencana-aksi')

const unitKinerjaScope = computed(() => resolveUnitKinerjaScope(authUser.value))
/** 0 = SS (strategis), 1 = SP (program), 2 = SK (kegiatan). */
const planningAnchor = computed<'strategis' | 'program' | 'kegiatan'>(() => {
  const lv = unitKinerjaScope.value.level
  if (lv === 0) return 'strategis'
  if (lv === 1) return 'program'
  return 'kegiatan'
})

const rencanaAksiListUrl = computed(() => {
  if (!isPerencanaan.value) return apiListPath.value
  const uk = Number(authUser.value?.unit_kerja_id ?? 0)
  const scopeUk = Number.isFinite(uk) && uk > 0 ? uk : undefined
  return rencanaAksiApiUrl(
    scopedRencanaAksiQuery({
      planningLevel: planningAnchor.value,
      unitKerjaId: scopeUk,
      tahun: Number(selectedYear.value) || undefined,
    }),
  )
})

const { data: rencanaData, pending: loading, refresh } = await useFetch(rencanaAksiListUrl, {
  default: () => [],
})
const { data: skMaster } = await useFetch('/api/sasaran-kegiatan', { default: () => [] })
const { data: spMaster } = await useFetch('/api/sasaran-program', { default: () => [] })
const { data: ssMaster } = await useFetch('/api/sasaran-strategis', { default: () => [] })

const skTitleById = computed(() => {
  const map = new Map<number, string>()
  for (const row of parseSasaranKegiatanApiList(skMaster.value ?? [])) {
    const id = Number(row.id)
    if (!id || map.has(id)) continue
    map.set(id, sasaranKegiatanDisplayTitle(row))
  }
  return map
})

const isSuperAdmin = computed(() => role.value?.toLowerCase() === 'super_admin')
const isAdmin = computed(() => role.value?.toLowerCase() === 'admin')
const canDeleteRencanaAksi = computed(
  () => isSuperAdmin.value && (isMaster.value || superAdminManage.value),
)
type SuperAdminLevelFilter = 'all' | 'strategis' | 'program' | 'kegiatan'
const superAdminLevelFilter = ref<SuperAdminLevelFilter>('all')
const superAdminLevelOptions: { value: SuperAdminLevelFilter; label: string }[] = [
  { value: 'all', label: 'Semua tingkat' },
  { value: 'strategis', label: 'SS' },
  { value: 'program', label: 'SP' },
  { value: 'kegiatan', label: 'SK' },
]
const roleSlug = computed(() => resolveRoleSlug(authUser.value))
/** Unit isi RA: Eselon II (`unit_kerja`) dan Pimpinan/Kepala LAN (`pimpinan`). */
const isPlanningUnitRole = computed(
  () => roleSlug.value === 'unit_kerja' || roleSlug.value === 'pimpinan',
)
const canInput = computed(
  () => isSuperAdmin.value || isAdmin.value || isPlanningUnitRole.value,
)
const canFilterByUnit = computed(() => isSuperAdmin.value || isAdmin.value)

const loggedUnit = computed(() => String(authUser.value?.unit_kerja ?? '').trim())
const lockedUnitLabel = computed(() => loggedUnit.value || 'Unit Anda')

const anchorByProgram = computed(() => planningAnchor.value === 'program')
const anchorByStrategis = computed(() => planningAnchor.value === 'strategis')

const statPrimaryLabel = computed(() => {
  if (!isPerencanaan.value) return 'Sasaran kegiatan (SK)'
  if (unitKinerjaScope.value.level === 1) return 'Indikator program (PK disetujui)'
  if (unitKinerjaScope.value.level === 0) return 'Indikator strategis (PK disetujui)'
  return 'Indikator kegiatan (PK disetujui)'
})

const listCountUnitLabel = computed(() => {
  const lv = unitKinerjaScope.value.level
  if (lv === 1) return 'indikator program'
  if (lv === 0) return 'indikator strategis'
  return 'indikator'
})

const searchPlaceholder = computed(() => {
  if (superAdminManage.value) return 'Cari SS, SP, SK, indikator, aktivitas, atau unit…'
  if (!isPerencanaan.value) {
    return anchorByProgram.value
      ? 'Cari SP, indikator, aktivitas, atau unit…'
      : 'Cari SK, aktivitas, unit, atau indikator…'
  }
  if (anchorByStrategis.value) return 'Cari SS, indikator, atau uraian aktivitas'
  if (anchorByProgram.value) return 'Cari SP, indikator, atau uraian aktivitas'
  return 'Cari SK, indikator, atau uraian aktivitas'
})

const accordionKodeLabel = computed(() => {
  if (anchorByStrategis.value) return 'Kode SS'
  if (anchorByProgram.value) return 'Kode SP'
  return 'Kode SK'
})
const accordionSasaranLabel = computed(() => {
  if (anchorByStrategis.value) return 'Sasaran strategis'
  if (anchorByProgram.value) return 'Sasaran program'
  return 'Sasaran kegiatan'
})

const unitKerjaId = computed((): number | null => {
  const u = authUser.value
  if (u?.unit_kerja_id != null && Number.isFinite(Number(u.unit_kerja_id))) {
    return Number(u.unit_kerja_id)
  }
  for (const r of u?.roles ?? []) {
    if (r.unit_kerja_id != null && Number.isFinite(Number(r.unit_kerja_id))) {
      return Number(r.unit_kerja_id)
    }
  }
  return null
})

const inputAccessScopeKey = computed(() => `rencana-aksi-${selectedYear.value}`)
const { isIndikatorInputOpen, isUnitInputOpen, reloadInputAccess, allRowsOpen } =
  useVerifikatorLevelInputAccess(inputAccessScopeKey)

function raGroupInputLockLevel(group: RaPlanningSkGroup) {
  const inds = group.indicators ?? []
  return resolveGroupInputLockLevel(inds.map((i) => i.inputLockLevel))
}

function raInputLockLevel(ikuId: number) {
  const uKey = unitInputAccessKey(unitKerjaId.value, loggedUnit.value)
  return resolveUnitInputLockLevel({
    globalOpen: allRowsOpen.value,
    unitOpen: isUnitInputOpen(uKey),
    indikatorOpen: isIndikatorInputOpen(unitKerjaId.value, loggedUnit.value, raPaketStoreRecordId(planningAnchor.value, ikuId, unitKerjaId.value), ''),
  })
}

function raIndikatorInputOpen(ikuId: number): boolean {
  if (!isPerencanaan.value) return true
  const uKey = unitInputAccessKey(unitKerjaId.value, loggedUnit.value)
  if (!isUnitInputOpen(uKey)) return false
  return isIndikatorInputOpen(unitKerjaId.value, loggedUnit.value, raPaketStoreRecordId(planningAnchor.value, ikuId, unitKerjaId.value), '')
}

useKinerjaIntegrationSync(() => {
  pkIntegrationRev.value++
  void reloadInputAccess()
})

function planningYearQuerySuffix(): string {
  if (!isPerencanaan.value) return ''
  const y = selectedYear.value.trim()
  if (!y || !isValidRenstraYearStr(y)) return ''
  return `?tahun=${encodeURIComponent(y)}`
}

function linkWithPlanningYear(path: string): string {
  const suffix = planningYearQuerySuffix()
  if (!suffix) return path
  return path.includes('?') ? `${path}&${suffix.slice(1)}` : `${path}${suffix}`
}

const addLink = computed(() => {
  const q = new URLSearchParams()
  const unit = canFilterByUnit.value ? selectedUnit.value.trim() : loggedUnit.value.trim()
  if (unit) q.set('unit', unit)
  const y = selectedYear.value.trim()
  if ((isPerencanaan.value || superAdminManage.value) && y && isValidRenstraYearStr(y)) q.set('tahun', y)
  const qs = q.toString()
  return qs ? `${routes.value.add}?${qs}` : routes.value.add
})

const unitSelectOptions = computed(() => {
  const names = unitsForSasaranKegiatan(normalizeUnitList(unitData.value))
    .map((u) => String(u.nama ?? '').trim())
    .filter(Boolean)
  return [{ value: '', label: 'Semua unit Eselon II' }, ...names.map((n) => ({ value: n, label: n }))]
})

type RaTableRow = {
  id: number
  skId: number
  spId: number
  unitKerja: string
  kodeSk: string
  sasaranTitle: string
  title: string
  level?: 'strategis' | 'program' | 'kegiatan'
  groupKey?: string
}

type RaActivityRow = {
  id: number
  title: string
  rowKey: string
  displayNo: number
}

type RaSkGroup = {
  skId: number
  spId: number
  unitKerja: string
  kodeSk: string
  sasaranTitle: string
  spKode: string
  spNama: string
  activities: RaActivityRow[]
  indicators?: RaPlanningIndikatorBlock[]
  level?: 'strategis' | 'program' | 'kegiatan'
}

function groupKodeLabel(group: RaSkGroup): string {
  return group.level === 'strategis' ? 'Kode SS' : group.level === 'program' ? 'Kode SP' : 'Kode SK'
}

function groupSasaranLabel(group: RaSkGroup): string {
  return group.level === 'strategis' ? 'Sasaran strategis' : group.level === 'program' ? 'Sasaran program' : 'Sasaran kegiatan'
}

function accordionKodeValue(group: RaSkGroup): string {
  if (superAdminManage.value) return group.kodeSk
  if (anchorByStrategis.value) return group.kodeSk || 'SS'
  if (anchorByProgram.value && group.spKode) return group.spKode
  const sk = skById.value.get(group.skId)
  const resolved = resolveSkDisplayKode(skMaster.value ?? [], group.skId, sk ?? { kode_sk: group.kodeSk })
  return resolved || group.kodeSk
}

function accordionSasaranTitle(group: RaSkGroup): string {
  if (superAdminManage.value) return group.sasaranTitle
  if (anchorByStrategis.value) return group.sasaranTitle
  if (anchorByProgram.value && group.spNama) return group.spNama
  return group.sasaranTitle
}

const skById = computed(() => {
  const map = new Map<number, RawSasaranKegiatanRow>()
  for (const row of parseSasaranKegiatanApiList(skMaster.value ?? [])) {
    const id = Number(row.id)
    if (id) map.set(id, row)
  }
  return map
})

function truncateText(text: string, max: number): string {
  const t = String(text || '').trim()
  if (t.length <= max) return t
  return `${t.slice(0, max - 1)}…`
}

function rowTahunRaw(row: RawRencanaAksiRow): string {
  return String(row.tahun ?? row.year ?? '').trim()
}

/** Kunci kelompok master: SK per `skId`; SS/SP per indikator (hindari tumpuk di skId 0). */
function coalesceRaSasaranTitle(row: RawRencanaAksiRow): string {
  const anchor = rencanaAksiAnchorKind(row)
  const ind = String(row.indikatorRingkasan ?? row.indikatorNama ?? row.indikatorLabel ?? '').trim()
  if (ind) return ind
  if (anchor === 'strategis') {
    return String(row.sasaranStrategisNama ?? row.ssNama ?? row.nama_ss ?? '').trim()
  }
  if (anchor === 'program') {
    return String(row.sasaranProgramNama ?? row.spNama ?? row.nama_sp ?? '').trim()
  }
  return ''
}

function masterGroupSkIdForRow(row: RawRencanaAksiRow): number {
  const anchor = rencanaAksiAnchorKind(row)
  const skId = rencanaAksiSkId(row)
  if (anchor === 'kegiatan' && skId > 0) return skId
  const iss = rencanaAksiIndikatorStrategisId(row)
  if (anchor === 'strategis' && iss > 0) return -(iss * 4 + 1)
  const ip = rencanaAksiIndikatorProgramId(row)
  if (anchor === 'program' && ip > 0) return -(ip * 4 + 2)
  if (skId > 0) return skId
  return -(Number(row.id) || 1)
}

const validRows = computed(() => {
  const parsed = parseRencanaAksiApiList(rencanaData.value ?? [])
  const enriched = enrichRencanaAksiListFromSkMaster(parsed, skMaster.value ?? [])
  let rows = prepareMasterRencanaAksiRows(enriched)
  if (superAdminManage.value && superAdminLevelFilter.value !== 'all') {
    rows = filterRencanaAksiRowsForPlanningLevel(rows, superAdminLevelFilter.value)
  }
  return rows
})

const raSasaranLookup = computed(() =>
  createRaSasaranLookup(ssMaster.value, spMaster.value, skMaster.value),
)

const tableRows = computed((): RaTableRow[] => {
  let rows = [...validRows.value]

  const unitFilter = canFilterByUnit.value ? selectedUnit.value.trim() : loggedUnit.value
  if (unitFilter) {
    rows = rows.filter((r) => String(r.unitKerjaNama ?? r.unit_kerja ?? '').trim() === unitFilter)
  }

  const yearFilter = selectedYear.value.trim()
  if (yearFilter) {
    rows = rows.filter((r) => {
      const t = rowTahunRaw(r)
      return !t || t === yearFilter
    })
  }

  if (searchQuery.value.trim()) {
    const q = searchQuery.value.toLowerCase()
    rows = rows.filter((r) => {
      if (superAdminManage.value) {
        const sasaran = raSasaranLookup.value(r)
        return [rencanaAksiTitle(r), sasaran.kode, sasaran.title, r.indikatorRingkasan, r.indikatorNama, r.unitKerjaNama]
          .some((value) => String(value ?? '').toLowerCase().includes(q))
      }
      const skId = rencanaAksiSkId(r)
      const sasaran =
        skTitleById.value.get(skId) || rencanaAksiSasaranLabel(r)
      const blob = [
        String(r.id),
        rencanaAksiTitle(r),
        sasaran,
        r.indikatorRingkasan ?? r.indikatorNama,
        r.unitKerjaNama,
        displayKodeSk(r, skMaster.value ?? []),
        spIndukFromRaRow(r),
        rowTahunRaw(r),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return blob.includes(q)
    })
  }

  const mapped = rows.map((r) => {
    if (superAdminManage.value) {
      const sasaran = raSasaranLookup.value(r)
      const unit = String(r.unitKerjaNama ?? r.unit_kerja ?? '—')
      const unitKey = String(r.unitKerjaId ?? r.unit_kerja_id ?? unit)
      return {
        id: Number(r.id),
        skId: sasaran.sasaranId,
        spId: Number(r.sasaranProgramId ?? r.sasaran_program_id ?? 0),
        unitKerja: unit,
        kodeSk: sasaran.kode,
        sasaranTitle: sasaran.title,
        title: rencanaAksiTitle(r),
        level: sasaran.level,
        groupKey: `${sasaran.level}:${unitKey}:${sasaran.sasaranId || `indikator-${sasaran.anchorId || r.id}`}`,
      }
    }
    const skId = masterGroupSkIdForRow(r)
    const rawSkId = rencanaAksiSkId(r)
    const sasaranRaw =
      skTitleById.value.get(rawSkId) ||
      coalesceRaSasaranTitle(r) ||
      rencanaAksiSasaranLabel(r)
    return {
      id: Number(r.id),
      skId,
      spId: Number(r.sasaranProgramId ?? r.sasaran_program_id ?? 0),
      unitKerja: String(r.unitKerjaNama ?? r.unit_kerja ?? '—'),
      kodeSk: displayKodeSk(r, skMaster.value ?? []),
      sasaranTitle: sasaranNamaTanpaKode(sasaranRaw) || sasaranRaw || '—',
      title: rencanaAksiTitle(r),
    }
  })

  mapped.sort((a, b) => {
    const byUnit = compareUnitFilterNames(a.unitKerja, b.unitKerja)
    if (byUnit !== 0) return byUnit
    const sk = a.kodeSk.localeCompare(b.kodeSk, undefined, { numeric: true })
    if (sk !== 0) return sk
    return a.title.localeCompare(b.title, 'id')
  })

  return mapped
})

const planningGroupsResult = computed((): { groups: RaPlanningSkGroup[]; error: boolean } => {
  try {
    void pkIntegrationRev.value
    if (!isPerencanaan.value) return { groups: [], error: false }
    const y = Number(selectedYear.value)
    if (!Number.isFinite(y) || y < 2025) return { groups: [], error: false }
    const unitFilter = canFilterByUnit.value
      ? selectedUnit.value.trim()
      : planningAnchor.value === 'kegiatan'
        ? loggedUnit.value
        : ''
    let groups =
      planningAnchor.value === 'strategis'
        ? buildRencanaAksiPlanningGroupsFromStrategis({
            ssRaw: ssMaster.value ?? [],
            raRows: validRows.value,
            tahun: y,
            unitKerjaId: unitKerjaId.value,
            isIndikatorInputOpen: isPerencanaan.value ? raIndikatorInputOpen : undefined,
            inputLockLevelForIndikator: isPerencanaan.value ? raInputLockLevel : undefined,
          })
        : planningAnchor.value === 'program'
          ? buildRencanaAksiPlanningGroupsFromProgram({
              spRaw: spMaster.value ?? [],
              raRows: validRows.value,
              tahun: y,
              unitFilter: unitFilter || undefined,
              unitKerjaId: unitKerjaId.value,
              isIndikatorInputOpen: isPerencanaan.value ? raIndikatorInputOpen : undefined,
              inputLockLevelForIndikator: isPerencanaan.value ? raInputLockLevel : undefined,
            })
          : buildRencanaAksiPlanningGroups({
              skRaw: skMaster.value ?? [],
              raRows: validRows.value,
              tahun: y,
              unitFilter: unitFilter || undefined,
              unitKerjaId: unitKerjaId.value,
              isIndikatorInputOpen: isPerencanaan.value ? raIndikatorInputOpen : undefined,
              inputLockLevelForIndikator: isPerencanaan.value ? raInputLockLevel : undefined,
            })
    const q = searchQuery.value.trim().toLowerCase()
    if (q) {
      groups = groups
        .map((g) => filterPlanningSkGroupBySearch(g, q))
        .filter((g): g is RaPlanningSkGroup => g != null)
    }
    return { groups, error: false }
  } catch (error) {
    console.error('Gagal menyusun daftar rencana aksi:', error)
    return { groups: [], error: true }
  }
})
const planningGroups = computed(() => planningGroupsResult.value.groups)

function filterPlanningSkGroupBySearch(g: RaPlanningSkGroup, q: string): RaPlanningSkGroup | null {
  const skHay = [g.kodeSk, g.sasaranTitle, g.unitKerja, g.spKode, g.spNama].join(' ').toLowerCase()
  if (skHay.includes(q)) return g

  const indicators: RaPlanningIndikatorBlock[] = []
  for (const ind of g.indicators ?? []) {
    const labelHay = ind.indikatorLabel.toLowerCase()
    if (labelHay.includes(q)) {
      indicators.push(ind)
      continue
    }
    const matched = ind.activities.filter((a) => a.title.toLowerCase().includes(q))
    if (matched.length) {
      indicators.push({
        ...ind,
        activities: matched,
        activitiesTotalBeforeFilter: ind.activities.length,
      })
    }
  }
  if (!indicators.length) return null
  return { ...g, indicators }
}

const raGroups = computed((): RaSkGroup[] => {
  try {
  if (isPerencanaan.value) {
    return planningGroups.value.map((g) => ({
      skId: g.skId,
      spId: g.spId,
      unitKerja: g.unitKerja,
      kodeSk: g.kodeSk,
      sasaranTitle: g.sasaranTitle,
      spKode: g.spKode,
      spNama: g.spNama,
      activities: (g.indicators ?? []).flatMap((i) => i.activities ?? []),
      indicators: g.indicators ?? [],
    }))
  }
  const bySk = new Map<string | number, RaSkGroup>()
  for (const row of tableRows.value) {
    const key = row.groupKey ?? row.skId
    let group = bySk.get(key)
    if (!group) {
      const sk = !superAdminManage.value || row.level === 'kegiatan' ? skById.value.get(row.skId) : undefined
      const spParts = sk ? resolveSpIndukDisplay(sk) : { kode: '', nama: '' }
      group = {
        skId: superAdminManage.value ? -row.id : row.skId,
        spId: row.spId,
        unitKerja: row.unitKerja,
        kodeSk: row.kodeSk,
        sasaranTitle: row.sasaranTitle,
        spKode: spParts.kode && spParts.kode !== '—' ? spParts.kode : '',
        spNama: spParts.nama && spParts.nama !== '—' ? spParts.nama : '',
        activities: [],
        level: row.level,
      }
      bySk.set(key, group)
    }
    group.activities.push({
      id: row.id,
      title: row.title,
      rowKey: String(row.id),
      displayNo: 0,
    })
  }
  const list = [...bySk.values()]
  for (const g of list) {
    g.activities.forEach((a, idx) => {
      a.displayNo = idx + 1
    })
  }
  return list.sort((a, b) => {
    const byUnit = compareUnitFilterNames(a.unitKerja, b.unitKerja)
    if (byUnit !== 0) return byUnit
    return a.kodeSk.localeCompare(b.kodeSk, undefined, { numeric: true })
  })
  } catch {
    return []
  }
})

const listGroups = computed(() => raGroups.value)

const hiddenByUnitFilter = computed(() => {
  if (isPerencanaan.value) return false
  if (!validRows.value.length) return false
  const unitFilter = canFilterByUnit.value ? selectedUnit.value.trim() : loggedUnit.value.trim()
  if (!unitFilter) return false
  return listGroups.value.length === 0
})

type RaListSummary = {
  skGroupCount: number
  indikatorCount: number
  raCount: number
  yearLabel: string
}

const EMPTY_RA_SUMMARY: RaListSummary = {
  skGroupCount: 0,
  indikatorCount: 0,
  raCount: 0,
  yearLabel: 'Semua',
}

function buildRaListSummary(): RaListSummary {
  const yearLabel = selectedYear.value.trim() || 'Semua'
  try {
    if (isPerencanaan.value) {
      const indikatorCount = planningGroups.value.reduce(
        (s, g) => s + (g.indicators?.length ?? 0),
        0,
      )
      const raCount = planningGroups.value.reduce(
        (s, g) =>
          s + (g.indicators ?? []).reduce((a, i) => a + (i.activities?.length ?? 0), 0),
        0,
      )
      return { skGroupCount: indikatorCount, indikatorCount, raCount, yearLabel }
    }
    return {
      skGroupCount: listGroups.value?.length ?? 0,
      indikatorCount: 0,
      raCount: tableRows.value?.length ?? 0,
      yearLabel,
    }
  } catch {
    return { ...EMPTY_RA_SUMMARY, yearLabel }
  }
}

/** Ringkasan kartu stat — nama eksplisit (hindari tabrakan / undefined di SSR). */
const raPageSummary = computed((): RaListSummary => buildRaListSummary())

const paketSummary = computed(() => {
  const out = { menunggu: 0, disetujui: 0, ditolak: 0, belumDiajukan: 0 }
  if (!isPerencanaan.value) return out
  for (const g of planningGroups.value) {
    for (const ind of g.indicators ?? []) {
      if (ind.indikatorKinerjaId <= 0 || !(ind.activities?.length ?? 0)) continue
      switch (ind.paketStatus) {
        case 'proposed':
          out.menunggu++
          break
        case 'approved':
          out.disetujui++
          break
        case 'rejected':
          out.ditolak++
          break
        default:
          out.belumDiajukan++
      }
    }
  }
  return out
})

const totalPages = computed(() => Math.max(1, Math.ceil(listGroups.value.length / groupsPageSize)))
const paginatedGroups = computed(() => {
  const start = (currentPage.value - 1) * groupsPageSize
  return listGroups.value.slice(start, start + groupsPageSize)
})
const groupPageStart = computed(() =>
  listGroups.value.length ? (currentPage.value - 1) * groupsPageSize + 1 : 0,
)
const groupPageEnd = computed(() => Math.min(currentPage.value * groupsPageSize, listGroups.value.length))

function isExpanded(skId: number) {
  return expandedSkIds.value.has(skId)
}

function toggleSk(skId: number) {
  const next = new Set(expandedSkIds.value)
  if (next.has(skId)) next.delete(skId)
  else {
    next.add(skId)
    const group = raGroups.value.find((g) => g.skId === skId)
    if (group) ensureIndikatorExpansionForSk(group)
  }
  expandedSkIds.value = next
}

function skIndikatorHeavy(group: RaSkGroup): boolean {
  const inds = group.indicators ?? []
  if (inds.length > 2) return true
  return inds.some((i) => i.activities.length > 5)
}

function ensureIndikatorExpansionForSk(group: RaSkGroup, forceRefresh = false) {
  if (!isPerencanaan.value) return
  const skId = group.skId
  if (!forceRefresh && expandedIndikatorBySk.value.has(skId)) return
  const ids = (group.indicators ?? []).map((i) => i.indikatorKinerjaId).filter((id) => id > 0)
  const set = new Set<number>()
  if (searchQuery.value.trim()) {
    for (const id of ids) set.add(id)
  } else if (skIndikatorHeavy(group) && ids.length) {
    set.add(ids[0]!)
  } else {
    for (const id of ids) set.add(id)
  }
  const map = new Map(expandedIndikatorBySk.value)
  map.set(skId, set)
  expandedIndikatorBySk.value = map
}

function isIndikatorExpanded(group: RaSkGroup, indikatorKinerjaId: number): boolean {
  ensureIndikatorExpansionForSk(group)
  return expandedIndikatorBySk.value.get(group.skId)?.has(indikatorKinerjaId) ?? false
}

function toggleIndikatorExpanded(group: RaSkGroup, indikatorKinerjaId: number) {
  ensureIndikatorExpansionForSk(group)
  const skId = group.skId
  const siblingCount = group.indicators?.length ?? 0
  const prev = expandedIndikatorBySk.value.get(skId) ?? new Set<number>()
  const next = new Set(prev)
  const opening = !next.has(indikatorKinerjaId)
  if (opening && siblingCount >= 3) {
    next.clear()
    next.add(indikatorKinerjaId)
  } else if (opening) {
    next.add(indikatorKinerjaId)
  } else {
    next.delete(indikatorKinerjaId)
  }
  const map = new Map(expandedIndikatorBySk.value)
  map.set(skId, next)
  expandedIndikatorBySk.value = map
}

function expandAllIndikatorsInOpenSk() {
  const map = new Map(expandedIndikatorBySk.value)
  for (const g of raGroups.value) {
    if (!expandedSkIds.value.has(g.skId)) continue
    const ids = (g.indicators ?? []).map((i) => i.indikatorKinerjaId).filter((id) => id > 0)
    map.set(g.skId, new Set(ids))
  }
  expandedIndikatorBySk.value = map
}

function collapseAllIndikators() {
  const map = new Map(expandedIndikatorBySk.value)
  for (const g of raGroups.value) {
    if (!expandedSkIds.value.has(g.skId)) continue
    map.set(g.skId, new Set())
  }
  expandedIndikatorBySk.value = map
}

function expandAll() {
  expandedSkIds.value = new Set(raGroups.value.map((g) => g.skId))
  if (isPerencanaan.value) {
    for (const g of raGroups.value) ensureIndikatorExpansionForSk(g, true)
  }
}

function collapseAll() {
  expandedSkIds.value = new Set()
  if (isPerencanaan.value) expandedIndikatorBySk.value = new Map()
}

function appendRaLink(group: RaSkGroup, indikatorKinerjaId?: number) {
  const q = new URLSearchParams()
  if (planningAnchor.value === 'strategis') {
    q.set('ssId', String(group.skId))
  } else {
    q.set('skId', String(group.skId))
    if (group.spId > 0) q.set('spId', String(group.spId))
  }
  if (group.unitKerja && group.unitKerja !== '—') q.set('unit', group.unitKerja)
  if (indikatorKinerjaId && indikatorKinerjaId > 0) {
    q.set('indikatorKinerjaId', String(indikatorKinerjaId))
    if (planningAnchor.value === 'strategis') {
      q.set('indikatorStrategisId', String(indikatorKinerjaId))
    } else if (planningAnchor.value === 'program') {
      q.set('indikatorProgramId', String(indikatorKinerjaId))
    }
    const ind = group.indicators?.find((i) => i.indikatorKinerjaId === indikatorKinerjaId)
    const nextNo = (ind?.activitiesTotalBeforeFilter ?? ind?.activities.length ?? 0) + 1
    q.set('nextAktivitas', String(nextNo))
  }
  if (selectedYear.value.trim()) q.set('tahun', selectedYear.value.trim())
  if (planningAnchor.value === 'program') q.set('anchor', 'program')
  if (planningAnchor.value === 'strategis') q.set('anchor', 'strategis')
  return `${routes.value.add}?${q.toString()}`
}

watch(
  raGroups,
  (groups) => {
    if (groups.length === 0) {
      expandedSkIds.value = new Set()
      return
    }
    if (searchQuery.value.trim()) {
      expandedSkIds.value = new Set(groups.map((g) => g.skId))
      return
    }
    const kept = groups.filter((g) => expandedSkIds.value.has(g.skId)).map((g) => g.skId)
    if (kept.length === 0) {
      expandedSkIds.value = new Set([groups[0]!.skId])
    } else {
      expandedSkIds.value = new Set(kept)
    }
  },
  { immediate: true },
)

function viewLink(id: number) {
  return linkWithPlanningYear(routes.value.view(id))
}

function viewLinkWithRiwayat(id: number) {
  return `${viewLink(id)}#riwayat`
}

const riwayatDrawer = reactive({
  open: false,
  indikatorKinerjaId: 0,
  indikatorLabel: '',
  tahun: 0,
  activityCount: 0,
  canSubmit: false,
  group: null as RaPlanningSkGroup | null,
  ind: null as RaPlanningIndikatorBlock | null,
})

function openRiwayatDrawer(group: RaPlanningSkGroup, ind: RaPlanningIndikatorBlock) {
  riwayatDrawer.group = group
  riwayatDrawer.ind = ind
  riwayatDrawer.indikatorKinerjaId = ind.indikatorKinerjaId
  riwayatDrawer.indikatorLabel = ind.indikatorLabel
  riwayatDrawer.tahun = paketTahun()
  riwayatDrawer.activityCount = ind.activities.length
  riwayatDrawer.canSubmit = ind.canSubmitPaket
  riwayatDrawer.open = true
}

function closeRiwayatDrawer() {
  riwayatDrawer.open = false
}

function onRiwayatDrawerSubmit() {
  const group = riwayatDrawer.group
  const ind = riwayatDrawer.ind
  if (!group || !ind) return
  riwayatDrawer.open = false
  openSubmitDialog(group, ind)
}

const submitDialog = reactive({
  open: false,
  loading: false,
  activityCount: 0,
  meta: '',
  group: null as RaPlanningSkGroup | null,
  ind: null as RaPlanningIndikatorBlock | null,
})

function resetSubmitDialog() {
  if (submitDialog.loading) return
  submitDialog.group = null
  submitDialog.ind = null
  submitDialog.meta = ''
  submitDialog.activityCount = 0
}

function openSubmitDialog(group: RaPlanningSkGroup, ind: RaPlanningIndikatorBlock) {
  if (!ind.activities.length) {
    toast.info('Belum bisa diajukan', 'Tambah minimal satu aktivitas terlebih dahulu.')
    return
  }
  if (!ind.canSubmitPaket) {
    toast.info('Belum bisa diajukan', 'Paket masih menunggu verifikator atau input dikunci.')
    return
  }
  submitDialog.group = group
  submitDialog.ind = ind
  submitDialog.activityCount = ind.activities.length
  submitDialog.meta = `${group.unitKerja} · ${ind.indikatorLabel}`
  submitDialog.open = true
}

async function confirmSubmitIndikator() {
  const group = submitDialog.group
  const ind = submitDialog.ind
  if (!group || !ind || submitDialog.loading) return
  submitDialog.loading = true
  try {
    await submitPaketVerifikator(group, ind)
    submitDialog.open = false
    resetSubmitDialog()
  } finally {
    submitDialog.loading = false
  }
}

function editLink(id: number) {
  return linkWithPlanningYear(routes.value.edit(id))
}

function persistPlanningYearToRouteAndStorage(year: string) {
  if (year && isValidRenstraYearStr(year)) {
    planningTahunCookie.value = year
    if (import.meta.client) {
      localStorage.setItem(LS_RA_PLANNING_TAHUN, year)
    }
  }
  if (!isPerencanaan.value || syncingYearToRoute) return
  const y = year.trim()
  const nextQuery: Record<string, string> = {}
  for (const [key, val] of Object.entries(route.query)) {
    if (val == null) continue
    if (Array.isArray(val)) {
      if (val[0] != null) nextQuery[key] = String(val[0])
    } else {
      nextQuery[key] = String(val)
    }
  }
  if (y && isValidRenstraYearStr(y)) nextQuery.tahun = y
  else delete nextQuery.tahun
  syncingYearToRoute = true
  void router.replace({ path: route.path, query: nextQuery }).finally(() => {
    syncingYearToRoute = false
  })
}

const deleteDialog = reactive({
  open: false,
  loading: false,
  rowId: null as number | null,
  message: '',
  meta: '',
})

function resetDeleteDialog() {
  if (deleteDialog.loading) return
  deleteDialog.rowId = null
  deleteDialog.message = ''
  deleteDialog.meta = ''
}

function paketTahun(): number {
  const y = Number(selectedYear.value)
  return Number.isFinite(y) && y >= 2025 && y <= 2029 ? y : clampRenstraYear(new Date().getFullYear())
}

async function submitPaketVerifikator(group: RaSkGroup, ind: RaPlanningIndikatorBlock) {
  const tahun = paketTahun()
  try {
    if (planningAnchor.value === 'strategis') {
      await hydrateStrategisPkFromApi({ tahun, unitKerjaId: unitKerjaId.value })
    } else if (planningAnchor.value === 'program') {
      await hydrateProgramPkFromApi({ tahun, unitKerjaId: unitKerjaId.value })
    } else {
      await hydrateKegiatanPkFromApi({ tahun, unitKerjaId: unitKerjaId.value })
    }
  } catch {
    toast.info('Rencana aksi', 'Gagal memuat data terbaru. Ditampilkan data tersimpan.')
  }
  await refresh()
  const res = await submitRaPaketForIndikator({
    recordId: ind.indikatorKinerjaId,
    skId: group.skId,
    tahun,
    unitKerja: group.unitKerja,
    unitKerjaId: unitKerjaId.value,
    planningLevel: planningAnchor.value,
    ssId: planningAnchor.value === 'strategis' ? group.skId : undefined,
    spId: planningAnchor.value === 'program' ? group.skId : undefined,
    raRaw: rencanaData.value ?? [],
  })
  if (res.ok) {
    await refresh()
    pkIntegrationRev.value++
    toast.success(
      'Usulan diajukan',
      `${ind.indikatorLabel} · ${ind.activities.length} aktivitas — usulan menunggu peninjauan verifikator melalui menu Verifikasi Usulan, bagian Rencana Aksi.`,
    )
  } else {
    toast.error('Belum bisa diajukan', res.message)
  }
}

async function syncPkForPlanningList() {
  if (!isPerencanaan.value) return
  const tahun = paketTahun()
  pkSyncing.value = true
  pkSyncFailed.value = false
  try {
    if (planningAnchor.value === 'strategis') {
      await hydrateStrategisPkFromApi({
        tahun,
        unitKerjaId: unitKerjaId.value,
      })
      const rows = await apiListStrategisPk({
        tahun,
        unitKerjaId: unitKerjaId.value,
      })
      const approvedThisYear = rows.filter((r) => r.status === 'approved').length
      const proposedThisYear = rows.filter((r) => r.status === 'proposed').length
      const approvedOtherYears: number[] = []
      for (const y of RENSTRA_YEAR_STRINGS) {
        const yn = Number(y)
        if (yn === tahun) continue
        const other = await apiListStrategisPk({
          tahun: yn,
          unitKerjaId: unitKerjaId.value,
          status: 'approved',
        })
        if (other.length) approvedOtherYears.push(yn)
      }
      pkPlanningHint.value = { approvedThisYear, proposedThisYear, approvedOtherYears }
    } else if (planningAnchor.value === 'program') {
      await hydrateProgramPkFromApi({
        tahun,
        unitKerjaId: unitKerjaId.value,
      })
      const rows = await apiListProgramPk({
        tahun,
        unitKerjaId: unitKerjaId.value,
      })
      const approvedThisYear = rows.filter((r) => r.status === 'approved').length
      const proposedThisYear = rows.filter((r) => r.status === 'proposed').length
      const approvedOtherYears: number[] = []
      for (const y of RENSTRA_YEAR_STRINGS) {
        const yn = Number(y)
        if (yn === tahun) continue
        const other = await apiListProgramPk({
          tahun: yn,
          unitKerjaId: unitKerjaId.value,
          status: 'approved',
        })
        if (other.length) approvedOtherYears.push(yn)
      }
      pkPlanningHint.value = { approvedThisYear, proposedThisYear, approvedOtherYears }
    } else {
      await hydrateKegiatanPkFromApi({
        tahun,
        unitKerjaId: unitKerjaId.value,
      })
      const rows = await apiListKegiatanPk({
        tahun,
        unitKerjaId: unitKerjaId.value,
      })
      const approvedThisYear = rows.filter((r) => r.status === 'approved').length
      const proposedThisYear = rows.filter((r) => r.status === 'proposed').length
      const approvedOtherYears: number[] = []
      for (const y of RENSTRA_YEAR_STRINGS) {
        const yn = Number(y)
        if (yn === tahun) continue
        const other = await apiListKegiatanPk({
          tahun: yn,
          unitKerjaId: unitKerjaId.value,
          status: 'approved',
        })
        if (other.length) approvedOtherYears.push(yn)
      }
      pkPlanningHint.value = { approvedThisYear, proposedThisYear, approvedOtherYears }
    }
    await hydrateRaPaketFromApi({ tahun, unitKerjaId: unitKerjaId.value ?? undefined })
    pkIntegrationRev.value++
  } catch {
    pkSyncFailed.value = true
  } finally {
    pkSyncing.value = false
  }
}

function openDeleteDialog(act: RaActivityRow, group: RaSkGroup, indikatorLabel?: string) {
  const preview = truncateText(act.title, 96)
  deleteDialog.rowId = act.id
  deleteDialog.message = `Anda akan menghapus rencana aksi ID ${act.id}: «${preview}».`
  deleteDialog.meta = indikatorLabel
    ? `${group.unitKerja} · ${indikatorLabel}`
    : `${group.unitKerja} · ${group.kodeSk}`
  deleteDialog.open = true
}

async function confirmDeleteRencanaAksi() {
  if (deleteDialog.rowId == null || deleteDialog.loading) return
  deleteDialog.loading = true
  try {
    await $fetch('/api/rencana-aksi', { method: 'DELETE', body: { id: deleteDialog.rowId } })
    deleteDialog.open = false
    resetDeleteDialog()
    toast.success('Rencana aksi dihapus', 'Aktivitas & status pengajuan paket diselaraskan ke database.')
    await refresh()
    const y = Number(selectedYear.value)
    if (Number.isFinite(y) && y >= 2025) {
      await hydrateRaPaketFromApi({ tahun: y })
    }
    pkIntegrationRev.value++
  } catch (error: unknown) {
    toast.error('Gagal menghapus', extractApiErrorMessage(error, 'Rencana aksi tidak dapat dihapus.'))
  } finally {
    deleteDialog.loading = false
  }
}

watch(searchQuery, (q) => {
  if (!isPerencanaan.value || !q.trim()) return
  const map = new Map(expandedIndikatorBySk.value)
  for (const g of raGroups.value) {
    const ids = (g.indicators ?? []).map((i) => i.indikatorKinerjaId).filter((id) => id > 0)
    map.set(g.skId, new Set(ids))
  }
  expandedIndikatorBySk.value = map
})

watch([searchQuery, selectedUnit, selectedYear], () => {
  currentPage.value = 1
})

watch(loggedUnit, (u) => {
  if (isPlanningUnitRole.value && u) selectedUnit.value = u
}, { immediate: true })

watch(selectedYear, (y) => {
  persistPlanningYearToRouteAndStorage(y)
  void syncPkForPlanningList()
})

watch(
  () => route.query.tahun,
  (t) => {
    if (syncingYearToRoute) return
    const s = String(t ?? '').trim()
    if (s && isValidRenstraYearStr(s) && s !== selectedYear.value) {
      selectedYear.value = s
    }
  },
)

async function acknowledgeSavedFromForm() {
  if (route.query.saved !== '1') return
  await refresh()
  if (isPerencanaan.value) {
    await syncPkForPlanningList()
  }
  pkIntegrationRev.value++
  toast.success('Rencana aksi tersimpan', 'Data sudah dimuat ulang di daftar.')
  const nextQuery = { ...route.query }
  delete nextQuery.saved
  await router.replace({ query: nextQuery })
}

watch(
  () => route.query.saved,
  (v) => {
    if (v === '1') void acknowledgeSavedFromForm()
  },
)

let planningRefreshTimer: ReturnType<typeof setInterval> | null = null

async function refreshPlanningFromServer() {
  if (!isPerencanaan.value || pkSyncing.value) return
  await Promise.all([refresh(), syncPkForPlanningList(), reloadInputAccess()])
}

function onPlanningFocus() {
  void refreshPlanningFromServer()
}

onMounted(async () => {
  if (props.scope === 'perencanaan') {
    const resolved = resolveInitialSelectedYear()
    if (resolved !== selectedYear.value) {
      selectedYear.value = resolved
    }
  }
  persistPlanningYearToRouteAndStorage(selectedYear.value)
  await syncPkForPlanningList()
  await acknowledgeSavedFromForm()
  window.addEventListener('focus', onPlanningFocus)
  planningRefreshTimer = setInterval(() => {
    if (document.visibilityState === 'visible') void refreshPlanningFromServer()
  }, 60000)
})

onUnmounted(() => {
  window.removeEventListener('focus', onPlanningFocus)
  if (planningRefreshTimer) clearInterval(planningRefreshTimer)
})
</script>

<style scoped>
.ra-page-hero {
  padding: 1.25rem 1.375rem;
  background: linear-gradient(118deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 55%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
}

.ra-module-eyebrow {
  margin: 0 0 0.25rem;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: var(--sv-brand-700, #2c78c8);
}

.planning-ra-page .ra-page-hero {
  padding: 0;
  border: none;
  background: transparent;
}

.planning-ra-page .ra-page-title {
  font-size: 1.125rem;
  font-weight: 800;
  color: #0f172a;
}

.ra-input-status-banner {
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.65rem 0.85rem;
  border-radius: 0.65rem;
  border: 1px solid #e2e8f0;
}
.ra-input-status-banner--open {
  background: #f0fdf4;
  border-color: #bbf7d0;
  color: #14532d;
}
.ra-input-status-banner--closed {
  background: #fff7ed;
  border-color: #fed7aa;
  color: #9a3412;
}

.ra-page-title {
  margin: 0;
  font-size: 1.5rem;
  font-weight: 800;
  color: var(--sv-brand-900, #164a7a);
}

.ra-page-subtitle {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
}

.ra-flow-hint {
  margin: 0.75rem 0 0;
  font-size: 0.75rem;
  color: #475569;
  line-height: 1.5;
}

.ra-flow-step {
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
}

.ra-flow-arrow {
  margin: 0 0.25rem;
  color: #94a3b8;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
  gap: 0.75rem;
}

.stat-card {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  padding: 1rem 1.125rem;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
}

.stat-icon-wrap {
  width: 2.5rem;
  height: 2.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 0.625rem;
}

.stat-icon-total {
  background: var(--sv-brand-50, #f3f8fc);
  color: var(--sv-brand-800, #1d5691);
}

.stat-icon-l1 {
  background: var(--sv-brand-100, #cbdeec);
  color: var(--sv-brand-800, #1d5691);
}

.stat-icon-l2 {
  background: var(--sv-brand-50, #f3f8fc);
  color: var(--sv-brand-700, #2c78c8);
}

.stat-label {
  margin: 0;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #94a3b8;
}

.stat-value {
  margin: 0.15rem 0 0;
  font-size: 1.375rem;
  font-weight: 800;
  color: #0f172a;
}

.stat-value-l1 {
  color: var(--sv-brand-800, #1d5691);
}

.stat-value-l2 {
  color: var(--sv-brand-700, #2c78c8);
}

.ra-list-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  color: #0f172a;
}

.ra-list-subtitle {
  margin: 0.2rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}

.ra-toolbar-wrap {
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
  padding: 0.875rem 1rem;
  border-bottom: 1px solid var(--sv-brand-100, #cbdeec);
  background: linear-gradient(180deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 70%);
}

@media (min-width: 1024px) {
  .ra-toolbar-wrap {
    flex-direction: row;
    align-items: flex-end;
  }
}

.ra-toolbar-input {
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.5rem;
  background: #fff;
  color: #0f172a;
}

.ra-toolbar-input:focus {
  outline: none;
  border-color: var(--sv-brand-700, #2c78c8);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--sv-brand-700, #2c78c8) 18%, transparent);
}

.ra-toolbar-right {
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.625rem;
  width: 100%;
  shrink: 0;
}

@media (min-width: 640px) {
  .ra-toolbar-right {
    flex-direction: row;
    flex-wrap: wrap;
    align-items: flex-end;
    justify-content: flex-end;
    width: auto;
    margin-left: auto;
    gap: 0.5rem;
  }
}

.ra-filter-field {
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  min-width: 0;
}

.ra-year-filter :deep(button) {
  min-width: 9rem;
  padding-top: 0.5rem;
  padding-bottom: 0.5rem;
  border-radius: 0.5rem;
  border-color: var(--sv-brand-100, #cbdeec);
  font-size: 0.8125rem;
}

.ra-year-filter :deep(button:hover) {
  border-color: var(--sv-brand-700, #2c78c8);
}

.ra-toolbar-add {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.375rem;
  padding: 0.625rem 1rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: #fff;
  background: var(--sv-brand-800, #1d5691);
  border-radius: 0.5rem;
  box-shadow: 0 1px 2px color-mix(in srgb, var(--sv-brand-900, #164a7a) 25%, transparent);
  white-space: nowrap;
  min-height: 2.625rem;
}

.ra-toolbar-add:hover {
  background: var(--sv-brand-900, #164a7a);
}

.ra-filter-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 0.25rem;
}

.ra-unit-static {
  display: block;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
  padding: 0.5rem 0.75rem;
  background: #f8fafc;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
}

.ra-main-table {
  border-collapse: collapse;
}

.ra-data-row:hover {
  background: color-mix(in srgb, var(--sv-brand-50, #f3f8fc) 65%, #fff);
}

.ra-group-start {
  border-top: 2px solid var(--sv-brand-100, #cbdeec);
}

.ra-group-start:first-child {
  border-top: none;
}

.ra-group-continued .ra-td-action {
  border-left: 3px solid var(--sv-brand-100, #cbdeec);
}

.ra-td-muted {
  background: color-mix(in srgb, var(--sv-brand-50, #f3f8fc) 35%, #fff);
}

.ra-group-count {
  display: block;
  margin-top: 0.25rem;
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--sv-brand-700, #2c78c8);
}

.ra-continue-pill {
  font-size: 0.625rem;
  font-weight: 700;
  color: var(--sv-brand-600, #3d85c6);
  letter-spacing: 0.02em;
}

.ra-th-no {
  width: 2.5rem;
  text-align: center;
}

.ra-th-id {
  width: 4rem;
  text-align: center;
}

.ra-th-unit {
  min-width: 9rem;
}

.ra-th-sk {
  min-width: 11rem;
}

.ra-th-action {
  min-width: 14rem;
}

.ra-sk-cell {
  display: flex;
  flex-direction: column;
  gap: 0.2rem;
}

.ra-sk-kode-inline {
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  font-weight: 800;
  color: var(--sv-brand-700, #2c78c8);
}

.ra-sk-name {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: #334155;
  line-height: 1.35;
}

.ra-unit-chip {
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
}

.ra-action-clip {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #1e293b;
  line-height: 1.45;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  max-width: 22rem;
}

.ra-td-no,
.ra-td-id {
  text-align: center;
  vertical-align: middle;
}

.ra-td-no {
  font-weight: 700;
  color: #94a3b8;
  font-size: 0.75rem;
}

.ra-td-id {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
}

.ra-th {
  padding: 0.55rem 0.75rem;
  text-align: left;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.05em;
  color: #f8fafc;
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
  border-bottom: 2px solid #163a61;
}

.ra-th-num,
.ra-th-act {
  text-align: center;
}

.ra-td {
  padding: 0.625rem 0.75rem;
  border-bottom: 1px solid #f1f5f9;
  vertical-align: top;
}

.ra-td-num {
  text-align: center;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  color: #334155;
}

.ra-act-btn {
  padding: 0.35rem;
  border-radius: 0.375rem;
  color: #64748b;
}

.ra-act-btn:hover {
  background: #e2e8f0;
  color: var(--sv-brand-700, #2c78c8);
}

.ra-act-delete:hover {
  color: #dc2626;
  background: #fef2f2;
}

.ra-page-btn {
  padding: 0.35rem 0.75rem;
  font-size: 0.8125rem;
  font-weight: 600;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  background: #fff;
}

.ra-page-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.ra-summary-line {
  font-size: 0.8125rem;
  color: #475569;
}

.ra-summary-strong {
  font-weight: 700;
  color: var(--sv-brand-900, #164a7a);
}

.ra-action-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  padding: 0.375rem 0.625rem;
  border-radius: 0.375rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  cursor: pointer;
}

.ra-action-btn--secondary {
  color: var(--sv-brand-800, #1d5691);
  border-color: var(--sv-brand-100, #cbdeec);
  background: var(--sv-brand-50, #f3f8fc);
}

.ra-acc-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.625rem;
  background: #fff;
  overflow: hidden;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.ra-acc-card--sk-plan .ra-kode-badge {
  font-size: 0.8125rem;
  padding: 0.25rem 0.55rem;
}

.ra-acc-body--plan {
  background: #f8fafc;
  border-top: 1px solid #e2e8f0;
  padding: 0.5rem;
}

.ra-acc-grid--plan {
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  column-gap: 1rem;
}

.ra-acc-plan-lead {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  gap: 0.6rem;
  min-width: 0;
}

.ra-sk-lock-badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
  font-size: 0.65rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: #92400e;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  flex-basis: 100%;
  width: fit-content;
}

.ra-sk-lock-badge--open {
  color: #047857;
  background: #ecfdf5;
  border-color: #6ee7b7;
}

.ra-acc-title--plan {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 700;
  line-height: 1.4;
}

.ra-acc-plan-stat {
  margin: 0;
  flex-shrink: 0;
  text-align: right;
  font-size: 0.6875rem;
  font-weight: 600;
  text-transform: lowercase;
  color: #64748b;
  line-height: 1.25;
}

.ra-acc-plan-stat strong {
  display: block;
  font-size: 1rem;
  font-weight: 800;
  color: var(--sv-brand-800, #1d5691);
  text-transform: none;
}

.ra-acc-card--sk-plan .ra-acc-header {
  padding: 0.45rem 0.55rem;
  align-items: center;
}

.ra-acc-head-lock {
  display: inline-flex;
  align-items: center;
  margin-left: 0.35rem;
  padding-right: 0.15rem;
}

.ra-acc-card--sk-plan:not(.is-open) {
  margin: 0;
}

.ra-acc-header {
  width: 100%;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.875rem 1rem;
  text-align: left;
  background: #fff;
  border: none;
  cursor: pointer;
}

.ra-acc-header:hover {
  background: #f8fafc;
}

.ra-acc-chevron {
  flex-shrink: 0;
  margin-top: 0.15rem;
  color: #64748b;
  transition: transform 0.2s ease;
}

.ra-acc-card.is-open .ra-acc-chevron {
  transform: rotate(0deg);
  color: var(--sv-brand-700, #2c78c8);
}

.ra-acc-card:not(.is-open) .ra-acc-chevron {
  transform: rotate(-90deg);
}

.ra-acc-grid {
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 0.75rem 1rem;
  align-items: start;
}

.ra-acc-field-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #94a3b8;
  margin-bottom: 0.25rem;
}

.ra-kode-badge {
  display: inline-flex;
  font-size: 0.75rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
  color: var(--sv-brand-800, #1d5691);
  background: var(--sv-brand-50, #f3f8fc);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.375rem;
  padding: 0.2rem 0.5rem;
}

.ra-kode-badge-sm {
  font-size: 0.6875rem;
  padding: 0.1rem 0.35rem;
}

.ra-acc-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 700;
  line-height: 1.45;
  color: #0f172a;
}

.ra-acc-meta-grid {
  display: grid;
  gap: 0.5rem;
  margin-top: 0.5rem;
}

@media (min-width: 640px) {
  .ra-acc-meta-grid {
    grid-template-columns: 1fr 1fr;
  }
}

.ra-acc-meta-row {
  display: flex;
  gap: 0.5rem;
  align-items: flex-start;
  min-width: 0;
}

.ra-acc-meta-icon {
  flex-shrink: 0;
  color: var(--sv-brand-700, #2c78c8);
  margin-top: 0.1rem;
}

.ra-acc-meta-key {
  display: block;
  font-size: 0.625rem;
  font-weight: 600;
  color: #94a3b8;
}

.ra-acc-meta-val {
  display: block;
  font-size: 0.75rem;
  font-weight: 600;
  color: #334155;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ra-acc-sp-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  min-width: 0;
}

.ra-acc-preview {
  display: flex;
  flex-wrap: wrap;
  gap: 0.35rem;
  margin-top: 0.5rem;
  align-items: center;
}

.ra-acc-preview-label {
  font-size: 0.6875rem;
  color: #64748b;
  font-weight: 600;
}

.ra-act-chip {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #475569;
  background: #f1f5f9;
  border-radius: 0.25rem;
  padding: 0.15rem 0.4rem;
  max-width: 12rem;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ra-acc-stat-badge {
  display: inline-flex;
  min-width: 2rem;
  justify-content: center;
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
}

.ra-acc-stat-label {
  display: block;
  font-size: 0.625rem;
  font-weight: 600;
  text-transform: uppercase;
  color: #94a3b8;
  text-align: center;
}

.ra-acc-body {
  border-top: 1px solid #e2e8f0;
}

.ra-ik-stack {
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.planning-ra-page .stats-grid {
  gap: 0.5rem;
}

.planning-ra-page .stat-card {
  padding: 0.65rem 0.85rem;
}

.planning-ra-page .stat-icon-wrap {
  width: 2.125rem;
  height: 2.125rem;
}

.planning-ra-page .ra-list-heading {
  padding: 0.55rem 0.85rem;
}

.ra-list-title-year {
  font-weight: 600;
  font-size: 0.8125rem;
  color: #64748b;
}

.ra-plan-panel-head {
  padding: 0.45rem 0.75rem 0.4rem;
  border-bottom: 1px solid #f1f5f9;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  background: #fff;
}

.ra-plan-inline-status {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  padding: 0.15rem 0 0.05rem;
}

.ra-plan-empty {
  font-size: 0.8125rem;
  color: #64748b;
  border-top: 1px solid #f8fafc;
}

.ra-plan-head-top {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.35rem 0.75rem;
}

.ra-plan-expand-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: flex-end;
  gap: 0.35rem;
  margin-left: auto;
  flex-shrink: 0;
}

.ra-plan-toolbar-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}

.ra-plan-search {
  flex: 1 1 14rem;
  min-width: 0;
}

.ra-plan-unit {
  width: min(100%, 16rem);
}

.ra-level-chip {
  padding: 0.35rem 0.65rem;
  font-size: 0.75rem;
  font-weight: 600;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  color: #475569;
  cursor: pointer;
  transition: background 0.15s, border-color 0.15s, color 0.15s;
}

.ra-level-chip:hover {
  border-color: var(--sv-brand-400, #5b9bd5);
  color: var(--sv-brand-800, #1d5691);
}

.ra-level-chip--active {
  border-color: var(--sv-brand-600, #2c78c8);
  background: color-mix(in srgb, var(--sv-brand-600, #2c78c8) 12%, white);
  color: var(--sv-brand-800, #1d5691);
}

.ra-seg-btn {
  padding: 0.3rem 0.55rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border: 1px solid #cbd5e1;
  border-radius: 0.35rem;
  cursor: pointer;
}

.ra-seg-btn--icon {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  white-space: nowrap;
}

.ra-seg-btn:hover {
  background: var(--sv-brand-50, #f3f8fc);
  border-color: var(--sv-brand-200, #a8c9e4);
}

.stats-grid--plan {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

@media (max-width: 900px) {
  .stats-grid--plan {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.ra-plan-search-hint {
  padding: 0.2rem 0.75rem 0.3rem;
  font-size: 0.6875rem;
  color: #64748b;
  border-bottom: 1px solid #f1f5f9;
}

.ra-list-panel--plan {
  border-radius: 0.5rem;
}

.ra-accordion-list--plan {
  padding: 0.3rem 0.55rem 0.5rem;
  background: #fff;
}

.ra-list-panel--plan .ra-plan-panel-head + .ra-accordion-list--plan {
  margin-top: 0;
}

.ra-accordion-stack--plan {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}

.planning-ra-page .ra-accordion-stack--plan .ra-acc-card {
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  box-shadow: none;
  overflow: hidden;
  background: #fff;
}

.planning-ra-page .ra-acc-body--plan .ra-ik-stack {
  gap: 0.45rem;
  padding: 0;
}

.planning-ra-page .ra-acc-body--plan :deep(.ra-ik-card) {
  border-radius: 0.45rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  box-shadow: none;
}

.planning-ra-page .ra-acc-body--plan :deep(.ra-ik-card .ra-ik-head) {
  background: #fff;
  border-bottom: 1px solid #f1f5f9;
}

.planning-ra-page .ra-acc-body--plan :deep(.ra-ik-card--collapsed) {
  border-color: #e2e8f0;
}

.planning-ra-page .ra-acc-body--plan :deep(.ra-ik-card--collapsed .ra-ik-head) {
  border-bottom: none;
}
.ra-page-subtitle--plan {
  max-width: 36rem;
  line-height: 1.5;
}

.ra-ind-section + .ra-ind-section {
  border-top: 1px solid #e2e8f0;
}

.ra-ind-head {
  padding: 0.75rem 1rem 0.5rem;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 100%);
}

.ra-ind-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--sv-brand-900, #164a7a);
  line-height: 1.35;
}

.ra-ind-head-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 0.5rem 0.75rem;
}

.ra-paket-pill {
  flex-shrink: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  text-transform: uppercase;
  padding: 0.25rem 0.55rem;
  border-radius: 999px;
  border: 1px solid transparent;
  max-width: min(100%, 14rem);
  text-align: center;
  line-height: 1.25;
}

.ra-paket-pill--neutral {
  background: #f8fafc;
  color: #64748b;
  border-color: #e2e8f0;
}
.ra-paket-pill--draft {
  background: #f1f5f9;
  color: #475569;
  border-color: #cbd5e1;
}
.ra-paket-pill--proposed {
  background: #fef3c7;
  color: #92400e;
  border-color: #fcd34d;
}
.ra-paket-pill--approved {
  background: #dcfce7;
  color: #166534;
  border-color: #86efac;
}
.ra-paket-pill--rejected {
  background: #fee2e2;
  color: #991b1b;
  border-color: #fca5a5;
}

.ra-ind-notice {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  line-height: 1.45;
  padding: 0.5rem 0.65rem;
  border-radius: 0.5rem;
}
.ra-ind-notice--info {
  background: #f0f9ff;
  color: #0c4a6e;
  border: 1px solid #bae6fd;
}
.ra-ind-notice--wait {
  background: #fffbeb;
  color: #78350f;
  border: 1px solid #fde68a;
}
.ra-ind-riwayat-btn {
  margin-top: 0.5rem;
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.6875rem;
  font-weight: 700;
  color: #2663a3;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
  border-radius: 0.5rem;
  padding: 0.35rem 0.65rem;
  cursor: pointer;
}
.ra-ind-riwayat-btn:hover {
  background: #dbeafe;
}
.ra-ind-wf-embed {
  margin: 0.65rem 0 0.25rem;
}
.ra-activity-link {
  display: block;
  font-size: 0.8125rem;
  line-height: 1.4;
  color: #1e40af;
  text-decoration: none;
  text-align: left;
}
.ra-activity-link:hover {
  text-decoration: underline;
}
.ra-ind-notice--ok {
  background: #f0fdf4;
  color: #14532d;
  border: 1px solid #bbf7d0;
}
.ra-ind-notice--reject {
  background: #fef2f2;
  color: #7f1d1d;
  border: 1px solid #fecaca;
}
.ra-ind-notice-title {
  margin: 0;
  font-weight: 700;
}
.ra-ind-notice-catatan {
  margin: 0.35rem 0 0;
  font-weight: 500;
}
.ra-ind-notice-catatan--muted {
  font-style: italic;
  font-weight: 400;
  color: #991b1b;
}

.ra-ind-meta {
  margin: 0.35rem 0 0;
  font-size: 0.75rem;
  color: #64748b;
}

.stat-card-verify .stat-icon-verify {
  background: #ecfdf5;
  color: #059669;
}

.ra-acc-footer-ind {
  border-top: 1px dashed #e2e8f0;
}

.ra-acc-footer {
  padding: 0.75rem 1rem 1rem;
  border-top: 1px solid #f1f5f9;
  background: #fafbfc;
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.ra-submit-paket {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #fff;
  background: #059669;
  border: 1px solid #047857;
  border-radius: 0.5rem;
  padding: 0.5rem 0.875rem;
  cursor: pointer;
}

.ra-reload-pk-btn {
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border: 1px solid var(--sv-brand-200, #a8c9e8);
  border-radius: 0.5rem;
  padding: 0.5rem 0.875rem;
  cursor: pointer;
}
.ra-reload-pk-btn:disabled {
  opacity: 0.55;
  cursor: wait;
}

.ra-submit-paket:hover {
  background: #047857;
}

.ra-append-btn {
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  font-size: 0.8125rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
  padding: 0.5rem 0.875rem;
  border-radius: 0.5rem;
  border: 1px solid var(--sv-brand-100, #cbdeec);
  background: #fff;
  text-decoration: none;
}

.ra-append-btn:hover {
  background: var(--sv-brand-50, #f3f8fc);
}

.ra-acc-inner-scroll {
  padding: 0 0.25rem;
}

.ra-acc-inner-table {
  width: 100%;
  table-layout: fixed;
}

.ra-col-no {
  width: 3.25rem;
}

.ra-col-act {
  width: 6.75rem;
}

.ra-col-ind {
  width: auto;
}

.ra-acc-th {
  padding: 0.55rem 0.75rem;
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #f8fafc;
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
  vertical-align: middle;
}

.ra-acc-th-ind {
  text-align: left;
}

.ra-acc-th-no,
.ra-acc-th-act {
  text-align: center;
}

.ra-acc-td {
  padding: 0.625rem 0.75rem;
  vertical-align: top;
  border-bottom: 1px solid #f1f5f9;
}

.ra-acc-inner-row:last-child .ra-acc-td {
  border-bottom: none;
}

.ra-acc-inner-row:hover {
  background: #f8fafc;
}

.ra-acc-td-no {
  text-align: center;
  font-weight: 600;
  color: #64748b;
  vertical-align: top;
  padding-top: 0.75rem;
}

.ra-acc-td-ind {
  text-align: left;
  width: 100%;
}

.ra-acc-td-act {
  text-align: center;
  vertical-align: top;
  padding-top: 0.5rem;
}

.ra-activity-text {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 500;
  line-height: 1.5;
  color: #334155;
  text-align: left;
  white-space: normal;
  word-break: break-word;
}

.ra-acc-empty {
  padding: 1.25rem 1rem;
  text-align: center;
  color: #64748b;
  font-size: 0.8125rem;
}

.action-group {
  display: inline-flex;
  gap: 0.25rem;
  justify-content: center;
  flex-wrap: nowrap;
}

.action-btn {
  height: 1.625rem;
  width: 1.625rem;
  border-radius: 0.375rem;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.action-btn-view {
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border-color: var(--sv-brand-100, #cbdeec);
}

.action-btn-view:hover {
  color: #fff;
  background: var(--sv-brand-700, #2c78c8);
  border-color: var(--sv-brand-700, #2c78c8);
}

.action-btn-edit {
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border-color: var(--sv-brand-100, #cbdeec);
}

.action-btn-edit:hover {
  color: #fff;
  background: var(--sv-brand-700, #2c78c8);
  border-color: var(--sv-brand-700, #2c78c8);
}

.action-btn-delete {
  color: #991b1b;
  background: #fff;
  border-color: #fecaca;
}

.action-btn-delete:hover {
  color: #fff;
  background: #b91c1c;
  border-color: #b91c1c;
}
</style>
