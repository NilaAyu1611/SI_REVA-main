#!/usr/bin/env node
/**
 * Inventaris kode per role (folder `roles/<slug>/` dan route group admin).
 * Usage: node scripts/list-role-files.mjs [verifikator|unit_kerja|all]
 */
import { readdir, stat } from 'node:fs/promises'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const frontendRoot = join(fileURLToPath(new URL('..', import.meta.url)))

const ROLE_ROOTS = {
  verifikator: join(frontendRoot, 'roles', 'verifikator'),
  unit_kerja: join(frontendRoot, 'roles', 'unit_kerja'),
  super_admin: join(frontendRoot, 'app', 'pages', '[slug]', '(superAdmin)'),
  user_admin: join(frontendRoot, 'app', 'pages', '[slug]', '(userAdmin)'),
  shared: join(frontendRoot, 'app', 'pages', '[slug]', '(common)'),
}

const ROLE_EXTRA = {
  super_admin: [join(frontendRoot, 'app', 'components', 'superadmin'), join(frontendRoot, 'app', 'components', 'master')],
  user_admin: [join(frontendRoot, 'app', 'components', 'user')],
  shared: [join(frontendRoot, 'app', 'components', 'kinerja'), join(frontendRoot, 'app', 'components', 'UI')],
}

async function walkFiles(dir, acc = []) {
  let st
  try {
    st = await stat(dir)
  } catch {
    return acc
  }
  if (st.isFile()) {
    const name = dir.split(/[/\\]/).pop()
    if (!name?.endsWith('.md')) acc.push(dir)
    return acc
  }
  if (!st.isDirectory()) return acc
  for (const ent of await readdir(dir, { withFileTypes: true })) {
    await walkFiles(join(dir, ent.name), acc)
  }
  return acc
}

function rel(p) {
  return relative(frontendRoot, p).replace(/\\/g, '/')
}

const filter = process.argv[2] || 'all'
const roles =
  filter === 'all'
    ? Object.keys(ROLE_ROOTS)
    : filter in ROLE_ROOTS
      ? [filter]
      : (console.error(`Role tidak dikenal: ${filter} (verifikator | unit_kerja | …)`), process.exit(1))

for (const role of roles) {
  console.log(`\n=== role: ${role} ===\n`)
  const root = ROLE_ROOTS[role]
  console.log(`Root: ${rel(root)}/\n`)
  const files = await walkFiles(root)
  files.sort().forEach((p) => console.log(`  ${rel(p)}`))
  for (const extra of ROLE_EXTRA[role] || []) {
    const more = await walkFiles(extra)
    more.sort().forEach((p) => console.log(`  ${rel(p)}`))
  }
}