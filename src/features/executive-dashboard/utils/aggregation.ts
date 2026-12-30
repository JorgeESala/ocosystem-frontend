import type { ExecutiveUnitCode } from "@/features/executive-dashboard/types/executiveDashboard.types";

export interface AvailableSum {
  value: number | null;
  available: number;
  total: number;
  isPartial: boolean;
}

export function sumAvailable(
  values: Array<number | null | undefined>,
): AvailableSum {
  const availableValues = values.filter(
    (value): value is number =>
      typeof value === "number" && Number.isFinite(value),
  );
  const hasMissing = availableValues.length < values.length;

  return {
    value:
      availableValues.length > 0
        ? availableValues.reduce((sum, value) => sum + value, 0)
        : null,
    available: availableValues.length,
    total: values.length,
    isPartial: hasMissing && values.length > 0,
  };
}

export function calculateDeltaPct(
  current: number | null,
  previous: number | null,
): number | null {
  if (
    current === null ||
    previous === null ||
    !Number.isFinite(current) ||
    !Number.isFinite(previous) ||
    previous === 0
  ) {
    return null;
  }

  return ((current - previous) / Math.abs(previous)) * 100;
}

export function getProfitLabel(unit: ExecutiveUnitCode): string {
  return unit === "BRANCHES" ? "Utilidad (pollo)*" : "Utilidad registrada";
}

export function getMarginBase(
  unit: ExecutiveUnitCode,
  sales: number | null,
  chickenSales: number | null,
): number | null {
  return unit === "BRANCHES" ? chickenSales : sales;
}

export function calculateMarginPct(
  profit: number | null,
  marginBase: number | null,
): number | null {
  if (
    profit === null ||
    marginBase === null ||
    !Number.isFinite(profit) ||
    !Number.isFinite(marginBase) ||
    marginBase === 0
  ) {
    return null;
  }

  return (profit / marginBase) * 100;
}
