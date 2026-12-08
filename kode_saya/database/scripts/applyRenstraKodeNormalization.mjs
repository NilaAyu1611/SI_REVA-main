/**
 * Normalisasi kode Renstra: strip (SS-1, SP-1, SK-1) → titik (SS.01, SP.01, SK.01) + IKU.
 * Gabungan isi 0017_renstra_kode_dot_notation.sql + 0019_renstra_sasaran_kode_dot_repair.sql
 *
 * Usage (dari root proyek atau folder ini):
 *   node database/scripts/applyRenstraKodeNormalization.mjs
 *   node database/scripts/applyRenstraKodeNormalization.mjs --dry-run
 *
 * Aman dijalankan berulang (idempotent).
 */
import dotenv from "dotenv";
import pg from "pg";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const dryRun = process.argv.includes("--dry-run");
const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
dotenv.config({ path: join(root, ".env") });

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL tidak ada di .env");
  process.exit(1);
}

const files = [
  "0017_renstra_kode_dot_notation.sql",
  "0019_renstra_sasaran_kode_dot_repair.sql",
];

const client = new pg.Client({ connectionString: url, ssl: { rejectUnauthorized: false } });
await client.connect();

try {
  if (!dryRun) await client.query("BEGIN");
  for (const file of files) {
    const sql = readFileSync(join(root, "database/migrations", file), "utf8");
    console.log(dryRun ? `[dry-run] ${file}` : `Menjalankan ${file}…`);
    if (!dryRun) await client.query(sql);
  }
  if (!dryRun) await client.query("COMMIT");

  const audit = await client.query(`
    SELECT
      (SELECT count(*)::int FROM sireva.sasaran_strategis WHERE deleted_at IS NULL AND kode_ss ~ '^SS[\\-]') AS ss_strip,
      (SELECT count(*)::int FROM sireva.sasaran_strategis WHERE deleted_at IS NULL AND kode_ss ~ '^SS\\.') AS ss_dot,
      (SELECT count(*)::int FROM sireva.sasaran_program WHERE deleted_at IS NULL AND kode_sp ~ '^SP[\\-]') AS sp_strip,
      (SELECT count(*)::int FROM sireva.sasaran_program WHERE deleted_at IS NULL AND kode_sp ~ '^SP\\.') AS sp_dot,
      (SELECT count(*)::int FROM sireva.sasaran_kegiatan WHERE deleted_at IS NULL AND kode_sk ~ '^SK[\\-]') AS sk_strip,
      (SELECT count(*)::int FROM sireva.sasaran_kegiatan WHERE deleted_at IS NULL AND kode_sk ~ '^SK\\.') AS sk_dot,
      (SELECT count(*)::int FROM sireva.indikator_kinerja WHERE deleted_at IS NULL AND kode_iku ~ '^SK\\.') AS iku_dot
  `);
  console.log("\nAudit setelah normalisasi:", audit.rows[0]);
  console.log(dryRun ? "\n(dry-run — DB tidak diubah)" : "\nSelesai.");
} catch (err) {
  if (!dryRun) await client.query("ROLLBACK");
  throw err;
} finally {
  await client.end();
}