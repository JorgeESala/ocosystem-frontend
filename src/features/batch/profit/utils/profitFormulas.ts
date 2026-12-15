import type { GrossProfitBatchDetail } from "../types";

export interface BatchBasis {
  usesWeight: boolean;
  initial: number;
  sold: number;
  adjusted: number;
  soldRatio: number;
  mermaRatio: number;
}

export const getBatchBasis = (row: GrossProfitBatchDetail): BatchBasis => {
  const usesWeight =
    row.type === "LIVE_CHICKEN" && (row.initialWeight ?? 0) > 0;
  const initial = usesWeight ? (row.initialWeight ?? 0) : row.initialQuantity;
  const sold = usesWeight ? (row.soldWeight ?? 0) : row.soldQuantity;
  const adjusted = usesWeight
    ? (row.adjustedWeight ?? 0)
    : row.adjustedQuantity;

  return {
    usesWeight,
    initial,
    sold,
    adjusted,
    soldRatio: initial > 0 ? sold / initial : 0,
    mermaRatio: initial > 0 ? adjusted / initial : 0,
  };
};
