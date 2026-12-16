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
  const initialWeight = row.initialWeight ?? 0;
  const soldWeight = row.soldWeight ?? 0;
  const usesWeight =
    row.type === "LIVE_CHICKEN" &&
    initialWeight > 0 &&
    (row.soldQuantity <= 0 || soldWeight > 0);
  if (usesWeight) {
    return {
      usesWeight: true,
      usesEggDisplay: false,
      value: soldWeight,
      initial: initialWeight,
      ratio: soldWeight / initialWeight,
      unitLabel: "kg",
    };
  }
  const initial = row.initialQuantity;
  return {
    usesWeight: false,
    usesEggDisplay: row.type === "EGG",
    value: row.soldQuantity,
    initial,
    ratio: initial > 0 ? row.soldQuantity / initial : 0,
    unitLabel: quantityUnitLabel(row),
  };
};

export const getMermaShare = (row: GrossProfitBatchDetail): ShareBasis => {
  const initialWeight = row.initialWeight ?? 0;
  const adjustedWeight = row.adjustedWeight ?? 0;
  const usesWeight =
    row.type === "LIVE_CHICKEN" &&
    initialWeight > 0 &&
    ((row.adjustedQuantity <= 0 && adjustedWeight === 0) || adjustedWeight > 0);
  if (usesWeight) {
    return {
      usesWeight: true,
      usesEggDisplay: false,
      value: adjustedWeight,
      initial: initialWeight,
      ratio: adjustedWeight / initialWeight,
      unitLabel: "kg",
    };
  }
  const initial = row.initialQuantity;
  return {
    usesWeight: false,
    usesEggDisplay: row.type === "EGG",
    value: row.adjustedQuantity,
    initial,
    ratio: initial > 0 ? row.adjustedQuantity / initial : 0,
    unitLabel: quantityUnitLabel(row),
  };
};
