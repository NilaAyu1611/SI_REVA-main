import path from "node:path";
import { fileURLToPath } from "node:url";
import { parseIndikatorKinerjaSheet, levelKind } from "../../database/import-indikator-excel/parseExcel.mjs";

const excel = path.resolve(
  fileURLToPath(import.meta.url),
  "..",
  "..",
  "sources",
  "unit-organisasi-lan-kode.xlsx",
);
const rows = parseIndikatorKinerjaSheet(excel);

for (const level of ["SS", "SP", "SK"]) {
  const subset = rows.filter((r) => levelKind(r.levelLabel) === level);
  const byInd = new Map();
  for (const r of subset) {
    const k = r.indikatorKode ?? "?";
    byInd.set(k, (byInd.get(k) ?? 0) + 1);
  }
  const dups = [...byInd].filter(([, n]) => n > 1);
  console.log(`${level}: ${subset.length} baris, kode indikator unik=${byInd.size}, duplikat global=${dups.length}`);
  if (dups.length) console.log("  contoh:", dups.slice(0, 5));
}

const sk = rows.filter((r) => levelKind(r.levelLabel) === "SK");
const byUnitInd = new Map();
for (const r of sk) {
  const k = `${r.unitName}::${r.indikatorKode}`;
  byUnitInd.set(k, (byUnitInd.get(k) ?? 0) + 1);
}
const bad = [...byUnitInd].filter(([, n]) => n > 1);
console.log("SK duplikat per unit+kode (seharusnya 0):", bad.length);