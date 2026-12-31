import type { EggCashFlowUnit } from "../types/eggCashFlow.types";

export const eggCashFlowKeys = (unit: EggCashFlowUnit) => {
  const all = ["egg-cash-flow", unit] as const;
  return {
    all,
    settings: () => [...all, "settings"] as const,
    feedAlerts: () => [...all, "feed-alerts"] as const,
    collectionAvailability: (date: string) =>
      [...all, "collection-availability", date] as const,
    summary: (from: string, to: string) =>
      [...all, "summary", { from, to }] as const,
    movements: (from: string, to: string) =>
      [...all, "movements", { from, to }] as const,
    tripSuggestions: (from: string, to: string) =>
      [...all, "trip-suggestions", { from, to }] as const,
    tripSettlements: (from: string, to: string) =>
      [...all, "trip-settlements", { from, to }] as const,
    weeklyClose: (from: string, to: string, retentionTripId: number | null) =>
      [...all, "weekly-close", { from, to, retentionTripId }] as const,
    collectionSuggestions: (from: string, to: string) =>
      [...all, "collection-suggestions", { from, to }] as const,
    remesas: () => [...all, "remesas"] as const,
    availableExpenses: (from: string, to: string) =>
      [...all, "available-expenses", { from, to }] as const,
    cuts: () => [...all, "cuts"] as const,
  };
};
