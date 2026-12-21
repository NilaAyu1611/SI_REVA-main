import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'

let server
let preferSavedCapaianSnapshotTahunan
let resolveUnitKerjaIdForLaporanPreview

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [vue()],
    css: { postcss: { plugins: [] } },
    resolve: { alias: { '@': fileURLToPath(new URL('../app', import.meta.url)) } },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ preferSavedCapaianSnapshotTahunan, resolveUnitKerjaIdForLaporanPreview } =
    await server.ssrLoadModule('/app/utils/laporanPreviewUnit.ts'))
})

after(async () => {
  await server?.close()
})

const units = [{ id: 10, nama: 'Biro HOS', level: 2, parent_id: 2 }]

test('preferSavedCapaianSnapshotTahunan — draft dengan snapshot terisi', () => {
  const snap = { pkRows: [{ id: '1' }], capaianTw4Rows: [] }
  assert.equal(
    preferSavedCapaianSnapshotTahunan('Draft', snap, () => false),
    true,
  )
})

test('resolveUnitKerjaIdForLaporanPreview — dari nama unit laporan', () => {
  const id = resolveUnitKerjaIdForLaporanPreview({
    unitKerja: 'Biro HOS',
    report: { unitKerja: 'Biro HOS' },
    authUser: { unit_kerja_id: 99, unit_kerja: 'Sekretariat Utama' },
    units,
  })
  assert.equal(id, 10)
})