import { bigserial, bigint, date, smallint, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { appSchema } from "./base";

export const dokumen = appSchema.table("dokumen", {
  id: bigserial("id", { mode: "number" }).primaryKey().notNull(),
  judul: varchar("judul", { length: 255 }).notNull(),
  kategori: varchar("kategori", { length: 80 }).notNull(),
  nomor: varchar("nomor", { length: 120 }),
  tanggalTerbit: date("tanggal_terbit"),
  tahun: smallint("tahun"),
  deskripsi: text("deskripsi"),
  linkUrl: varchar("link_url", { length: 2048 }).notNull(),
  createdBy: bigint("created_by", { mode: "number" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
