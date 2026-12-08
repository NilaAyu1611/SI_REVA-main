import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const envPath = path.resolve(import.meta.dirname, "..", ".env");
const line = fs.readFileSync(envPath, "utf8").split(/\r?\n/).find((row) => /^\s*DATABASE_URL\s*=/.test(row));
let databaseUrl = line.replace(/^\s*DATABASE_URL\s*=\s*/, "").trim().replace(/^["']|["']$/g, "");

const client = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
await client.connect();

const users = await client.query(`
  SELECT
    u.id,
    u.username,
    u.alias,
    u.unit_kerja AS unit_legacy_text,
    u.unit_kerja_id,
    uk.kode AS unit_kode,
    uk.nama AS unit_nama,
    u.role_id AS legacy_role_id,
    u.role AS legacy_role_text,
    r.kode AS legacy_role_kode,
    (SELECT COUNT(*)::int FROM sireva.user_roles ur WHERE ur.user_id = u.id) AS user_role_count
  FROM sireva.users u
  LEFT JOIN sireva.unit_kerja uk ON uk.id = u.unit_kerja_id
  LEFT JOIN sireva.roles r ON r.id = u.role_id
  ORDER BY u.username
`);

const assignments = await client.query(`
  SELECT
    u.username,
    r.kode AS role_kode,
    r.nama_role,
    uk.kode AS unit_kode,
    uk.nama AS unit_nama
  FROM sireva.user_roles ur
  JOIN sireva.users u ON u.id = ur.user_id
  JOIN sireva.roles r ON r.id = ur.role_id
  JOIN sireva.unit_kerja uk ON uk.id = ur.unit_kerja_id
  ORDER BY u.username, r.kode, uk.kode
`);

let migrationIssues = [];
try {
  const issues = await client.query(`SELECT * FROM sireva.organizational_migration_issues ORDER BY source_table, source_id`);
  migrationIssues = issues.rows;
} catch {
  migrationIssues = null;
}

const withRoles = users.rows.filter((u) => u.user_role_count > 0);
const withoutRoles = users.rows.filter((u) => u.user_role_count === 0);
const noUnitId = users.rows.filter((u) => !u.unit_kerja_id);
const demo = users.rows.filter((u) => u.username.startsWith("demo_"));

console.log("=== RINGKASAN ===");
console.log(`Total users: ${users.rows.length}`);
console.log(`  Dengan user_roles: ${withRoles.length}`);
console.log(`  Tanpa user_roles (legacy saja): ${withoutRoles.length}`);
console.log(`  Tanpa unit_kerja_id: ${noUnitId.length}`);
console.log(`  Akun demo_*: ${demo.length}`);

console.log("\n=== TANPA user_roles (perlu perbaikan jika dipakai login baru) ===");
for (const u of withoutRoles) {
  console.log(
    `- id=${u.id} ${u.username} | legacy role: ${u.legacy_role_kode ?? u.legacy_role_text ?? "?"} (id=${u.legacy_role_id ?? "null"}) | unit_id=${u.unit_kerja_id ?? "NULL"} | unit_text="${u.unit_legacy_text ?? ""}"`,
  );
}

console.log("\n=== SEMUA USER (unit + legacy role + jumlah assignment) ===");
for (const u of users.rows) {
  const flag = u.user_role_count === 0 ? " [NO user_roles]" : "";
  const unit = u.unit_kode ? `${u.unit_kode}` : u.unit_kerja_id ? `id=${u.unit_kerja_id}` : "unit?";
  console.log(
    `${u.username}${flag} | roles=${u.user_role_count} | legacy=${u.legacy_role_kode ?? u.legacy_role_text ?? "-"} | unit=${unit}`,
  );
}

console.log("\n=== DETAIL user_roles (semua baris) ===");
for (const row of assignments.rows) {
  console.log(`${row.username} -> ${row.role_kode} @ ${row.unit_kode}`);
}

if (migrationIssues === null) {
  console.log("\n=== organizational_migration_issues: view tidak ada ===");
} else if (migrationIssues.length === 0) {
  console.log("\n=== organizational_migration_issues: kosong (OK) ===");
} else {
  console.log(`\n=== organizational_migration_issues (${migrationIssues.length}) ===`);
  for (const row of migrationIssues) {
    console.log(`${row.source_table} id=${row.source_id} ${row.issue_code}: ${row.legacy_value ?? ""}`);
  }
}

await client.end();
