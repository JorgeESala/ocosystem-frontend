export const cashReceiptKeys = {
  all: ["branch-cash-receipts"] as const,
  pending: (
    branchIds: number[],
    asOf?: string,
    expectedFrom?: string,
    expectedTo?: string,
  ) =>
    [
      ...cashReceiptKeys.all,
      "pending",
      branchIds.join(","),
      asOf ?? "",
      expectedFrom ?? "",
      expectedTo ?? "",
    ] as const,
  preview: (branchId: number, periodStart: string, periodEnd: string) =>
    [
      ...cashReceiptKeys.all,
      "preview",
      branchId,
      periodStart,
      periodEnd,
    ] as const,
  list: (branchIds: number[], from: string, to: string, status: string) =>
    [
      ...cashReceiptKeys.all,
      "list",
      branchIds.join(","),
      from,
      to,
      status,
    ] as const,
  detail: (id: number) => [...cashReceiptKeys.all, "detail", id] as const,
  receivedReport: (
    branchIds: number[],
    from: string,
    to: string,
    excludeChicken: boolean,
  ) =>
    [
      ...cashReceiptKeys.all,
      "received-report",
      branchIds.join(","),
      from,
      to,
      String(excludeChicken),
    ] as const,
  settings: (branchIds: number[]) =>
    [...cashReceiptKeys.all, "settings", branchIds.join(",")] as const,
};
