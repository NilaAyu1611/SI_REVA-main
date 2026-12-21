import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

let server
let resolveLaporanHeaderSavedAt

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: { alias: { '@': fileURLToPath(new URL('../app', import.meta.url)) } },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ resolveLaporanHeaderSavedAt } = await server.ssrLoadModule('/app/utils/laporanHeaderSavedAt.ts'))
})

after(async () => {
  await server?.close()
})

test('resolveLaporanHeaderSavedAt — savedAt / snake / array', () => {
  assert.equal(
    resolveLaporanHeaderSavedAt({ savedAt: '2026-12-01T10:30:00+07:00' }),
    '2026-12-01T03:30:00.000Z',
  )
  assert.equal(
    resolveLaporanHeaderSavedAt({ created_at: '2026-06-15T08:00:00Z' }),
    '2026-06-15T08:00:00.000Z',
  )
  assert.equal(resolveLaporanHeaderSavedAt({ id: 1 }), null)
  assert.ok(resolveLaporanHeaderSavedAt({ createdAt: [2026, 3, 10, 14, 5, 30] })?.includes('2026'))
  assert.ok(
    resolveLaporanHeaderSavedAt({
      savedAt: {
        year: 2026,
        monthValue: 12,
        dayOfMonth: 15,
        hour: 10,
        minute: 44,
        second: 56,
      },
    })?.includes('2026'),
  )
})