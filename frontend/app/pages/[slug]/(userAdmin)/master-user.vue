<template>
  <div class="kelola-user-page w-full min-w-0 max-w-full space-y-5">
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 class="text-2xl font-semibold text-slate-900 tracking-tight">Kelola user</h1>
        <p class="text-sm text-slate-500 mt-1 max-w-lg">
          Atur akun, peran, dan status aktif tiap pengguna SI-REVA.
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2 shrink-0">
        <button
          type="button"
          class="btn-outline-page rounded-xl px-4 py-2.5 inline-flex items-center gap-2 text-sm"
          :disabled="!canExportUsers || exportBusy"
          title="Password tidak disertakan demi keamanan (kolom diisi —)"
          @click="downloadUserListCsv('all')"
        >
          <IconDownload :size="18" :stroke="'2'" />
          {{ exportBusy ? "Menyiapkan..." : "Unduh CSV" }}
        </button>
        <button
          type="button"
          class="btn-outline-page rounded-xl px-4 py-2.5 inline-flex items-center gap-2 text-sm"
          @click="eselonSettingsOpen = true"
        >
          <IconLock :size="18" :stroke="'2'" />
          Password eselon
        </button>
        <button
          type="button"
          @click="openModal()"
          class="btn-page-primary rounded-xl px-5 py-2.5 inline-flex items-center gap-2 text-sm shadow-sm"
        >
          <IconPlus :size="18" :stroke="'2'" />
          Tambah user
        </button>
      </div>
    </div>

    <div class="stats-grid">
      <div class="stat-card stat-card-total">
        <div class="stat-icon-wrap stat-icon-total" aria-hidden="true">
          <IconUsers :size="22" :stroke="'1.75'" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Total pengguna</p>
          <p class="stat-value">{{ summary.total }}</p>
          <p class="stat-meta">Akun terdaftar SI-REVA</p>
        </div>
      </div>
      <div class="stat-card stat-card-active">
        <div class="stat-icon-wrap stat-icon-active" aria-hidden="true">
          <IconUserCheck :size="22" :stroke="'1.75'" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Aktif</p>
          <div class="stat-value-row">
            <p class="stat-value stat-value-emerald">{{ summary.active }}</p>
            <span v-if="summary.total" class="stat-badge stat-badge-emerald">{{ activePercent }}%</span>
          </div>
          <p class="stat-meta">Dapat login ke sistem</p>
        </div>
      </div>
      <div class="stat-card stat-card-inactive">
        <div class="stat-icon-wrap stat-icon-inactive" aria-hidden="true">
          <IconUserOff :size="22" :stroke="'1.75'" />
        </div>
        <div class="stat-body">
          <p class="stat-label">Nonaktif</p>
          <div class="stat-value-row">
            <p class="stat-value stat-value-muted">{{ summary.inactive }}</p>
            <span v-if="summary.total && summary.inactive" class="stat-badge stat-badge-muted">{{ inactivePercent }}%</span>
          </div>
          <p class="stat-meta">Login dinonaktifkan</p>
        </div>
      </div>
    </div>

    <div class="bg-white rounded-lg border border-slate-200/90 shadow-sm overflow-hidden">
      <div class="px-3 py-2.5 border-b border-slate-200/80 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center gap-2 min-w-0">
        <div class="relative flex-1 min-w-0 sm:max-w-none">
          <input
            v-model="searchQuery"
            type="search"
            placeholder="Cari nama atau username"
            class="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:border-[#1F4F85]"
          />
          <svg class="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M21 21l-4.35-4.35M17 11A6 6 0 1 1 5 11a6 6 0 0 1 12 0z" />
          </svg>
        </div>
        <div class="toolbar-filters">
          <select v-model="statusFilter" class="filter-select" aria-label="Filter status">
            <option value="all">Semua status</option>
            <option value="active">Aktif</option>
            <option value="inactive">Nonaktif</option>
          </select>
          <select v-model="roleFilter" class="filter-select filter-select-wide" aria-label="Filter peran">
            <option value="all">Semua peran</option>
            <option v-for="r in roleFilterOptions" :key="r.value" :value="r.value">{{ r.label }}</option>
          </select>
          <button
            v-if="hasActiveUserFilters"
            type="button"
            class="filter-export-link"
            :disabled="exportBusy || !filteredRows.length"
            @click="downloadUserListCsv('filtered')"
          >
            <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v2a2 2 0 002 2h12a2 2 0 002-2v-2M12 4v12m0 0l-4-4m4 4l4-4" />
            </svg>
            <span>Unduh hasil filter (CSV)</span>
          </button>
        </div>
      </div>

      <div v-if="loading" class="p-10 text-sm text-slate-500 text-center">Memuat data...</div>
      <div v-else-if="errorMessage" class="p-10 text-sm text-red-600 text-center">{{ errorMessage }}</div>
      <div v-else class="min-w-0 overflow-hidden">
        <table class="user-table w-full text-[12px] sm:text-[13px] border-collapse">
          <colgroup>
            <col class="col-no" />
            <col class="col-nama" />
            <col class="col-username" />
            <col class="col-role" />
            <col class="col-unit" />
            <col class="col-status" />
            <col class="col-action" />
          </colgroup>
          <thead class="user-table-head sv-admin-table-head">
            <tr>
              <th class="th-no">No</th>
              <th class="th-nama">
                <div class="user-cell-inner user-cell-inner--head">
                  <span class="th-avatar-gap" aria-hidden="true" />
                  <span>Nama</span>
                </div>
              </th>
              <th class="th-username">Username</th>
              <th class="th-role">Peran</th>
              <th class="th-unit">Unit kerja</th>
              <th class="th-status">Status</th>
              <th class="th-action">Aksi</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!paginatedRows.length">
              <td colspan="7" class="px-3 py-8 text-center text-slate-500 text-sm">Tidak ada user sesuai filter.</td>
            </tr>
            <tr
              v-for="(row, rowIndex) in paginatedRows"
              :key="row.id"
              class="user-table-row"
            >
              <td class="td-no">
                <span class="row-no">{{ displayRowNumber(rowIndex) }}</span>
              </td>
              <td class="td-nama">
                <div class="user-cell-inner">
                  <div class="user-avatar">
                    {{ userInitials(row.nama) }}
                  </div>
                  <span class="font-medium text-slate-800 truncate td-clip" :title="row.nama">{{ row.nama }}</span>
                </div>
              </td>
              <td class="td-username">
                <span class="username-text td-clip" :title="row.username">{{ row.username }}</span>
              </td>
              <td class="td-role">
                <span
                  class="role-pill td-clip"
                  :class="rolePillClass(row.role_kode)"
                  :title="row.role_label"
                >
                  {{ row.role_label }}
                </span>
              </td>
              <td class="td-unit text-slate-700">
                <span class="td-clip" :title="row.unit_kerja">{{ row.unit_kerja }}</span>
              </td>
              <td class="td-status">
                <div class="td-center">
                  <button
                    type="button"
                    role="switch"
                    :aria-checked="row.is_active"
                    :aria-label="row.is_active ? `Nonaktifkan ${row.nama}` : `Aktifkan ${row.nama}`"
                    :title="row.is_active ? 'Aktif — klik untuk nonaktifkan' : 'Nonaktif — klik untuk aktifkan'"
                    :disabled="statusUpdatingId === row.id"
                    class="status-switch"
                    :class="row.is_active ? 'status-switch-on' : 'status-switch-off'"
                    @click="toggleUserActive(row)"
                  >
                    <span class="status-switch-knob" />
                  </button>
                </div>
              </td>
              <td class="td-action">
                <div class="td-center action-group">
                  <button
                    type="button"
                    class="action-btn action-btn-edit"
                    :aria-label="`Ubah ${row.nama}`"
                    title="Ubah"
                    @click="openModal(row)"
                  >
                    <IconPencil :size="14" :stroke="'2'" />
                  </button>
                  <button
                    type="button"
                    class="action-btn action-btn-delete"
                    :aria-label="`Hapus ${row.nama}`"
                    title="Hapus"
                    @click="requestDeleteUser(row)"
                  >
                    <IconTrash :size="14" :stroke="'2'" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div class="px-3 py-2 border-t border-slate-200/80 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-600">
        <span>Menampilkan {{ pageRangeLabel }} dari {{ filteredRows.length }} data</span>
        <div class="flex items-center gap-2">
          <button
            type="button"
            class="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
            :disabled="currentPage <= 1"
            @click="currentPage--"
          >
            Prev
          </button>
          <span class="tabular-nums">{{ currentPage }} / {{ totalPages }}</span>
          <button
            type="button"
            class="px-3 py-1.5 rounded-lg border border-slate-200 disabled:opacity-40"
            :disabled="currentPage >= totalPages"
            @click="currentPage++"
          >
            Next
          </button>
        </div>
      </div>
    </div>

    <!-- Modal form tambah/ubah user -->
    <Teleport to="body">
      <div
        v-if="showModal"
        class="user-modal-root"
        role="dialog"
        aria-modal="true"
        :aria-label="isEdit ? 'Ubah user' : 'Tambah user'"
        @click.self="closeModal"
      >
        <div class="user-modal-panel">
          <header class="user-modal-header">
            <div>
              <p class="user-modal-eyebrow">Kelola user</p>
              <h2 class="user-modal-title">
                {{ isEdit ? "Ubah user" : "Tambah user" }}
              </h2>
            </div>
            <button type="button" class="user-modal-close" aria-label="Tutup" @click="closeModal">
              <IconX :size="20" :stroke="'2'" />
            </button>
          </header>

          <form class="user-modal-form" @submit.prevent="saveUser">
            <div class="user-modal-body">
              <div class="form-field">
                <label class="form-label">Unit kerja <span class="form-required">*</span></label>
                <div class="relative">
                  <input
                    v-model="unitSearch"
                    type="text"
                    autocomplete="off"
                    placeholder="Cari unit, mis. biro perencanaan..."
                    class="form-control form-control-search"
                    :class="{ 'form-control-search-clear': unitSearch || formData.unit_kerja_id != null }"
                    @focus="unitPickerOpen = true"
                    @input="onUnitSearchInput"
                  />
                  <svg
                    class="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4 pointer-events-none"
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
                  <button
                    v-if="unitSearch || formData.unit_kerja_id != null"
                    type="button"
                    class="unit-clear-btn"
                    aria-label="Hapus pilihan unit kerja"
                    title="Hapus pilihan"
                    @mousedown.prevent
                    @click="clearUnitSelection"
                  >
                    <IconX :size="16" :stroke="'2'" />
                  </button>
                </div>
                <div
                  v-if="unitPickerOpen && filteredUnitOptions.length"
                  class="unit-picker-list"
                >
                  <button
                    v-for="unit in filteredUnitOptions"
                    :key="unit.id"
                    type="button"
                    class="unit-picker-item"
                    @mousedown.prevent="selectUnit(unit)"
                  >
                    <span class="text-slate-400 mr-1">{{ unit.levelLabel }}</span>
                    {{ unit.nama }}
                  </button>
                </div>
                <p
                  v-else-if="unitPickerOpen && unitSearch.trim() && !filteredUnitOptions.length"
                  class="form-hint mt-1"
                >
                  Tidak ada unit yang cocok.
                </p>
                <p v-if="selectedUnitLabel" class="form-selected mt-1.5">
                  Dipilih: {{ selectedUnitLabel }}
                </p>
              </div>

              <div class="form-field">
                <label class="form-label">Peran <span class="form-required">*</span></label>
                <select
                  v-model="formData.role"
                  class="form-control form-select"
                  required
                  :disabled="formData.unit_kerja_id == null || !formRoleOptions.length"
                  @change="onRoleChange"
                >
                  <option value="" disabled>
                    {{
                      formData.unit_kerja_id == null
                        ? "Pilih unit kerja dulu"
                        : "— Pilih peran —"
                    }}
                  </option>
                  <option v-for="opt in formRoleOptions" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
                <p v-if="formData.unit_kerja_id != null && allowedRolesHint" class="form-hint mt-1">
                  {{ allowedRolesHint }}
                </p>
                <p v-if="selectedRoleDesc" class="form-role-desc">{{ selectedRoleDesc }}</p>
              </div>

              <div class="form-grid-2">
                <div class="form-field">
                  <label class="form-label">Username <span class="form-required">*</span></label>
                  <input
                    v-model="formData.username"
                    type="text"
                    required
                    autocomplete="off"
                    class="form-control"
                    placeholder="contoh: joko.widodo"
                  />
                </div>
                <div class="form-field">
                  <label class="form-label">Nama / alias <span class="form-label-optional">(opsional)</span></label>
                  <input
                    v-model="formData.alias"
                    type="text"
                    autocomplete="off"
                    class="form-control"
                    placeholder="Nama tampilan"
                  />
                </div>
              </div>

              <div class="form-status-row">
                <div>
                  <p class="form-callout-title">Status akun</p>
                  <p class="form-hint mb-0">
                    {{ formData.is_active ? "User dapat login" : "Login dinonaktifkan" }}
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="formData.is_active"
                  class="status-switch shrink-0"
                  :class="formData.is_active ? 'status-switch-on' : 'status-switch-off'"
                  @click="formData.is_active = !formData.is_active"
                >
                  <span class="status-switch-knob" />
                </button>
              </div>

              <div v-if="formData.unit_kerja_id != null" class="form-callout form-callout-info">
                <p class="form-callout-title">
                  Password standar · {{ eselonPasswordHint.label }}
                </p>
                <p class="form-hint mb-2">
                  Password awal/reset mengikuti eselon unit (bukan acak). User dapat mengubah sendiri di menu
                  <strong>Ubah Password</strong>; jika lupa, reset dari sini.
                </p>
                <label class="form-label">
                  {{ isEdit ? "Password untuk reset akun" : "Password awal akun" }}
                </label>
                <input
                  v-model="passwordFieldModel"
                  type="text"
                  autocomplete="off"
                  class="form-control form-control-sm"
                  @input="passwordTouched = true"
                />
                <p class="form-hint mt-1">
                  Default {{ eselonPasswordHint.label }}:
                  <strong>{{ eselonPasswordHint.defaultPassword }}</strong>
                  ·
                  <button
                    type="button"
                    class="text-[#1F4F85] font-semibold hover:underline"
                    @click="eselonSettingsOpen = true"
                  >
                    Ubah password eselon
                  </button>
                </p>
                <button
                  v-if="isEdit"
                  type="button"
                  class="btn-outline mt-3"
                  :disabled="isResettingPassword"
                  @click="resetPasswordFromEdit"
                >
                  {{ isResettingPassword ? "Memproses..." : "Terapkan password ke akun" }}
                </button>
              </div>
            </div>

            <footer class="user-modal-footer">
              <button type="button" class="btn-secondary" @click="closeModal">
                Batal
              </button>
              <button type="submit" class="btn-primary" :disabled="isSaving">
                {{ isSaving ? "Menyimpan..." : "Simpan" }}
              </button>
            </footer>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Password sementara (tampil sekali) -->
    <Teleport to="body">
    <div
      v-if="oneTimeModal.open"
      class="user-modal-root user-modal-root-top"
      role="dialog"
      aria-modal="true"
      aria-label="Password sementara"
    >
      <div class="user-modal-panel user-modal-panel-sm">
        <div class="px-5 py-4 border-b border-amber-100 bg-amber-50">
          <h2 class="text-base font-semibold text-slate-900">Password akun — catat untuk user</h2>
          <p class="text-xs text-amber-900/80 mt-1 leading-relaxed">
            Sampaikan username dan password standar eselon kepada user. Mereka bisa mengganti sendiri kapan saja;
            jika lupa, reset kembali ke password eselon dari halaman ini.
          </p>
        </div>
        <div class="p-5 space-y-3 text-sm">
          <div class="grid grid-cols-[6.5rem_1fr] gap-y-1.5">
            <span class="text-slate-500">Nama</span>
            <span class="font-medium">{{ oneTimeModal.nama }}</span>
            <span class="text-slate-500">Username</span>
            <span class="font-mono font-medium">{{ oneTimeModal.username }}</span>
          </div>
          <div>
            <label class="text-xs font-semibold text-slate-600 uppercase tracking-wide">Password</label>
            <div class="mt-1 flex gap-2">
              <input
                :value="oneTimeModal.password"
                readonly
                class="flex-1 px-3 py-2 border border-slate-200 rounded-lg bg-slate-50 font-mono text-sm"
              />
              <button
                type="button"
                class="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-200 hover:bg-slate-50"
                @click="copyOneTimePassword"
              >
                Salin
              </button>
            </div>
          </div>
        </div>
        <div class="px-5 py-3 border-t bg-slate-50 flex justify-end">
          <button
            type="button"
            class="px-4 py-2 bg-[#1F4F85] text-white text-sm font-semibold rounded-lg hover:bg-blue-900"
            @click="closeOneTimeModal"
          >
            Saya sudah catat / salin
          </button>
        </div>
      </div>
    </div>
    </Teleport>

    <!-- Konfirmasi hapus user -->
    <Teleport to="body">
      <div
        v-if="deleteModal.open"
        class="user-modal-root user-modal-root-top user-modal-root-delete"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-user-title"
        @click.self="closeDeleteModal"
      >
        <div class="user-modal-panel user-modal-panel-sm">
          <header class="user-modal-header user-modal-header-danger">
            <div>
              <p class="user-modal-eyebrow">Konfirmasi</p>
              <h2 id="delete-user-title" class="user-modal-title">Hapus user?</h2>
            </div>
            <button type="button" class="user-modal-close" aria-label="Tutup" @click="closeDeleteModal">
              <IconX :size="20" :stroke="'2'" />
            </button>
          </header>
          <div class="user-modal-body">
            <p class="text-sm text-slate-700 leading-relaxed">
              Akun <strong>{{ deleteModal.nama }}</strong>
              <span v-if="deleteModal.username && deleteModal.username !== deleteModal.nama" class="text-slate-500">
                ({{ deleteModal.username }})
              </span>
              akan dihapus permanen dari SI-REVA.
            </p>
            <p class="form-hint mt-2">Tindakan ini tidak dapat dibatalkan.</p>
          </div>
          <footer class="user-modal-footer">
            <button type="button" class="btn-secondary" :disabled="deleteModal.loading" @click="closeDeleteModal">
              Batal
            </button>
            <button type="button" class="btn-danger" :disabled="deleteModal.loading" @click="confirmDeleteUser">
              {{ deleteModal.loading ? "Menghapus..." : "Ya, hapus" }}
            </button>
          </footer>
        </div>
      </div>
    </Teleport>

    <!-- Konfirmasi nonaktifkan akun -->
    <Teleport to="body">
      <div
        v-if="statusConfirmModal.open"
        class="user-modal-root user-modal-root-top"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="status-user-title"
        @click.self="closeStatusConfirmModal"
      >
        <div class="user-modal-panel user-modal-panel-sm">
          <header class="user-modal-header user-modal-header-warning">
            <div>
              <p class="user-modal-eyebrow">Kelola user · SI-REVA</p>
              <h2 id="status-user-title" class="user-modal-title">Nonaktifkan akun?</h2>
            </div>
            <button type="button" class="user-modal-close" aria-label="Tutup" @click="closeStatusConfirmModal">
              <IconX :size="20" :stroke="'2'" />
            </button>
          </header>
          <div class="user-modal-body">
            <p class="text-sm text-slate-700 leading-relaxed">
              Nonaktifkan akun
              <strong>{{ statusConfirmModal.nama }}</strong>
              <span
                v-if="statusConfirmModal.username && statusConfirmModal.username !== statusConfirmModal.nama"
                class="text-slate-500"
              >
                ({{ statusConfirmModal.username }})
              </span>
              ?
            </p>
            <p class="form-hint mt-2">User tidak bisa login sampai diaktifkan kembali dari halaman ini.</p>
          </div>
          <footer class="user-modal-footer">
            <button
              type="button"
              class="btn-secondary"
              :disabled="statusConfirmModal.loading"
              @click="closeStatusConfirmModal"
            >
              Batal
            </button>
            <button
              type="button"
              class="btn-warning"
              :disabled="statusConfirmModal.loading"
              @click="confirmDeactivateUser"
            >
              {{ statusConfirmModal.loading ? "Memproses..." : "Ya, nonaktifkan" }}
            </button>
          </footer>
        </div>
      </div>
    </Teleport>

    <!-- Konfirmasi reset password (edit user) -->
    <Teleport to="body">
      <div
        v-if="resetPasswordConfirmModal.open"
        class="user-modal-root user-modal-root-top"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="reset-pwd-title"
        @click.self="closeResetPasswordConfirmModal"
      >
        <div class="user-modal-panel user-modal-panel-sm">
          <header class="user-modal-header">
            <div>
              <p class="user-modal-eyebrow">Kelola user · SI-REVA</p>
              <h2 id="reset-pwd-title" class="user-modal-title">Terapkan password baru?</h2>
            </div>
            <button type="button" class="user-modal-close" aria-label="Tutup" @click="closeResetPasswordConfirmModal">
              <IconX :size="20" :stroke="'2'" />
            </button>
          </header>
          <div class="user-modal-body">
            <p class="text-sm text-slate-700 leading-relaxed">
              Set password akun <strong>{{ resetPasswordConfirmModal.label }}</strong> ke nilai berikut. Password lama
              tidak berlaku lagi.
            </p>
            <p class="form-callout-title mt-3 mb-1">Password baru</p>
            <code class="reset-pwd-preview">{{ resetPasswordConfirmModal.passwordPreview }}</code>
          </div>
          <footer class="user-modal-footer">
            <button
              type="button"
              class="btn-secondary"
              :disabled="resetPasswordConfirmModal.loading"
              @click="closeResetPasswordConfirmModal"
            >
              Batal
            </button>
            <button
              type="button"
              class="btn-primary"
              :disabled="resetPasswordConfirmModal.loading"
              @click="confirmResetPasswordFromEdit"
            >
              {{ resetPasswordConfirmModal.loading ? "Memproses..." : "Ya, terapkan" }}
            </button>
          </footer>
        </div>
      </div>
    </Teleport>

    <EselonPasswordSettingsModal v-model:open="eselonSettingsOpen" @saved="onEselonSettingsSaved" />
  </div>
</template>

<script setup lang="ts">
definePageMeta({ layout: "dashboard" });

import { useToast } from "#imports";
import { computed, ref, reactive, watch } from "vue";
import { useRoute } from "vue-router";
import {
  IconPencil,
  IconTrash,
  IconLock,
  IconPlus,
  IconUsers,
  IconUserCheck,
  IconUserOff,
  IconX,
  IconDownload,
} from "@tabler/icons-vue";
import { downloadUtf8Csv } from "@/utils/downloadUtf8Csv";
import {
  CANONICAL_ROLE_OPTIONS,
  ROLE_ID_BY_SLUG,
  resolveRoleSlug,
  roleLabelFromSlug,
  type RoleSlug,
} from "@/utils/roles";
import { resolveAllowedRolesForUnit } from "@/utils/unitAllowedRoles";
import { useEselonPasswordSettings } from "@/composables/useEselonPasswordSettings";
import EselonPasswordSettingsModal from "@/components/user/EselonPasswordSettingsModal.vue";

const toast = useToast();
const eselonSettingsOpen = ref(false);
const {
  settings: eselonPasswordSettings,
  defaultPasswordForUnitLevel,
  eselonLabelForUnitLevel,
  refresh: refreshEselonPasswordSettings,
} = useEselonPasswordSettings();

function onEselonSettingsSaved() {
  refreshEselonPasswordSettings();
}

interface UserApi {
  id: number;
  created_at: string | null;
  unit_kerja: string | null;
  unit_kerja_id?: number | null;
  username: string | null;
  role_id: number | null;
  alias: string | null;
  role: string | null;
  is_active?: boolean;
}

const route = useRoute();

interface UnitOption {
  id: number;
  nama: string;
  kode?: string | null;
  level?: number | null;
  levelLabel: string;
  allowedRoleKodes: RoleSlug[];
}

interface UserRow {
  no: number;
  id: number;
  nama: string;
  username: string;
  role_id: number | string;
  role: string;
  role_kode: RoleSlug;
  role_label: string;
  unit_kerja: string;
  is_active: boolean;
  created_at: string;
  aksi: string;
}

const searchQuery = ref("");
const statusFilter = ref<"all" | "active" | "inactive">("all");
const roleFilter = ref("all");
const currentPage = ref(1);
const pageSize = 10;

function userInitials(nama: string): string {
  const parts = nama.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase();
  }
  return nama.trim().slice(0, 2).toUpperCase() || "??";
}

const ROLE_PILL_CLASS: Record<RoleSlug, string> = {
  super_admin: "role-pill-super",
  pimpinan: "role-pill-pimpinan",
  unit_kerja: "role-pill-unit",
  user_admin: "role-pill-admin",
  verifikator: "role-pill-verifikator",
};

function rolePillClass(kode: RoleSlug): string {
  return ROLE_PILL_CLASS[kode] ?? "role-pill-unit";
}

const dummyRows: UserRow[] = [
  {
    no: 1,
    id: 1,
    nama: "Admin",
    username: "admin",
    role_id: 1,
    role: "user_admin",
    role_kode: "user_admin" as RoleSlug,
    role_label: "User Admin",
    unit_kerja: "Sekretariat",
    is_active: true,
    created_at: "2026-04-01 10:00:00",
    aksi: "",
  },
  {
    no: 2,
    id: 2,
    nama: "User B",
    username: "userb",
    role_id: 2,
    role: "unit_kerja",
    role_kode: "unit_kerja" as RoleSlug,
    role_label: "Unit Kerja",
    unit_kerja: "Pusat Data",
    is_active: true,
    created_at: "2026-03-15 08:30:00",
    aksi: "",
  },
];

const fetcher = (url: string) => fetch(url).then((r) => r.json());
const { data, error, pending, refresh } = useFetch("/api/users", {
  lazy: true,
  default: () => [],
});

const loading = computed(() => pending.value && !data.value);
const statusUpdatingId = ref<number | null>(null);

const summary = computed(() => {
  const rows = Array.isArray(data.value) ? data.value : [];
  const active = rows.filter((u: UserApi) => u.is_active !== false).length;
  return { total: rows.length, active, inactive: rows.length - active };
});

const activePercent = computed(() => {
  if (!summary.value.total) return 0;
  return Math.round((summary.value.active / summary.value.total) * 100);
});

const inactivePercent = computed(() => {
  if (!summary.value.total) return 0;
  return Math.round((summary.value.inactive / summary.value.total) * 100);
});

const errorMessage = computed(() => {
  if (!error.value) return "";
  return error.value instanceof Error
    ? error.value.message
    : "Gagal memuat data user.";
});

function formatDate(value: string | null): string {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");

  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

const tableRows = computed<UserRow[]>(() => {
  if (!Array.isArray(data.value)) {
    return dummyRows;
  }

  // Create a copy of the data from API
  let rowsFromApi = [...data.value];

  // Map to UserRow format first so we can sort by 'nama'
  let mappedRows = rowsFromApi.map((item) => ({
    no: 0, // placeholder, will be updated after sort
    id: item.id,
    nama: item.alias || item.username || "-",
    username: item.username || "-",
    role_id: item.role_id ?? "-",
    role: item.role || "-",
    role_kode: resolveRoleSlug({ role_id: item.role_id, role: item.role }),
    role_label: roleLabelFromSlug(resolveRoleSlug({ role_id: item.role_id, role: item.role })),
    unit_kerja: item.unit_kerja || "-",
    is_active: item.is_active !== false,
    created_at: formatDate(item.created_at),
    aksi: "",
  }));

  // Sort by 'nama' alphabetically ascending
  mappedRows.sort((a, b) =>
    a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }),
  );

  // Assign sequence number based on sorted order
  mappedRows = mappedRows.map((item, index) => ({
    ...item,
    no: index + 1,
  }));

  return mappedRows.length ? mappedRows : dummyRows;
});

const roleFilterOptions = CANONICAL_ROLE_OPTIONS;

const exportBusy = ref(false);

const canExportUsers = computed(
  () => Array.isArray(data.value) && data.value.length > 0 && !pending.value,
);

const hasActiveUserFilters = computed(() => {
  if (searchQuery.value.trim()) return true;
  if (statusFilter.value !== "all") return true;
  if (roleFilter.value !== "all") return true;
  return false;
});

function downloadUserListCsv(scope: "all" | "filtered") {
  const rows = scope === "filtered" ? filteredRows.value : tableRows.value;
  if (!rows.length) {
    toast.error("Tidak ada data user untuk diunduh.");
    return;
  }
  exportBusy.value = true;
  try {
    const headers = [
      "No",
      "Nama",
      "Username",
      "Peran",
      "Kode peran",
      "Unit kerja",
      "Status",
      "Terdaftar",
      "Password",
    ];
    const body = rows.map((r, index) => [
      String(index + 1),
      r.nama,
      r.username,
      r.role_label,
      r.role_kode,
      r.unit_kerja,
      r.is_active ? "Aktif" : "Nonaktif",
      r.created_at,
      "—",
    ]);
    const stamp = new Date().toISOString().slice(0, 10);
    const suffix = scope === "filtered" ? "-filter" : "";
    downloadUtf8Csv(`si-reva-daftar-user${suffix}-${stamp}.csv`, headers, body);
    toast.success(
      scope === "all"
        ? `Berhasil mengunduh ${rows.length} akun (semua terdaftar).`
        : `Berhasil mengunduh ${rows.length} akun sesuai filter.`,
    );
  } finally {
    exportBusy.value = false;
  }
}

const filteredRows = computed(() => {
  let rows = tableRows.value;
  const q = searchQuery.value.trim().toLowerCase();
  if (q) {
    rows = rows.filter(
      (r) =>
        r.nama.toLowerCase().includes(q) ||
        r.username.toLowerCase().includes(q) ||
        r.unit_kerja.toLowerCase().includes(q),
    );
  }
  if (statusFilter.value === "active") rows = rows.filter((r) => r.is_active);
  if (statusFilter.value === "inactive") rows = rows.filter((r) => !r.is_active);
  if (roleFilter.value !== "all") {
    rows = rows.filter((r) => r.role_kode === roleFilter.value);
  }
  return rows;
});

const totalPages = computed(() => Math.max(1, Math.ceil(filteredRows.value.length / pageSize)));

const paginatedRows = computed(() => {
  const start = (currentPage.value - 1) * pageSize;
  return filteredRows.value.slice(start, start + pageSize);
});

function displayRowNumber(indexInPage: number): number {
  return (currentPage.value - 1) * pageSize + indexInPage + 1;
}

const pageRangeLabel = computed(() => {
  if (!filteredRows.value.length) return "0";
  const start = (currentPage.value - 1) * pageSize + 1;
  const end = Math.min(currentPage.value * pageSize, filteredRows.value.length);
  return `${start}-${end}`;
});

watch([searchQuery, statusFilter, roleFilter], () => {
  currentPage.value = 1;
});

watch(totalPages, (max) => {
  if (currentPage.value > max) currentPage.value = max;
});

// Fast id-keyed Map of raw API data for reliable openModal lookup
const rawDataById = computed<Map<number, UserApi>>(() => {
  const map = new Map<number, UserApi>();
  if (Array.isArray(data.value)) {
    for (const item of data.value) {
      if (item.id != null) map.set(Number(item.id), item);
    }
  }
  return map;
});

// Daftar role diambil dari tabel sireva.roles
const { data: rolesData } = useFetch<any[]>("/api/roles", {
  default: () => [],
});

const { data: unitsData } = useFetch<any[]>("/api/unit-kerja", {
  default: () => [],
});

const unitOptions = computed<UnitOption[]>(() => {
  const list = Array.isArray(unitsData.value) ? unitsData.value : [];
  return list
    .filter((u) => u?.id != null && u?.nama)
    .map((u) => ({
      id: Number(u.id),
      nama: String(u.nama),
      kode: u.kode ?? null,
      allowedRoleKodes: resolveAllowedRolesForUnit({
        kode: u.kode,
        nama: u.nama,
        allowed_role_kodes: u.allowed_role_kodes,
      }),
      level: u.level ?? null,
      levelLabel: u.level != null ? `[L${u.level}]` : "",
    }))
    .sort((a, b) => a.nama.localeCompare(b.nama, "id", { sensitivity: "base" }));
});

const unitSearch = ref("");
const unitPickerOpen = ref(false);

function normalizeSearchText(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

const filteredUnitOptions = computed(() => {
  const q = normalizeSearchText(unitSearch.value);
  if (!q) return unitOptions.value.slice(0, 30);
  return unitOptions.value
    .filter((u) => normalizeSearchText(u.nama).includes(q))
    .slice(0, 30);
});

const selectedUnit = computed(() => {
  if (formData.unit_kerja_id == null) return null;
  return unitOptions.value.find((u) => u.id === formData.unit_kerja_id) ?? null;
});

const selectedUnitLabel = computed(() => {
  const unit = selectedUnit.value;
  return unit ? `${unit.levelLabel} ${unit.nama}`.trim() : formData.unit_kerja || "";
});

const eselonPasswordHint = computed(() => {
  const level = selectedUnit.value?.level ?? null;
  return {
    label: eselonLabelForUnitLevel(level),
    defaultPassword: defaultPasswordForUnitLevel(level),
  };
});

const passwordTouched = ref(false);
const formResetPassword = ref("");

const passwordFieldModel = computed({
  get() {
    return isEdit.value ? formResetPassword.value : formData.password;
  },
  set(v: string) {
    if (isEdit.value) formResetPassword.value = v;
    else formData.password = v;
  },
});

function applyPasswordFromSelectedUnit(force = false) {
  if (formData.unit_kerja_id == null) return;
  const pwd = defaultPasswordForUnitLevel(selectedUnit.value?.level ?? null);
  if (isEdit.value) {
    formResetPassword.value = pwd;
  } else if (force || !passwordTouched.value) {
    formData.password = pwd;
  }
}

watch(eselonPasswordSettings, () => {
  if (!passwordTouched.value && formData.unit_kerja_id != null) {
    applyPasswordFromSelectedUnit(true);
  }
});

function clearUnitSelection() {
  formData.unit_kerja_id = null;
  formData.unit_kerja = "";
  unitSearch.value = "";
  unitPickerOpen.value = false;
  formData.role = "";
  formData.role_id = null;
}

function selectUnit(unit: UnitOption) {
  formData.unit_kerja_id = unit.id;
  formData.unit_kerja = unit.nama;
  unitSearch.value = unit.nama;
  unitPickerOpen.value = false;
  ensureRoleMatchesUnit();
  applyPasswordFromSelectedUnit(true);
}

function onUnitSearchInput() {
  unitPickerOpen.value = true;
  if (formData.unit_kerja_id != null) {
    const selected = unitOptions.value.find((u) => u.id === formData.unit_kerja_id);
    if (selected && normalizeSearchText(unitSearch.value) !== normalizeSearchText(selected.nama)) {
      formData.unit_kerja_id = null;
      formData.unit_kerja = "";
    }
  }
}

function syncUnitSearchFromForm() {
  if (formData.unit_kerja_id != null) {
    const unit = unitOptions.value.find((u) => u.id === formData.unit_kerja_id);
    unitSearch.value = unit?.nama || formData.unit_kerja || "";
    return;
  }
  if (formData.unit_kerja) {
    const matched = unitOptions.value.find(
      (u) => normalizeSearchText(u.nama) === normalizeSearchText(formData.unit_kerja),
    );
    if (matched) {
      formData.unit_kerja_id = matched.id;
      unitSearch.value = matched.nama;
      return;
    }
    unitSearch.value = formData.unit_kerja;
    return;
  }
  unitSearch.value = "";
}

type RoleOption = {
  value: RoleSlug;
  id: number;
  label: string;
  desc: string;
};

const allRoleOptions = computed<RoleOption[]>(() => {
  const apiRows = Array.isArray(rolesData.value) ? rolesData.value : [];
  return CANONICAL_ROLE_OPTIONS.map((canonical) => {
    const match = apiRows.find(
      (r: any) =>
        String(r?.kode || "").trim() === canonical.value ||
        Number(r?.id) === ROLE_ID_BY_SLUG[canonical.value],
    );
    return {
      value: canonical.value,
      id: Number(match?.id ?? ROLE_ID_BY_SLUG[canonical.value]),
      label: canonical.label,
      desc: String(match?.deskripsi || ""),
    };
  });
});

const allowedRolesForSelectedUnit = computed<RoleSlug[]>(() => {
  if (formData.unit_kerja_id == null) return [];
  const unit = unitOptions.value.find((u) => u.id === formData.unit_kerja_id);
  if (unit) return unit.allowedRoleKodes;
  return resolveAllowedRolesForUnit({
    nama: formData.unit_kerja,
  });
});

const formRoleOptions = computed(() => {
  const allowed = new Set(allowedRolesForSelectedUnit.value);
  let options = allRoleOptions.value.filter((o) => allowed.has(o.value));
  if (
    formData.role &&
    !options.some((o) => o.value === formData.role) &&
    CANONICAL_ROLE_OPTIONS.some((o) => o.value === formData.role)
  ) {
    const extra = allRoleOptions.value.find((o) => o.value === formData.role);
    if (extra) options = [...options, extra];
  }
  return options;
});

const allowedRolesHint = computed(() => {
  if (!allowedRolesForSelectedUnit.value.length) return "";
  const labels = allowedRolesForSelectedUnit.value.map((k) => roleLabelFromSlug(k));
  return `Peran diizinkan untuk unit ini: ${labels.join(", ")}.`;
});

const selectedRoleDesc = computed(() => {
  const opt = allRoleOptions.value.find((o) => o.value === formData.role);
  return opt?.desc || "";
});

function ensureRoleMatchesUnit() {
  if (!formData.role) return;
  if (!formRoleOptions.value.some((o) => o.value === formData.role)) {
    formData.role = "";
    formData.role_id = null;
  }
}

function onRoleChange() {
  const opt = allRoleOptions.value.find((o) => o.value === formData.role);
  formData.role_id = opt?.id ?? null;
}

// Modal & Form State
const showModal = ref(false);
const isEdit = ref(false);
const isSaving = ref(false);
const isResettingPassword = ref(false);
const oneTimeModal = reactive({
  open: false,
  nama: "",
  username: "",
  password: "",
});

const deleteModal = reactive({
  open: false,
  id: null as number | null,
  nama: "",
  username: "",
  loading: false,
});

const statusConfirmModal = reactive({
  open: false,
  id: null as number | null,
  nama: "",
  username: "",
  loading: false,
});

const resetPasswordConfirmModal = reactive({
  open: false,
  label: "",
  passwordPreview: "",
  loading: false,
});

function showOneTimePassword(nama: string, username: string, password: string) {
  oneTimeModal.nama = nama;
  oneTimeModal.username = username;
  oneTimeModal.password = password;
  oneTimeModal.open = true;
}

function closeOneTimeModal() {
  oneTimeModal.open = false;
  oneTimeModal.password = "";
}

async function copyOneTimePassword() {
  try {
    await navigator.clipboard.writeText(oneTimeModal.password);
    toast.success("Password disalin ke clipboard.");
  } catch {
    toast.error("Gagal menyalin. Salin manual dari kolom password.");
  }
}

function closeResetPasswordConfirmModal() {
  resetPasswordConfirmModal.open = false;
  resetPasswordConfirmModal.label = "";
  resetPasswordConfirmModal.passwordPreview = "";
  resetPasswordConfirmModal.loading = false;
}

function resetPasswordFromEdit() {
  if (!formData.id) return;
  const label = formData.alias || formData.username;
  const pwd = formResetPassword.value.trim();
  resetPasswordConfirmModal.label = label;
  resetPasswordConfirmModal.passwordPreview = pwd || eselonPasswordHint.value.defaultPassword;
  resetPasswordConfirmModal.open = true;
}

async function confirmResetPasswordFromEdit() {
  if (!formData.id || resetPasswordConfirmModal.loading) return;
  const pwd = formResetPassword.value.trim();
  resetPasswordConfirmModal.loading = true;
  isResettingPassword.value = true;
  try {
    const response = await fetch("/api/users/reset-password", {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      body: JSON.stringify({ id: formData.id, password: pwd || undefined }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.statusMessage || "Gagal reset password");
    }
    const temp = result.one_time_password as string | undefined;
    const nama = formData.alias || formData.username;
    const username = formData.username;
    if (temp) {
      closeModal();
      showOneTimePassword(nama, username, temp);
    }
    toast.success("Password akun diset ke standar eselon.");
    closeResetPasswordConfirmModal();
    await refresh();
  } catch (err: any) {
    toast.error(err.message || "Terjadi kesalahan");
  } finally {
    resetPasswordConfirmModal.loading = false;
    isResettingPassword.value = false;
  }
}

function closeStatusConfirmModal() {
  statusConfirmModal.open = false;
  statusConfirmModal.id = null;
  statusConfirmModal.nama = "";
  statusConfirmModal.username = "";
  statusConfirmModal.loading = false;
}

async function patchUserActive(row: UserRow, next: boolean) {
  const label = row.nama || row.username;
  statusUpdatingId.value = row.id;
  try {
    const response = await fetch("/api/users/status", {
      method: "PATCH",
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      body: JSON.stringify({ id: row.id, is_active: next }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.statusMessage || result.message || "Gagal mengubah status");
    }
    await refresh();
    toast.success(next ? `Akun "${label}" diaktifkan.` : `Akun "${label}" dinonaktifkan.`);
  } catch (err: any) {
    toast.error(err.message || "Terjadi kesalahan");
  } finally {
    statusUpdatingId.value = null;
  }
}

function toggleUserActive(row: UserRow) {
  const next = !row.is_active;
  if (next) {
    void patchUserActive(row, true);
    return;
  }
  statusConfirmModal.id = row.id;
  statusConfirmModal.nama = row.nama || row.username;
  statusConfirmModal.username = row.username;
  statusConfirmModal.open = true;
}

async function confirmDeactivateUser() {
  if (statusConfirmModal.id == null || statusConfirmModal.loading) return;
  const row = tableRows.value.find((r) => r.id === statusConfirmModal.id);
  if (!row) {
    toast.error("User tidak ditemukan", "Muat ulang daftar lalu coba lagi.");
    closeStatusConfirmModal();
    return;
  }
  statusConfirmModal.loading = true;
  await patchUserActive(row, false);
  statusConfirmModal.loading = false;
  closeStatusConfirmModal();
}
const formData = reactive({
  id: null as number | null,
  username: "",
  password: "",
  alias: "",
  unit_kerja: "",
  unit_kerja_id: null as number | null,
  role_id: null as number | null,
  role: "",
  is_active: true,
});

function openModal(row?: UserRow) {
  isEdit.value = !!row;
  unitPickerOpen.value = false;
  if (row) {
    formData.id = row.id;
    formData.username = row.username !== "-" ? row.username : "";
    formData.password = "";

    // Look up original item using the fast Map (avoids stale data / type mismatch issues)
    const originalItem = rawDataById.value.get(Number(row.id)) ?? null;

    if (originalItem) {
      formData.alias = originalItem.alias || "";
      formData.unit_kerja = originalItem.unit_kerja || "";
      formData.unit_kerja_id = originalItem.unit_kerja_id ?? null;
      // Pilih role berdasarkan role_id (sumber utama), baru teks lama sebagai cadangan
      const matched =
        allRoleOptions.value.find((o) => o.id === originalItem.role_id) ??
        allRoleOptions.value.find(
          (o) => o.value === resolveRoleSlug(originalItem),
        );
      formData.role = matched?.value ?? "";
      formData.role_id = matched?.id ?? null;
      formData.is_active = originalItem.is_active !== false;
    } else {
      // Fallback using row values (should rarely happen)
      formData.alias = row.nama !== "-" ? row.nama : "";
      formData.unit_kerja = row.unit_kerja !== "-" ? row.unit_kerja : "";
      formData.unit_kerja_id = null;
      const matched =
        allRoleOptions.value.find((o) => o.id === Number(row.role_id)) ??
        allRoleOptions.value.find(
          (o) => o.value === resolveRoleSlug({ role: row.role }),
        );
      formData.role = matched?.value ?? "";
      formData.role_id = matched?.id ?? null;
      formData.is_active = row.is_active;
    }
  } else {
    formData.id = null;
    formData.username = "";
    formData.password = "";
    formData.alias = "";
    formData.unit_kerja = "";
    formData.unit_kerja_id = null;
    formData.role_id = null;
    formData.role = "";
    formData.is_active = true;
  }
  syncUnitSearchFromForm();
  passwordTouched.value = false;
  applyPasswordFromSelectedUnit(true);
  showModal.value = true;
}

function tryOpenUserFromQuery() {
  const raw = route.query.userId;
  const id = Number(Array.isArray(raw) ? raw[0] : raw);
  if (!id || Number.isNaN(id) || showModal.value) return;
  const row = tableRows.value.find((r) => r.id === id);
  if (row) openModal(row);
}

watch([tableRows, () => route.query.userId], tryOpenUserFromQuery, { immediate: true });

function closeModal() {
  showModal.value = false;
}

async function saveUser() {
  if (isSaving.value) return;

  const username = formData.username?.trim();
  if (!username) {
    toast.error("Username wajib diisi", "Isi username lalu simpan kembali.");
    return;
  }
  if (formData.unit_kerja_id == null) {
    toast.error("Unit kerja belum dipilih", "Ketik nama unit lalu klik salah satu dari daftar.");
    return;
  }
  if (formData.role_id == null && !formData.role) {
    toast.error("Peran belum dipilih", "Pilih salah satu peran untuk user ini.");
    return;
  }

  const isEdit = formData.id != null;
  isSaving.value = true;
  try {
    const response = await fetch("/api/users", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({
        id: formData.id,
        username: formData.username,
        password: formData.password,
        alias: formData.alias,
        unit_kerja_id: formData.unit_kerja_id,
        role_id: formData.role_id,
        role: formData.role,
        is_active: formData.is_active,
      }),
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.statusMessage || result.message || "Gagal menyimpan data");
    }

    const temp = result.one_time_password as string | undefined;
    const nama = formData.alias || formData.username;
    const username = formData.username;
    closeModal();
    await refresh();
    if (temp) {
      showOneTimePassword(nama, username, temp);
      toast.success(isEdit ? "Data user diperbarui." : "User baru berhasil ditambahkan. Catat password untuk user.");
    } else {
      toast.success(isEdit ? "Perubahan data user berhasil disimpan." : "User baru berhasil ditambahkan.");
    }
  } catch (err: any) {
    toast.error("Gagal menyimpan user", err.message || "Terjadi kesalahan saat menyimpan data");
  } finally {
    isSaving.value = false;
  }
}

function requestDeleteUser(row: UserRow) {
  deleteModal.id = row.id;
  deleteModal.nama = row.nama || row.username;
  deleteModal.username = row.username;
  deleteModal.open = true;
}

function resetDeleteModal() {
  deleteModal.open = false;
  deleteModal.id = null;
  deleteModal.nama = "";
  deleteModal.username = "";
  deleteModal.loading = false;
}

function closeDeleteModal() {
  if (deleteModal.loading) return;
  resetDeleteModal();
}

async function confirmDeleteUser() {
  if (deleteModal.id == null || deleteModal.loading) return;
  const username = deleteModal.username;
  deleteModal.loading = true;
  try {
    const response = await fetch("/api/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json", "X-Requested-With": "XMLHttpRequest" },
      body: JSON.stringify({ id: deleteModal.id }),
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(result.statusMessage || result.message || "Gagal menghapus data");
    }

    resetDeleteModal();
    await refresh();
    toast.success("User berhasil dihapus.", username ? `Akun ${username} dihapus permanen.` : undefined);
  } catch (err: any) {
    toast.error("Gagal menghapus user", err.message || "Terjadi kesalahan saat menghapus data");
    deleteModal.loading = false;
  }
}
</script>

<style scoped>
.kelola-user-page {
  /* Palet referensi (biru instansi + netral) */
  --sv-brand-900: #0e3359;
  --sv-brand-800: #1d5691;
  --sv-brand-700: #2c78c8;
  --sv-brand-600: #50748b;
  --sv-brand-500: #6996b3;
  --sv-brand-100: #cbdeec;
  --sv-brand-50: #f3f8fc;
  --sv-neutral-border: #c2c9cc;
}

.btn-page-primary {
  border: 1px solid var(--sv-brand-800);
  background: var(--sv-brand-700);
  color: #fff;
  font-weight: 600;
  transition: background 0.15s ease;
}

.btn-page-primary:hover {
  background: var(--sv-brand-800);
}

.unit-clear-btn {
  position: absolute;
  right: 0.375rem;
  top: 50%;
  transform: translateY(-50%);
  width: 1.75rem;
  height: 1.75rem;
  border: none;
  border-radius: 0.375rem;
  background: #e2e8f0;
  color: #475569;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s ease, color 0.15s ease;
}

.unit-clear-btn:hover {
  background: #cbd5e1;
  color: #1e293b;
}

.form-control-search-clear {
  padding-right: 2.35rem;
}

.user-modal-root {
  --sv-brand-900: #0e3359;
  --sv-brand-800: #1d5691;
  --sv-brand-700: #2c78c8;
  --sv-brand-600: #50748b;
  --sv-brand-500: #6996b3;
  --sv-brand-100: #cbdeec;
  --sv-brand-50: #f3f8fc;
  position: fixed;
  inset: 0;
  z-index: 50;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1rem;
  background: rgb(15 23 42 / 0.35);
  backdrop-filter: blur(3px);
}

.user-modal-root-top {
  z-index: 70;
}

.user-modal-root-delete {
  z-index: 80;
}

.user-modal-panel {
  width: 100%;
  max-width: 32rem;
  max-height: min(90vh, 44rem);
  display: flex;
  flex-direction: column;
  background: #fff;
  border-radius: 0.625rem;
  border: 1px solid #cbd5e1;
  box-shadow:
    0 20px 40px rgb(15 23 42 / 0.12),
    0 0 0 1px rgb(255 255 255 / 0.6) inset;
  overflow: hidden;
}

.user-modal-panel-sm {
  max-width: 28rem;
}

.user-modal-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 1rem;
  padding: 1rem 1.25rem;
  background: linear-gradient(180deg, var(--sv-brand-800) 0%, var(--sv-brand-900) 100%);
  color: #f8fafc;
}

.user-modal-eyebrow {
  margin: 0;
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgb(248 250 252 / 0.75);
}

.user-modal-title {
  margin: 0.25rem 0 0;
  font-size: 1.125rem;
  font-weight: 600;
  line-height: 1.3;
}

.user-modal-close {
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
  border-radius: 0.375rem;
  border: 1px solid rgb(255 255 255 / 0.2);
  background: rgb(255 255 255 / 0.08);
  color: #fff;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.15s ease;
}

.user-modal-close:hover {
  background: rgb(255 255 255 / 0.18);
}

.user-modal-form {
  display: flex;
  flex-direction: column;
  min-height: 0;
  flex: 1;
}

.user-modal-body {
  padding: 1.125rem 1.25rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 0.875rem;
}

.user-modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  padding: 0.875rem 1.25rem;
  border-top: 1px solid #e2e8f0;
  background: #f8fafc;
}

.form-grid-2 {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.875rem;
}

@media (min-width: 480px) {
  .form-grid-2 {
    grid-template-columns: 1fr 1fr;
  }
}

.form-field {
  min-width: 0;
}

.form-label {
  display: block;
  margin-bottom: 0.375rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #334155;
}

.form-required {
  color: #dc2626;
}

.form-label-optional {
  font-weight: 500;
  color: #64748b;
}

.form-control {
  width: 100%;
  height: 2.375rem;
  padding: 0 0.75rem;
  font-size: 0.875rem;
  color: #0f172a;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  background: #fff;
  transition: border-color 0.15s ease, box-shadow 0.15s ease;
}

.form-control-sm {
  height: 2.25rem;
  font-size: 0.8125rem;
}

.form-control-search {
  padding-left: 2.25rem;
}

.form-control:focus,
.form-select:focus {
  outline: none;
  border-color: var(--sv-brand-700);
  box-shadow: 0 0 0 3px rgb(44 120 200 / 0.18);
}

.form-select {
  appearance: none;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.625rem center;
  background-size: 1rem;
  padding-right: 2rem;
}

.form-control:disabled,
.form-select:disabled {
  background-color: #f1f5f9;
  color: #64748b;
  cursor: not-allowed;
}

.form-callout {
  padding: 0.75rem 0.875rem;
  border-radius: 0.5rem;
  border: 1px solid #e2e8f0;
  background: #f8fafc;
}

.form-callout-info {
  border-color: #c5d9ef;
  background: #f4f8fc;
}

.form-callout-title {
  margin: 0 0 0.5rem;
  font-size: 0.8125rem;
  font-weight: 600;
  color: #1e293b;
}

.form-hint {
  margin: 0.375rem 0 0;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #64748b;
}

.form-selected {
  font-size: 0.75rem;
  font-weight: 600;
  color: var(--sv-brand-800);
}

.form-role-desc {
  margin: 0.5rem 0 0;
  padding: 0.5rem 0.625rem;
  font-size: 0.75rem;
  line-height: 1.45;
  color: #475569;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
}

.form-status-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.75rem 0.875rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  background: #fff;
}

.unit-picker-list {
  margin-top: 0.375rem;
  max-height: 9rem;
  overflow-y: auto;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  background: #fff;
  box-shadow: 0 4px 12px rgb(15 23 42 / 0.06);
}

.unit-picker-item {
  width: 100%;
  text-align: left;
  padding: 0.5rem 0.75rem;
  font-size: 0.8125rem;
  border: none;
  border-bottom: 1px solid #f1f5f9;
  background: transparent;
  cursor: pointer;
}

.unit-picker-item:hover {
  background: #eef4fa;
}

.unit-picker-item:last-child {
  border-bottom: none;
}

.btn-primary,
.btn-secondary,
.btn-outline {
  height: 2.375rem;
  padding: 0 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}

.btn-primary {
  border: 1px solid var(--sv-brand-800);
  background: var(--sv-brand-700);
  color: #fff;
}

.btn-primary:hover:not(:disabled) {
  background: var(--sv-brand-800);
}

.btn-primary:disabled {
  opacity: 0.55;
  cursor: wait;
}

.btn-secondary {
  border: 1px solid #cbd5e1;
  background: #fff;
  color: #475569;
}

.btn-secondary:hover {
  background: #f1f5f9;
}

.btn-outline {
  border: 1px solid var(--sv-brand-100);
  background: #fff;
  color: var(--sv-brand-800);
}

.btn-outline:hover:not(:disabled) {
  background: #eef4fa;
}

.user-modal-header-warning {
  background: linear-gradient(180deg, #d97706 0%, #b45309 100%);
}

.btn-warning {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 2.375rem;
  padding: 0 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  color: #fff;
  background: #d97706;
  border: none;
  border-radius: 0.5rem;
  cursor: pointer;
}

.btn-warning:hover:not(:disabled) {
  background: #b45309;
}

.btn-warning:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.reset-pwd-preview {
  display: block;
  width: 100%;
  padding: 0.625rem 0.75rem;
  font-size: 0.875rem;
  font-family: ui-monospace, monospace;
  color: #0f172a;
  background: #f8fafc;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
  word-break: break-all;
}

.user-modal-header-danger {
  background: linear-gradient(180deg, #991b1b 0%, #7f1d1d 100%);
}

.btn-danger {
  height: 2.375rem;
  padding: 0 1rem;
  font-size: 0.875rem;
  font-weight: 600;
  border-radius: 0.5rem;
  border: 1px solid #7f1d1d;
  background: #b91c1c;
  color: #fff;
  cursor: pointer;
}

.btn-danger:hover:not(:disabled) {
  background: #991b1b;
}

.btn-danger:disabled {
  opacity: 0.55;
  cursor: wait;
}

.stats-grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: 0.75rem;
}

@media (min-width: 640px) {
  .stats-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.stat-card {
  display: flex;
  align-items: flex-start;
  gap: 0.875rem;
  padding: 1rem 1.125rem;
  border-radius: 0.625rem;
  border: 1px solid #e2e8f0;
  background: #fff;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
}

.stat-card-total {
  border-left: 4px solid var(--sv-brand-700);
}

.stat-card-active {
  border-left: 4px solid #059669;
}

.stat-card-inactive {
  border-left: 4px solid #94a3b8;
}

.stat-icon-wrap {
  flex-shrink: 0;
  width: 2.75rem;
  height: 2.75rem;
  border-radius: 0.5rem;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon-total {
  color: var(--sv-brand-800);
  background: var(--sv-brand-50);
}

.stat-icon-active {
  color: #047857;
  background: #ecfdf5;
}

.stat-icon-inactive {
  color: #64748b;
  background: #f1f5f9;
}

.stat-body {
  min-width: 0;
  flex: 1;
}

.stat-label {
  font-size: 0.6875rem;
  font-weight: 600;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #64748b;
  margin: 0;
}

.stat-value {
  margin: 0.25rem 0 0;
  font-size: 1.75rem;
  font-weight: 700;
  line-height: 1.1;
  font-variant-numeric: tabular-nums;
  color: #0f172a;
}

.stat-value-emerald {
  color: #047857;
}

.stat-value-muted {
  color: #475569;
}

.stat-value-row {
  display: flex;
  align-items: baseline;
  gap: 0.5rem;
  flex-wrap: wrap;
}

.stat-badge {
  font-size: 0.6875rem;
  font-weight: 700;
  padding: 0.125rem 0.4375rem;
  border-radius: 9999px;
  line-height: 1.2;
}

.stat-badge-emerald {
  color: #047857;
  background: #d1fae5;
}

.stat-badge-muted {
  color: #64748b;
  background: #e2e8f0;
}

.stat-meta {
  margin: 0.375rem 0 0;
  font-size: 0.75rem;
  color: #94a3b8;
  line-height: 1.3;
}

.toolbar-filters {
  display: flex;
  flex-shrink: 0;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}

.filter-select {
  appearance: none;
  height: 2.25rem;
  min-width: 9.75rem;
  padding: 0 2rem 0 0.625rem;
  border: 1px solid #cbd5e1;
  border-radius: 0.5rem;
  background-color: #fff;
  background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 24 24' stroke='%2364748b'%3E%3Cpath stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M19 9l-7 7-7-7'/%3E%3C/svg%3E");
  background-repeat: no-repeat;
  background-position: right 0.5rem center;
  background-size: 1rem;
  font-size: 0.8125rem;
  line-height: 1.25rem;
  color: #334155;
  cursor: pointer;
}

.filter-select-wide {
  min-width: 10.75rem;
}

.filter-select:focus {
  outline: none;
  border-color: var(--sv-brand-700);
  box-shadow: 0 0 0 2px rgb(44 120 200 / 0.18);
}

.filter-export-link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  white-space: nowrap;
  font-size: 0.8125rem;
  font-weight: 600;
  line-height: 1.25rem;
  color: #fff;
  padding: 0.5rem 0.9rem;
  border: 1px solid #1f4f85;
  border-radius: 0.5rem;
  background: #1f4f85;
  box-shadow: 0 1px 2px rgba(15, 23, 42, 0.12);
  cursor: pointer;
  transition: background-color 0.15s, box-shadow 0.15s;
}

.filter-export-link:hover:not(:disabled) {
  background: #183d68;
  border-color: #183d68;
}

.filter-export-link:focus-visible {
  outline: 2px solid #93c5fd;
  outline-offset: 2px;
}

.filter-export-link:disabled {
  color: #94a3b8;
  background: #f1f5f9;
  border-color: #e2e8f0;
  box-shadow: none;
  cursor: not-allowed;
}

.user-table {
  table-layout: fixed;
  width: 100%;
  border-collapse: collapse;
}

.col-no {
  width: 3rem;
}

.col-nama {
  width: 20%;
}

.col-username {
  width: 13%;
}

.col-role {
  width: 12%;
}

.col-unit {
  width: 30%;
}

.col-status {
  width: 10%;
}

.col-action {
  width: 10%;
}

.user-table th,
.user-table td {
  padding: 0.625rem 0.875rem;
  vertical-align: middle;
  box-sizing: border-box;
  line-height: 1.35;
}

.td-clip {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-cell-inner {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  min-width: 0;
  overflow: hidden;
}

.user-cell-inner--head {
  font: inherit;
  letter-spacing: inherit;
  text-transform: inherit;
  color: inherit;
}

.th-avatar-gap {
  flex-shrink: 0;
  width: 2rem;
  height: 2rem;
}

.td-center {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
}

.th-no,
.td-no {
  text-align: center;
}

.row-no {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 1.375rem;
  font-size: 0.75rem;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: #64748b;
}

.th-nama,
.td-nama,
.th-username,
.td-username,
.th-role,
.td-role,
.th-unit,
.td-unit {
  text-align: left;
}

.username-text {
  font-size: 0.8125rem;
  font-weight: 500;
  color: #334155;
}

.th-status,
.td-status,
.th-action,
.td-action {
  text-align: center;
  padding-left: 0.5rem;
  padding-right: 0.5rem;
}

.user-table-head .th-status,
.user-table-head .th-action {
  text-align: center;
}

.action-group {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
}

.user-table tbody td {
  border-bottom: 1px solid #e8edf2;
}

.user-table-row {
  transition: background-color 0.12s ease;
}

.user-table-row:hover {
  background-color: #f4f8fc;
}

.user-avatar {
  width: 2rem;
  height: 2rem;
  border-radius: 9999px;
  background: #e8f0f8;
  color: var(--sv-brand-800);
  font-size: 0.625rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  border: 1px solid var(--sv-brand-100);
}

.status-switch {
  position: relative;
  width: 2.25rem;
  height: 1.25rem;
  border-radius: 9999px;
  border: 1px solid transparent;
  transition: background-color 0.2s ease;
  cursor: pointer;
}

.status-switch:disabled {
  opacity: 0.55;
  cursor: wait;
}

.status-switch-on {
  background-color: #059669;
}

.status-switch-off {
  background-color: #cbd5e1;
}

.status-switch-knob {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 0.9rem;
  height: 0.9rem;
  border-radius: 9999px;
  background: #fff;
  box-shadow: 0 1px 2px rgb(0 0 0 / 0.15);
  transition: transform 0.2s ease;
}

.status-switch-on .status-switch-knob {
  transform: translateX(1rem);
}

.user-table tbody tr:nth-child(even):not(:only-child) {
  background-color: #fafbfc;
}

.role-pill {
  padding: 0.125rem 0.375rem;
  border-radius: 0.25rem;
  font-size: 0.6875rem;
  font-weight: 600;
  line-height: 1.35;
  border: 1px solid transparent;
  max-width: 100%;
  box-sizing: border-box;
}

.role-pill.td-clip {
  display: inline-block;
  max-width: 100%;
  vertical-align: middle;
}

.role-pill-super {
  color: #1e3a5f;
  background: #e8f0f8;
  border-color: #b8cfe6;
}

.role-pill-pimpinan {
  color: #1f4f85;
  background: #eef4fa;
  border-color: #c5d9ef;
}

.role-pill-unit {
  color: #334155;
  background: #f1f5f9;
  border-color: #cbd5e1;
}

.role-pill-admin {
  color: var(--sv-brand-900);
  background: var(--sv-brand-50);
  border-color: var(--sv-brand-100);
}

.role-pill-verifikator {
  color: #1e40af;
  background: #eff6ff;
  border-color: #93c5fd;
}

.action-btn {
  height: 1.5rem;
  width: 1.5rem;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: all 0.15s ease;
}

.action-btn-edit {
  color: var(--sv-brand-800);
  background: #fff;
  border-color: var(--sv-brand-100);
}

.action-btn-edit:hover {
  color: #fff;
  background: var(--sv-brand-700);
  border-color: var(--sv-brand-700);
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
