import { integer, serial, text, timestamp, varchar, foreignKey, unique } from "drizzle-orm/pg-core";
import { appSchema } from "./base";

export const unitKerja = appSchema.table("unit_kerja", {
  id: serial("id").primaryKey().notNull(),
  kode: varchar("kode", { length: 80 }),
  nama: text("nama"),
  jenis: varchar("jenis", { length: 20 }),
  levelSumber: varchar("level_sumber", { length: 20 }),
  level: integer("level"),
  parentId: integer("parent_id"),
  createdAt: timestamp("created_at"),
  updatedAt: timestamp("updated_at"),
}, (table) => [
  foreignKey({
    columns: [table.parentId],
    foreignColumns: [table.id],
    name: "unit_kerja_parent_id_fkey"
  }),
  unique("unit_kerja_kode_key").on(table.kode),
]);