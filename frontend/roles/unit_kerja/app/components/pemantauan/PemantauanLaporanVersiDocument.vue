<template>
  <article :id="PEMANTAUAN_VERSI_DOC_ID" class="pv-doc">
    <header class="pv-doc__head">
      <p class="pv-doc__eyebrow">Arsip pemantauan · versi {{ versiNo }}</p>
      <h1 class="pv-doc__title">
        {{ unitLabel }} · {{ twLabel }} · {{ tahun }}
      </h1>
      <p v-if="capturedAt" class="pv-doc__meta">Snapshot: {{ formatRiwayatWaktu(capturedAt) }}</p>
      <p v-if="indicatorRecord?.namaIndikator" class="pv-doc__meta">
        Indikator: {{ indicatorRecord.kodeIndikator }} · {{ indicatorRecord.namaIndikator }}
      </p>
      <p v-else-if="indikatorLabel" class="pv-doc__meta">Indikator (nama saat ini): {{ indikatorLabel }}</p>
      <p v-if="isFinal" class="pv-doc__final">Versi final (disetujui)</p>
    </header>

    <p v-if="!rows.length" class="pv-doc__empty">Tidak ada baris indikator dalam snapshot ini.</p>

    <section
      v-for="(row, index) in rows"
      :key="row.rowKey"
      class="pv-doc__block"
    >
      <h2 class="pv-doc__block-title">
        {{ levelLabel(row.level) }}
        <template v-if="!indicatorRecord">
          · {{ [row.kodeIndikator, row.namaIndikator].filter(Boolean).join(' · ') || `Indikator ${index + 1}` }}
        </template>
        <span class="pv-doc__status" :data-status="row.status">{{ statusLabel(row.status) }}</span>
      </h2>
      <dl class="pv-doc__metrics">
        <div v-if="row.targetPkDisetujui != null">
          <dt>Target PK</dt>
          <dd>{{ row.targetPkDisetujui }}</dd>
        </div>
        <div v-if="row.realisasi != null">
          <dt>Capaian indikator</dt>
          <dd>{{ row.realisasi }}</dd>
        </div>
        <div v-if="row.targetRenstra != null">
          <dt>Target Renstra</dt>
          <dd>{{ row.targetRenstra }}</dd>
        </div>
        <div v-if="computeCapaianPct(row.targetPkDisetujui, row.realisasi) != null">
          <dt>Terhadap Target PK</dt>
          <dd>{{ computeCapaianPct(row.targetPkDisetujui, row.realisasi) }}%</dd>
        </div>
        <div v-if="computeCapaianPct(row.targetRenstra ?? null, row.realisasi) != null">
          <dt>Terhadap Target Renstra</dt>
          <dd>{{ computeCapaianPct(row.targetRenstra ?? null, row.realisasi) }}%</dd>
        </div>
      </dl>
      <div v-if="row.capaianAksi?.length" class="pv-doc__field">
        <h3>Capaian kegiatan / rencana aksi</h3>
        <table class="pv-doc__table">
          <thead>
            <tr>
              <th>Uraian</th>
              <th>Capaian</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="line in row.capaianAksi" :key="line.id">
              <td>{{ line.uraian }}</td>
              <td>{{ line.capaian }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <TextBlock v-if="row.analisaPencapaian" title="Analisis pencapaian" :text="row.analisaPencapaian" />
      <TextBlock v-else-if="row.analisa && !row.analisisCapaianKinerja?.some((t) => t?.trim())" title="Analisis" :text="row.analisa" />
      <TextBlock v-if="row.analisaPermasalahan" title="Permasalahan / kendala" :text="row.analisaPermasalahan" />
      <TextBlock
        v-if="row.rencanaTindakLanjut && !row.analisisCapaianKinerja?.some((t) => t?.trim())"
        title="Rencana tindak lanjut"
        :text="row.rencanaTindakLanjut"
      />
      <a
        v-if="row.linkReferensi?.trim()"
        class="pv-doc__link"
        :href="row.linkReferensi"
        target="_blank"
        rel="noopener noreferrer"
      >Kertas kerja / link referensi: {{ row.linkReferensi }}</a>
      <template v-if="row.analisisCapaianKinerja?.some((t) => t?.trim())">
        <h3 class="pv-doc__sub">Analisis capaian kinerja (TW IV)</h3>
        <ol class="pv-doc__list">
          <li v-for="(t, i) in row.analisisCapaianKinerja" :key="i">
            <strong>{{ analisisLabels[i] || `Poin ${i + 1}` }}</strong>
            <p class="pv-doc__para">{{ t || '—' }}</p>
          </li>
        </ol>
      </template>
      <div v-if="row.usulanTargetTahunDepan != null || row.usulanTargetAlasan" class="pv-doc__field">
        <h3>Usulan target tahun berikutnya</h3>
        <p>Angka usulan {{ tahun + 1 }}: {{ row.usulanTargetTahunDepan ?? '—' }}</p>
        <p class="pv-doc__para">Alasan / keterangan: {{ row.usulanTargetAlasan || '—' }}</p>
      </div>
      <TextBlock
        v-if="row.rencanaTindakLanjut && row.analisisCapaianKinerja?.some((t) => t?.trim())"
        title="Rencana tindak lanjut"
        :text="row.rencanaTindakLanjut"
      />
      <TextBlock
        v-if="row.catatanVerifikator"
        title="Catatan verifikator"
        :text="row.catatanVerifikator"
        variant="note"
      />
    </section>
  </article>
</template>

<script setup lang="ts">
import { computed, defineComponent, h } from 'vue'
import type { LevelLaporanRecord } from '@/utils/kinerjaIntegrationStore'
import { computeCapaianPct } from '@/utils/kinerjaIntegrationStore'
import type { PemantauanVersiSnapshot } from '@/utils/pemantauanLaporanVersiApi'
import { snapshotRowsToLevelRecords } from '@/utils/pemantauanLaporanVersiApi'
import { PEMANTAUAN_VERSI_DOC_ID } from '@/utils/pemantauanLaporanVersiPrint'
import { formatRiwayatWaktu } from '@/utils/laporanRiwayat'
import { PEMANTAUAN_ANALISIS_TW4_LABELS } from '@/utils/pemantauanAnalisisTw4'

const props = defineProps<{
  tahun: number
  triwulan: string
  versiNo: number
  unitLabel: string
  isFinal?: boolean
  capturedAt?: string
  snapshot: PemantauanVersiSnapshot | null
  indicatorRecord?: LevelLaporanRecord
  indikatorLabel?: string
}>()

const TextBlock = defineComponent({
  name: 'TextBlock',
  props: {
    title: { type: String, required: true },
    text: { type: String, required: true },
    variant: { type: String, default: 'default' },
  },
  setup(p) {
    return () =>
      p.text?.trim()
        ? h('div', { class: ['pv-doc__field', p.variant === 'note' && 'pv-doc__field--note'] }, [
            h('h3', p.title),
            h('p', { class: 'pv-doc__para' }, p.text),
          ])
        : null
  },
})

const rows = computed(() => props.indicatorRecord ? [props.indicatorRecord] : snapshotRowsToLevelRecords(props.snapshot))
const analisisLabels = PEMANTAUAN_ANALISIS_TW4_LABELS

const twLabel = computed(() => {
  const m: Record<string, string> = { I: 'TW I', II: 'TW II', III: 'TW III', IV: 'TW IV' }
  return m[props.triwulan] ?? `TW ${props.triwulan}`
})

function levelLabel(level: LevelLaporanRecord['level']) {
  if (level === 'strategis') return 'Sasaran Strategis'
  if (level === 'program') return 'Sasaran Program'
  return 'Sasaran Kegiatan'
}

function statusLabel(status: string) {
  const s = status.toLowerCase()
  if (s === 'proposed') return 'Diajukan'
  if (s === 'approved') return 'Disetujui'
  if (s === 'rejected') return 'Revisi'
  return 'Draft'
}

</script>

<style scoped>
.pv-doc {
  padding: 1.25rem 1.5rem 2rem;
  font-size: 0.8125rem;
  color: #0f172a;
  line-height: 1.5;
}
.pv-doc__head {
  border-bottom: 2px solid #1e3a5f;
  padding-bottom: 0.75rem;
  margin-bottom: 1.25rem;
}
.pv-doc__eyebrow {
  margin: 0;
  font-size: 0.65rem;
  font-weight: 800;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #64748b;
}
.pv-doc__title {
  margin: 0.35rem 0 0;
  font-size: 1.15rem;
  font-weight: 800;
}
.pv-doc__meta,
.pv-doc__empty {
  margin: 0.35rem 0 0;
  color: #64748b;
}
.pv-doc__final {
  display: inline-block;
  margin: 0.5rem 0 0;
  padding: 0.2rem 0.5rem;
  border-radius: 0.35rem;
  background: #ecfdf5;
  color: #047857;
  font-weight: 700;
  font-size: 0.7rem;
}
.pv-doc__block {
  margin-bottom: 1.25rem;
  padding-bottom: 1rem;
  border-bottom: 1px solid #e2e8f0;
  break-inside: avoid;
}
.pv-doc__block-title {
  margin: 0 0 0.5rem;
  font-size: 0.9rem;
  font-weight: 800;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 0.5rem;
}
.pv-doc__status {
  font-size: 0.65rem;
  font-weight: 700;
  padding: 0.15rem 0.45rem;
  border-radius: 999px;
  background: #f1f5f9;
  color: #475569;
}
.pv-doc__status[data-status='approved'] {
  background: #dcfce7;
  color: #15803d;
}
.pv-doc__metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  margin: 0 0 0.75rem;
  font-size: 0.75rem;
}
.pv-doc__metrics dt {
  font-weight: 700;
  color: #64748b;
}
.pv-doc__metrics dd {
  margin: 0.15rem 0 0;
  font-weight: 700;
}
.pv-doc__field h3,
.pv-doc__sub {
  margin: 0.5rem 0 0.25rem;
  font-size: 0.75rem;
  font-weight: 800;
  color: #334155;
}
.pv-doc__para {
  margin: 0;
  white-space: pre-wrap;
}
.pv-doc__field--note {
  background: #fff7ed;
  border: 1px solid #fed7aa;
  border-radius: 0.5rem;
  padding: 0.65rem 0.75rem;
}
.pv-doc__table {
  width: 100%;
  border-collapse: collapse;
  font-size: 0.75rem;
  margin-top: 0.35rem;
}
.pv-doc__table th,
.pv-doc__table td {
  border: 1px solid #cbd5e1;
  padding: 0.35rem 0.5rem;
  text-align: left;
  vertical-align: top;
}
.pv-doc__table th {
  background: #f8fafc;
  font-weight: 700;
}
.pv-doc__list {
  margin: 0.25rem 0 0;
  padding-left: 1.25rem;
}
.pv-doc__list li {
  margin-bottom: 0.6rem;
}
.pv-doc__link {
  overflow-wrap: anywhere;
}
.pv-doc__link {
  display: inline-block;
  margin-top: 0.35rem;
  font-weight: 700;
  color: #1d4ed8;
}
</style>