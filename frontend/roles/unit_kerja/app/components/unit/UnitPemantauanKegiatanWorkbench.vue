<template>
  <div class="uk-pm space-y-4 pb-12">
    <header v-if="!embeddedAdmin" class="uk-hero uk-page-hero">
      <div class="uk-hero-main">
        <h1 class="uk-title">{{ levelMeta.title }}</h1>
        <p v-if="rekapMeta" class="uk-hero-meta">{{ rekapMeta }}</p>
      </div>
      <div class="uk-hero-actions">
        <span v-if="activeTwChip" class="uk-tw-chip" role="status">
          <IconCalendarStats :size="15" stroke-width="2" aria-hidden="true" />
          {{ activeTwChip }}
        </span>
        <FilterDropdown
          v-model="tahun"
          :options="yearOptions"
          :icon="IconCalendarEvent"
          placeholder="Tahun"
          class="uk-year"
        />
      </div>
    </header>

    <UnitInputLockBanner
      v-if="!superAdminActor"
      :scope-key="laporanInputScopeKey"
      :unit-kerja-id="unitKerjaId"
      :unit-label="unitName"
      context="generic"
    />
    <p
      v-else-if="embeddedAdmin && delegateUnitLabel"
      class="uk-sa-delegate-bar"
      role="status"
    >
      Input atas nama unit: <strong>{{ delegateUnitLabel }}</strong>
      <span v-if="initialTriwulan">
        · {{ pemantauanTwLabel[initialTriwulan] }} {{ tahun }}</span
      >
    </p>

    <div v-if="loading" class="py-16 text-center text-sm text-slate-500">
      Memuat…
    </div>
    <div
      v-else-if="embeddedAdmin && !activeInd && initialIndicatorId"
      class="uk-empty"
    >
      <p>Indikator tidak siap lapor untuk unit dan tahun ini.</p>
      <p class="text-sm mt-1">
        Pastikan target PK disetujui dan paket rencana aksi (jika diperlukan)
        sudah diverifikasi.
      </p>
    </div>
    <div v-else-if="!indicators.length" class="uk-empty">
      <p>Belum ada indikator siap lapor.</p>
      <p class="text-sm mt-1">{{ levelMeta.emptyPerencanaanHint }}</p>
    </div>

    <!-- Rekapan (mockup) -->
    <section
      v-else-if="view === 'rekap' && !embeddedAdmin"
      class="uk-panel uk-panel--table"
    >
      <div class="uk-panel-head">
        <h2 class="uk-panel-title">Rekapan capaian</h2>
        <ul class="uk-legend" aria-label="Keterangan kolom triwulan">
          <li class="uk-legend-item">
            <span class="uk-legend-lock" aria-hidden="true"
              ><IconLock :size="13" stroke-width="2.25"
            /></span>
            Terkunci
          </li>
          <li class="uk-legend-item">
            <span class="uk-legend-bar" aria-hidden="true"><i /></span>
            vs Target PK
          </li>
          <li v-if="activeTwShort" class="uk-legend-item uk-legend-item--live">
            {{ activeTwShort }} · aktif
          </li>
        </ul>
      </div>
      <aside
        v-if="rekapMasukanItems.length"
        class="uk-masukan-bar"
        aria-label="Catatan verifikator"
      >
        <p class="uk-masukan-bar-title">Catatan verifikator</p>
        <ul class="uk-masukan-list">
          <li
            v-for="item in rekapMasukanItems"
            :key="item.key"
            class="uk-masukan-item"
          >
            <button
              type="button"
              class="uk-masukan-go"
              @click="openMasukanItem(item)"
            >
              <span class="uk-masukan-tw">{{ item.twLabel }}</span>
              <span class="uk-masukan-ik"
                >{{ item.kodeIk }} · {{ item.indikatorLabel }}</span
              >
              <span class="uk-masukan-txt">{{ item.text }}</span>
            </button>
          </li>
        </ul>
      </aside>
      <div class="uk-table-wrap">
        <table class="uk-main-table">
          <thead>
            <tr>
              <th class="uk-th uk-th-kode">Kode IK</th>
              <th class="uk-th uk-th-ind">Indikator</th>
              <th class="uk-th uk-th-num">Target Renstra</th>
              <th class="uk-th uk-th-num">Target PK</th>
              <th
                v-for="tw in twOrder"
                :key="tw"
                class="uk-th uk-th-tw"
                :class="{ 'uk-th-tw--live': activeTw === tw }"
              >
                Capaian {{ twShort[tw] }}
              </th>
              <th class="uk-th uk-th-act">Laporan</th>
            </tr>
          </thead>
          <tbody>
            <template v-for="group in sasaranGroups" :key="group.sasaranKey">
              <tr class="uk-tr-sas">
                <td colspan="9">
                  <div class="uk-sas-row">
                    <div class="uk-sas-icon" aria-hidden="true">
                      <IconTarget :size="17" stroke-width="2" />
                    </div>
                    <div class="uk-sas-body">
                      <span
                        class="uk-layer-tag"
                        :class="`uk-layer-tag--${levelMeta.layerTag}`"
                        >Sasaran</span
                      >
                      <span class="uk-sk-pill">{{ group.kode }}</span>
                      <span class="uk-sas-title">{{ group.sasaranTitle }}</span>
                    </div>
                  </div>
                </td>
              </tr>
              <tr
                v-for="ind in group.items"
                :key="ind.rowKey"
                class="uk-tr uk-tr-ind"
              >
                <td class="uk-td-kode">
                  <span class="uk-ik-pill">{{ ind.kodeIk }}</span>
                </td>
                <td class="uk-td-ind">
                  <p class="uk-ind-name" :title="ind.indikatorLabel">
                    {{ ind.indikatorLabel }}
                  </p>
                </td>
                <td class="uk-td-num tabular-nums">{{ ind.targetRenstra }}</td>
                <td class="uk-td-num tabular-nums">{{ ind.targetPk }}</td>
                <td
                  v-for="tw in twOrder"
                  :key="tw"
                  class="uk-td-tw tabular-nums"
                  :class="twCellClass(ind, tw)"
                  :title="twAccessFor(ind, tw).hint"
                >
                  <div
                    v-if="!twAccessFor(ind, tw).canOpen"
                    class="uk-tw-lock-cell"
                    role="img"
                    :aria-label="twAccessFor(ind, tw).hint"
                  >
                    <IconLock :size="17" stroke-width="2" />
                  </div>
                  <div v-else class="uk-tw-val">
                    <b
                      class="uk-tw-num"
                      :class="{
                        'uk-tw-num--empty': ind.twRealisasi[tw] === '—',
                      }"
                      >{{ ind.twRealisasi[tw] }}</b
                    >
                    <div class="uk-pb-track" aria-hidden="true">
                      <i
                        class="uk-pb"
                        :style="{
                          width: `${Math.min(100, Math.max(0, ind.twPct[tw] ?? 0))}%`,
                        }"
                      />
                    </div>
                    <div
                      v-if="
                        ind.twRealisasi[tw] !== '—' &&
                        (ind.twPct[tw] != null || ind.twPctRenstra[tw] != null)
                      "
                      class="uk-tw-pct"
                    >
                      <span v-if="ind.twPct[tw] != null" class="uk-tw-pct-line"
                        >{{ ind.twPct[tw] }}% PK</span
                      >
                      <span
                        v-if="ind.twPctRenstra[tw] != null"
                        class="uk-tw-pct-line uk-tw-pct-line--rs"
                      >
                        {{ ind.twPctRenstra[tw] }}% Renstra
                      </span>
                    </div>
                  </div>
                </td>
                <td class="uk-td-act">
                  <button
                    type="button"
                    class="uk-btn-laporan"
                    :class="{
                      'uk-btn-laporan--readonly':
                        laporanInputLockLevel(ind) !== 'open',
                    }"
                    :title="laporanButtonTitle(ind)"
                    @click="openPanel(ind.rowKey)"
                  >
                    <IconFileText :size="15" stroke-width="2" />
                    {{ laporanButtonLabel(ind) }}
                  </button>
                </td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </section>

    <!-- Pilih triwulan -->
    <section v-else-if="view === 'panel' && activeInd" class="uk-panel">
      <nav class="uk-flow" aria-label="Langkah">
        <button
          v-if="!embeddedAdmin"
          type="button"
          class="uk-flow-link"
          @click="closePanel"
        >
          Rekapan
        </button>
        <IconChevronRight
          v-if="!embeddedAdmin"
          class="uk-flow-sep"
          :size="14"
          aria-hidden="true"
        />
        <span class="uk-flow-here">Pilih triwulan</span>
      </nav>
      <div class="uk-context">
        <p class="uk-context-line">
          <span
            class="uk-layer-tag"
            :class="`uk-layer-tag--${levelMeta.layerTag}`"
            >Sasaran</span
          >
          <span class="uk-sk-pill">{{ activeInd.kode }}</span>
          <span class="uk-context-muted">{{ activeInd.sasaranTitle }}</span>
        </p>
        <h2 class="uk-context-ik">
          <span class="uk-layer-tag uk-layer-tag--ik">Indikator</span>
          <span class="uk-ik-pill uk-ik-pill--lg">{{ activeInd.kodeIk }}</span>
          {{ activeInd.indikatorLabel }}
        </h2>
        <dl class="uk-targets">
          <div>
            <dt>Renstra</dt>
            <dd>{{ activeInd.targetRenstra }}</dd>
          </div>
          <div>
            <dt>Target PK</dt>
            <dd>{{ activeInd.targetPk }}</dd>
          </div>
        </dl>
      </div>
      <div class="uk-tw-pick">
        <header class="uk-tw-pick__head">
          <h3 class="uk-tw-pick__title">Laporan per Triwulan</h3>
          <p class="uk-tw-pick__desc">
            Susun laporan kinerja unit Anda, atau lihat riwayat perubahan
            laporan sebelum masuk ke formulir.
          </p>
        </header>
        <div class="uk-tw-table-wrap">
          <table class="uk-tw-table" aria-label="Triwulan laporan">
            <colgroup>
              <col class="uk-tw-col-tw" />
              <col class="uk-tw-col-status" />
              <col class="uk-tw-col-act" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col" class="uk-tw-th uk-tw-th-tw">Triwulan</th>
                <th scope="col" class="uk-tw-th uk-tw-th-status">Status</th>
                <th scope="col" class="uk-tw-th uk-tw-th-act">Aksi</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="tw in twOrder"
                :key="tw"
                class="uk-tw-row"
                :class="{
                  'uk-tw-row--locked': !twAccessFor(activeInd, tw).canOpen,
                  'uk-tw-row--live':
                    twAccessFor(activeInd, tw).phase === 'dibuka',
                  'uk-tw-row--period-active':
                    activeTw === tw && twAccessFor(activeInd, tw).canOpen,
                }"
              >
                <td class="uk-tw-td">
                  <div class="uk-tw-row-tw">
                    <span
                      class="uk-tw-ordinal"
                      :class="{
                        'uk-tw-ordinal--live':
                          twAccessFor(activeInd, tw).phase === 'dibuka',
                      }"
                      aria-hidden="true"
                      >{{ twShort[tw] }}</span
                    >
                    <span class="uk-tw-row-label">{{
                      pemantauanTwLabel[tw]
                    }}</span>
                  </div>
                </td>
                <td class="uk-tw-td uk-tw-td-status">
                  <div class="uk-tw-status-cell">
                    <template v-if="!twAccessFor(activeInd, tw).canOpen">
                      <span
                        class="uk-tw-status-pill uk-tw-status-pill--locked"
                        :title="twAccessFor(activeInd, tw).hint"
                      >
                        <IconLock
                          :size="13"
                          stroke-width="2.25"
                          aria-hidden="true"
                        />
                        {{ twLockShortLabel(activeInd, tw) }}
                      </span>
                    </template>
                    <template v-else>
                      <span
                        class="uk-tw-status-pill"
                        :class="`uk-tw-status-pill--${activeInd.twTone[tw]}`"
                      >
                        {{ activeInd.twStatusLabel[tw] }}
                      </span>
                      <p v-if="activeInd.twCatatan[tw]" class="uk-tw-row-note">
                        {{ activeInd.twCatatan[tw] }}
                      </p>
                    </template>
                  </div>
                </td>
                <td class="uk-tw-td uk-tw-td-act">
                  <div class="uk-tw-act">
                    <button
                      type="button"
                      class="uk-btn-isi"
                      :disabled="!twAccessFor(activeInd, tw).canOpen"
                      :title="
                        twAccessFor(activeInd, tw).canOpen
                          ? 'Isi laporan'
                          : twAccessFor(activeInd, tw).hint
                      "
                      @click="openForm(tw)"
                    >
                      <IconPencil
                        :size="15"
                        stroke-width="2"
                        aria-hidden="true"
                      />
                      <span class="uk-btn-isi-txt">Isi laporan</span>
                    </button>
                    <button
                      type="button"
                      class="uk-btn-info"
                      title="Riwayat pengajuan (termasuk yang ditolak)"
                      @click="openRiwayatModal(tw)"
                    >
                      <IconInfoCircle
                        :size="17"
                        stroke-width="2"
                        aria-hidden="true"
                      />
                      <span class="uk-sr">Riwayat pengajuan</span>
                    </button>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- Form triwulan -->
    <section
      v-else-if="view === 'form' && activeInd && selectedTw"
      class="uk-panel"
    >
      <nav class="uk-flow" aria-label="Langkah">
        <button
          v-if="embeddedAdmin"
          type="button"
          class="uk-flow-link"
          @click="$emit('wizard-back')"
        >
          Ubah konteks
        </button>
        <template v-else>
          <button type="button" class="uk-flow-link" @click="closePanel">
            Rekapan
          </button>
          <IconChevronRight class="uk-flow-sep" :size="14" aria-hidden="true" />
          <button type="button" class="uk-flow-link" @click="closeForm">
            Triwulan
          </button>
          <IconChevronRight class="uk-flow-sep" :size="14" aria-hidden="true" />
        </template>
        <span class="uk-flow-here">{{ pemantauanTwLabel[selectedTw] }}</span>
      </nav>
      <div class="uk-form-head">
        <p class="uk-context-line uk-context-line--tight">
          <span class="uk-ik-pill">{{ activeInd.kodeIk }}</span>
          {{ activeInd.indikatorLabel }}
        </p>
        <div class="uk-form-head-row">
          <h2 class="uk-form-title">{{ pemantauanTwLabel[selectedTw] }}</h2>
          <div class="uk-form-head-actions">
            <span
              class="uk-badge uk-badge--inline"
              :class="`uk-badge--${formStatusTone}`"
              >{{ formStatusLabel }}</span
            >
            <button
              type="button"
              class="uk-btn-info uk-btn-info--form"
              title="Riwayat pengajuan (termasuk yang ditolak)"
              @click="openRiwayatModal(selectedTw)"
            >
              <IconInfoCircle :size="18" stroke-width="2" aria-hidden="true" />
              <span class="uk-sr">Riwayat pengajuan</span>
            </button>
          </div>
        </div>
      </div>
      <Alert
        v-if="laporanServerSync === 'syncing'"
        variant="info"
        title="Sedang menyimpan…"
        message="Laporan sedang disimpan ke sistem. Mohon tunggu sebentar."
      />
      <Alert
        v-else-if="laporanServerSync === 'synced' && levelLaporanServerReady"
        variant="success"
        title="Tersimpan di sistem"
        message="Laporan Anda sudah tersimpan. Verifikator dan perangkat lain dapat melihatnya setelah halaman dimuat ulang."
      />
      <Alert
        v-else-if="
          laporanServerSync === 'error' &&
          activeLaporan?.status &&
          activeLaporan.status !== 'draft'
        "
        variant="critical"
        title="Laporan belum tersimpan di sistem"
        message="Terjadi gangguan saat menyimpan. Data Anda masih aman di perangkat ini. Silakan simpan atau ajukan ulang beberapa saat lagi. Jika masih gagal, hubungi admin."
      />
      <Alert
        v-else-if="showLaporanSyncCaution"
        variant="caution"
        :title="laporanSyncCautionTitle"
        :message="laporanSyncCautionMessage"
      />
      <p
        v-if="activeLaporan?.catatanVerifikator"
        class="uk-form-note uk-form-note--warn"
        role="status"
      >
        Catatan verifikator: {{ activeLaporan.catatanVerifikator }}
      </p>
      <p v-else-if="formAccessHint" class="uk-form-note" role="status">
        {{ formAccessHint }}
      </p>

      <div class="uk-grid uk-grid--capaian">
        <div class="uk-field">
          <label class="uk-label"
            >Capaian indikator <span class="req">*</span></label
          >
          <p :id="capaianInputHintId" class="uk-field-hint">
            {{ capaianInputGuidance }}
          </p>
          <input
            v-model="activeForm.realisasi"
            type="text"
            inputmode="decimal"
            autocomplete="off"
            class="uk-input"
            :disabled="!canEditForm"
            :aria-describedby="capaianInputHintId"
          />
        </div>
        <div class="uk-field">
          <label class="uk-label">Terhadap Target PK</label>
          <p class="uk-read">{{ capaianFormDisplayPk }}</p>
          <p class="uk-field-hint uk-field-hint--tight">
            Persentase dihitung otomatis dari capaian ÷ target PK.
          </p>
        </div>
        <div class="uk-field">
          <label class="uk-label">Terhadap Target Renstra</label>
          <p class="uk-read">{{ capaianFormDisplayRenstra }}</p>
          <p class="uk-field-hint uk-field-hint--tight">
            Persentase dihitung otomatis dari capaian ÷ target Renstra.
          </p>
        </div>
        <div class="uk-field uk-field--wide">
          <label class="uk-label"
            >Kertas kerja / link referensi <span class="req">*</span></label
          >
          <input
            v-model="activeForm.linkReferensi"
            type="url"
            class="uk-input"
            :disabled="!canEditForm"
            placeholder="https://..."
          />
        </div>
      </div>

      <div v-if="selectedTw !== 'IV'" class="uk-block">
        <p class="uk-block-title">Analisa triwulan</p>
        <div class="uk-stack">
          <div class="uk-field uk-field--wide">
            <label class="uk-label">
              Analisa pencapaian <span class="req">*</span>
            </label>
            <textarea
              v-model="activeForm.analisaPencapaian"
              rows="3"
              class="uk-input"
              :class="{ 'uk-input--warn': analisaFieldWarn.analisaPencapaian }"
              :maxlength="PEMANTAUAN_ANALISIS_TW4_MAX_CHARS"
              :disabled="!canEditForm"
            />
            <div class="uk-analisis-foot">
              <span class="uk-analisis-min"
                >Minimal {{ PEMANTAUAN_ANALISIS_TW4_MIN_CHARS }} karakter</span
              >
              <span
                class="uk-analisis-count tabular-nums"
                :class="analisaTriwulanCountClass(activeForm.analisaPencapaian)"
              >
                {{ analisaTriwulanCharLen(activeForm.analisaPencapaian) }} /
                {{ PEMANTAUAN_ANALISIS_TW4_MAX_CHARS }}
              </span>
            </div>
          </div>
          <div class="uk-field uk-field--wide">
            <label class="uk-label">
              Analisa permasalahan <span class="req">*</span>
            </label>
            <textarea
              v-model="activeForm.analisaPermasalahan"
              rows="3"
              class="uk-input"
              :class="{
                'uk-input--warn': analisaFieldWarn.analisaPermasalahan,
              }"
              :maxlength="PEMANTAUAN_ANALISIS_TW4_MAX_CHARS"
              :disabled="!canEditForm"
            />
            <div class="uk-analisis-foot">
              <span class="uk-analisis-min"
                >Minimal {{ PEMANTAUAN_ANALISIS_TW4_MIN_CHARS }} karakter</span
              >
              <span
                class="uk-analisis-count tabular-nums"
                :class="
                  analisaTriwulanCountClass(activeForm.analisaPermasalahan)
                "
              >
                {{ analisaTriwulanCharLen(activeForm.analisaPermasalahan) }} /
                {{ PEMANTAUAN_ANALISIS_TW4_MAX_CHARS }}
              </span>
            </div>
          </div>
          <div class="uk-field uk-field--wide">
            <label class="uk-label">
              Rencana tindak lanjut <span class="req">*</span>
            </label>
            <textarea
              v-model="activeForm.rencanaTindakLanjut"
              rows="3"
              class="uk-input"
              :class="{
                'uk-input--warn': analisaFieldWarn.rencanaTindakLanjut,
              }"
              :maxlength="PEMANTAUAN_ANALISIS_TW4_MAX_CHARS"
              :disabled="!canEditForm"
              placeholder="Langkah perbaikan / follow-up triwulan berikutnya…"
            />
            <div class="uk-analisis-foot">
              <span class="uk-analisis-min"
                >Minimal {{ PEMANTAUAN_ANALISIS_TW4_MIN_CHARS }} karakter</span
              >
              <span
                class="uk-analisis-count tabular-nums"
                :class="
                  analisaTriwulanCountClass(activeForm.rencanaTindakLanjut)
                "
              >
                {{ analisaTriwulanCharLen(activeForm.rencanaTindakLanjut) }} /
                {{ PEMANTAUAN_ANALISIS_TW4_MAX_CHARS }}
              </span>
            </div>
          </div>
        </div>
      </div>

      <div v-if="levelMeta.showRencanaAksi" class="uk-ra">
        <p class="uk-ra-title">Capaian rencana aksi</p>
        <p v-if="raLoadError" class="uk-ra-empty">{{ raLoadError }}</p>
        <p v-else-if="raPending || !raPaketReady" class="uk-ra-empty">
          Memuat rencana aksi yang disetujui...
        </p>
        <table class="uk-ra-table">
          <thead>
            <tr>
              <th class="uk-ra-w-no">No</th>
              <th>Aktivitas</th>
              <th>Keterangan kegiatan / aktivitas</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="(line, idx) in activeForm.capaianAksi" :key="line.id">
              <td class="tabular-nums uk-ra-w-no">{{ idx + 1 }}</td>
              <td class="uk-akt-cell">{{ aktivitasDisplay(line.uraian) }}</td>
              <td>
                <textarea
                  v-model="line.capaian"
                  rows="2"
                  class="uk-input uk-input--sm"
                  :disabled="!canEditForm"
                  placeholder="Realisasi / keterangan aktivitas"
                />
              </td>
            </tr>
            <tr v-if="!activeForm.capaianAksi.length">
              <td colspan="3" class="uk-ra-empty">
                Belum ada aktivitas dari perencanaan.
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="selectedTw === 'IV'" class="uk-analisis-tahunan">
        <p class="uk-block-title">Analisis capaian kinerja</p>
        <ol class="uk-analisis-list">
          <li
            v-for="(label, idx) in analisisTw4Labels"
            :key="idx"
            class="uk-analisis-item"
          >
            <span class="uk-analisis-n">{{ idx + 1 }}</span>
            <div class="uk-analisis-body">
              <label class="uk-label uk-label--plain">{{ label }}</label>
              <textarea
                v-model="activeForm.analisisCapaianKinerja[idx]"
                rows="4"
                class="uk-input"
                :class="{
                  'uk-input--warn':
                    analisisTw4FieldWarn[idx] || analisisTw4CountWarn(idx),
                }"
                :maxlength="PEMANTAUAN_ANALISIS_TW4_MAX_CHARS"
                :disabled="!canEditForm"
              />
              <div class="uk-analisis-foot">
                <span class="uk-analisis-min"
                  >Minimal
                  {{ PEMANTAUAN_ANALISIS_TW4_MIN_CHARS }} karakter</span
                >
                <span
                  class="uk-analisis-count tabular-nums"
                  :class="analisisTw4CountClass(idx)"
                >
                  {{ analisisTw4CharLen(idx) }} /
                  {{ PEMANTAUAN_ANALISIS_TW4_MAX_CHARS }}
                </span>
              </div>
            </div>
          </li>
          <li class="uk-analisis-item uk-analisis-item--usulan">
            <span class="uk-analisis-n">8</span>
            <div class="uk-analisis-body">
              <label class="uk-label uk-label--plain">{{
                usulanTargetLabel
              }}</label>
              <div class="uk-usulan-grid">
                <div class="uk-field">
                  <label class="uk-label"
                    >Angka usulan {{ tahunBerikut }}</label
                  >
                  <p class="uk-field-hint uk-field-hint--tight">
                    {{ PEMANTAUAN_ANGKA_DESIMAL_HINT }}
                  </p>
                  <input
                    v-model="activeForm.usulanTargetTahunDepan"
                    type="text"
                    inputmode="decimal"
                    autocomplete="off"
                    class="uk-input"
                    :disabled="!canEditForm"
                  />
                </div>
                <div class="uk-field">
                  <label class="uk-label">Alasan / keterangan</label>
                  <textarea
                    v-model="activeForm.usulanTargetAlasan"
                    rows="3"
                    class="uk-input"
                    :disabled="!canEditForm"
                  />
                </div>
              </div>
            </div>
          </li>
        </ol>
      </div>

      <div v-if="selectedTw === 'IV'" class="uk-rtl">
        <p class="uk-rtl-title">Rencana tindak lanjut</p>
        <div class="uk-field uk-field--wide">
          <label class="uk-label">
            Uraian rencana tindak lanjut <span class="req">*</span>
          </label>
          <textarea
            v-model="activeForm.rencanaTindakLanjut"
            rows="4"
            class="uk-input"
            :class="{ 'uk-input--warn': rencanaTw4FieldWarn }"
            :maxlength="PEMANTAUAN_ANALISIS_TW4_MAX_CHARS"
            :disabled="!canEditForm"
            placeholder="Langkah perbaikan / tindak lanjut untuk tahun berikutnya…"
          />
          <div class="uk-analisis-foot">
            <span class="uk-analisis-min"
              >Minimal {{ PEMANTAUAN_ANALISIS_TW4_MIN_CHARS }} karakter</span
            >
            <span
              class="uk-analisis-count tabular-nums"
              :class="analisaTriwulanCountClass(activeForm.rencanaTindakLanjut)"
            >
              {{ analisaTriwulanCharLen(activeForm.rencanaTindakLanjut) }} /
              {{ PEMANTAUAN_ANALISIS_TW4_MAX_CHARS }}
            </span>
          </div>
        </div>
      </div>

      <footer v-if="canEditForm" class="uk-foot">
        <button
          type="button"
          class="uk-btn uk-btn--ghost"
          :disabled="submittingLaporan"
          @click="saveDraft(activeInd)"
        >
          Simpan draft
        </button>
        <button
          type="button"
          class="uk-btn uk-btn--primary"
          :disabled="submittingLaporan"
          @click="kirimLaporan(activeInd)"
        >
          {{ submittingLaporan ? "Mengajukan…" : "Ajukan laporan" }}
        </button>
      </footer>
      <p v-else class="uk-readonly-foot">Hanya baca</p>
    </section>

    <Teleport to="body">
      <div
        v-if="riwayatModalTw && activeInd"
        class="uk-riwayat-overlay"
        role="dialog"
        aria-modal="true"
        :aria-label="`Riwayat pengajuan ${pemantauanTwLabel[riwayatModalTw]}`"
        @click.self="onRiwayatOverlayClick"
      >
        <div class="uk-riwayat-dialog">
          <header class="uk-riwayat-dialog__head">
            <div>
              <h3 class="uk-riwayat-dialog__title">Riwayat pengajuan</h3>
              <p class="uk-riwayat-dialog__sub">
                {{ pemantauanTwLabel[riwayatModalTw] }} ·
                {{ activeInd.kodeIk }} · {{ activeInd.indikatorLabel }}
              </p>
            </div>
            <button
              type="button"
              class="uk-riwayat-dialog__close"
              @click="closeRiwayatModal"
            >
              Tutup
            </button>
          </header>
          <div class="uk-riwayat-dialog__body">
            <PemantauanLaporanRiwayatPanel
              embedded
              @versi-detail-open="riwayatVersiDetailOpen = $event"
              :tahun="Number(tahun)"
              :triwulan="riwayatModalTw"
              :tw-label="pemantauanTwLabel[riwayatModalTw]"
              :unit-kerja-id="unitKerjaId"
              :unit-label="unitName"
              :level="integrationLevel"
              :record-id="activeInd.recordId"
              :indikator-label="`${activeInd.kodeIk} · ${activeInd.indikatorLabel}`"
              :local-entries="modalRiwayatEntries"
              :refresh-token="riwayatServerRefresh"
            />
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref, watch } from "vue";
import {
  IconCalendarEvent,
  IconCalendarStats,
  IconChevronRight,
  IconFileText,
  IconInfoCircle,
  IconLock,
  IconPencil,
  IconTarget,
} from "@tabler/icons-vue";
import { usePemantauanTriwulanAccess } from "~/composables/usePemantauanTriwulanAccess";
import { useVerifikatorLevelInputAccess } from "~/composables/useVerifikatorLevelInputAccess";
import UnitInputLockBanner from "@/components/unit/UnitInputLockBanner.vue";
import Alert from "@/components/UI/UiAlert.vue";
import { unitInputAccessKey } from "@/utils/verifikatorInputAccessKeys";
import {
  resolveUnitInputLockLevel,
  unitInputLockIndikatorHint,
  type UnitInputLockLevel,
} from "@/utils/unitInputLockDisplay";
import {
  buildUnitPemantauanIndicators,
  resolveUnitPemantauanPk,
  type UnitPemantauanIndicatorRow,
} from "@/utils/buildUnitPemantauanIndicators";
import {
  UNIT_PEMANTAUAN_LEVEL,
  type UnitPemantauanLevel,
} from "@/utils/unitPemantauanLevelConfig";
import FilterDropdown from "@/components/FilterDropdown.vue";
import { useAuthUser } from "~/composables/useAuthUser";
import { getRenstraDefaultYear } from "@/utils/masterSasaranDisplay";
import { useRenstraPeriodScope } from "@/composables/useRenstraPeriodScope";
import {
  computeCapaianPct,
  getLevelLaporan,
  saveLevelLaporan,
  syncLevelLaporanToBackendAsync,
  type LaporanTriwulan,
  type LevelLaporanCapaianLine,
} from "@/utils/kinerjaIntegrationStore";
import { useKinerjaIntegrationSync } from "~/composables/useKinerjaIntegrationSync";
import {
  parsePemantauanOptionalInput,
  pemantauanCapaianInputGuidance,
  PEMANTAUAN_ANGKA_DESIMAL_HINT,
} from "@/utils/pemantauanDisplay";
import { hydrateLevelLaporanFromServer } from "@/utils/levelLaporanApi";
import {
  laporanSyncKey,
  useLaporanSyncState,
} from "@/utils/levelLaporanSyncStatus";
import {
  capaianAksiFromPerencanaan,
  groupBySasaranKey,
  PEMANTAUAN_TW_LABEL,
  PEMANTAUAN_TW_ORDER,
  pemantauanLaporanStatusLabel,
  pemantauanLaporanStatusTone,
} from "@/utils/unitPemantauanTriwulan";
import {
  emptyAnalisisTw4Payload,
  PEMANTAUAN_ANALISIS_TW4_LABELS,
  PEMANTAUAN_ANALISIS_TW4_MAX_CHARS,
  PEMANTAUAN_ANALISIS_TW4_MIN_CHARS,
  PEMANTAUAN_USULAN_TARGET_LABEL,
  validatePemantauanAnalisaTriwulan,
  validatePemantauanAnalisisTw4,
  validatePemantauanRencanaTindakLanjut,
} from "@/utils/pemantauanAnalisisTw4";
import {
  rencanaAksiApiUrl,
  scopedRencanaAksiQuery,
} from "@/utils/rencanaAksiApiQuery";
import { useToast } from "#imports";
import {
  formatRiwayatWaktu,
  synthesizeRiwayatFromLaporan,
  type LevelLaporanRiwayatEntry,
} from "@/utils/laporanRiwayat";
import PemantauanLaporanRiwayatPanel from "@/components/pemantauan/PemantauanLaporanRiwayatPanel.vue";
import { hydrateKegiatanPkFromApi } from "@/utils/kegiatanPkUsulanApi";
import { hydrateProgramPkFromApi } from "@/utils/programPkUsulanApi";
import { hydrateStrategisPkFromApi } from "@/utils/strategisPkUsulanApi";
import {
  hydrateRaPaketFromApi,
  raPaketAnchorIndikatorId,
  type RaPaketUsulanApiRow,
} from "@/utils/raPaketUsulanApi";

const props = withDefaults(
  defineProps<{
    level?: UnitPemantauanLevel;
    delegateUnitKerjaId?: number | null;
    delegateUnitLabel?: string;
    embeddedAdmin?: boolean;
    superAdminActor?: boolean;
    initialTahun?: number | null;
    initialIndicatorId?: number | null;
    initialTriwulan?: LaporanTriwulan | null;
  }>(),
  { level: "kegiatan", embeddedAdmin: false, superAdminActor: false },
);

const emit = defineEmits<{ "wizard-back": []; submitted: [] }>();

const levelMeta = computed(() => UNIT_PEMANTAUAN_LEVEL[props.level]);
const integrationLevel = computed(() => levelMeta.value.integrationLevel);

type IndicatorModel = UnitPemantauanIndicatorRow;

type FormState = {
  realisasi: string;
  linkReferensi: string;
  analisaPencapaian: string;
  analisaPermasalahan: string;
  rencanaTindakLanjut: string;
  analisisCapaianKinerja: string[];
  usulanTargetTahunDepan: string;
  usulanTargetAlasan: string;
  capaianAksi: LevelLaporanCapaianLine[];
};

const toast = useToast();
const { authUser } = useAuthUser();
const unitName = computed(() => {
  const delegated = String(props.delegateUnitLabel ?? "").trim();
  if (delegated) return delegated;
  return String(authUser.value?.unit_kerja || "").trim();
});
const tahun = ref(
  props.initialTahun != null && Number.isFinite(props.initialTahun)
    ? Number(props.initialTahun)
    : getRenstraDefaultYear(),
);
const { yearOptions, canMutateRenstraData } = useRenstraPeriodScope();
const twOrder = PEMANTAUAN_TW_ORDER;
const pemantauanTwLabel = PEMANTAUAN_TW_LABEL;
const twShort: Record<LaporanTriwulan, string> = {
  I: "TW 1",
  II: "TW 2",
  III: "TW 3",
  IV: "TW 4",
};
const analisisTw4Labels = PEMANTAUAN_ANALISIS_TW4_LABELS;
const usulanTargetLabel = PEMANTAUAN_USULAN_TARGET_LABEL;

const selectedRowKey = ref<string | null>(null);
const selectedTw = ref<LaporanTriwulan | null>(null);
const view = computed(() => {
  if (!selectedRowKey.value) return "rekap";
  if (!selectedTw.value) return "panel";
  return "form";
});

const integrationRev = ref(0);
const riwayatServerRefresh = ref(0);
const riwayatModalTw = ref<LaporanTriwulan | null>(null);
/** Rekapan pengajuan (Lihat isi) terbuka di atas dialog riwayat */
const riwayatVersiDetailOpen = ref(false);
const submittingLaporan = ref(false);
const analisaSubmitWarn = ref(false);
const analisisTw4SubmitWarn = ref(false);

const raApiRaw = ref<unknown>([]);
const raPaketRows = ref<RaPaketUsulanApiRow[]>([]);
const raPaketReady = ref(false);
const raPending = ref(false);
const raLoadError = ref("");
const { activeTw, twAccess } = usePemantauanTriwulanAccess(
  integrationLevel.value,
  tahun,
);

const laporanInputScopeKey = computed(
  () => `laporan-${props.level}-${tahun.value}`,
);
const {
  allRowsOpen,
  isUnitInputOpen,
  isIndikatorInputOpen,
  reloadInputAccess,
} = useVerifikatorLevelInputAccess(laporanInputScopeKey);

function laporanInputLockLevel(ind: IndicatorModel): UnitInputLockLevel {
  if (props.superAdminActor) return "open";
  void integrationRev.value;
  const unitKey = unitInputAccessKey(unitKerjaId.value, unitName.value);
  return resolveUnitInputLockLevel({
    globalOpen: allRowsOpen.value,
    unitOpen: isUnitInputOpen(unitKey),
    indikatorOpen: isIndikatorInputOpen(
      unitKerjaId.value,
      unitName.value,
      ind.recordId,
      ind.rowKey,
    ),
  });
}

function laporanButtonLabel(ind: IndicatorModel): string {
  return laporanInputLockLevel(ind) === "open"
    ? "Isi laporan"
    : "Lihat laporan";
}

function laporanButtonTitle(ind: IndicatorModel): string {
  const lock = laporanInputLockLevel(ind);
  if (lock === "open") return "Buka pengisian laporan";
  return unitInputLockIndikatorHint(lock, "generic");
}

const activeTwShort = computed(() =>
  activeTw.value ? twShort[activeTw.value] : "",
);

const activeTwChip = computed(() => {
  if (!activeTw.value) return "";
  return `${twShort[activeTw.value]} · aktif`;
});

const rekapMeta = computed(() => {
  if (loading.value || !indicators.value.length) return "";
  const nIk = indicators.value.length;
  const nSk = sasaranGroups.value.length;
  return `${nIk} indikator · ${nSk} sasaran · ${tahun.value}`;
});

const unitKerjaId = computed((): number | null => {
  const delegated = props.delegateUnitKerjaId;
  if (
    delegated != null &&
    Number.isFinite(Number(delegated)) &&
    Number(delegated) > 0
  ) {
    return Number(delegated);
  }
  const u = authUser.value;
  if (u?.unit_kerja_id != null && Number.isFinite(Number(u.unit_kerja_id))) {
    return Number(u.unit_kerja_id);
  }
  for (const r of u?.roles ?? []) {
    if (r.unit_kerja_id != null && Number.isFinite(Number(r.unit_kerja_id))) {
      return Number(r.unit_kerja_id);
    }
  }
  return null;
});

const masterRaw = ref<unknown>([]);
const loading = ref(false);
/** false = API kinerja_level_laporan tidak ada (backend/migrasi belum siap). */
const levelLaporanServerReady = ref(true);

async function probeLaporanServer() {
  const y = Number(tahun.value);
  if (!Number.isFinite(y)) return;
  try {
    const n = await hydrateLevelLaporanFromServer({
      tahun: y,
      level: integrationLevel.value,
      unitKerjaId: unitKerjaId.value,
    });
    levelLaporanServerReady.value = n !== -2;
  } catch {
    levelLaporanServerReady.value = false;
  }
}

async function loadMaster() {
  loading.value = true;
  try {
    const cfg = levelMeta.value;
    const uid = unitKerjaId.value;
    if (uid != null && cfg.masterUnitApi) {
      try {
        const scoped = await $fetch<unknown>(cfg.masterUnitApi(uid));
        if (unwrapList(scoped).length) {
          masterRaw.value = scoped;
          return;
        }
      } catch {
        /* fallback */
      }
    }
    masterRaw.value = await $fetch<unknown>(cfg.masterListApi);
  } catch {
    masterRaw.value = [];
  } finally {
    loading.value = false;
  }
}

async function syncIntegrationFromApi() {
  const y = Number(tahun.value);
  const uid = unitKerjaId.value;
  if (!Number.isFinite(y)) return;
  raPaketReady.value = false;
  raPaketRows.value = [];
  try {
    if (props.level === "strategis") {
      await hydrateStrategisPkFromApi({ tahun: y, unitKerjaId: uid });
    } else if (props.level === "program") {
      await hydrateProgramPkFromApi({ tahun: y, unitKerjaId: uid });
    } else {
      await hydrateKegiatanPkFromApi({ tahun: y, unitKerjaId: uid });
    }
    const packages = await hydrateRaPaketFromApi({
      tahun: y,
      unitKerjaId: uid ?? undefined,
    });
    if (y !== Number(tahun.value) || uid !== unitKerjaId.value) return;
    raPaketRows.value = packages;
    raPaketReady.value = true;
    integrationRev.value++;
  } catch (error) {
    console.error("Gagal memuat data integrasi pemantauan:", error);
    toast.error(
      "Gagal memuat pemantauan",
      "Data perencanaan belum dapat disinkronkan. Muat ulang halaman.",
    );
  }
}

async function refreshPemantauanData() {
  await Promise.all([
    loadMaster(),
    syncIntegrationFromApi(),
    probeLaporanServer(),
  ]);
}

onMounted(() => void refreshPemantauanData());
watch(tahun, () => void refreshPemantauanData());
watch(
  () => props.level,
  () => void refreshPemantauanData(),
);

useKinerjaIntegrationSync(() => {
  integrationRev.value++;
  void reloadInputAccess();
  const rk = selectedRowKey.value;
  const tw = selectedTw.value;
  if (rk && tw) {
    ensureForm(rk, tw);
    const ind = activeInd.value;
    const f = forms[formStorageKey(rk, tw)];
    if (ind && f) {
      const y = Number(tahun.value);
      const lap = getLevelLaporan(integrationLevel.value, ind.recordId, y, tw);
      if (formHasUnsavedDraft(f, lap)) return;
    }
  }
  syncActiveForm();
});

const forms = reactive<Record<string, FormState>>({});

function unwrapList(raw: unknown): Record<string, unknown>[] {
  if (Array.isArray(raw)) return raw as Record<string, unknown>[];
  if (
    raw &&
    typeof raw === "object" &&
    Array.isArray((raw as { data?: unknown }).data)
  ) {
    return (raw as { data: Record<string, unknown>[] }).data;
  }
  return [];
}

const indicators = computed((): IndicatorModel[] => {
  void integrationRev.value;
  return buildUnitPemantauanIndicators(
    props.level,
    masterRaw.value,
    tahun.value,
    unitName.value.toLowerCase(),
    unitKerjaId.value,
  );
});

const sasaranGroups = computed(() => {
  const grouped = groupBySasaranKey(indicators.value);
  return grouped.map((g) => {
    const first = g.items[0];
    return {
      sasaranKey: g.sasaranKey,
      kode: first?.kode ?? "SK",
      sasaranTitle: first?.sasaranTitle ?? levelMeta.value.title,
      items: g.items,
    };
  });
});

const activeInd = computed(() =>
  selectedRowKey.value
    ? (indicators.value.find((i) => i.rowKey === selectedRowKey.value) ?? null)
    : null,
);

let raRequestId = 0;
watch(
  [
    () => props.level,
    unitKerjaId,
    tahun,
    () => activeInd.value?.indikatorKinerjaId,
    () => activeInd.value?.recordId,
    selectedTw,
  ],
  async () => {
    const requestId = ++raRequestId;
    raApiRaw.value = [];
    raLoadError.value = "";
    const ind = activeInd.value;
    const uid = unitKerjaId.value;
    const y = Number(tahun.value);
    const indicatorId = Number(ind?.indikatorKinerjaId ?? ind?.recordId ?? 0);
    if (!ind || !selectedTw.value) {
      raPending.value = false;
      return;
    }
    if (!(uid && uid > 0 && indicatorId > 0 && Number.isFinite(y))) {
      raPending.value = false;
      raLoadError.value =
        "Unit, indikator, atau tahun belum tersedia; rencana aksi tidak dapat dimuat.";
      return;
    }
    const level = props.level;
    const urlForYear = (year: number) =>
      rencanaAksiApiUrl(
        scopedRencanaAksiQuery({
          planningLevel: level,
          unitKerjaId: uid,
          tahun: year,
          indikatorStrategisId: level === "strategis" ? indicatorId : null,
          indikatorProgramId: level === "program" ? indicatorId : null,
          indikatorKinerjaId: level === "kegiatan" ? indicatorId : null,
        }),
      );
    raPending.value = true;
    try {
      const current = await $fetch<unknown>(urlForYear(y));
      if (requestId !== raRequestId) return;
      raApiRaw.value = current;
    } catch (error) {
      if (requestId !== raRequestId) return;
      console.error("Gagal memuat rencana aksi pemantauan:", error);
      raLoadError.value =
        "Gagal memuat rencana aksi dari server. Muat ulang halaman.";
    } finally {
      if (requestId === raRequestId) raPending.value = false;
    }
  },
  { immediate: true },
);

const activeRaApproved = computed(() => {
  const ind = activeInd.value;
  const uid = unitKerjaId.value;
  const indicatorId = Number(ind?.indikatorKinerjaId ?? ind?.recordId ?? 0);
  return (
    raPaketReady.value &&
    !!uid &&
    indicatorId > 0 &&
    raPaketRows.value.some(
      (row) =>
        row.planningLevel === props.level &&
        Number(row.unitKerjaId) === uid &&
        Number(row.tahun) === Number(tahun.value) &&
        raPaketAnchorIndikatorId(row) === indicatorId &&
        row.status === "approved",
    )
  );
});

function formStorageKey(rowKey: string, tw: LaporanTriwulan) {
  return `${rowKey}::${tw}`;
}

function defaultFormState(): FormState {
  return {
    realisasi: "",
    linkReferensi: "",
    analisaPencapaian: "",
    analisaPermasalahan: "",
    rencanaTindakLanjut: "",
    analisisCapaianKinerja: emptyAnalisisTw4Payload(),
    usulanTargetTahunDepan: "",
    usulanTargetAlasan: "",
    capaianAksi: [],
  };
}

function ensureForm(rowKey: string, tw: LaporanTriwulan) {
  const key = formStorageKey(rowKey, tw);
  if (!forms[key]) forms[key] = defaultFormState();
}

const activeForm = computed((): FormState => {
  const rk = selectedRowKey.value;
  const tw = selectedTw.value;
  if (!rk || !tw) {
    if (!forms.__idle__) forms.__idle__ = defaultFormState();
    return forms.__idle__!;
  }
  ensureForm(rk, tw);
  return forms[formStorageKey(rk, tw)]!;
});

const analisaFieldWarn = computed(() => {
  if (selectedTw.value === "IV") {
    return {
      analisaPencapaian: false,
      analisaPermasalahan: false,
      rencanaTindakLanjut: false,
    };
  }
  const min = PEMANTAUAN_ANALISIS_TW4_MIN_CHARS;
  const f = activeForm.value;
  const fieldWarn = (text: string) => {
    const len = text.trim().length;
    if (analisaSubmitWarn.value) return len < min;
    return len > 0 && len < min;
  };
  return {
    analisaPencapaian: fieldWarn(f.analisaPencapaian),
    analisaPermasalahan: fieldWarn(f.analisaPermasalahan),
    rencanaTindakLanjut: fieldWarn(f.rencanaTindakLanjut),
  };
});

function analisaTriwulanCharLen(text: string): number {
  return String(text ?? "").trim().length;
}

function analisaTriwulanCountClass(text: string): string {
  const len = analisaTriwulanCharLen(text);
  const min = PEMANTAUAN_ANALISIS_TW4_MIN_CHARS;
  if (len >= min) return "uk-analisis-count--ok";
  if (len > 0) return "uk-analisis-count--warn";
  return "";
}

const analisisTw4FieldWarn = computed(() => {
  const min = PEMANTAUAN_ANALISIS_TW4_MIN_CHARS;
  if (!analisisTw4SubmitWarn.value || selectedTw.value !== "IV") {
    return activeForm.value.analisisCapaianKinerja.map(() => false);
  }
  return activeForm.value.analisisCapaianKinerja.map((s) => {
    const len = s.trim().length;
    return len > 0 && len < min;
  });
});

function analisisTw4CharLen(idx: number): number {
  return (activeForm.value.analisisCapaianKinerja[idx] ?? "").trim().length;
}

function analisisTw4CountWarn(idx: number): boolean {
  const len = analisisTw4CharLen(idx);
  const min = PEMANTAUAN_ANALISIS_TW4_MIN_CHARS;
  return len > 0 && len < min;
}

function analisisTw4CountClass(idx: number): string {
  const len = analisisTw4CharLen(idx);
  const min = PEMANTAUAN_ANALISIS_TW4_MIN_CHARS;
  if (len >= min) return "uk-analisis-count--ok";
  if (len > 0) return "uk-analisis-count--warn";
  return "";
}

const rencanaTw4FieldWarn = computed(() => {
  if (selectedTw.value !== "IV") return false;
  const min = PEMANTAUAN_ANALISIS_TW4_MIN_CHARS;
  const len = analisaTriwulanCharLen(activeForm.value.rencanaTindakLanjut);
  if (analisisTw4SubmitWarn.value) return len < min;
  return len > 0 && len < min;
});

function aktivitasFromSources(
  recordId: number | string,
  indikatorKinerjaId: number | null,
  y: number,
  lap?: ReturnType<typeof getLevelLaporan> | null,
): LevelLaporanCapaianLine[] {
  if (!levelMeta.value.showRencanaAksi) return lap?.capaianAksi ?? [];
  return capaianAksiFromPerencanaan(raApiRaw.value, {
    level: props.level,
    indikatorId: Number(indikatorKinerjaId ?? recordId),
    unitKerjaId: Number(unitKerjaId.value ?? 0),
    tahun: y,
    approved: activeRaApproved.value,
    saved: lap?.capaianAksi,
  });
}

function mergeCapaianAksiDraft(
  incoming: LevelLaporanCapaianLine[],
  previous: LevelLaporanCapaianLine[],
): LevelLaporanCapaianLine[] {
  const prevById = new Map(previous.map((l) => [l.id, l.capaian]));
  return incoming.map((line) => {
    const draft = prevById.get(line.id) ?? line.capaian;
    return { ...line, capaian: draft };
  });
}

function formHasUnsavedDraft(
  f: FormState,
  lap: ReturnType<typeof getLevelLaporan> | null | undefined,
): boolean {
  const lapR = lap?.realisasi != null ? String(lap.realisasi).trim() : "";
  if (f.realisasi.trim() !== lapR) return true;

  const lapLink = (lap?.linkReferensi ?? "").trim();
  if (f.linkReferensi.trim() !== lapLink) return true;

  if (selectedTw.value !== "IV") {
    const ap = (lap?.analisaPencapaian ?? "").trim();
    const am = (lap?.analisaPermasalahan ?? "").trim();
    const rtl = (lap?.rencanaTindakLanjut ?? "").trim();
    if (f.analisaPencapaian.trim() !== ap) return true;
    if (f.analisaPermasalahan.trim() !== am) return true;
    if (f.rencanaTindakLanjut.trim() !== rtl) return true;
  } else {
    const lapUsulan =
      lap?.usulanTargetTahunDepan != null
        ? String(lap.usulanTargetTahunDepan).trim()
        : "";
    if (f.usulanTargetTahunDepan.trim() !== lapUsulan) return true;
    if (f.usulanTargetAlasan.trim() !== (lap?.usulanTargetAlasan ?? "").trim())
      return true;
    const savedAnalisis = lap?.analisisCapaianKinerja ?? [];
    if (
      f.analisisCapaianKinerja.some(
        (s, i) => s.trim() !== (savedAnalisis[i] ?? "").trim(),
      )
    ) {
      return true;
    }
    const rtl = (lap?.rencanaTindakLanjut ?? "").trim();
    if (f.rencanaTindakLanjut.trim() !== rtl) return true;
  }

  const savedAksi = lap?.capaianAksi ?? [];
  for (const line of f.capaianAksi) {
    const t = line.capaian.trim();
    const saved = savedAksi.find((s) => s.id === line.id);
    const savedT = (saved?.capaian ?? "").trim();
    if (t !== savedT) return true;
  }
  for (const saved of savedAksi) {
    const inForm = f.capaianAksi.find((l) => l.id === saved.id);
    if (!inForm && saved.capaian.trim()) return true;
  }

  return false;
}

function syncActiveForm(options?: { force?: boolean }) {
  const rk = selectedRowKey.value;
  const tw = selectedTw.value;
  const ind = activeInd.value;
  if (!rk || !tw || !ind) return;
  const y = Number(tahun.value);
  ensureForm(rk, tw);
  const lap = getLevelLaporan(integrationLevel.value, ind.recordId, y, tw);
  const f = forms[formStorageKey(rk, tw)]!;
  if (!options?.force && formHasUnsavedDraft(f, lap)) {
    return;
  }
  f.realisasi = lap?.realisasi != null ? String(lap.realisasi) : "";
  f.linkReferensi = lap?.linkReferensi || "";
  f.analisaPencapaian = lap?.analisaPencapaian ?? "";
  f.analisaPermasalahan = lap?.analisaPermasalahan ?? "";
  f.rencanaTindakLanjut = lap?.rencanaTindakLanjut ?? "";
  const savedAnalisis = lap?.analisisCapaianKinerja;
  f.analisisCapaianKinerja =
    savedAnalisis?.length === analisisTw4Labels.length
      ? [...savedAnalisis]
      : emptyAnalisisTw4Payload();
  f.usulanTargetTahunDepan =
    lap?.usulanTargetTahunDepan != null
      ? String(lap.usulanTargetTahunDepan)
      : "";
  f.usulanTargetAlasan = lap?.usulanTargetAlasan ?? "";
  const nextAksi = aktivitasFromSources(
    ind.recordId,
    ind.indikatorKinerjaId,
    y,
    lap,
  );
  f.capaianAksi = options?.force
    ? nextAksi
    : mergeCapaianAksiDraft(nextAksi, f.capaianAksi);
}

watch(
  [selectedRowKey, selectedTw, tahun],
  () => syncActiveForm({ force: true }),
  { immediate: true },
);
watch([raApiRaw, activeRaApproved, raPending, raPaketReady], () => {
  if (raPending.value || !raPaketReady.value || raLoadError.value) return;
  const ind = activeInd.value;
  const tw = selectedTw.value;
  if (!ind || !tw) return;
  const form = forms[formStorageKey(ind.rowKey, tw)];
  if (!form) return;
  const y = Number(tahun.value);
  const lap = getLevelLaporan(integrationLevel.value, ind.recordId, y, tw);
  form.capaianAksi = mergeCapaianAksiDraft(
    aktivitasFromSources(ind.recordId, ind.indikatorKinerjaId, y, lap),
    form.capaianAksi,
  );
});

const activeLaporan = computed(() => {
  if (!activeInd.value || !selectedTw.value) return null;
  const y = Number(tahun.value);
  return getLevelLaporan(
    integrationLevel.value,
    activeInd.value.recordId,
    y,
    selectedTw.value,
  );
});

const activeLaporanSyncKey = computed(() => {
  if (!activeInd.value || !selectedTw.value) return "";
  return laporanSyncKey(
    integrationLevel.value,
    activeInd.value.recordId,
    Number(tahun.value),
    selectedTw.value,
  );
});
const laporanServerSync = useLaporanSyncState(activeLaporanSyncKey);

watch(
  () =>
    [
      activeLaporanSyncKey.value,
      activeLaporan.value?.status,
      activeLaporan.value?.updatedAt,
    ] as const,
  () => {
    const lap = activeLaporan.value;
    if (!lap || lap.status === "draft") return;
    void syncLevelLaporanToBackendAsync(lap);
  },
);

const showLaporanSyncCaution = computed(() => {
  if (
    laporanServerSync.value === "synced" ||
    laporanServerSync.value === "syncing"
  )
    return false;
  if (!levelLaporanServerReady.value) return true;
  const st = activeLaporan.value?.status ?? "draft";
  return st === "draft";
});

const laporanSyncCautionTitle = computed(() =>
  levelLaporanServerReady.value
    ? "Draft hanya di browser ini"
    : "Server laporan belum siap",
);

const laporanSyncCautionMessage = computed(() => {
  if (!levelLaporanServerReady.value) {
    return "Backend atau tabel kinerja_level_laporan belum aktif. Pengisian hanya tersimpan di browser ini sampai server uji siap (port 8081 + migrasi DB).";
  }
  return "Status draft disimpan di browser ini. Klik «Ajukan laporan» untuk mengirim ke database agar verifikator dan browser lain bisa melihat.";
});

const formStatusLabel = computed(() =>
  pemantauanLaporanStatusLabel(activeLaporan.value?.status),
);
const formStatusTone = computed(() =>
  pemantauanLaporanStatusTone(
    activeLaporan.value?.status,
    activeLaporan.value?.realisasi != null,
  ),
);

function lapStatusFor(recordId: number | string, tw: LaporanTriwulan) {
  const y = Number(tahun.value);
  return (
    getLevelLaporan(integrationLevel.value, recordId, y, tw)?.status ?? null
  );
}

function laporanFor(recordId: number | string, tw: LaporanTriwulan) {
  const y = Number(tahun.value);
  return getLevelLaporan(integrationLevel.value, recordId, y, tw);
}

function laporanRiwayatEntries(
  recordId: number | string,
  tw: LaporanTriwulan,
): LevelLaporanRiwayatEntry[] {
  const lap = laporanFor(recordId, tw);
  if (!lap) return [];
  if (lap.riwayat?.length) return lap.riwayat;
  return synthesizeRiwayatFromLaporan(lap);
}

const modalRiwayatEntries = computed(() => {
  if (!activeInd.value || !riwayatModalTw.value) return [];
  return laporanRiwayatEntries(activeInd.value.recordId, riwayatModalTw.value);
});

function openRiwayatModal(tw: LaporanTriwulan) {
  riwayatVersiDetailOpen.value = false;
  riwayatModalTw.value = tw;
}

function closeRiwayatModal() {
  riwayatVersiDetailOpen.value = false;
  riwayatModalTw.value = null;
}

function onRiwayatOverlayClick() {
  if (riwayatVersiDetailOpen.value) return;
  closeRiwayatModal();
}

type RekapMasukanItem = {
  key: string;
  rowKey: string;
  kodeIk: string;
  indikatorLabel: string;
  tw: LaporanTriwulan;
  twLabel: string;
  text: string;
};

const rekapMasukanItems = computed((): RekapMasukanItem[] => {
  void integrationRev.value;
  const out: RekapMasukanItem[] = [];
  for (const ind of indicators.value) {
    for (const tw of twOrder) {
      const text = ind.twCatatan[tw]?.trim();
      if (!text || ind.twTone[tw] !== "rejected") continue;
      out.push({
        key: `${ind.rowKey}::${tw}`,
        rowKey: ind.rowKey,
        kodeIk: ind.kodeIk,
        indikatorLabel: ind.indikatorLabel,
        tw,
        twLabel: twShort[tw],
        text,
      });
    }
  }
  return out;
});

function openMasukanItem(item: RekapMasukanItem) {
  openPanel(item.rowKey);
}

function twLockShortLabel(ind: IndicatorModel, tw: LaporanTriwulan): string {
  const hint = twAccessFor(ind, tw).hint;
  if (hint.includes("dikunci verifikator")) return "Dikunci verifikator";
  if (hint.includes("belum dibuka")) return "Belum dibuka";
  return "Tidak dapat diisi";
}

function twCellClass(ind: IndicatorModel, tw: LaporanTriwulan) {
  const a = twAccessFor(ind, tw);
  if (!a.canOpen) return "uk-td-tw--locked";
  if (a.phase === "dibuka") return "uk-td-tw--live";
  return "uk-td-tw--archive";
}

function twAccessFor(ind: IndicatorModel, tw: LaporanTriwulan) {
  void integrationRev.value;
  void tahun.value;
  const base = twAccess(tw, lapStatusFor(ind.recordId, tw));
  if (props.superAdminActor) {
    return {
      ...base,
      canOpen: true,
      canEdit: true,
      readOnly: false,
      phase: base.phase === "ditutup" ? "dibuka" : base.phase,
      hint: "Super Admin — input atas nama unit.",
    };
  }
  const lock = laporanInputLockLevel(ind);
  if (lock === "open") return base;
  const lockHint =
    unitInputLockIndikatorHint(lock, "generic") || "Input dikunci verifikator.";
  return {
    ...base,
    canEdit: false,
    readOnly: base.canOpen,
    hint: lockHint,
  };
}

const formAccess = computed(() => {
  if (!activeInd.value || !selectedTw.value) return null;
  return twAccessFor(activeInd.value, selectedTw.value);
});

const formAccessHint = computed(() => formAccess.value?.hint ?? "");

const canEditForm = computed(
  () =>
    canMutateRenstraData.value &&
    formAccess.value?.canEdit === true &&
    raPaketReady.value &&
    !raPending.value &&
    !raLoadError.value,
);

const tahunBerikut = computed(() => Number(tahun.value) + 1);

const capaianInputHintId = "pemantauan-capaian-input-hint";

const capaianInputGuidance = computed(() => {
  const ind = activeInd.value;
  if (!ind) return pemantauanCapaianInputGuidance({});
  return pemantauanCapaianInputGuidance({
    satuan: ind.satuanDisplay,
    targetPk: ind.targetPk,
  });
});

function capaianPctDisplay(
  target: number | null,
  realisasiRaw: string,
): string {
  const num = parsePemantauanOptionalInput(realisasiRaw);
  const pct = computeCapaianPct(target, num);
  return pct != null ? `${pct}%` : "—";
}

const capaianFormDisplayPk = computed(() => {
  if (!activeInd.value) return "—";
  return capaianPctDisplay(
    activeInd.value.targetPkNum,
    activeForm.value.realisasi,
  );
});

const capaianFormDisplayRenstra = computed(() => {
  if (!activeInd.value) return "—";
  return capaianPctDisplay(
    activeInd.value.targetRenstraNum,
    activeForm.value.realisasi,
  );
});

function aktivitasDisplay(uraian: string): string {
  return uraian
    .replace(/\s*\(\s*ACC\s*\)\s*/gi, " ")
    .replace(/\s+ACC\s*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

function openPanel(rowKey: string) {
  selectedRowKey.value = rowKey;
  selectedTw.value = null;
}

function closePanel() {
  closeRiwayatModal();
  selectedRowKey.value = null;
  selectedTw.value = null;
}

function openForm(tw: LaporanTriwulan) {
  const ind = activeInd.value;
  if (!ind) return;
  const acc = twAccessFor(ind, tw);
  if (!acc.canOpen) {
    toast.info("Triwulan tertutup", acc.hint || "Belum dibuka verifikator.");
    return;
  }
  selectedTw.value = tw;
  syncActiveForm({ force: true });
}

function closeForm() {
  selectedTw.value = null;
}

function persist(ind: IndicatorModel, status: "draft" | "proposed") {
  if (!selectedTw.value) return false;
  if (!twAccessFor(ind, selectedTw.value).canEdit) {
    toast.info(
      "Tidak dapat mengubah",
      formAccessHint.value || "Triwulan hanya baca.",
    );
    return false;
  }
  const tw = selectedTw.value;
  const f = forms[formStorageKey(ind.rowKey, tw)]!;
  const y = Number(tahun.value);
  const pk = resolveUnitPemantauanPk(
    props.level,
    ind.recordId,
    y,
    unitKerjaId.value,
  );
  if (!pk?.targetDisetujui) return false;

  const realisasi = parsePemantauanOptionalInput(f.realisasi);
  const analisisRows = f.analisisCapaianKinerja.map((s) => s.trim());
  const usulanNum = parsePemantauanOptionalInput(f.usulanTargetTahunDepan);

  const narasiMode = status === "proposed" ? "proposed" : "draft";
  if (tw === "IV") {
    const analisisCheck = validatePemantauanAnalisisTw4(
      analisisRows,
      narasiMode,
    );
    if (!analisisCheck.ok) {
      analisisTw4SubmitWarn.value = true;
      toast.error("Analisis capaian kinerja", analisisCheck.message);
      return false;
    }
    const rtlCheck = validatePemantauanRencanaTindakLanjut(
      f.rencanaTindakLanjut,
      narasiMode,
    );
    if (!rtlCheck.ok) {
      analisisTw4SubmitWarn.value = true;
      toast.error("Rencana tindak lanjut", rtlCheck.message);
      return false;
    }
  } else {
    const analisaCheck = validatePemantauanAnalisaTriwulan(
      {
        analisaPencapaian: f.analisaPencapaian,
        analisaPermasalahan: f.analisaPermasalahan,
        rencanaTindakLanjut: f.rencanaTindakLanjut,
      },
      narasiMode,
    );
    if (!analisaCheck.ok) {
      analisaSubmitWarn.value = true;
      toast.error("Analisa triwulan", analisaCheck.message);
      return false;
    }
  }

  if (status === "proposed") {
    if (realisasi == null) {
      toast.error("Capaian", "Isi capaian indikator (angka).");
      return false;
    }
    if (!f.linkReferensi.trim()) {
      toast.error("Kertas kerja", "Isi kertas kerja / link referensi.");
      return false;
    }
    if (tw === "IV") {
      if (usulanNum == null) {
        toast.error("Usulan target", `Isi usulan target tahun ${y + 1}.`);
        return false;
      }
      if (!f.usulanTargetAlasan.trim()) {
        toast.error(
          "Usulan target",
          "Isi alasan usulan target tahun berikutnya.",
        );
        return false;
      }
    }
  }

  const analisaLegacy =
    tw === "IV"
      ? analisisRows
          .map((text, i) => `${i + 1}. ${analisisTw4Labels[i]}\n${text}`)
          .concat([
            `8. ${usulanTargetLabel}\nUsulan ${y + 1}: ${usulanNum ?? "—"}\n${f.usulanTargetAlasan.trim()}`,
          ])
          .join("\n\n") +
        (f.rencanaTindakLanjut.trim()
          ? `\n\nRencana tindak lanjut\n${f.rencanaTindakLanjut.trim()}`
          : "")
      : [f.analisaPencapaian, f.analisaPermasalahan, f.rencanaTindakLanjut]
          .map((s) => s.trim())
          .filter(Boolean)
          .join("\n\n");

  const existing = getLevelLaporan(integrationLevel.value, ind.recordId, y, tw);

  const mergedRecord = {
    level: integrationLevel.value,
    recordId: ind.recordId,
    rowKey: ind.rowKey,
    tahun: y,
    triwulan: tw,
    unitKerja: unitName.value || props.delegateUnitLabel || "Unit Kerja",
    targetPkDisetujui: pk.targetDisetujui,
    targetRenstra: ind.targetRenstraNum,
    kodeIndikator: ind.kodeIk,
    namaIndikator: ind.indikatorLabel,
    realisasi,
    linkReferensi: f.linkReferensi.trim(),
    analisa: analisaLegacy,
    analisaPencapaian: tw === "IV" ? "" : f.analisaPencapaian.trim(),
    analisaPermasalahan: tw === "IV" ? "" : f.analisaPermasalahan.trim(),
    rencanaTindakLanjut: f.rencanaTindakLanjut.trim(),
    analisisCapaianKinerja: tw === "IV" ? analisisRows : undefined,
    usulanTargetTahunDepan: tw === "IV" ? usulanNum : undefined,
    usulanTargetAlasan: tw === "IV" ? f.usulanTargetAlasan.trim() : undefined,
    capaianAksi: f.capaianAksi.map((l) => ({
      ...l,
      capaian: l.capaian.trim(),
    })),
    status,
    catatanVerifikator: existing?.catatanVerifikator,
    updatedAt: new Date().toISOString(),
  };
  if (status === "draft") {
    saveLevelLaporan(mergedRecord, {
      riwayatActor: props.superAdminActor ? "sistem" : "unit",
    });
    integrationRev.value++;
  }
  analisaSubmitWarn.value = false;
  analisisTw4SubmitWarn.value = false;
  return mergedRecord;
}

function saveDraft(ind: IndicatorModel) {
  analisaSubmitWarn.value = false;
  analisisTw4SubmitWarn.value = false;
  if (persist(ind, "draft"))
    toast.info(
      "Draft tersimpan di browser",
      "Laporan belum tersinkron ke server.",
    );
}

async function kirimLaporan(ind: IndicatorModel) {
  if (submittingLaporan.value) return;
  submittingLaporan.value = true;
  try {
    const lap = persist(ind, "proposed");
    if (!lap) return;
    const ok = await syncLevelLaporanToBackendAsync(lap);
    if (!ok) {
      const previous = getLevelLaporan(
        lap.level,
        lap.recordId,
        lap.tahun,
        lap.triwulan,
      );
      saveLevelLaporan(
        { ...lap, status: previous?.status ?? "draft" },
        {
          riwayatActor: props.superAdminActor ? "sistem" : "unit",
          sync: false,
        },
      );
      integrationRev.value++;
      toast.warn(
        "Pengajuan belum terkonfirmasi",
        "Isian tersimpan di browser. Periksa koneksi server dan status laporan sebelum mencoba lagi.",
      );
      return;
    }
    saveLevelLaporan(lap, {
      riwayatActor: props.superAdminActor ? "sistem" : "unit",
      sync: false,
    });
    integrationRev.value++;
    toast.success(
      "Laporan berhasil diajukan",
      "Tersimpan di server — siap untuk diverifikasi.",
    );
    riwayatServerRefresh.value += 1;
    if (props.embeddedAdmin) emit("submitted");
    else closeForm();
  } finally {
    submittingLaporan.value = false;
  }
}

function findIndicatorByFocusId(id: number): IndicatorModel | null {
  if (!(id > 0)) return null;
  return (
    indicators.value.find(
      (row) =>
        Number(row.indikatorKinerjaId) === id ||
        Number(row.recordId) === id ||
        String(row.recordId).startsWith(`${id}@`),
    ) ?? null
  );
}

function applyEmbeddedFocus() {
  if (!props.embeddedAdmin) return;
  const focusId = props.initialIndicatorId;
  const tw = props.initialTriwulan;
  if (!focusId || !tw) return;
  const ind = findIndicatorByFocusId(focusId);
  if (!ind) return;
  selectedRowKey.value = ind.rowKey;
  if (!props.initialTriwulan) {
    selectedTw.value = null;
    return;
  }
  selectedTw.value = tw;
  syncActiveForm({ force: true });
}

watch(
  [
    indicators,
    loading,
    () => props.initialIndicatorId,
    () => props.initialTriwulan,
  ],
  () => {
    if (loading.value) return;
    applyEmbeddedFocus();
  },
);
</script>

<style scoped>
.uk-sa-delegate-bar {
  margin: 0 0.15rem;
  padding: 0.65rem 0.9rem;
  border-radius: 0.5rem;
  border: 1px solid #c7dcf0;
  background: #f0f7fc;
  font-size: 0.8125rem;
  color: #334155;
}
.uk-page-hero {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 1rem;
  align-items: center;
  padding: 1rem 1.125rem;
  margin: 0 0.15rem;
  background: linear-gradient(135deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 55%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
  border-radius: 0.75rem;
}
.uk-hero-main {
  min-width: 0;
  flex: 1;
}
.uk-title {
  margin: 0;
  font-size: 1.375rem;
  font-weight: 800;
  color: var(--sv-brand-900, #0e3359);
}
.uk-hero-meta {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
}
.uk-hero-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.uk-tw-chip {
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.65rem;
  border-radius: 999px;
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
  border: 1px solid var(--sv-brand-200, #a8c9e0);
}
.uk-panel {
  background: #fff;
  border: 1px solid #e2e5ec;
  border-radius: 10px;
  padding: 1rem 1.1rem;
}
.uk-panel--table {
  padding: 0;
  overflow: hidden;
}
.uk-panel--table .uk-panel-head {
  padding: 0.85rem 1.1rem;
  border-bottom: 1px solid #e2e5ec;
}
.uk-panel--table .uk-table-wrap {
  margin-top: 0;
}
.uk-panel-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.65rem;
}
.uk-panel-title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
}
.uk-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem 0.75rem;
  margin: 0;
  padding: 0;
  list-style: none;
}
.uk-legend-item {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
}
.uk-legend-item--live {
  color: var(--sv-brand-700, #2457d6);
}
.uk-legend-lock {
  display: inline-flex;
  color: #d97706;
}
.uk-legend-bar {
  display: inline-block;
  width: 1.75rem;
  height: 4px;
  border-radius: 4px;
  background: #e2e5ec;
  overflow: hidden;
}
.uk-legend-bar i {
  display: block;
  width: 55%;
  height: 100%;
  background: var(--sv-brand-600, #2457d6);
  border-radius: 4px;
}
.uk-table-wrap {
  overflow-x: auto;
}
.uk-main-table {
  width: 100%;
  min-width: 720px;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.uk-th,
.uk-td-ind,
.uk-td-num,
.uk-td-act {
  border-bottom: 1px solid #e2e8f0;
  padding: 0.55rem 0.45rem;
  text-align: left;
  vertical-align: top;
}
.uk-main-table thead tr {
  background: #f8fafc;
}
.uk-th {
  font-size: 0.75rem;
  font-weight: 600;
  text-transform: none;
  color: #6b7385;
  background: transparent;
  border-bottom: 1px solid #e2e5ec;
  padding-top: 0.65rem;
  padding-bottom: 0.65rem;
}
.uk-th-tw--live {
  color: var(--sv-brand-700, #2457d6);
  background: color-mix(in srgb, var(--sv-brand-600, #2457d6) 8%, #f8fafc);
}
.uk-th-kode {
  width: 5.5rem;
}
.uk-th-ind {
  min-width: 12rem;
}
.uk-th-num {
  text-align: right;
  white-space: nowrap;
}
.uk-td-num {
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.uk-th-tw,
.uk-td-tw {
  text-align: center;
  vertical-align: middle;
  min-width: 4.75rem;
}
.uk-td-tw {
  border-bottom: 1px solid #e2e5ec;
  padding: 0.5rem 0.35rem;
}
.uk-td-tw--locked {
  background: #f6f7f9;
}
.uk-td-tw--archive {
  background: #fafbfc;
}
.uk-td-tw--live {
  background: color-mix(in srgb, var(--sv-brand-600, #2457d6) 6%, #fff);
  box-shadow: inset 0 0 0 1px
    color-mix(in srgb, var(--sv-brand-600, #2457d6) 14%, transparent);
}
.uk-tw-lock-cell {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 2.25rem;
  color: #d97706;
}
.uk-tw-val {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.2rem;
  min-width: 3.25rem;
  margin: 0 auto;
}
.uk-tw-num {
  font-size: 0.875rem;
  font-weight: 700;
  color: #1d2330;
  line-height: 1.2;
}
.uk-td-tw--archive .uk-tw-num {
  color: #475569;
  font-weight: 600;
}
.uk-tw-num--empty {
  font-weight: 600;
  color: #9aa1b0;
}
.uk-tr-sas td {
  padding: 0.6rem 0.75rem;
  border-bottom: 1px solid #dbeafe;
  background: linear-gradient(90deg, #eff6ff 0%, #f8fafc 100%);
}
.uk-sas-row {
  display: flex;
  align-items: flex-start;
  gap: 0.55rem;
}
.uk-sas-icon {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 0.45rem;
  color: var(--sv-brand-700, #2457d6);
  background: #fff;
  border: 1px solid #bfdbfe;
}
.uk-sas-body {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem 0.5rem;
  min-width: 0;
}
.uk-sas-title {
  font-size: 0.8125rem;
  font-weight: 700;
  color: #0f172a;
  line-height: 1.35;
}
.uk-sk-pill {
  display: inline-block;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #1e40af;
  background: #dbeafe;
  padding: 0.15rem 0.45rem;
  border-radius: 0.35rem;
}
.uk-layer-tag {
  display: inline-block;
  font-size: 0.5625rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  padding: 0.12rem 0.35rem;
  border-radius: 0.25rem;
}
.uk-layer-tag--ss {
  color: #92400e;
  background: #fffbeb;
  border-color: #fcd34d;
}
.uk-layer-tag--sp {
  color: #4c1d95;
  background: #f5f3ff;
  border-color: #c4b5fd;
}
.uk-layer-tag--sk {
  color: #1e40af;
  background: #bfdbfe;
}
.uk-layer-tag--ik {
  color: #0e7490;
  background: #cffafe;
}
.uk-tr-ind td {
  background: #fff;
}
.uk-tr-ind .uk-td-ind {
  border-left: 3px solid #e0f2fe;
  padding-left: 0.65rem;
}
.uk-ik-pill {
  display: inline-block;
  padding: 0.12rem 0.45rem;
  border-radius: 0.35rem;
  background: #e0f2fe;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #0c4a6e;
  font-variant-numeric: tabular-nums;
}
.uk-ik-pill--lg {
  margin-right: 0.35rem;
  vertical-align: middle;
}
.uk-ind-name {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #0f172a;
  line-height: 1.4;
}
.uk-td-kode {
  vertical-align: top;
}
.uk-form-note {
  margin: 0 0 1rem;
  padding: 0.55rem 0.75rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
  font-size: 0.8125rem;
  color: #475569;
}
.uk-form-note--warn {
  border-color: #fecaca;
  background: #fef2f2;
  color: #991b1b;
}
.uk-block {
  margin: 1rem 0 0;
  padding-top: 0.25rem;
}
.uk-block-hint {
  margin: 0 0 0.65rem;
  font-size: 0.75rem;
  color: #64748b;
  line-height: 1.45;
}
.uk-field-hint {
  margin: 0 0 0.4rem;
  font-size: 0.75rem;
  color: #64748b;
  line-height: 1.45;
  white-space: pre-line;
}
.uk-field-hint--tight {
  margin-top: 0.35rem;
  margin-bottom: 0;
}
.uk-input--warn {
  border-color: #f87171;
  box-shadow: 0 0 0 1px #fecaca;
}
.uk-block-title {
  margin: 0 0 0.65rem;
  font-size: 0.875rem;
  font-weight: 800;
  color: #0f172a;
}
.uk-stack {
  display: flex;
  flex-direction: column;
  gap: 0.65rem;
}
.uk-label--plain {
  text-transform: none;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
  line-height: 1.35;
}
.uk-akt-cell {
  font-size: 0.8125rem;
  line-height: 1.35;
  color: #334155;
  max-width: 16rem;
}
.uk-ra-w-no {
  width: 2.25rem;
}
.uk-ra-empty {
  text-align: center;
  color: #94a3b8;
  font-size: 0.8125rem;
  padding: 0.75rem;
}
.uk-analisis-tahunan {
  margin-top: 1.25rem;
  padding-top: 1rem;
  border-top: 1px solid #e2e8f0;
}
.uk-analisis-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.85rem;
}
.uk-analisis-item {
  display: grid;
  grid-template-columns: 1.75rem 1fr;
  gap: 0.5rem 0.65rem;
  align-items: start;
}
.uk-analisis-n {
  font-weight: 800;
  color: var(--sv-brand-700, #2457d6);
  font-size: 0.875rem;
  padding-top: 0.15rem;
}
.uk-analisis-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  margin-top: 0.35rem;
}
.uk-analisis-min {
  font-size: 0.6875rem;
  color: #94a3b8;
}
.uk-analisis-count {
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
}
.uk-analisis-count--warn {
  color: #b45309;
}
.uk-analisis-count--ok {
  color: #15803d;
}
.uk-usulan-grid {
  display: grid;
  grid-template-columns: minmax(0, 10rem) 1fr;
  gap: 0.65rem 0.85rem;
  margin-top: 0.35rem;
}
@media (max-width: 640px) {
  .uk-usulan-grid {
    grid-template-columns: 1fr;
  }
}
.uk-ref-warn {
  margin: 0.45rem 0 0;
  font-size: 0.75rem;
  color: #b45309;
  line-height: 1.35;
}
.uk-readonly-foot {
  margin: 1rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
  font-style: italic;
}
.uk-tw-card:disabled,
.uk-tw-card--locked {
  background: #f6f7f9;
  border-color: #e2e5ec;
  color: #9aa1b0;
  cursor: not-allowed;
}
.uk-tw-card--locked b {
  color: #9aa1b0;
}
.uk-tw-lock-line {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  color: #d97706;
  font-weight: 600;
}
.uk-tw-card--live:not(:disabled) {
  border-color: var(--sv-brand-600, #2457d6);
  box-shadow: 0 0 0 1px
    color-mix(in srgb, var(--sv-brand-600, #2457d6) 28%, transparent);
}
.uk-tw-card--archive:not(:disabled) {
  background: #fafbfc;
}
.uk-badge--current {
  background: #dbeafe;
  color: #1d4ed8;
}
.uk-pb-track {
  display: block;
  height: 4px;
  width: 100%;
  max-width: 3.25rem;
  background: #e2e5ec;
  border-radius: 4px;
  overflow: hidden;
}
.uk-pb {
  display: block;
  height: 100%;
  min-width: 0;
  background: var(--sv-brand-600, #2457d6);
  border-radius: 4px;
}
.uk-td-tw--archive .uk-pb {
  opacity: 0.75;
}
.uk-tw-pct {
  display: flex;
  flex-direction: column;
  gap: 0.05rem;
  margin-top: 0.2rem;
  max-width: 3.5rem;
}
.uk-tw-pct-line {
  font-size: 0.5625rem;
  line-height: 1.2;
  font-weight: 600;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}
.uk-tw-pct-line--rs {
  color: #94a3b8;
  font-weight: 500;
}
.uk-flow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem 0.35rem;
  margin-bottom: 0.85rem;
  font-size: 0.75rem;
}
.uk-flow-link {
  border: none;
  background: none;
  padding: 0.2rem 0.35rem;
  border-radius: 0.35rem;
  font: inherit;
  font-weight: 600;
  color: var(--sv-brand-700, #2663a3);
  cursor: pointer;
}
.uk-flow-link:hover {
  background: #eff6ff;
}
.uk-flow-sep {
  color: #cbd5e1;
  flex-shrink: 0;
}
.uk-flow-here {
  font-weight: 800;
  color: #0f172a;
  padding: 0.2rem 0.35rem;
}
.uk-context {
  margin-bottom: 1rem;
  padding: 0.85rem 1rem;
  border-radius: 0.65rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}
.uk-context-line {
  margin: 0 0 0.5rem;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.8125rem;
}
.uk-context-line--tight {
  margin-bottom: 0.35rem;
  color: #475569;
}
.uk-context-muted {
  color: #64748b;
}
.uk-context-ik {
  margin: 0 0 0.65rem;
  font-size: 1rem;
  font-weight: 800;
  line-height: 1.35;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.4rem;
}
.uk-targets {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.25rem;
  margin: 0;
}
.uk-targets div {
  display: flex;
  align-items: baseline;
  gap: 0.35rem;
}
.uk-targets dt {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #94a3b8;
}
.uk-targets dd {
  margin: 0;
  font-size: 0.875rem;
  font-weight: 800;
  color: #0f172a;
  font-variant-numeric: tabular-nums;
}
.uk-form-head {
  margin-bottom: 0.75rem;
}
.uk-form-head-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
}
.uk-form-head-actions {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
}
.uk-btn-info--form {
  width: 2rem;
  height: 2rem;
}
.uk-btn-laporan {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.3rem;
  padding: 0.38rem 0.65rem;
  font-size: 0.6875rem;
  font-weight: 800;
  color: #fff;
  background: var(--sv-brand-700, #2663a3);
  border: 1px solid var(--sv-brand-700, #2663a3);
  border-radius: 0.45rem;
  cursor: pointer;
  white-space: nowrap;
}
.uk-btn-laporan:hover {
  filter: brightness(1.05);
}
.uk-masukan-bar {
  margin: 0 0.75rem 0.65rem;
  padding: 0.65rem 0.85rem;
  border: 1px solid #fecaca;
  border-radius: 0.5rem;
  background: #fffbeb;
}
.uk-masukan-bar-title {
  margin: 0 0 0.4rem;
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #9a3412;
}
.uk-masukan-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
}
.uk-masukan-item {
  margin: 0;
}
.uk-masukan-go {
  width: 100%;
  text-align: left;
  padding: 0.45rem 0.55rem;
  border: 1px solid #fcd34d;
  border-radius: 0.4rem;
  background: #fff;
  cursor: pointer;
  font: inherit;
  display: grid;
  gap: 0.15rem;
}
.uk-masukan-go:hover {
  background: #fff7ed;
}
.uk-masukan-tw {
  font-size: 0.625rem;
  font-weight: 800;
  color: #b91c1c;
  text-transform: uppercase;
}
.uk-masukan-ik {
  font-size: 0.7rem;
  font-weight: 700;
  color: #0f172a;
}
.uk-masukan-txt {
  font-size: 0.72rem;
  line-height: 1.35;
  color: #334155;
}
.uk-tw-card-note {
  margin: 0.35rem 0 0;
  font-size: 0.68rem;
  line-height: 1.35;
  color: #7f1d1d;
  text-align: left;
  font-weight: 600;
}
.uk-tw-card-riwayat-hint {
  margin: 0.2rem 0 0;
  font-size: 0.62rem;
  color: #64748b;
}
.uk-riwayat {
  margin: 1rem 0 0;
  padding: 0.65rem 0.85rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #f8fafc;
}
.uk-riwayat-list {
  margin: 0.5rem 0 0;
  padding: 0;
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
}
.uk-riwayat-item {
  font-size: 0.75rem;
  border-left: 3px solid #cbd5e1;
  padding-left: 0.5rem;
}
.uk-riwayat-waktu {
  display: block;
  color: #64748b;
  font-size: 0.65rem;
}
.uk-riwayat-label {
  font-weight: 700;
  color: #0f172a;
}
.uk-riwayat-actor {
  margin-left: 0.35rem;
  font-size: 0.65rem;
  color: #475569;
}
.uk-riwayat-catatan {
  .uk-riwayat-archive {
    margin-left: 0.5rem;
    font-size: 0.7rem;
    font-weight: 700;
    color: #1d4ed8;
    text-decoration: none;
  }
  .uk-riwayat-archive:hover {
    text-decoration: underline;
  }
  margin: 0.2rem 0 0;
  color: #334155;
  line-height: 1.35;
}
.uk-form-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 800;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.uk-form-meta {
  margin: 0.35rem 0 1rem;
  font-size: 0.8125rem;
  color: #64748b;
}
.uk-tw-pick {
  margin-top: 1.25rem;
}
.uk-tw-pick__head {
  margin-bottom: 0.75rem;
}
.uk-tw-pick__title {
  margin: 0;
  font-size: 0.9375rem;
  font-weight: 800;
  color: #0f172a;
  letter-spacing: -0.01em;
}
.uk-tw-pick__desc {
  margin: 0.3rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
  line-height: 1.45;
  max-width: 36rem;
}
.uk-tw-table-wrap {
  overflow-x: auto;
  border: 1px solid #dbe3ee;
  border-radius: 0.75rem;
  background: #fff;
  box-shadow: 0 1px 3px rgb(15 23 42 / 0.06);
}
.uk-tw-table {
  width: 100%;
  min-width: 34rem;
  border-collapse: collapse;
  table-layout: fixed;
  font-size: 0.875rem;
}
.uk-tw-col-tw {
  width: 33.33%;
}
.uk-tw-col-status {
  width: 33.34%;
}
.uk-tw-col-act {
  width: 33.33%;
}
.uk-tw-table thead tr {
  background: #1e4f83;
}
.uk-tw-th {
  text-align: center;
  font-size: 0.8125rem;
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
  color: #f1f5f9;
  padding: 0.78rem 0.75rem;
  border: none;
  border-right: 1px solid rgb(255 255 255 / 0.12);
  vertical-align: middle;
  white-space: nowrap;
}
.uk-tw-th:last-child {
  border-right: none;
}
.uk-tw-td {
  padding: 0.78rem 0.75rem;
  border-bottom: 1px solid #eef2f7;
  border-right: 1px solid #f1f5f9;
  text-align: center;
  vertical-align: middle;
}
.uk-tw-td:last-child {
  border-right: none;
}
.uk-tw-td-status {
  text-align: center;
}
.uk-tw-td-act {
  text-align: center;
}
.uk-tw-status-cell {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  margin: 0 auto;
  max-width: 100%;
}
.uk-tw-row:last-child .uk-tw-td {
  border-bottom: none;
}
.uk-tw-row:not(.uk-tw-row--locked):hover .uk-tw-td {
  background: #fafbff;
}
.uk-tw-row--period-active .uk-tw-td {
  background: color-mix(in srgb, var(--sv-brand-600, #2457d6) 5%, #fff);
  box-shadow: inset 0 2px 0 var(--sv-brand-600, #2457d6);
}
.uk-tw-row-tw {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.55rem;
  min-width: 0;
  max-width: 100%;
  margin: 0 auto;
}
.uk-tw-ordinal {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 2rem;
  height: 2rem;
  border-radius: 0.5rem;
  font-size: 0.6875rem;
  font-weight: 800;
  letter-spacing: 0.02em;
  color: #475569;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
}
.uk-tw-ordinal--live {
  color: var(--sv-brand-700, #1d4ed8);
  background: color-mix(in srgb, var(--sv-brand-600, #2457d6) 12%, #fff);
  border-color: color-mix(in srgb, var(--sv-brand-600, #2457d6) 35%, #e2e8f0);
}
.uk-tw-row-label {
  font-weight: 700;
  color: #0f172a;
  letter-spacing: -0.01em;
}
.uk-tw-row--locked .uk-tw-row-label {
  font-weight: 600;
  color: #94a3b8;
}
.uk-tw-row--locked {
  background: #fafbfc;
}
.uk-tw-status-pill {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  max-width: 100%;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.02em;
  padding: 0.3rem 0.6rem;
  border-radius: 0.35rem;
  line-height: 1.2;
}
.uk-tw-status-pill--locked {
  color: #b45309;
  background: #fffbeb;
  border: 1px solid #fde68a;
}
.uk-tw-status-pill--draft,
.uk-tw-status-pill--empty {
  color: #475569;
  background: #f1f5f9;
  border: 1px solid #e2e8f0;
}
.uk-tw-status-pill--proposed {
  color: #1d4ed8;
  background: #eff6ff;
  border: 1px solid #bfdbfe;
}
.uk-tw-status-pill--approved {
  color: #166534;
  background: #f0fdf4;
  border: 1px solid #bbf7d0;
}
.uk-tw-status-pill--rejected {
  color: #991b1b;
  background: #fef2f2;
  border: 1px solid #fecaca;
}
.uk-tw-row-note {
  margin: 0;
  font-size: 0.75rem;
  font-weight: 500;
  color: #64748b;
  line-height: 1.35;
  text-align: center;
  max-width: 14rem;
}
.uk-tw-act {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-wrap: nowrap;
  gap: 0.4rem;
  margin: 0 auto;
}
.uk-btn-isi {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.35rem;
  flex-shrink: 0;
  min-height: 2rem;
  padding: 0 0.75rem;
  border: 1px solid color-mix(in srgb, #16a34a 75%, #0f172a);
  border-radius: 0.45rem;
  font-size: 0.75rem;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;
  color: #fff;
  background: linear-gradient(180deg, #22c55e 0%, #16a34a 100%);
  box-shadow: 0 1px 2px rgb(22 163 74 / 0.35);
  cursor: pointer;
  transition:
    transform 0.12s ease,
    box-shadow 0.12s ease,
    filter 0.12s ease;
}
.uk-btn-isi-txt {
  white-space: nowrap;
}
.uk-btn-isi:hover:not(:disabled) {
  filter: brightness(1.03);
  box-shadow: 0 2px 8px rgb(22 163 74 / 0.28);
}
.uk-btn-isi:active:not(:disabled) {
  transform: translateY(1px);
}
.uk-btn-isi:disabled {
  opacity: 0.42;
  cursor: not-allowed;
  box-shadow: none;
  filter: grayscale(0.15);
}
.uk-btn-info {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border: 1px solid #e2e8f0;
  border-radius: 999px;
  background: #fff;
  color: #64748b;
  cursor: pointer;
  transition:
    border-color 0.12s ease,
    color 0.12s ease,
    background 0.12s ease;
}
.uk-btn-info:hover {
  border-color: color-mix(in srgb, var(--sv-brand-600, #2663a3) 55%, #e2e8f0);
  color: var(--sv-brand-600, #2663a3);
  background: #f8fafc;
}
.uk-sr {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
.uk-riwayat-overlay {
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgb(15 23 42 / 0.45);
}
.uk-riwayat-dialog {
  width: min(100%, 42rem);
  max-height: min(90vh, 40rem);
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 0.75rem;
  box-shadow: 0 25px 50px -12px rgb(0 0 0 / 0.25);
}
.uk-riwayat-dialog__head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.15rem;
  border-bottom: 1px solid #e2e8f0;
}
.uk-riwayat-dialog__title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 800;
}
.uk-riwayat-dialog__sub {
  margin: 0.35rem 0 0;
  font-size: 0.8125rem;
  color: #64748b;
  line-height: 1.35;
}
.uk-riwayat-dialog__close {
  flex-shrink: 0;
  border: none;
  background: #f1f5f9;
  color: #334155;
  font-size: 0.8125rem;
  font-weight: 700;
  padding: 0.4rem 0.75rem;
  border-radius: 0.4rem;
  cursor: pointer;
}
.uk-riwayat-dialog__close:hover {
  background: #e2e8f0;
}
.uk-riwayat-dialog__body {
  padding: 1rem 1.15rem 1.15rem;
  overflow-y: auto;
}
.uk-tw-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
  gap: 0.65rem;
}
.uk-tw-card {
  border: 1px solid #e2e8f0;
  border-radius: 0.65rem;
  padding: 0.75rem;
  text-align: left;
  background: #fff;
  cursor: pointer;
}
.uk-tw-card:hover {
  border-color: var(--sv-brand-600, #2663a3);
}
.uk-tw-cap {
  display: block;
  font-size: 0.75rem;
  color: #64748b;
  margin: 0.35rem 0;
}
.uk-badge {
  display: inline-block;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
}
.uk-badge--draft,
.uk-badge--empty {
  background: #f1f5f9;
  color: #475569;
}
.uk-badge--proposed {
  background: #dbeafe;
  color: #1d4ed8;
}
.uk-badge--approved {
  background: #dcfce7;
  color: #166534;
}
.uk-badge--rejected {
  background: #fee2e2;
  color: #991b1b;
}
.uk-badge--inline {
  text-transform: none;
  font-size: 0.6875rem;
}
.uk-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 0.85rem 1rem;
}
.uk-grid--capaian {
  grid-template-columns: minmax(0, 1.35fr) minmax(0, 0.85fr) minmax(0, 0.85fr);
}
@media (max-width: 900px) {
  .uk-grid--capaian {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 640px) {
  .uk-grid {
    grid-template-columns: 1fr;
  }
}
.uk-field--wide {
  grid-column: 1 / -1;
}
.uk-label {
  display: block;
  font-size: 0.6875rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #64748b;
  margin-bottom: 0.25rem;
}
.uk-field-hint {
  margin: 0.25rem 0 0;
  font-size: 0.6875rem;
  color: #94a3b8;
  white-space: pre-line;
}
.req {
  color: #dc2626;
}
.uk-read {
  font-weight: 700;
  padding: 0.5rem 0.65rem;
  background: #f8fafc;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
}
.uk-input {
  width: 100%;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  padding: 0.5rem 0.65rem;
  font-size: 0.875rem;
}
.uk-input--sm {
  font-size: 0.8125rem;
}
.uk-ra,
.uk-rtl {
  margin-top: 1rem;
  border-top: 1px solid #e2e8f0;
  padding-top: 1rem;
}
.uk-ra-title,
.uk-rtl-title {
  font-weight: 800;
  margin: 0 0 0.65rem;
  font-size: 0.875rem;
  color: #0f172a;
}
.uk-ra-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.8125rem;
}
.uk-ra-table th,
.uk-ra-table td {
  border-bottom: 1px solid #e2e8f0;
  padding: 0.45rem 0.35rem;
  text-align: left;
}
.uk-foot {
  display: flex;
  gap: 0.65rem;
  margin-top: 1.25rem;
  flex-wrap: wrap;
}
.uk-btn {
  padding: 0.55rem 1.1rem;
  border-radius: 0.65rem;
  font-size: 0.8125rem;
  font-weight: 800;
  border: 1px solid transparent;
  cursor: pointer;
}
.uk-btn--sm {
  padding: 0.35rem 0.75rem;
  font-size: 0.75rem;
}
.uk-btn--ghost {
  border-color: #cbd5e1;
  background: #fff;
}
.uk-btn--primary {
  background: var(--sv-brand-700, #2663a3);
  color: #fff;
}
.uk-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.uk-empty {
  text-align: center;
  padding: 3rem 1rem;
  color: #64748b;
  background: #fff;
  border-radius: 1rem;
  border: 1px dashed #cbd5e1;
}
</style>
