/**
 * Reset master SS/SP/SK (opsional) + impor sheet "Indikator Kinerja" dari Excel acuan.
 *
 * Usage:
 *   node data-migration/scripts/reload-renstra-from-excel.mjs --dry-run
 *   node data-migration/scripts/reload-renstra-from-excel.mjs --apply
 *   node data-migration/scripts/reload-renstra-from-excel.mjs --apply --skip-reset
 *   node data-migration/scripts/reload-renstra-from-excel.mjs --apply --excel="path\to\file.xlsx"
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, "..", "..");

const args = new Set(process.argv.slice(2));
const dryRun = args.has("--dry-run");
const apply = args.has("--apply");
const skipReset = args.has("--skip-reset");
const excelArg = process.argv.find((a) => a.startsWith("--excel="));
const defaultExcel = path.resolve(
  repoRoot,
  "data-migration",
  "sources",
  "unit-organisasi-lan-kode.xlsx",
);
const excelPath = excelArg ? path.resolve(excelArg.slice("--excel=".length)) : defaultExcel;

if (!dryRun && !apply) {
  console.log(
    "Usage: node data-migration/scripts/reload-renstra-from-excel.mjs [--dry-run | --apply] [--skip-reset] [--excel=path]",
  );
  process.exit(1);
}

if (!fs.existsSync(excelPath)) {
  console.error(`File Excel tidak ditemukan: ${excelPath}`);
  console.error("Salin acuan ke data-migration/sources/ atau pakai --excel=...");
  process.exit(1);
}

function runNode(relScript, extraArgs = []) {
  const script = path.resolve(repoRoot, relScript);
  const result = spawnSync(process.execPath, [script, ...extraArgs], {
    cwd: repoRoot,
    stdio: "inherit",
    env: { ...process.env, EXCEL_ACUAN_PATH: excelPath },
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log(`Excel acuan: ${excelPath}`);

if (!skipReset && apply) {
  console.log("\n=== Reset master Renstra (SS/SP/SK) ===");
  runNode("data-migration/scripts/reset-renstra-sasaran.mjs", ["--confirm=RENSTRA-SASARAN-RESET"]);
}

console.log("\n=== Parse Excel (tanpa DB) ===");
runNode("database/import-indikator-excel/import.mjs", dryRun ? ["--dry-run"] : []);

if (dryRun) {
  console.log("\nDry-run selesai. Jalankan dengan --apply untuk reset+impor.");
  process.exit(0);
}

console.log("\n=== Impor ke database ===");
runNode("database/import-indikator-excel/import.mjs", [
  "--apply",
  `--excel=${excelPath}`,
]);

console.log("\nSelesai. Bersihkan localStorage kinerjaIntegrationStore di browser jika perlu.");