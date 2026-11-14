import { integer, serial, varchar, text, timestamp, unique, foreignKey, boolean } from "drizzle-orm/pg-core";
import { appSchema } from "./base";
import { sasaranProgram } from "./sasaran-program";
import { unitKerja } from "./unit-kerja";

export const sasaranKegiatan = appSchema.table("sasaran_kegiatan", {
  id: serial("id").primaryKey().notNull(),
  spId: integer("sp_id").notNull(),
  nomorUrut: integer("nomor_urut").notNull(),
  kodeSk: varchar("kode_sk", { length: 255 }).notNull(),
  namaSk: text("nama_sk").notNull(),
  pengampu: text("pengampu"),
  instansiTerkait: text("instansi_terkait"),
  unitKerjaId: integer("unit_kerja_id"),
  isActive: boolean("is_active").default(true),
  deletedAt: timestamp("deleted_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.spId],
    foreignColumns: [sasaranProgram.id],
    name: "sasaran_kegiatan_sp_id_fkey"
  }).onDelete("restrict"),
  foreignKey({
    columns: [table.unitKerjaId],
    foreignColumns: [unitKerja.id],
    name: "sasaran_kegiatan_unit_kerja_id_fkey"
  }).onDelete("restrict").onUpdate("cascade"),
  unique("sasaran_kegiatan_unit_kode_sk_uniq").on(table.unitKerjaId, table.kodeSk),
  unique("sasaran_kegiatan_unit_nomor_urut_uniq").on(table.unitKerjaId, table.nomorUrut),
]);