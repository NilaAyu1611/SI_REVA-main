import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'

let server
let snapshotIndicatorRecord
let Document
let RiwayatPanel

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [vue()],
    css: { postcss: { plugins: [] } },
    resolve: { alias: [
      { find: '@/components/pemantauan', replacement: fileURLToPath(new URL('../roles/unit_kerja/app/components/pemantauan', import.meta.url)) },
      { find: '@', replacement: fileURLToPath(new URL('../app', import.meta.url)) },
    ] },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ snapshotIndicatorRecord } = await server.ssrLoadModule('/app/utils/pemantauanLaporanVersiApi.ts'))
  ;({ default: Document } = await server.ssrLoadModule(
    '/roles/unit_kerja/app/components/pemantauan/PemantauanLaporanVersiDocument.vue',
  ))
  ;({ default: RiwayatPanel } = await server.ssrLoadModule(
    '/roles/unit_kerja/app/components/pemantauan/PemantauanLaporanRiwayatPanel.vue',
  ))
})

after(async () => {
  await server?.close()
})

function snapshot(triwulan, realisasi, payload) {
  return {
    tahun: 2026,
    triwulan,
    rows: [
      { level: 'kegiatan', recordId: '12@3', tahun: 2026, triwulan, status: 'proposed',
        targetPkDisetujui: 100, realisasi, payload: JSON.stringify(payload) },
      { level: 'kegiatan', recordId: '13@3', tahun: 2026, triwulan, realisasi: 999 },
      { level: 'kegiatan', recordId: '12@4', tahun: 2026, triwulan, realisasi: 888 },
    ],
  }
}

async function render(snapshotValue, record) {
  return renderToString(createSSRApp(Document, {
    tahun: 2026, triwulan: snapshotValue.triwulan, versiNo: 1, unitLabel: 'Unit',
    snapshot: snapshotValue, indicatorRecord: record, indikatorLabel: 'Indikator A',
  }))
}

test('TW IV document displays the selected submission and its saved analysis and proposal', async () => {
  const first = snapshot('IV', 40, {
    analisisCapaianKinerja: ['Analisis sebelum revisi'],
    targetRenstra: 80,
    kodeIndikator: 'IK-1',
    namaIndikator: 'Nama saat pengajuan',
    usulanTargetTahunDepan: 0,
    usulanTargetAlasan: 'Alasan sebelum revisi',
    linkReferensi: 'https://example.test/bukti',
    capaianAksi: [{ id: 'a', uraian: 'Aktivitas A', capaian: 'Selesai' }],
  })
  const revised = snapshot('IV', 70, {
    analisisCapaianKinerja: ['Analisis sesudah revisi'],
    usulanTargetTahunDepan: 120,
    usulanTargetAlasan: 'Alasan setelah revisi',
  })
  const original = snapshotIndicatorRecord(first, 'kegiatan', '12@3')
  const updated = snapshotIndicatorRecord(revised, 'kegiatan', '12@3')
  const html = await render(first, original)
  const revisedHtml = await render(revised, updated)
  assert.match(html, /Capaian indikator/)
  assert.match(html, /Nama saat pengajuan/)
  assert.doesNotMatch(html, /12@3/)
  assert.match(html, /Terhadap Target PK/)
  assert.match(html, /Terhadap Target Renstra/)
  assert.match(html, /50%/)
  assert.doesNotMatch(html, /nama saat ini/)
  assert.match(html, /Analisis sebelum revisi/)
  assert.match(html, /Perbandingan antara target dan realisasi/)
  assert.match(html, /Angka usulan 2027: 0/)
  assert.match(html, /Alasan sebelum revisi/)
  assert.match(html, /Aktivitas A/)
  assert.match(html, /example\.test\/bukti/)
  assert.doesNotMatch(html, /999|888|sesudah revisi/)
  assert.match(revisedHtml, /Analisis sesudah revisi/)
  assert.match(revisedHtml, /Angka usulan 2027: 120/)
  assert.match(revisedHtml, /Indikator \(nama saat ini\): Indikator A/)
  assert.doesNotMatch(revisedHtml, /12@3/)
  assert.doesNotMatch(revisedHtml, /sebelum revisi/)
})

test('TW I–III document uses quarterly fields and does not invent an annual proposal', async () => {
  const saved = snapshot('II', 50, {
    analisaPencapaian: 'Pencapaian triwulan',
    analisaPermasalahan: 'Permasalahan triwulan',
    rencanaTindakLanjut: 'Tindak lanjut triwulan',
  })
  const html = await render(saved, snapshotIndicatorRecord(saved, 'kegiatan', '12@3'))
  assert.match(html, /Pencapaian triwulan/)
  assert.match(html, /Permasalahan triwulan/)
  assert.match(html, /Tindak lanjut triwulan/)
  assert.doesNotMatch(html, /Usulan target tahun berikutnya/)
})

test('missing, differently scoped, or ambiguous indicator is not substituted', () => {
  const saved = snapshot('IV', 40, {})
  assert.equal(snapshotIndicatorRecord(saved, 'program', '12@3'), null)
  assert.equal(snapshotIndicatorRecord(saved, 'kegiatan', '12'), null)
  assert.equal(snapshotIndicatorRecord(null, 'kegiatan', '12@3'), null)
  saved.rows.push({ ...saved.rows[0] })
  assert.equal(snapshotIndicatorRecord(saved, 'kegiatan', '12@3'), null)
})

test('submission without an archive displays a disabled button and an explanation', async () => {
  const html = await renderToString(createSSRApp(RiwayatPanel, {
    tahun: 2026, triwulan: 'IV', twLabel: 'Triwulan IV', unitKerjaId: null,
    unitLabel: 'Unit', level: 'kegiatan', recordId: '12@3',
    localEntries: [{ at: '2026-12-02T03:00:00Z', status: 'proposed', actor: 'unit', label: 'Pengajuan pertama' }],
  }))
  assert.match(html, /disabled[^>]*>[\s\S]*?Lihat isi pengajuan/)
  assert.match(html, /Isi pengajuan ini tidak tersimpan dalam arsip/)
})
