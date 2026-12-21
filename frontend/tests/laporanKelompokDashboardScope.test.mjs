import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'
import vue from '@vitejs/plugin-vue'

let server
let filterLaporanByKelompokUnitNames
let unitReportMatchesKelompokMember
let capaianUnitNamesFromDashboardStats

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    plugins: [vue()],
    css: { postcss: { plugins: [] } },
    resolve: { alias: { '@': fileURLToPath(new URL('../app', import.meta.url)) } },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({
    filterLaporanByKelompokUnitNames,
    unitReportMatchesKelompokMember,
    capaianUnitNamesFromDashboardStats,
  } = await server.ssrLoadModule('/app/utils/laporanKelompokDashboardScope.ts'))
})

after(async () => {
  await server?.close()
})

test('unitReportMatchesKelompokMember — nama persis dan segmen koma', () => {
  assert.equal(unitReportMatchesKelompokMember('Biro HOS', 'Biro HOS'), true)
  assert.equal(unitReportMatchesKelompokMember('A, Biro HOS', 'Biro HOS'), true)
  assert.equal(unitReportMatchesKelompokMember('Biro UKH', 'Biro HOS'), false)
})

test('filterLaporanByKelompokUnitNames mengikuti capaianUnit dashboard', () => {
  const allowed = capaianUnitNamesFromDashboardStats({
    capaianUnit: [{ name: 'Biro A' }, { name: 'Biro B' }],
    kelompokUnitKerjaNama: 'Deputi X',
  })
  const rows = [
    { id: 1, unitKerja: 'Biro A' },
    { id: 2, unitKerja: 'Biro Setama' },
  ]
  const out = filterLaporanByKelompokUnitNames(rows, allowed)
  assert.equal(out.length, 1)
  assert.equal(out[0].id, 1)
})