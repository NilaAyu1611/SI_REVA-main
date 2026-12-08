import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const root = path.resolve(import.meta.dirname, "..");
const envPath = path.join(root, ".env");
const envText = fs.readFileSync(envPath, "utf8");
const line = envText.split(/\r?\n/).find((row) => /^\s*DATABASE_URL\s*=/.test(row));
if (!line) {
  console.error("DATABASE_URL not found in .env");
  process.exit(1);
}
let databaseUrl = line.replace(/^\s*DATABASE_URL\s*=\s*/, "").trim();
if (
  (databaseUrl.startsWith('"') && databaseUrl.endsWith('"')) ||
  (databaseUrl.startsWith("'") && databaseUrl.endsWith("'"))
) {
  databaseUrl = databaseUrl.slice(1, -1);
}

const client = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
await client.connect();

const tables = await client.query(`
  SELECT table_name
  FROM information_schema.tables
  WHERE table_schema = 'sireva'
    AND table_name IN ('user_roles', 'permissions', 'role_permissions', 'unit_kerja')
  ORDER BY table_name
`);

const migrationJournal = await client.query(`
  SELECT EXISTS (
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'drizzle' AND table_name = '__drizzle_migrations'
  ) AS has_journal
`);

let applied = [];
if (migrationJournal.rows[0]?.has_journal) {
  const rows = await client.query(`SELECT id, hash, created_at FROM drizzle.__drizzle_migrations ORDER BY created_at`);
  applied = rows.rows;
}

const counts = await client.query(`
  SELECT
    (SELECT COUNT(*)::int FROM sireva.unit_kerja WHERE kode IS NOT NULL) AS canonical_units,
    (SELECT COUNT(*)::int FROM sireva.user_roles) AS user_role_rows,
    (SELECT COUNT(*)::int FROM sireva.permissions) AS permission_rows,
    (SELECT COUNT(*)::int FROM sireva.role_permissions) AS role_permission_rows
`);

console.log("Connected to Supabase/PostgreSQL (host redacted).");
console.log("Organizational tables present:", tables.rows.map((row) => row.table_name).join(", ") || "(none)");
console.log("Counts:", counts.rows[0]);
console.log("Drizzle migrations applied:", applied.length);
for (const row of applied) {
  console.log(" -", row.created_at?.toISOString?.() ?? row.created_at, row.hash?.slice?.(0, 12) ?? row.hash);
}

await client.end();
