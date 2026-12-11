export interface BranchProfitBatchDetailDTO {
  batchId: number;
  branchName: string;
  totalBatchCost: number;
  chickenQuantity: number;
  avgChickenWeight: number;
  pricePerKg: number;
  quantitySoldInRange: number;
  kgSoldInRange: number;
  computedCostForRange: number;
  totalSalesInRange: number;
  aspKg: number;
}

export interface BranchProfitCashDetailDTO {
  branchId: number;
  branchName: string;
  businessUnitName: string;
  totalSales: number;
  totalExpenses: number;
  expectedCash: number;
}

export interface BranchProfitReportDTO {
  start: string;
  end: string;
  totalSales: number;
  totalExpenses: number;
  totalChickenCostsProRated: number;
  profit: number;
  batchDetails: BranchProfitBatchDetailDTO[];
  cashDetails: BranchProfitCashDetailDTO[];
}

export interface BranchProfitFilters {
  branchIds: number[];
  startDate: Date;
  endDate: Date;
}

export type ChickenReconciliationStatus =
  | "NO_DATA"
  | "INCOMPLETE"
  | "MATCH"
  | "DIFFERENCE";

export interface ChickenReconciliationDailyDTO {
  date: string;
  posReported: boolean;
  posSales: number;
  batchSales: number;
  salesDiff: number | null;
  salesVariancePct: number | null;
  posQuantity: number;
  batchQuantity: number;
  quantityDiff: number | null;
  quantityVariancePct: number | null;
  status: ChickenReconciliationStatus;
}

export interface ChickenReconciliationBranchDTO {
  branchId: number;
  branchName: string;
  posSales: number;
  batchSales: number;
  salesDiff: number;
  salesVariancePct: number | null;
  posQuantity: number;
  batchQuantity: number;
  quantityDiff: number;
  quantityVariancePct: number | null;
  status: ChickenReconciliationStatus;
  variancePct: number | null;
  daysWithPosReport: number;
  daysWithBatchSales: number;
  expectedDays: number;
  missingDates: string[];
  daily: ChickenReconciliationDailyDTO[];
}

export interface ChickenReconciliationReportDTO {
  start: string;
  end: string;
  expectedDays: number;
  branches: ChickenReconciliationBranchDTO[];
}
