import * as dotenv from "dotenv";
import { defineConfig } from "drizzle-kit";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../.env") });

const databaseUrl = process.env.DATABASE_URL;
const databaseSchema = "sireva";

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const parsedDatabaseUrl = new URL(databaseUrl);
const isSupabaseUrl = parsedDatabaseUrl.hostname.toLowerCase().includes("supabase");
const supabaseTarget = `${parsedDatabaseUrl.hostname} ${decodeURIComponent(parsedDatabaseUrl.username)}`.toLowerCase();
const configuredSupabaseRef = process.env.SIREVA_SUPABASE_PROJECT_REF?.trim().toLowerCase();

function projectRefFromPoolerUsername(username: string): string | null {
  const decoded = decodeURIComponent(username || "");
  const match = decoded.match(/postgres\.([a-z0-9]+)/i);
  return match?.[1]?.toLowerCase() ?? null;
}

if (isSupabaseUrl && configuredSupabaseRef) {
  const urlRef = projectRefFromPoolerUsername(parsedDatabaseUrl.username);
  if (urlRef && urlRef !== configuredSupabaseRef) {
    throw new Error(
      `Refusing DATABASE_URL: username project ${urlRef} does not match SIREVA_SUPABASE_PROJECT_REF=${configuredSupabaseRef}.`,
    );
  }
  if (!urlRef && !supabaseTarget.includes(configuredSupabaseRef)) {
    throw new Error(
      `Refusing DATABASE_URL: host/username does not match SIREVA_SUPABASE_PROJECT_REF=${configuredSupabaseRef}.`,
    );
  }
}

export default defineConfig({
  out: "./migrations",
  schema: "./db/schema/index.ts",

  dialect: "postgresql",
  dbCredentials: {
    url: databaseUrl,
  },
  schemaFilter: [databaseSchema],
});