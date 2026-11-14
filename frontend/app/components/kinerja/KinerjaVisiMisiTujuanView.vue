<template>
  <div class="kinerja-vmt-view w-full min-w-0 max-w-full space-y-5 pb-10">
    <h1 class="vmt-page-title">Visi, Misi &amp; Tujuan</h1>

    <div v-if="loading" class="vmt-state-panel">Memuat data…</div>
    <div v-else-if="errorMessage" class="vmt-state-panel vmt-state-panel--error">
      {{ errorMessage }}
      <button type="button" class="vmt-retry-btn" @click="refresh()">Coba lagi</button>
    </div>

    <template v-else>
      <section class="vmt-panel" aria-labelledby="vmt-visi-misi-heading">
        <header class="vmt-panel-head">
          <span class="vmt-panel-accent" aria-hidden="true" />
          <h2 id="vmt-visi-misi-heading" class="vmt-panel-title">Visi &amp; Misi</h2>
        </header>

        <div v-if="!visiMisiGroups.length" class="vmt-empty">—</div>

        <div v-else class="vmt-table-wrap min-w-0 overflow-x-auto">
          <table class="vmt-data-table w-full text-[12px] sm:text-[13px] border-collapse">
            <thead>
              <tr>
                <th scope="col" class="vmt-th vmt-th-kode">Kode</th>
                <th scope="col" class="vmt-th vmt-th-text">Nomenklatur</th>
              </tr>
            </thead>
            <tbody>
              <template v-for="visi in visiMisiGroups" :key="visi.id">
                <tr class="vmt-data-row vmt-data-row--visi">
                  <td class="vmt-td vmt-td-kode">
                    <span class="vmt-kode-badge vmt-kode-badge--visi">{{ visi.kode }}</span>
                  </td>
                  <td class="vmt-td vmt-td-text">
                    <span class="vmt-visi-text vmt-body-text" :title="visi.text">{{ visi.text }}</span>
                  </td>
                </tr>
                <tr
                  v-for="misi in visi.misi"
                  :key="misi.id"
                  class="vmt-data-row vmt-data-row--misi"
                >
                  <td class="vmt-td vmt-td-kode">
                    <span class="vmt-kode-badge vmt-kode-badge--misi">{{ misi.kode }}</span>
                  </td>
                  <td class="vmt-td vmt-td-text">
                    <span class="master-nomenklatur-text vmt-body-text" :title="misi.text">{{ misi.text }}</span>
                  </td>
                </tr>
              </template>
            </tbody>
          </table>
        </div>
      </section>

      <section class="vmt-panel vmt-panel--tujuan" aria-labelledby="vmt-tujuan-heading">
        <header class="vmt-panel-head">
          <span class="vmt-panel-accent vmt-panel-accent--tujuan" aria-hidden="true" />
          <h2 id="vmt-tujuan-heading" class="vmt-panel-title">Tujuan</h2>
        </header>

        <div class="vmt-table-wrap min-w-0 overflow-x-auto">
          <table class="vmt-data-table w-full text-[12px] sm:text-[13px] border-collapse">
            <thead>
              <tr>
                <th scope="col" class="vmt-th vmt-th-no">No</th>
                <th scope="col" class="vmt-th vmt-th-kode">Kode</th>
                <th scope="col" class="vmt-th vmt-th-text">Nomenklatur tujuan</th>
              </tr>
            </thead>
            <tbody>
              <tr v-if="!tujuanRows.length">
                <td colspan="3" class="vmt-empty-cell">—</td>
              </tr>
              <tr v-for="(row, index) in tujuanRows" :key="row.id" class="vmt-data-row">
                <td class="vmt-td vmt-td-no">
                  <span class="row-no">{{ index + 1 }}</span>
                </td>
                <td class="vmt-td vmt-td-kode">
                  <span class="vmt-kode-badge vmt-kode-badge--tujuan">{{ row.kode }}</span>
                </td>
                <td class="vmt-td vmt-td-text">
                  <span class="master-nomenklatur-text vmt-body-text" :title="row.text">{{ row.text }}</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </template>
  </div>
</template>

<script setup lang="ts">
import { useVisiMisiTujuanReadonly } from '@/composables/useVisiMisiTujuanReadonly'

const { loading, errorMessage, visiMisiGroups, tujuanRows, refresh } = useVisiMisiTujuanReadonly()
</script>

<style scoped>
.vmt-page-title {
  margin: 0 0 0.25rem;
  padding: 0 0.125rem;
  font-size: 1.5rem;
  font-weight: 600;
  color: #0f172a;
  letter-spacing: -0.02em;
}

.vmt-state-panel {
  padding: 2.5rem 1rem;
  text-align: center;
  font-size: 0.875rem;
  color: #64748b;
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
}

.vmt-state-panel--error {
  color: #b91c1c;
}

.vmt-retry-btn {
  display: block;
  margin: 0.75rem auto 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  padding: 0.375rem 0.75rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.375rem;
  background: #fff;
  cursor: pointer;
}

.vmt-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.04);
  overflow: hidden;
}

.vmt-panel-head {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.875rem 1.25rem;
  border-bottom: 1px solid #e8edf2;
  background: #fafbfc;
}

.vmt-panel-accent {
  width: 4px;
  align-self: stretch;
  min-height: 1.125rem;
  border-radius: 999px;
  background: var(--sv-brand-700, #2c78c8);
  flex-shrink: 0;
}

.vmt-panel-accent--tujuan {
  background: #d97706;
}

.vmt-panel-title {
  margin: 0;
  font-size: 0.8125rem;
  font-weight: 700;
  letter-spacing: 0.06em;
  text-transform: uppercase;
  color: #0f172a;
}

.vmt-empty {
  padding: 1.5rem 1.25rem;
  text-align: center;
  font-size: 0.8125rem;
  color: #94a3b8;
}

.vmt-th {
  padding: 0.65rem 0.875rem;
  font-size: 0.625rem;
  font-weight: 600;
  letter-spacing: 0.05em;
  text-transform: uppercase;
  color: #f8fafc;
  background: linear-gradient(180deg, var(--sv-brand-800, #1d5691) 0%, var(--sv-brand-900, #0e3359) 100%);
  text-align: left;
}

.vmt-th-no,
.vmt-th-kode,
.vmt-th-text {
  text-align: center;
}

.vmt-td {
  padding: 0.75rem 0.875rem;
  vertical-align: top;
  border-bottom: 1px solid #eef2f6;
}

.vmt-data-row:hover {
  background: #f8fafc;
}

.vmt-data-row--visi {
  background: linear-gradient(90deg, var(--sv-brand-50, #f3f8fc) 0%, #fff 100%);
}

.vmt-data-row--visi:not(:first-child) {
  border-top: 2px solid var(--sv-brand-100, #cbdeec);
}

.vmt-data-row--visi:hover {
  background: linear-gradient(90deg, #eaf3fa 0%, #f8fafc 100%);
}

.vmt-data-row--visi .vmt-td {
  padding-top: 0.9rem;
  padding-bottom: 0.9rem;
}

.vmt-data-row--misi {
  background: #fff;
}

.vmt-data-row--misi .vmt-td-text {
  padding-left: 1.35rem;
}

.vmt-data-row--misi + .vmt-data-row--visi {
  border-top: 2px solid var(--sv-brand-100, #cbdeec);
}

.vmt-td-kode,
.vmt-td-no {
  text-align: center;
  white-space: nowrap;
  width: 6.5rem;
}

.vmt-td-no {
  width: 3rem;
}

.vmt-kode-badge {
  display: inline-block;
  font-family: ui-monospace, monospace;
  font-size: 0.6875rem;
  font-weight: 700;
  letter-spacing: 0.02em;
  color: var(--sv-brand-900, #0e3359);
  padding: 0.2rem 0.5rem;
  border-radius: 0.375rem;
  background: linear-gradient(180deg, #fff 0%, var(--sv-brand-50, #f3f8fc) 100%);
  border: 1px solid var(--sv-brand-100, #cbdeec);
}

.vmt-kode-badge--visi {
  font-size: 0.75rem;
  color: #fff;
  background: linear-gradient(180deg, var(--sv-brand-700, #2c78c8) 0%, var(--sv-brand-800, #1d5691) 100%);
  border-color: var(--sv-brand-800, #1d5691);
  box-shadow: 0 1px 2px rgb(15 23 42 / 0.12);
}

.vmt-kode-badge--misi {
  font-weight: 600;
  color: var(--sv-brand-800, #1d5691);
  background: #fff;
}

.vmt-visi-text {
  font-size: 0.875rem;
  font-weight: 600;
  line-height: 1.5;
  color: #0f172a;
  letter-spacing: -0.01em;
}

.vmt-kode-badge--tujuan {
  color: #92400e;
  background: linear-gradient(180deg, #fff 0%, #fffbeb 100%);
  border-color: #fde68a;
}

.vmt-body-text {
  display: block;
  -webkit-line-clamp: unset;
  overflow: visible;
  text-align: left;
}

.vmt-empty-cell {
  padding: 1.25rem 1rem;
  text-align: center;
  color: #94a3b8;
  font-size: 0.8125rem;
}

.row-no {
  font-size: 0.75rem;
  font-weight: 600;
  color: #64748b;
  font-variant-numeric: tabular-nums;
}
</style>
