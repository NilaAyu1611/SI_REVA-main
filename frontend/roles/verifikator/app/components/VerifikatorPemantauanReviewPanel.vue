<template>
  <aside class="vr-panel">
    <header class="vr-head">
      <button type="button" class="vr-close" aria-label="Tutup" @click="$emit('close')">×</button>
      <nav class="vr-flow" aria-label="Konteks laporan">
        <span>{{ row.unitLabel }}</span>
        <span class="vr-sep">›</span>
        <span>{{ row.sasaranKode }}</span>
        <span class="vr-sep">›</span>
        <span>{{ row.kodeIk }}</span>
        <span class="vr-sep">›</span>
        <strong>{{ row.triwulanLabel }}</strong>
      </nav>
      <p class="vr-sas-title">{{ row.sasaranTitle }}</p>
      <p class="vr-ik-title">{{ row.indikatorLabel }}</p>
      <p class="vr-status" :class="`vr-status--${row.status}`">{{ row.statusLabel }} · Tahun {{ tahun }}</p>
    </header>

    <div v-if="!laporan" class="vr-body vr-empty">
      Unit belum mengisi atau mengajukan laporan triwulan ini.
    </div>
    <div v-else class="vr-body">
      <ul class="vr-tw-timeline" aria-label="Status laporan per triwulan">
        <li
          v-for="item in twTimeline"
          :key="item.tw"
          class="vr-tw-timeline-item"
          :class="{ 'is-here': item.tw === row.triwulan, [`st--${item.bucket}`]: true }"
        >
          <span class="vr-tw-tl-label">{{ item.label }}</span>
          <span class="vr-tw-tl-val">{{ item.summary }}</span>
        </li>
      </ul>

      <section class="vr-sec">
        <h3 class="vr-sec-title">Capaian indikator</h3>
        <dl class="vr-metrics">
          <div><dt>Target Renstra</dt><dd>{{ row.targetRenstraDisplay ?? '—' }}</dd></div>
          <div><dt>Target PK</dt><dd>{{ row.targetDisplay }}</dd></div>
          <div><dt>Capaian TW</dt><dd>{{ row.realisasiDisplay }}</dd></div>
        </dl>
        <div class="vr-pb" aria-hidden="true">
          <i :style="{ width: `${Math.min(100, Math.max(0, row.capaianPct))}%` }" />
        </div>
        <p class="vr-pb-cap">{{ row.capaianPct }}% terhadap Target PK</p>
      </section>

      <section v-if="laporan.linkReferensi" class="vr-sec">
        <h3 class="vr-sec-title">Kertas kerja / bukti</h3>
        <a
          v-if="isUrl(laporan.linkReferensi)"
          :href="laporan.linkReferensi"
          target="_blank"
          rel="noopener"
          class="vr-link"
        >{{ laporan.linkReferensi }}</a>
        <p v-else class="vr-text">{{ laporan.linkReferensi }}</p>
      </section>

      <section v-if="row.triwulan !== 'IV'" class="vr-sec">
        <h3 class="vr-sec-title">Analisa triwulan (TW I–III)</h3>
        <div v-if="laporan.analisaPencapaian" class="vr-field">
          <p class="vr-label">Pencapaian</p>
          <p class="vr-text">{{ laporan.analisaPencapaian }}</p>
        </div>
        <div v-if="laporan.analisaPermasalahan" class="vr-field">
          <p class="vr-label">Permasalahan</p>
          <p class="vr-text">{{ laporan.analisaPermasalahan }}</p>
        </div>
        <div v-if="laporan.rencanaTindakLanjut" class="vr-field">
          <p class="vr-label">Tindak lanjut</p>
          <p class="vr-text">{{ laporan.rencanaTindakLanjut }}</p>
        </div>
        <p
          v-if="!laporan.analisaPencapaian && !laporan.analisaPermasalahan && !laporan.rencanaTindakLanjut"
          class="vr-muted"
        >
          Belum ada narasi analisa.
        </p>
      </section>

      <section v-if="row.triwulan === 'IV'" class="vr-sec">
        <h3 class="vr-sec-title">Analisis capaian kinerja tahunan</h3>
        <ol v-if="analisisPoints.length" class="vr-analisis">
          <li v-for="(text, i) in analisisPoints" :key="i">
            <span class="vr-n">{{ i + 1 }}.</span>
            <div>
              <p class="vr-an-label">{{ tw4Labels[i] }}</p>
              <p class="vr-text">{{ text || '—' }}</p>
            </div>
          </li>
        </ol>
        <div v-if="laporan.usulanTargetTahunDepan != null" class="vr-usulan">
          <p class="vr-label">{{ usulanLabel }}</p>
          <p class="vr-text">
            <strong>{{ laporan.usulanTargetTahunDepan }}</strong>
            <template v-if="laporan.usulanTargetAlasan"> — {{ laporan.usulanTargetAlasan }}</template>
          </p>
        </div>
      </section>

      <section class="vr-sec vr-sec--ra">
        <h3 class="vr-sec-title">Realisasi rencana aksi</h3>
        <p class="vr-muted vr-ra-note">
          Aktivitas mengikuti sasaran kegiatan indikator ini (satu paket laporan dengan capaian IK).
        </p>
        <table v-if="laporan.capaianAksi?.length" class="vr-ra">
          <thead>
            <tr>
              <th>Aktivitas (perencanaan)</th>
              <th>Capaian / realisasi TW</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="line in laporan.capaianAksi" :key="line.id">
              <td>{{ line.uraian }}</td>
              <td>{{ line.capaian?.trim() ? line.capaian : '—' }}</td>
            </tr>
          </tbody>
        </table>
        <p v-else class="vr-muted">Belum ada entri realisasi aktivitas.</p>
      </section>

      <section v-if="laporan.updatedAt" class="vr-sec vr-sec--meta">
        <h3 class="vr-sec-title">Riwayat pengajuan</h3>
        <ul class="vr-history">
          <li>
            <span>Terakhir diperbarui unit</span>
            <time>{{ formatTime(laporan.updatedAt) }}</time>
          </li>
          <li v-if="laporan.status === 'proposed'">
            <span>Menunggu keputusan verifikator</span>
          </li>
          <li v-else-if="laporan.status === 'approved'">
            <span>Disetujui verifikator</span>
          </li>
          <li v-else-if="laporan.status === 'rejected'">
            <span>Diminta revisi</span>
          </li>
        </ul>
        <p v-if="laporan.catatanVerifikator" class="vr-catatan-prev">
          <strong>Catatan sebelumnya:</strong> {{ laporan.catatanVerifikator }}
        </p>
      </section>

      <section class="vr-sec vr-sec--act">
        <label class="vr-label">Catatan verifikator</label>
        <textarea
          :value="catatan"
          rows="3"
          class="vr-input"
          :placeholder="canAct ? 'Wajib diisi jika minta revisi' : 'Hanya baca — menunggu pengajuan unit'"
          :disabled="!canAct"
          @input="$emit('update:catatan', ($event.target as HTMLTextAreaElement).value)"
        />
        <div class="vr-actions">
          <button type="button" class="vr-btn vr-btn--ok" :disabled="acting || !canAct" @click="$emit('approve')">
            Setujui laporan
          </button>
          <button type="button" class="vr-btn vr-btn--no" :disabled="acting || !canAct" @click="$emit('reject')">
            Minta revisi
          </button>
        </div>
        <p v-if="!canAct" class="vr-hint">
          Verifikasi hanya pada status <strong>menunggu verifikasi</strong> (unit sudah mengajukan).
        </p>
      </section>
    </div>
  </aside>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { KinerjaIntegrationLevel, LaporanTriwulan } from '@/utils/kinerjaIntegrationStore'
import { getLevelLaporan, listLevelLaporan } from '@/utils/kinerjaIntegrationStore'
import {
  PEMANTAUAN_ANALISIS_TW4_LABELS,
  PEMANTAUAN_USULAN_TARGET_LABEL,
} from '@/utils/pemantauanAnalisisTw4'
import { PEMANTAUAN_TW_ORDER } from '@/utils/unitPemantauanTriwulan'
import {
  verifikatorLaporanStatusBucket,
  verifikatorLaporanStatusLabel,
  verifikatorTriwulanShort,
  type VerifikatorLaporanRow,
} from '@/utils/verifikatorLaporanRows'
import { formatPemantauanNum } from '@/utils/pemantauanDisplay'

const props = defineProps<{
  row: VerifikatorLaporanRow
  tahun: string | number
  catatan: string
  acting?: boolean
}>()

defineEmits<{
  close: []
  approve: []
  reject: []
  'update:catatan': [value: string]
}>()

const level = computed((): KinerjaIntegrationLevel => props.row.integrationLevel ?? 'kegiatan')
const tw4Labels = PEMANTAUAN_ANALISIS_TW4_LABELS
const usulanLabel = PEMANTAUAN_USULAN_TARGET_LABEL

const laporan = computed(() => {
  const y = Number(props.tahun)
  if (!Number.isFinite(y)) return null
  return getLevelLaporan(level.value, props.row.recordId, y, props.row.triwulan)
})

const canAct = computed(() => props.row.status === 'menunggu' && laporan.value?.status === 'proposed')

const analisisPoints = computed(() => {
  const lap = laporan.value
  if (!lap?.analisisCapaianKinerja?.length) return []
  return PEMANTAUAN_ANALISIS_TW4_LABELS.map((_, i) => lap.analisisCapaianKinerja?.[i]?.trim() ?? '')
})

const twTimeline = computed(() => {
  const y = Number(props.tahun)
  if (!Number.isFinite(y)) return []
  const all = listLevelLaporan().filter(
    (r) => r.level === level.value && String(r.recordId) === String(props.row.recordId) && r.tahun === y,
  )
  return PEMANTAUAN_TW_ORDER.map((tw: LaporanTriwulan) => {
    const lap = all.find((r) => r.triwulan === tw) ?? getLevelLaporan(level.value, props.row.recordId, y, tw)
    const hasRealisasi = lap?.realisasi != null
    const bucket = verifikatorLaporanStatusBucket(lap?.status, hasRealisasi)
    const cap =
      hasRealisasi && lap?.realisasi != null ? formatPemantauanNum(lap.realisasi) : '—'
    return {
      tw,
      label: verifikatorTriwulanShort(tw),
      bucket,
      summary: `${cap} · ${verifikatorLaporanStatusLabel(bucket)}`,
    }
  })
})

function isUrl(s: string) {
  return /^https?:\/\//i.test(s.trim())
}

function formatTime(iso: string) {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(iso))
  } catch {
    return iso
  }
}
</script>

<style scoped>
.vr-panel {
  background: #fff;
  border: 1px solid #e2e8f0;
  border-radius: 0.75rem;
  position: sticky;
  top: 1rem;
  max-height: calc(100vh - 2rem);
  overflow: auto;
}
.vr-head {
  position: relative;
  padding: 1rem 1.1rem;
  border-bottom: 1px solid #e2e8f0;
  background: linear-gradient(180deg, #f8fafc 0%, #fff 100%);
}
.vr-close {
  position: absolute;
  top: 0.45rem;
  right: 0.45rem;
  border: none;
  background: none;
  font-size: 1.35rem;
  line-height: 1;
  color: #94a3b8;
  cursor: pointer;
}
.vr-flow {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.25rem;
  font-size: 0.6875rem;
  font-weight: 600;
  color: #64748b;
}
.vr-sep {
  color: #cbd5e1;
}
.vr-sas-title {
  margin: 0.5rem 0 0;
  font-size: 0.75rem;
  font-weight: 600;
  color: #475569;
  line-height: 1.35;
}
.vr-ik-title {
  margin: 0.35rem 0 0;
  font-size: 0.9375rem;
  font-weight: 800;
  line-height: 1.35;
}
.vr-status {
  display: inline-block;
  margin: 0.5rem 0 0;
  font-size: 0.625rem;
  font-weight: 800;
  text-transform: uppercase;
  padding: 0.15rem 0.5rem;
  border-radius: 999px;
}
.vr-status--menunggu {
  background: #fef3c7;
  color: #b45309;
}
.vr-status--disetujui {
  background: #dcfce7;
  color: #166534;
}
.vr-status--ditolak {
  background: #fee2e2;
  color: #991b1b;
}
.vr-status--draft,
.vr-status--belum {
  background: #f1f5f9;
  color: #64748b;
}
.vr-body {
  padding: 0.85rem 1.1rem 1.15rem;
}
.vr-empty {
  font-size: 0.8125rem;
  color: #64748b;
}
.vr-tw-timeline {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 0.35rem;
  list-style: none;
  margin: 0 0 0.85rem;
  padding: 0;
}
.vr-tw-timeline-item {
  padding: 0.35rem 0.25rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.45rem;
  text-align: center;
  font-size: 0.5625rem;
}
.vr-tw-timeline-item.is-here {
  border-color: #2563eb;
  box-shadow: 0 0 0 1px #2563eb;
  background: #eff6ff;
}
.vr-tw-tl-label {
  display: block;
  font-weight: 800;
  color: #334155;
}
.vr-tw-tl-val {
  display: block;
  margin-top: 0.15rem;
  color: #64748b;
  line-height: 1.25;
}
.vr-sec {
  margin-bottom: 0.85rem;
  padding-bottom: 0.85rem;
  border-bottom: 1px solid #f1f5f9;
}
.vr-sec--act {
  border-bottom: none;
  margin-bottom: 0;
  padding-bottom: 0;
}
.vr-sec-title {
  margin: 0 0 0.45rem;
  font-size: 0.6875rem;
  font-weight: 800;
  text-transform: uppercase;
  letter-spacing: 0.04em;
  color: #334155;
}
.vr-metrics {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 0.5rem;
  margin: 0;
}
.vr-metrics dt {
  margin: 0;
  font-size: 0.5625rem;
  font-weight: 600;
  color: #94a3b8;
  text-transform: uppercase;
}
.vr-metrics dd {
  margin: 0.1rem 0 0;
  font-size: 0.8125rem;
  font-weight: 800;
  font-variant-numeric: tabular-nums;
}
.vr-pb {
  margin-top: 0.5rem;
  height: 0.35rem;
  border-radius: 999px;
  background: #e2e8f0;
  overflow: hidden;
}
.vr-pb i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #0d9488, #2563eb);
  border-radius: inherit;
}
.vr-pb-cap {
  margin: 0.25rem 0 0;
  font-size: 0.6875rem;
  color: #64748b;
  font-weight: 600;
}
.vr-label {
  margin: 0 0 0.2rem;
  font-size: 0.625rem;
  font-weight: 700;
  text-transform: uppercase;
  color: #94a3b8;
}
.vr-text {
  margin: 0;
  font-size: 0.8125rem;
  line-height: 1.45;
  color: #334155;
  white-space: pre-wrap;
}
.vr-muted {
  margin: 0;
  font-size: 0.75rem;
  color: #94a3b8;
}
.vr-ra-note {
  margin-bottom: 0.45rem;
}
.vr-link {
  font-size: 0.8125rem;
  color: var(--sv-brand-700, #2663a3);
  word-break: break-all;
}
.vr-ra {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
}
.vr-ra th,
.vr-ra td {
  border-bottom: 1px solid #f1f5f9;
  padding: 0.4rem 0.25rem;
  text-align: left;
  vertical-align: top;
}
.vr-analisis {
  margin: 0;
  padding: 0;
  list-style: none;
}
.vr-analisis li {
  display: grid;
  grid-template-columns: 1.25rem 1fr;
  gap: 0.35rem;
  margin-bottom: 0.55rem;
}
.vr-n {
  font-weight: 800;
  color: #64748b;
}
.vr-an-label {
  margin: 0 0 0.15rem;
  font-size: 0.625rem;
  font-weight: 700;
  color: #64748b;
}
.vr-history {
  list-style: none;
  margin: 0;
  padding: 0;
  font-size: 0.75rem;
}
.vr-history li {
  display: flex;
  justify-content: space-between;
  gap: 0.5rem;
  padding: 0.25rem 0;
  border-bottom: 1px dashed #f1f5f9;
  color: #475569;
}
.vr-catatan-prev {
  margin: 0.5rem 0 0;
  padding: 0.45rem 0.55rem;
  border-radius: 0.45rem;
  background: #fef2f2;
  font-size: 0.75rem;
  color: #991b1b;
}
.vr-input {
  width: 100%;
  margin-top: 0.25rem;
  padding: 0.5rem 0.6rem;
  font-size: 0.8125rem;
  border: 1px solid #e2e8f0;
  border-radius: 0.5rem;
}
.vr-actions {
  display: flex;
  gap: 0.5rem;
  margin-top: 0.65rem;
}
.vr-btn {
  flex: 1;
  padding: 0.5rem 0.65rem;
  font-size: 0.8125rem;
  font-weight: 700;
  border-radius: 0.5rem;
  border: 1px solid transparent;
  cursor: pointer;
}
.vr-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.vr-btn--ok {
  background: #047857;
  color: #fff;
}
.vr-btn--no {
  background: #fff;
  border-color: #fecaca;
  color: #b91c1c;
}
.vr-hint {
  margin: 0.5rem 0 0;
  font-size: 0.6875rem;
  color: #94a3b8;
}
</style>