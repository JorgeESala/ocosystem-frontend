import { toLocalDateString } from "@/utils/date.utils";
import type { BranchProfitFilters } from "../types";

export const PROFIT_FILTERS_STORAGE_PREFIX = "branch-profit-filters:";

export const profitFiltersStorageKey = (slug?: string) =>
  `${PROFIT_FILTERS_STORAGE_PREFIX}${slug ?? ""}`;

export const buildProfitScopeParams = (
  filters: BranchProfitFilters,
): URLSearchParams => {
  const params = new URLSearchParams();
  if (filters.branchIds.length > 0) {
    params.set("branches", filters.branchIds.join(","));
  }
  params.set("start", toLocalDateString(filters.startDate));
  params.set("end", toLocalDateString(filters.endDate));
  return params;
};

export const serializeProfitFilters = (
  filters: BranchProfitFilters,
): string =>
  JSON.stringify({
    branchIds: filters.branchIds,
    start: toLocalDateString(filters.startDate),
    end: toLocalDateString(filters.endDate),
  });

const parseIsoDate = (value: string): Date | null => {
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
};

export const deserializeProfitFilters = (
  raw: string | null,
  validBranchIds: number[],
): BranchProfitFilters | null => {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as {
      branchIds?: unknown;
      start?: unknown;
      end?: unknown;
    };
    if (
      !Array.isArray(parsed.branchIds) ||
      typeof parsed.start !== "string" ||
      typeof parsed.end !== "string"
    ) {
      return null;
    }
    const valid = new Set(validBranchIds);
    const branchIds = parsed.branchIds
      .map((value) => Number(value))
      .filter((value) => Number.isInteger(value) && valid.has(value));
    if (branchIds.length === 0) return null;
    const startDate = parseIsoDate(parsed.start);
    const endDate = parseIsoDate(parsed.end);
    if (!startDate || !endDate || startDate > endDate) return null;
    return { branchIds, startDate, endDate };
  } catch {
    return null;
  }
};
