import type { ExecutiveUnitCode } from "@/features/executive-dashboard/types/executiveDashboard.types";

export const executiveDashboardKeys = {
  all: ["executive-dashboard"] as const,
  unit: (
    unit: ExecutiveUnitCode,
    start: string,
    end: string,
    resource: string,
  ) => [...executiveDashboardKeys.all, unit, start, end, resource] as const,
};
