import { integer, primaryKey, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { appSchema } from "./base";
import { roles } from "./roles";
import { unitKerja } from "./unit-kerja";
import { users } from "./users";

export const userRoles = appSchema.table("user_roles", {
  userId: integer("user_id").notNull(),
  roleId: integer("role_id").notNull(),
  unitKerjaId: integer("unit_kerja_id").notNull(),
  createdAt: timestamp("created_at", { mode: "string" }).default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  primaryKey({
    columns: [table.userId, table.roleId, table.unitKerjaId],
    name: "user_roles_pkey",
  }),
  foreignKey({
    columns: [table.userId],
    foreignColumns: [users.id],
    name: "user_roles_user_id_fkey",
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.roleId],
    foreignColumns: [roles.id],
    name: "user_roles_role_id_fkey",
  }).onDelete("restrict"),
  foreignKey({
    columns: [table.unitKerjaId],
    foreignColumns: [unitKerja.id],
    name: "user_roles_unit_kerja_id_fkey",
  }).onDelete("restrict"),
]);
