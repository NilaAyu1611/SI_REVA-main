import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

let server
let compile
let compileAnnual
let mapReport

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: { alias: { '@': fileURLToPath(new URL('../app', import.meta.url)) } },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ compileLaporanTriwulanData: compile } = await server.ssrLoadModule('/app/utils/laporanTriwulanCompile.ts'))
  ;({ compileLaporanTahunanData: compileAnnual } = await server.ssrLoadModule('/app/utils/laporanTahunanCompile.ts'))
  ;({ mapApiRowToLevelLaporanRecord: mapReport } = await server.ssrLoadModule('/app/utils/levelLaporanApi.ts'))
})

after(async () => {
  await server?.close()
  delete globalThis.$fetch
})

const unit = 'Biro Perencanaan dan Keuangan'
const master = [
  { id: 1, indikatorId: 1, unitKerjaId: 3, unitKerjaNama: unit, sasaran_kegiatan_text: 'Sasaran', indikatorNama: 'Koordinasi' },
  { id: 1, indikatorId: 2, unitKerjaId: 3, unitKerjaNama: unit, sasaran_kegiatan_text: 'Sasaran', indikatorNama: 'Anggaran' },
  { id: 1, indikatorId: 3, unitKerjaId: 3, unitKerjaNama: unit, sasaran_kegiatan_text: 'Sasaran', indikatorNama: 'Indikator tiga' },
  { id: 1, indikatorId: 4, unitKerjaId: 4, unitKerjaNama: unit, sasaran_kegiatan_text: 'Sasaran', indikatorNama: 'Unit lain' },
  { id: 847, indikatorId: 20, unitKerjaId: 3, unitKerjaNama: unit, sasaran_kegiatan_text: 'Sasaran', indikatorNama: 'Indikator lain' },
]

function report(recordId, status, extra = {}) {
  return {
    level: 'kegiatan', recordId, unitKerjaNama: unit, status, tahun: 2026, triwulan: 'IV',
    targetPkDisetujui: 100, realisasi: 75, updatedAt: '2026-12-01T10:00:00Z', ...extra,
  }
}

test('quarterly report includes only approved records for a matching indicator, unit, year and quarter', async () => {
  const queries = []
  let anggaranStatus = 'rejected'
  globalThis.$fetch = async (path, options) => {
    if (path === '/api/sasaran-kegiatan') return master
    if (path === '/api/sasaran-strategis' || path === '/api/sasaran-program') return []
    if (path === '/api/perencanaan/kegiatan/pk-usulan') return [
      { indikatorKinerjaId: 1, unitKerjaId: 3, unitKerjaNama: unit, status: 'approved', targetDisetujui: 100 },
      { indikatorKinerjaId: 1, unitKerjaId: 3, unitKerjaNama: unit, status: 'approved', targetDisetujui: 100 },
      { indikatorKinerjaId: 2, unitKerjaId: 3, unitKerjaNama: unit, status: 'approved', targetDisetujui: 96 },
    ]
    if (path === '/api/kinerja-level-laporan') {
      queries.push(options.query)
      return [
        report('1@3', 'approved', { realisasi: 99.9 }),
        report('1', 'approved', { realisasi: 20, updatedAt: '2026-12-02T10:00:00Z' }),
        report('2@3', anggaranStatus, { payload: { status: 'approved' } }),
        report('2', 'approved', { updatedAt: '2026-12-02T10:00:00Z' }),
        report('3@3', undefined, { payload: { status: 'approved' } }),
        report('847', 'approved'),
        report('1@4', 'approved'),
        report('4@4', 'approved'),
        report('4', 'approved', { unitKerjaId: 4 }),
        report('1@3', 'approved', { level: 'rencana-aksi' }),
        report('2@3', 'approved', { triwulan: 'III' }),
        report('2@3', 'approved', { tahun: 2025 }),
        report('2@3', 'approved', { unitKerjaNama: 'Unit lain' }),
      ]
    }
    return []
  }
  const result = await compile({
    tahun: 2026, triwulanFormLabel: 'Triwulan IV', unitKerja: unit, unitKerjaId: 3,
  })
  assert.deepEqual(result.capaianRows.map((row) => row.indikatorName), ['Koordinasi'])
  assert.deepEqual(result.pkRows.map((row) => row.indikatorName), ['Koordinasi'])
  assert.equal(result.capaianRows[0].realisasi, '99.9')
  assert.equal(result.unmatchedCapaianCount, 1)
  assert.equal(queries[0].unitKerja, unit)
  assert.equal(queries[0].unitKerjaId, undefined)
  assert.equal(queries[0].status, undefined)

  anggaranStatus = 'proposed'
  const pending = await compile({
    tahun: 2026, triwulanFormLabel: 'Triwulan IV', unitKerja: unit, unitKerjaId: 3,
  })
  assert.deepEqual(pending.capaianRows.map((row) => row.indikatorName), ['Koordinasi'])
  const annual = await compileAnnual({ tahun: 2026, unitKerja: unit, unitKerjaId: 3 })
  assert.deepEqual(annual.capaianTw4Rows.map((row) => row.indikatorName), ['Koordinasi'])

  anggaranStatus = 'approved'
  const afterApproval = await compile({
    tahun: 2026, triwulanFormLabel: 'Triwulan IV', unitKerja: unit, unitKerjaId: 3,
  })
  assert.deepEqual(afterApproval.capaianRows.map((row) => row.indikatorName), ['Anggaran', 'Koordinasi'])
  assert.deepEqual(afterApproval.pkRows.map((row) => row.indikatorName), ['Anggaran', 'Koordinasi'])
})

test('server unit, status, and timestamp take precedence over stale payload values', () => {
  const mapped = mapReport(report('1@3', 'rejected', {
    unitKerjaId: 3,
    payload: { unitKerja: 'Unit lain', status: 'approved', updatedAt: '2027-01-01T00:00:00Z' },
  }))
  assert.equal(mapped.unitKerja, unit)
  assert.equal(mapped.unitKerjaId, 3)
  assert.equal(mapped.status, 'rejected')
  assert.equal(mapped.updatedAt, '2026-12-01T10:00:00Z')
})

test('failure to load planning data does not silently produce an empty official report', async () => {
  globalThis.$fetch = async (path) => {
    if (path === '/api/sasaran-kegiatan') throw new Error('Planning unavailable')
    return []
  }
  await assert.rejects(compile({
    tahun: 2026, triwulanFormLabel: 'Triwulan IV', unitKerja: unit, unitKerjaId: 3,
  }), /Planning unavailable/)
})

test('failure to load approved PK does not silently produce a report', async () => {
  globalThis.$fetch = async (path) => {
    if (path === '/api/perencanaan/kegiatan/pk-usulan') throw new Error('PK unavailable')
    return []
  }
  await assert.rejects(compile({
    tahun: 2026, triwulanFormLabel: 'Triwulan IV', unitKerja: unit, unitKerjaId: 3,
  }), /PK unavailable/)
})

test('failure to load monitoring data does not silently produce a report', async () => {
  globalThis.$fetch = async (path) => {
    if (path === '/api/kinerja-level-laporan') throw new Error('Monitoring unavailable')
    return []
  }
  await assert.rejects(compile({
    tahun: 2026, triwulanFormLabel: 'Triwulan IV', unitKerja: unit, unitKerjaId: 3,
  }), /Monitoring unavailable/)
})

test('conflicting approved PK targets are not arbitrarily selected', async () => {
  globalThis.$fetch = async (path) => {
    if (path === '/api/sasaran-kegiatan') return master
    if (path === '/api/kinerja-level-laporan') return [report('1@3', 'approved')]
    if (path === '/api/perencanaan/kegiatan/pk-usulan') return [
      { indikatorKinerjaId: 1, unitKerjaId: 3, status: 'approved', targetDisetujui: 100 },
      { indikatorKinerjaId: 1, unitKerjaId: 3, status: 'approved', targetDisetujui: 90 },
    ]
    return []
  }
  await assert.rejects(compile({
    tahun: 2026, triwulanFormLabel: 'Triwulan IV', unitKerja: unit, unitKerjaId: 3,
  }), /Target PK disetujui.*Koordinasi.*berbeda/)
})
