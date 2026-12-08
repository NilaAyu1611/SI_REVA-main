import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

let server
let resolveScope

before(async () => {
  server = await createServer({
    configFile: false,
    optimizeDeps: { noDiscovery: true, include: [] },
    resolve: { alias: { '@': fileURLToPath(new URL('../app', import.meta.url)) } },
    server: { middlewareMode: true, hmr: false, ws: false },
  })
  ;({ resolveDashboardKelompokScope: resolveScope } = await server.ssrLoadModule('/app/utils/dashboardKelompokScope.ts'))
})

after(async () => {
  await server?.close()
})

test('verifikator and super admin dashboards ignore their assigned unit', () => {
  const user = { unit_kerja_id: 3, unit_kerja: 'Unit A' }
  for (const role of ['verifikator', 'super_admin']) {
    assert.deepEqual(resolveScope(user, role), {})
  }
})

test('group dashboards retain the assigned unit scope', () => {
  const user = { unit_kerja_id: 3, unit_kerja: 'Unit A' }
  for (const role of ['pimpinan', 'user_admin']) {
    assert.deepEqual(resolveScope(user, role), { unitKerjaId: 3, unitLabel: 'Unit A' })
  }
})
