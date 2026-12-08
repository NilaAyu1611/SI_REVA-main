import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const envPath = path.resolve(import.meta.dirname, "..", ".env");
const line = fs.readFileSync(envPath, "utf8").split(/\r?\n/).find((row) => /^\s*DATABASE_URL\s*=/.test(row));
let databaseUrl = line.replace(/^\s*DATABASE_URL\s*=\s*/, "").trim().replace(/^["']|["']$/g, "");

const client = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
await client.connect();

const demos = await client.query(`
  SELECT u.username, r.kode AS role_kode, uk.kode AS unit_kode
  FROM sireva.users u
  LEFT JOIN sireva.user_roles ur ON ur.user_id = u.id
  LEFT JOIN sireva.roles r ON r.id = ur.role_id
  LEFT JOIN sireva.unit_kerja uk ON uk.id = ur.unit_kerja_id
  WHERE u.username LIKE 'demo_%'
  ORDER BY u.username
`);

const counts = await client.query(`
  SELECT
    (SELECT COUNT(*)::int FROM sireva.users WHERE username NOT LIKE 'demo_%') AS real_users,
    (SELECT COUNT(*)::int FROM sireva.unit_kerja WHERE kode IS NOT NULL) AS units,
    (SELECT COUNT(*)::int FROM sireva.sasaran_strategis) AS sasaran_strategis,
    (SELECT COUNT(*)::int FROM sireva.sasaran_program) AS sasaran_program,
    (SELECT COUNT(*)::int FROM sireva.sasaran_kegiatan) AS sasaran_kegiatan,
    (SELECT COUNT(*)::int FROM sireva.indikator_kinerja) AS indikator_kinerja
`);

console.log("=== DEMO LOGIN (pemancing) ===");
for (const row of demos.rows) {
  console.log(`${row.username} | ${row.role_kode} | ${row.unit_kode}`);
}
console.log("\n=== DATA MASTER (bukan dari Excel otomatis) ===");
console.log(counts.rows[0]);

await client.end();
