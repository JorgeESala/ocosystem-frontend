export const branchProfitKeys = {
  all: ["branch-profit"] as const,
  report: (branchIds: number[], startDate: string, endDate: string) =>
    [
      ...branchProfitKeys.all,
      "report",
      { branchIds, startDate, endDate },
    ] as const,
  chickenReconciliation: (
    branchIds: number[],
    startDate: string,
    endDate: string,
  ) =>
    [
      ...branchProfitKeys.all,
      "chicken-reconciliation",
      { branchIds, startDate, endDate },
    ] as const,
};
