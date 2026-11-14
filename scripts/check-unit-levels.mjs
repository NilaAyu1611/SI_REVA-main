import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const envPath = path.resolve(import.meta.dirname, "..", ".env");
const line = fs.readFileSync(envPath, "utf8").split(/\r?\n/).find((r) => /^\s*DATABASE_URL\s*=/.test(r));
let databaseUrl = line.replace(/^\s*DATABASE_URL\s*=\s*/, "").trim().replace(/^["']|["']$/g, "");

const client = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
await client.connect();

const rows = await client.query(`
  SELECT kode, nama, level, parent_id,
    (SELECT kode FROM sireva.unit_kerja p WHERE p.id = u.parent_id) AS parent_kode
  FROM sireva.unit_kerja u
  WHERE kode IS NOT NULL
  ORDER BY level NULLS LAST, nama
`);

console.log("=== Unit dengan kode (level & induk) ===");
for (const r of rows.rows) {
  console.log(`L${r.level ?? "?"} | ${r.kode} | parent=${r.parent_kode ?? "-"}`);
}

const bad = await client.query(`
  SELECT COUNT(*)::int AS n FROM sireva.unit_kerja WHERE kode IS NOT NULL AND level IS NULL
`);
console.log("\nUnit resmi tanpa level:", bad.rows[0].n);

await client.end();
