import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import vm from 'node:vm'
import { parse } from '@vue/compiler-sfc'
import ts from 'typescript'

async function loadHandler(file, name) {
  const source = await readFile(new URL(file, import.meta.url), 'utf8')
  const script = parse(source).descriptor.scriptSetup
  assert.ok(script)
  const parsed = ts.createSourceFile(file, script.content, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
  const handler = parsed.statements.find((node) =>
    ts.isFunctionDeclaration(node) && node.name?.text === name)
  assert.ok(handler, `Missing handler ${name}`)
  return ts.transpileModule(handler.getText(parsed), {
    compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.None },
  }).outputText
}

const userPage = '../app/pages/[slug]/(userAdmin)/master-user.vue'
const settingsModal = '../app/components/user/EselonPasswordSettingsModal.vue'

const cases = [
  { file: userPage, name: 'saveUser', invoke: 'saveUser()', url: '/api/users', method: 'POST', create: true },
  { file: userPage, name: 'saveUser', invoke: 'saveUser()', url: '/api/users', method: 'POST' },
  { file: userPage, name: 'confirmResetPasswordFromEdit', invoke: 'confirmResetPasswordFromEdit()', url: '/api/users/reset-password', method: 'POST' },
  { file: userPage, name: 'patchUserActive', invoke: 'patchUserActive({ id: 1, nama: "User", username: "user" }, false)', url: '/api/users/status', method: 'PATCH' },
  { file: userPage, name: 'confirmDeleteUser', invoke: 'confirmDeleteUser()', url: '/api/users', method: 'DELETE' },
  { file: settingsModal, name: 'save', invoke: 'save()', url: '/api/settings/eselon-passwords', method: 'PUT' },
]

for (const scenario of cases) {
  test(`${scenario.name} sends the browser header${scenario.create ? ' when creating a user' : ''}`, async () => {
    const handler = await loadHandler(scenario.file, scenario.name)
    const requests = []
    const errors = []
    let refreshed = 0
    const record = async (url, options) => {
      requests.push({ url, options })
      return { ok: true, json: async () => ({}) }
    }
    const context = {
      fetch: record,
      $fetch: record,
      formData: { id: scenario.create ? null : 1, username: 'user', alias: 'User', unit_kerja_id: 3, role_id: 5, role: 'unit', is_active: true },
      formResetPassword: { value: 'test-password' },
      resetPasswordConfirmModal: { loading: false },
      deleteModal: { id: 1, username: 'user', loading: false },
      isSaving: { value: false },
      isResettingPassword: { value: false },
      statusUpdatingId: { value: null },
      saving: { value: false },
      form: { eselon_i: 'test-one', eselon_ii: 'test-two' },
      toast: { success() {}, error(...args) { errors.push(args) } },
      refresh: async () => { refreshed++ },
      closeModal() {},
      closeResetPasswordConfirmModal() {},
      resetDeleteModal() {},
      showOneTimePassword() {},
      emit() {},
      close() {},
    }

    await vm.runInNewContext(`${handler}\n${scenario.invoke}`, context)

    assert.equal(errors.length, 0)
    assert.equal(requests.length, 1)
    assert.equal(requests[0].url, scenario.url)
    assert.equal(requests[0].options.method, scenario.method)
    assert.equal(requests[0].options.headers['X-Requested-With'], 'XMLHttpRequest')
    assert.ok(requests[0].options.body)
    assert.equal(refreshed, 1)
  })
}
