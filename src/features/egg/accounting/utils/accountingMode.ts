export type EggAccountingView =
  | "RECEIVABLE"
  | "COLLECTIONS"
  | "PAYABLE"
  | "N_C"
  | "FINANCIAL";

export const modeFromParam = (value: string | null): EggAccountingView => {
  if (
    value === "N_C" ||
    value === "NC" ||
    value === "N-C" ||
    value === "CREDIT_NOTES"
  ) {
    return "N_C";
  }
  if (value === "PAYABLE" || value === "FINANCIAL") {
    return value;
  }
  if (value === "COLLECTIONS" || value === "COBRAR" || value === "COBRANZA") {
    return "COLLECTIONS";
  }
  return "RECEIVABLE";
};
