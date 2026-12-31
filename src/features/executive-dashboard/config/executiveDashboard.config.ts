import type { ExecutiveUnitCode } from "@/features/executive-dashboard/types/executiveDashboard.types";

export interface ExecutiveUnitConfig {
  code: ExecutiveUnitCode;
  name: string;
  slug: string;
}

export const EXECUTIVE_UNIT_CONFIGS: readonly ExecutiveUnitConfig[] = [
  { code: "BRANCHES", name: "Sucursales", slug: "sucursales" },
  { code: "LIVE_CHICKEN", name: "Pollo vivo", slug: "pollo-vivo" },
  { code: "EGG", name: "Huevo", slug: "huevo" },
];

export function getExecutiveDashboardBusinesses(
  allowedBusinesses: readonly unknown[] | null | undefined,
): ExecutiveUnitCode[] {
  return EXECUTIVE_UNIT_CONFIGS.filter(({ code }) =>
    allowedBusinesses?.includes(code),
  ).map(({ code }) => code);
}

export function hasExecutiveDashboardAccess(
  user:
    | { role?: string; allowedBusinesses?: readonly unknown[] | null }
    | null
    | undefined,
): boolean {
  const allowedBusinesses = user?.allowedBusinesses ?? [];
  return (
    user?.role === "ADMIN" &&
    allowedBusinesses.length > 1 &&
    getExecutiveDashboardBusinesses(allowedBusinesses).length > 0
  );
}
