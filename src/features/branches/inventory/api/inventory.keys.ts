import type { InventoryListFilters } from "../types";

const sortedIds = (branchIds: number[]) => [...branchIds].sort((a, b) => a - b);

export const inventoryKeys = {
  all: ["inventory"] as const,
  summary: (branchIds: number[], asOf: string) =>
    [...inventoryKeys.all, "summary", sortedIds(branchIds), asOf] as const,
  list: (filters: InventoryListFilters) =>
    [
      ...inventoryKeys.all,
      "list",
      sortedIds(filters.branchIds),
      filters.from ?? "",
      filters.to ?? "",
    ] as const,
  detail: (id: number) => [...inventoryKeys.all, "detail", id] as const,
  preview: (branchId: number, countDate: string) =>
    [...inventoryKeys.all, "preview", branchId, countDate] as const,
  config: () => [...inventoryKeys.all, "config"] as const,
};
