import { integer, serial, varchar, smallint, foreignKey, check, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { appSchema } from "./base";
import { permissions } from "./permissions";
import { roles } from "./roles";

export const rolePermissions = appSchema.table("role_permissions", {
  id: serial("id").primaryKey().notNull(),
  roleId: integer("role_id").notNull(),
  permissionId: integer("permission_id").notNull(),
  dataScope: varchar("data_scope", { length: 20 }).notNull(),
  unitLevel: smallint("unit_level"),
}, (table) => [
  foreignKey({
    columns: [table.roleId],
    foreignColumns: [roles.id],
    name: "role_permissions_role_id_fkey",
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.permissionId],
    foreignColumns: [permissions.id],
    name: "role_permissions_permission_id_fkey",
  }).onDelete("cascade"),
  check(
    "role_permissions_data_scope_check",
    sql`${table.dataScope} IN ('ASSIGNED_UNIT', 'ALL_UNITS', 'ASSIGNED_UNIT_LEVEL')`,
  ),
  check(
    "role_permissions_unit_level_check",
    sql`${table.unitLevel} IS NULL OR ${table.unitLevel} BETWEEN 0 AND 2`,
  ),
  check(
    "role_permissions_scope_level_consistency_check",
    sql`(${table.dataScope} = 'ASSIGNED_UNIT_LEVEL' AND ${table.unitLevel} IS NOT NULL) OR (${table.dataScope} <> 'ASSIGNED_UNIT_LEVEL' AND ${table.unitLevel} IS NULL)`,
  ),
  uniqueIndex("role_permissions_unique_scope_idx").on(
    table.roleId,
    table.permissionId,
    table.dataScope,
    sql`COALESCE(${table.unitLevel}, -1)`,
  ),
]);
