import type { BusinessType } from "@/business/business.types";
import type { PuenteEfectivo } from "@/features/income-statement/types/income-statement.types";

export type ExecutiveUnitCode = "BRANCHES" | "LIVE_CHICKEN" | "EGG";
export type PeriodPreset = "7D" | "30D" | "month" | "previousMonth";
export type ExecutiveHealth =
  | "loading"
  | "healthy"
  | "partial"
  | "error"
  | "unavailable";

export interface PeriodRange {
  start: string;
  end: string;
  previousStart: string;
  previousEnd: string;
}

export interface ExecutiveAlert {
  id: string;
  severity: "warning" | "failure";
  unit: string;
  title: string;
  description: string;
}

export interface ExecutiveTrendPoint {
  period: string;
  BRANCHES?: number;
  LIVE_CHICKEN?: number;
  EGG?: number;
}

export interface ExecutiveUnitView {
  code: ExecutiveUnitCode;
  name: string;
  slug: string;
  sales: number | null;
  previousSales: number | null;
  chickenSales: number | null;
  cost: number | null;
  expenses: number | null;
  profit: number | null;
  cashBalance: number | null;
  cashFlow: number | null;
  receivable: number | null;
  pendingReceipt: number | null;
  payable: number | null;
  inventoryValue: number | null;
  coverageLabel: string;
  coveragePct: number | null;
  health: ExecutiveHealth;
  errorMessage: string | null;
  bridge: PuenteEfectivo | null;
  mermaLossQuantity: number | null;
  inventoryQuantity: number | null;
  agedPayableBalance: number | null;
  agedPayableCount: number | null;
  retry: () => void;
}

export interface ExecutiveDashboardView {
  units: ExecutiveUnitView[];
  alerts: ExecutiveAlert[];
  trend: ExecutiveTrendPoint[];
  isFetching: boolean;
  refetchAll: () => void;
}

export type ExecutiveAllowedBusinesses = BusinessType[];
