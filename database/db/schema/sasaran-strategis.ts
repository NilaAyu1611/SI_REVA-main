import { serial, text, varchar, integer, timestamp, unique, boolean, foreignKey } from "drizzle-orm/pg-core";
import { appSchema } from "./base";
import { unitKerja } from "./unit-kerja";

export const sasaranStrategis = appSchema.table("sasaran_strategis", {
  id: serial("id").primaryKey().notNull(),
  tahun: varchar("tahun", { length: 255 }).notNull(),
  nomorUrut: integer("nomor_urut").notNull(),
  kodeSs: varchar("kode_ss", { length: 255 }).notNull(),
  namaSs: text("nama_ss").notNull(),
  pengampu: text("pengampu"),
  instansiTerkait: text("instansi_terkait"),
  unitKerjaId: integer("unit_kerja_id"),
  isActive: boolean("is_active").default(true),
  deletedAt: timestamp("deleted_at"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
}, (table) => [
  foreignKey({
    columns: [table.unitKerjaId],
    foreignColumns: [unitKerja.id],
    name: "sasaran_strategis_unit_kerja_id_fkey"
  }).onDelete("restrict").onUpdate("cascade"),
  unique("sasaran_strategis_tahun_nomor_urut_uniq").on(table.tahun, table.nomorUrut),
  unique("sasaran_strategis_tahun_kode_ss_uniq").on(table.tahun, table.kodeSs),
]);