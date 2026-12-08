import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

let server
let store
let api
const data = new Map()
const record = {
  level: 'kegiatan', recordId: 12, rowKey: '12', tahun: 2026, triwulan: 'IV',
  unitKerja: 'Unit', targetPkDisetujui: 100, realisasi: 90, linkReferensi: 'https://example.test',
  analisa: 'Analisa', capaianAksi: [], status: 'proposed', updatedAt: '2026-12-02T03:00:00Z',
}

before(async () => {
  globalThis.localStorage = {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
  }
  globalThis.window = { dispatchEvent() {} }
  globalThis.CustomEvent = class { constructor(type, options) { this.type = type; this.detail = options.detail } }
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: { alias: { '@': fileURLToPath(new URL('../app', import.meta.url)) } },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  store = await server.ssrLoadModule('/app/utils/kinerjaIntegrationStore.ts')
  api = await server.ssrLoadModule('/app/utils/levelLaporanApi.ts')
})

after(async () => {
  await server?.close()
  delete globalThis.localStorage
  delete globalThis.$fetch
  delete globalThis.window
  delete globalThis.CustomEvent
})

test('local save can avoid a second submission request', async () => {
  let requests = 0
  globalThis.$fetch = async () => {
    requests++
    return { success: true, synced: 1 }
  }
  store.saveLevelLaporan(record, { notify: false, sync: false })
  await new Promise((resolve) => setTimeout(resolve, 20))
  assert.equal(requests, 0)
  assert.equal(store.getLevelLaporan('kegiatan', 12, 2026, 'IV').status, 'proposed')
  assert.equal(await store.syncLevelLaporanToBackendAsync(record), true)
  assert.equal(requests, 1)
})

test('unconfirmed or failed submission is not reported as synced or retried on another endpoint', async () => {
  let requests = 0
  globalThis.$fetch = async () => {
    requests++
    return { success: true, synced: 0, message: 'No rows saved' }
  }
  assert.equal(await store.syncLevelLaporanToBackendAsync(record), false)
  assert.equal(requests, 1)

  globalThis.$fetch = async () => {
    requests++
    throw Object.assign(new Error('Network failed'), { statusCode: 503 })
  }
  assert.equal(await store.syncLevelLaporanToBackendAsync(record), false)
  assert.equal(requests, 2)
})

test('legacy endpoint is used when the current endpoint is unavailable', async () => {
  const paths = []
  globalThis.$fetch = async (path) => {
    paths.push(path)
    if (paths.length === 1) throw Object.assign(new Error('Not found'), { statusCode: 404 })
    return { success: true, synced: 1 }
  }
  assert.equal(await store.syncLevelLaporanToBackendAsync(record), true)
  assert.deepEqual(paths, ['/api/kinerja-level-laporan/sync', '/api/laporan-kinerja-triwulan/sync'])
})

test('delete keeps cache if server rejects or fails the request', async () => {
  data.clear()
  const options = { level: 'kegiatan', recordId: '12@3', tahun: 2026, triwulan: 'IV', unitKerja: 'Unit' }
  store.saveLevelLaporan({ ...record, recordId: '12@3' }, { notify: false, sync: false })
  globalThis.$fetch = async () => ({ success: false, deleted: 0 })
  assert.equal(await api.deleteLevelLaporanAndCache(options), false)
  assert.ok(store.getLevelLaporan('kegiatan', '12@3', 2026, 'IV'))
  globalThis.$fetch = async () => { throw new Error('Network failed') }
  await assert.rejects(api.deleteLevelLaporanAndCache(options), /Network failed/)
  assert.ok(store.getLevelLaporan('kegiatan', '12@3', 2026, 'IV'))
})

test('confirmed deletion removes matching alias only, retaining other units and quarters', async () => {
  data.clear()
  for (const row of [
    { ...record, recordId: '12@3' },
    { ...record, recordId: 12 },
    { ...record, recordId: '12@4', unitKerja: 'Other' },
    { ...record, recordId: '12@3', triwulan: 'III', status: 'draft' },
  ]) store.saveLevelLaporan(row, { notify: false, sync: false })
  globalThis.$fetch = async () => ({ success: true, deleted: 1 })
  assert.equal(await api.deleteLevelLaporanAndCache({
    level: 'kegiatan', recordId: '12@3', tahun: 2026, triwulan: 'IV', unitKerja: 'Unit',
  }), true)
  assert.equal(store.getLevelLaporan('kegiatan', '12@3', 2026, 'IV'), null)
  assert.equal(store.getLevelLaporan('kegiatan', 12, 2026, 'IV'), null)
  assert.ok(store.getLevelLaporan('kegiatan', '12@4', 2026, 'IV'))
  assert.equal(store.getLevelLaporan('kegiatan', '12@3', 2026, 'III').status, 'draft')
})
