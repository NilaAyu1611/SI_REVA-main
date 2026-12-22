import { bigserial, bigint, date, text, timestamp, varchar } from "drizzle-orm/pg-core";
import { appSchema } from "./base";

export const berita = appSchema.table("berita", {
  id: bigserial("id", { mode: "number" }).primaryKey().notNull(),
  judul: varchar("judul", { length: 255 }).notNull(),
  ringkasan: varchar("ringkasan", { length: 500 }),
  isi: text("isi"),
  gambarUrl: varchar("gambar_url", { length: 2048 }),
  tag: varchar("tag", { length: 255 }),
  tanggalTerbit: date("tanggal_terbit").defaultNow().notNull(),
  linkEksternal: varchar("link_eksternal", { length: 2048 }),
  createdBy: bigint("created_by", { mode: "number" }),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
