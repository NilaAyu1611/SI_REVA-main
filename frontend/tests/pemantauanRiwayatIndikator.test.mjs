import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createServer } from 'vite'

let server
let riwayatIndikator

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ riwayatIndikator } = await server.ssrLoadModule('/app/utils/pemantauanRiwayatIndikator.ts'))
})

after(async () => {
  await server?.close()
})

function row(id, recordId, eventType, createdAt, extra = {}) {
  return {
    id, recordId, level: 'kegiatan', unitKerjaId: 3, tahun: 2026, triwulan: 'IV',
    eventType, createdAt, actorRole: eventType === 'rejected' || eventType === 'approved' ? 'verifikator' : 'unit',
    label: eventType, ...extra,
  }
}

test('one indicator timeline merges local and server events without mixing other indicators', () => {
  const rows = [
    row(1, '12@3', 'submitted', '2026-12-02T03:00:10Z', { versiId: 10, versiNo: 1 }),
    row(2, '12@3', 'rejected', '2026-12-02T03:10:10Z', { catatan: 'Perbaiki target' }),
    row(3, '12@3', 'resubmitted', '2026-12-02T03:20:10Z', { versiId: 11, versiNo: 2 }),
    row(4, '13@3', 'approved', '2026-12-02T03:25:00Z'),
    row(5, '12@4', 'approved', '2026-12-02T03:26:00Z'),
  ]
  const local = [
    { at: '2026-12-02T03:00:00Z', status: 'proposed', actor: 'unit', label: 'Diajukan' },
    { at: '2026-12-02T03:10:00Z', status: 'rejected', actor: 'verifikator', label: 'Ditolak', catatan: 'Perbaiki target' },
    { at: '2026-12-02T03:20:00Z', status: 'proposed', actor: 'unit', label: 'Diajukan ulang', catatan: 'Perbaiki target' },
  ]

  const result = riwayatIndikator(rows, local, 'kegiatan', '12', 3)
  assert.deepEqual(result.map((event) => event.status), ['proposed', 'rejected', 'proposed'])
  assert.deepEqual(result.map((event) => event.versiId), [10, null, 11])
  assert.equal(result[1].catatan, 'Perbaiki target')
  assert.equal(result[2].catatan, null)
  assert.ok(result.every((event) => !event.localOnly))
})

test('preserves local-only history and distinct archived submissions', () => {
  const rows = [
    row(1, '12', 'submitted', '2026-12-02T03:00:10Z', { versiId: 10, versiNo: 1 }),
    row(2, '12', 'submitted', '2026-12-02T03:05:10Z', { versiId: 11, versiNo: 2 }),
    row(3, '12', 'rejected', '2026-12-02T03:10:10Z'),
    row(4, '12', 'rejected', '2026-12-02T03:10:20Z'),
  ]
  const local = [
    { at: '2026-12-02T03:30:00Z', status: 'approved', actor: 'verifikator', label: 'Disetujui' },
  ]

  const result = riwayatIndikator(rows, local, 'kegiatan', '12@3', 3)
  assert.deepEqual(result.map((event) => event.status), ['proposed', 'proposed', 'rejected', 'approved'])
  assert.equal(result[3].localOnly, true)
})

test('matches a super admin submission saved on behalf of the unit', () => {
  const rows = [row(1, '12@3', 'submitted', '2026-12-02T03:00:10Z', { versiId: 10, versiNo: 1 })]
  const local = [{ at: '2026-12-02T03:00:00Z', status: 'proposed', actor: 'sistem', label: 'Diajukan' }]
  const result = riwayatIndikator(rows, local, 'kegiatan', '12', 3)
  assert.equal(result.length, 1)
  assert.equal(result[0].versiId, 10)
})
