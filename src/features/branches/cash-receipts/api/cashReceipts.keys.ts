export const cashReceiptKeys = {
  all: ["branch-cash-receipts"] as const,
  pending: (branchIds: number[], asOf?: string) =>
    [...cashReceiptKeys.all, "pending", branchIds.join(","), asOf ?? ""] as const,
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
  settings: (branchIds: number[]) =>
    [...cashReceiptKeys.all, "settings", branchIds.join(",")] as const,
};
