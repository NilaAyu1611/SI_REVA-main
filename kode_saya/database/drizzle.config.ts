import * as dotenv from "dotenv";
import { defineConfig } from "drizzle-kit";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

dotenv.config({ path: resolve(dirname(fileURLToPath(import.meta.url)), "../.env") });

const databaseUrl = process.env.DATABASE_URL;
const databaseSchema = "sireva";
const expectedSupabaseProjectRef = "tdncwmbtnfsycepulzfs";

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not set");
}

const parsedDatabaseUrl = new URL(databaseUrl);
const isSupabaseUrl = parsedDatabaseUrl.hostname.toLowerCase().includes("supabase");
const supabaseTarget = `${parsedDatabaseUrl.hostname} ${decodeURIComponent(parsedDatabaseUrl.username)}`.toLowerCase();

if (isSupabaseUrl && !supabaseTarget.includes(expectedSupabaseProjectRef)) {
  throw new Error(
    `Refusing to use a Supabase DATABASE_URL that does not match project ${expectedSupabaseProjectRef}.`,
  );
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