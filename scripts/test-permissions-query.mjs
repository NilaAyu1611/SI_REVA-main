import fs from "node:fs";
import path from "node:path";
import pg from "pg";

const envPath = path.resolve(import.meta.dirname, "..", ".env");
const line = fs.readFileSync(envPath, "utf8").split(/\r?\n/).find((row) => /^\s*DATABASE_URL\s*=/.test(row));
let databaseUrl = line.replace(/^\s*DATABASE_URL\s*=\s*/, "").trim().replace(/^["']|["']$/g, "");

const sql = `
SELECT p.kode, p.modul, p.aksi, rp.data_scope, rp.unit_level
FROM sireva.user_roles ur
JOIN sireva.role_permissions rp ON rp.role_id = ur.role_id
JOIN sireva.permissions p ON p.id = rp.permission_id
WHERE ur.user_id = (SELECT id FROM sireva.users WHERE username = 'demo_super_admin')
GROUP BY p.kode, p.modul, p.aksi, rp.data_scope, rp.unit_level
ORDER BY p.kode, rp.data_scope, rp.unit_level NULLS LAST
`;

const client = new pg.Client({ connectionString: databaseUrl, ssl: { rejectUnauthorized: false } });
await client.connect();
const result = await client.query(sql);
console.log("Permissions rows:", result.rowCount);
await client.end();
