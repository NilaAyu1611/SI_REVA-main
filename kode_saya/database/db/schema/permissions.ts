import { serial, varchar, text, unique } from "drizzle-orm/pg-core";
import { appSchema } from "./base";

export const permissions = appSchema.table("permissions", {
  id: serial("id").primaryKey().notNull(),
  kode: varchar("kode", { length: 100 }).notNull(),
  modul: varchar("modul", { length: 50 }).notNull(),
  aksi: varchar("aksi", { length: 30 }).notNull(),
  deskripsi: text("deskripsi"),
}, (table) => [
  unique("permissions_kode_key").on(table.kode),
]);
