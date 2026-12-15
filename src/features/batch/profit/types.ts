export interface GrossProfitReport {
  start: string;
  end: string;
  previousPeriodStart: string;
  previousPeriodEnd: string;
  previousPeriodPayroll: number;
  previousPeriodFuel: number;
  previousPeriodRealSales: number;
  operatingRate: number;
  totalSales: number;
  totalPrimaryCost: number;
  totalMermaCost: number;
  totalOperatingCost: number;
  totalProfitOrLoss: number;
  batchDetails: GrossProfitBatchDetail[];
}

export interface GrossProfitBatchDetail {
  batchId: number;
  entityName: string;
  entryDate: string;
  type: "EGG" | "LIVE_CHICKEN" | "PORK";
  totalPaid: number;
  allySalesAmount: number;
  allyQuantity: number;
  allyWeight: number;
  primaryCost: number;
  initialQuantity: number;
  initialWeight: number | null;
  soldQuantity: number;
  soldWeight: number | null;
  primarySoldCost: number;
  adjustedQuantity: number;
  adjustedWeight: number | null;
  mermaCost: number;
  remainingInventoryValue: number;
  realSales: number;
  operatingCost: number;
  totalCost: number;
  profitOrLoss: number;
}

export interface ProfitReport {
  start: string;
  end: string;
  totalSales: number;
  totalExpenses: number;
  totalChickenCostsProRated: number;
  totalMermaCost: number;
  profit: number;
  batchDetails: BatchProfitDetail[];
  expenseBreakdown: ExpenseBreakdownItem[];
}

export interface BatchProfitDetail {
  batchId: number;
  branchName: string | null;
  totalBatchCost: number;
  chickenQuantity: number | null;
  avgChickenWeight: number | null;
  pricePerKg: number | null;
  quantitySoldInRange: number;
  kgSoldInRange: number | null;
  computedCostForRange: number;
  totalSalesInRange: number;
  aspKg: number | null;
  entityName: string;
  entryDate: string;
  type: "EGG" | "LIVE_CHICKEN" | "PORK";
  initialQuantity: number;
  adjustedQuantityInRange: number;
  mermaCostForRange: number;
}

export interface ExpenseBreakdownItem {
  categoryCode: string;
  categoryName: string;
  amount: number;
  count: number;
}
