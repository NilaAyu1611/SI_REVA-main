import { boolean, integer, serial, text, timestamp, varchar, foreignKey } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { appSchema } from "./base";
import { unitKerja } from "./unit-kerja";


export const users = appSchema.table("users", {
  id: serial("id").primaryKey().notNull(),
  username: varchar("username", { length: 255 }).notNull(),
  password: varchar("password", { length: 255 }).notNull(),
  passwordPlain: text("password_plain"),
  mustChangePassword: boolean("must_change_password").notNull().default(false),
  alias: varchar("alias", { length: 255 }),
  unit_kerja: text("unit_kerja"),
  unit_kerja_id: integer("unit_kerja_id"),
  role_id: integer("role_id"),
  role: varchar("role", { length: 255 }),
  isActive: boolean("is_active").notNull().default(true),
  created_at: timestamp("created_at", { mode: 'string' }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  foreignKey({
    columns: [table.unit_kerja_id],
    foreignColumns: [unitKerja.id],
    name: "users_unit_kerja_id_fkey",
  }).onDelete("restrict").onUpdate("cascade"),
]);