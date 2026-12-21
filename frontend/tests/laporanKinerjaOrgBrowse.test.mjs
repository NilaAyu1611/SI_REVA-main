import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'

let server
let buildKelompokTriwulanDirectory
let kelompokRootIdForUnitId

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [vue()],
    css: { postcss: { plugins: [] } },
    resolve: { alias: { '@': fileURLToPath(new URL('../app', import.meta.url)) } },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ buildKelompokTriwulanDirectory, kelompokRootIdForUnitId } = await server.ssrLoadModule(
    '/app/utils/laporanKinerjaOrgBrowse.ts',
  ))
})

after(async () => {
  await server?.close()
})

const units = [
  { id: 1, nama: 'LAN', level: 0, parent_id: null },
  { id: 2, nama: 'Sekretariat Utama', level: 1, parent_id: 1 },
  { id: 10, nama: 'Biro HOS', level: 2, parent_id: 2 },
  { id: 11, nama: 'Biro UKH', level: 2, parent_id: 2 },
]

test('kelompokRootIdForUnitId — eselon II mengikuti induk eselon I', () => {
  const byId = new Map(units.map((u) => [u.id, u]))
  assert.equal(kelompokRootIdForUnitId(10, byId), 2)
  assert.equal(kelompokRootIdForUnitId(2, byId), 2)
})

test('buildKelompokTriwulanDirectory — kelompokkan per Setama', () => {
  const records = [
    {
      id: 1,
      tahun: 2026,
      triwulan: 'Triwulan I',
      unitKerja: 'Biro HOS',
      status: 'draft',
      savedAt: '2026-12-01T10:00:00+07:00',
    },
    {
      id: 2,
      tahun: 2026,
      triwulan: 'Triwulan II',
      unitKerja: 'Biro UKH',
      status: 'draft',
      savedAt: '2026-12-02T10:00:00+07:00',
    },
  ]
  const groups = buildKelompokTriwulanDirectory(records, 2026, units)
  assert.equal(groups.length, 1)
  assert.match(groups[0].kelompokName, /sekretariat utama/i)
  assert.equal(groups[0].units.length, 2)
  assert.equal(groups[0].reportCount, 2)
  assert.ok(groups[0].units[0].cells[0].savedAt)
})