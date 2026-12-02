import type { AuthUser } from "~/composables/useAuthUser";
import { isKelompokDashboardRole, isUnitKerjaDashboardRole } from "@/utils/kinerjaOrgAudience";

export function isGlobalDashboardRole(roleSlug: string): boolean {
  const role = roleSlug.trim().toLowerCase().replace(/\s+/g, "_");
  return role === "super_admin" || role === "verifikator";
}

/** ID unit induk (Eselon I / LAN) untuk filter dashboard capaian per kelompok. */
export function resolveAuthUnitKerjaId(
  user: AuthUser | null | undefined,
): number | undefined {
  if (!user) return undefined;
  const direct = Number(user.unit_kerja_id);
  if (Number.isFinite(direct) && direct > 0) return direct;
  for (const assignment of user.roles ?? []) {
    const id = Number(assignment.unit_kerja_id);
    if (Number.isFinite(id) && id > 0) return id;
  }
  return undefined;
}

export function resolveDashboardKelompokScope(
  user: AuthUser | null | undefined,
  roleSlug: string,
): { unitKerjaId?: number; unitLabel?: string } {
  if (!user || isUnitKerjaDashboardRole(roleSlug) || isGlobalDashboardRole(roleSlug)) return {};
  if (!isKelompokDashboardRole(roleSlug)) return {};
  const unitKerjaId = resolveAuthUnitKerjaId(user);
  if (!unitKerjaId) return {};
  const fromRole = user.roles?.find(
    (r) => Number(r.unit_kerja_id) === unitKerjaId,
  )?.unit_kerja_nama;
  const unitLabel =
    String(fromRole ?? user.unit_kerja ?? "").trim() || undefined;
  return { unitKerjaId, unitLabel };
}