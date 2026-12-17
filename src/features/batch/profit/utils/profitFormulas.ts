import type { GrossProfitBatchDetail } from "../types";

export interface ShareBasis {
  usesWeight: boolean;
  usesEggDisplay: boolean;
  value: number;
  initial: number;
  ratio: number;
  unitLabel: "kg" | "aves" | "unidades";
}

const quantityUnitLabel = (row: GrossProfitBatchDetail): "aves" | "unidades" =>
  row.type === "LIVE_CHICKEN" ? "aves" : "unidades";

export const getSoldShare = (row: GrossProfitBatchDetail): ShareBasis => {
  const allyQuantity = row.allyQuantity ?? 0;
  const initialWeight = row.initialWeight ?? 0;
  const allyWeight = row.allyWeight ?? 0;
  const soldWeight = row.soldWeight ?? 0;
  const usesWeight =
    row.type === "LIVE_CHICKEN" &&
    initialWeight > 0 &&
    (row.soldQuantity <= 0 || soldWeight > 0);
  if (usesWeight) {
    const initial = Math.max(0, initialWeight - allyWeight);
    const value = Math.max(0, soldWeight - allyWeight);
    return {
      usesWeight: true,
      usesEggDisplay: false,
      value,
      initial,
      ratio: initial > 0 ? value / initial : 0,
      unitLabel: "kg",
    };
  }
  const initial = Math.max(0, row.initialQuantity - allyQuantity);
  const value = Math.max(0, row.soldQuantity - allyQuantity);
  return {
    usesWeight: false,
    usesEggDisplay: row.type === "EGG",
    value,
    initial,
    ratio: initial > 0 ? value / initial : 0,
    unitLabel: quantityUnitLabel(row),
  };
};

export const getMermaShare = (row: GrossProfitBatchDetail): ShareBasis => {
  const allyQuantity = row.allyQuantity ?? 0;
  const initialWeight = row.initialWeight ?? 0;
  const allyWeight = row.allyWeight ?? 0;
  const adjustedWeight = row.adjustedWeight ?? 0;
  const usesWeight =
    row.type === "LIVE_CHICKEN" &&
    initialWeight > 0 &&
    ((row.adjustedQuantity <= 0 && adjustedWeight === 0) || adjustedWeight > 0);
  if (usesWeight) {
    const initial = Math.max(0, initialWeight - allyWeight);
    return {
      usesWeight: true,
      usesEggDisplay: false,
      value: adjustedWeight,
      initial,
      ratio: initial > 0 ? adjustedWeight / initial : 0,
      unitLabel: "kg",
    };
  }
  const initial = Math.max(0, row.initialQuantity - allyQuantity);
  return {
    usesWeight: false,
    usesEggDisplay: row.type === "EGG",
    value: row.adjustedQuantity,
    initial,
    ratio: initial > 0 ? row.adjustedQuantity / initial : 0,
    unitLabel: quantityUnitLabel(row),
  };
};
