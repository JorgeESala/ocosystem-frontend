import type {
  ChickenReconciliationBranchDTO,
  ChickenReconciliationDailyDTO,
  ChickenReconciliationStatus,
} from "../types";

const STATUS_RANK: Record<ChickenReconciliationStatus, number> = {
  DIFFERENCE: 0,
  INCOMPLETE: 1,
  NO_DATA: 2,
  MATCH: 3,
};

export interface ChickenReconciliationAggregate {
  status: ChickenReconciliationStatus;
  totalPosSales: number;
  totalBatchSales: number;
  salesDiff: number;
  totalPosQuantity: number;
  totalBatchQuantity: number;
  quantityDiff: number;
  maxVariancePct: number | null;
  branchesWithDifference: number;
  branchesIncomplete: number;
  branchesMatch: number;
  branchesNoData: number;
}

export const sortReconciliationBranches = (
  branches: ChickenReconciliationBranchDTO[],
): ChickenReconciliationBranchDTO[] =>
  [...branches].sort((a, b) => {
    const statusDiff = STATUS_RANK[a.status] - STATUS_RANK[b.status];
    if (statusDiff !== 0) return statusDiff;
    const varianceDiff = (b.variancePct ?? 0) - (a.variancePct ?? 0);
    if (varianceDiff !== 0) return varianceDiff;
    return a.branchName.localeCompare(b.branchName, "es");
  });

export const aggregateReconciliation = (
  branches: ChickenReconciliationBranchDTO[],
): ChickenReconciliationAggregate => {
  const totals = branches.reduce(
    (acc, branch) => {
      acc.totalPosSales += branch.posSales;
      acc.totalBatchSales += branch.batchSales;
      acc.totalPosQuantity += branch.posQuantity;
      acc.totalBatchQuantity += branch.batchQuantity;
      if (branch.status === "DIFFERENCE") acc.branchesWithDifference += 1;
      if (branch.status === "INCOMPLETE") acc.branchesIncomplete += 1;
      if (branch.status === "MATCH") acc.branchesMatch += 1;
      if (branch.status === "NO_DATA") acc.branchesNoData += 1;
      if (branch.variancePct != null) {
        acc.maxVariancePct = Math.max(
          acc.maxVariancePct ?? 0,
          branch.variancePct,
        );
      }
      return acc;
    },
    {
      totalPosSales: 0,
      totalBatchSales: 0,
      totalPosQuantity: 0,
      totalBatchQuantity: 0,
      maxVariancePct: null as number | null,
      branchesWithDifference: 0,
      branchesIncomplete: 0,
      branchesMatch: 0,
      branchesNoData: 0,
    },
  );

  let status: ChickenReconciliationStatus = "NO_DATA";
  if (totals.branchesWithDifference > 0) {
    status = "DIFFERENCE";
  } else if (totals.branchesIncomplete > 0) {
    status = "INCOMPLETE";
  } else if (totals.branchesMatch > 0) {
    status = "MATCH";
  }

  return {
    status,
    totalPosSales: totals.totalPosSales,
    totalBatchSales: totals.totalBatchSales,
    salesDiff: totals.totalBatchSales - totals.totalPosSales,
    totalPosQuantity: totals.totalPosQuantity,
    totalBatchQuantity: totals.totalBatchQuantity,
    quantityDiff: totals.totalBatchQuantity - totals.totalPosQuantity,
    maxVariancePct: totals.maxVariancePct,
    branchesWithDifference: totals.branchesWithDifference,
    branchesIncomplete: totals.branchesIncomplete,
    branchesMatch: totals.branchesMatch,
    branchesNoData: totals.branchesNoData,
  };
};

export const filterDailyRows = (
  rows: ChickenReconciliationDailyDTO[],
  onlyDifferences: boolean,
): ChickenReconciliationDailyDTO[] =>
  onlyDifferences ? rows.filter((row) => row.status === "DIFFERENCE") : rows;

export const firstComparableBranch = (
  branches: ChickenReconciliationBranchDTO[],
  currentBranchId: number | null,
): ChickenReconciliationBranchDTO | null => {
  if (branches.length === 0) return null;
  if (currentBranchId != null) {
    const current = branches.find(
      (branch) => branch.branchId === currentBranchId,
    );
    if (current) return current;
  }
  const sorted = sortReconciliationBranches(branches);
  return sorted.find((branch) => branch.status !== "NO_DATA") ?? sorted[0];
};

export const hasQuantityDifference = (
  branch: ChickenReconciliationBranchDTO,
): boolean =>
  branch.quantityVariancePct != null &&
  branch.quantityVariancePct > (branch.salesVariancePct ?? 0);

export const reconciliationVariancePct = (
  posValue: number,
  batchValue: number,
): number => {
  const max = Math.max(posValue, batchValue);
  if (max <= 0) return 0;
  return (Math.abs(posValue - batchValue) / max) * 100;
};
