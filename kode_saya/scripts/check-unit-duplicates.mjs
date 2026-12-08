import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const envPath = path.resolve(import.meta.dirname, "..", ".env");
const line = fs.readFileSync(envPath, "utf8").split(/\r?\n/).find((r) => /^\s*DATABASE_URL\s*=/.test(r));
let databaseUrl = line.replace(/^\s*DATABASE_URL\s*=\s*/, "").trim().replace(/^["']|["']$/g, "");

const client = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
await client.connect();

const dup = await client.query(`
  SELECT lower(trim(nama)) AS nama_norm, COUNT(*)::int AS c,
    array_agg(id ORDER BY id) AS ids,
    array_agg(level ORDER BY id) AS levels,
    array_agg(kode ORDER BY id) AS kodes
  FROM sireva.unit_kerja
  GROUP BY lower(trim(nama))
  HAVING COUNT(*) > 1
  ORDER BY c DESC
`);

console.log("Duplicate nama groups:", dup.rowCount);
for (const r of dup.rows) {
  console.log(r.c, r.nama_norm, "ids", r.ids, "levels", r.levels, "kodes", r.kodes);
}

const nullLevel = await client.query(`
  SELECT id, nama, level, kode FROM sireva.unit_kerja WHERE level IS NULL ORDER BY nama LIMIT 20
`);
console.log("\nRows with NULL level:", nullLevel.rowCount);
for (const r of nullLevel.rows) console.log(r.id, r.nama, r.kode);

await client.end();
