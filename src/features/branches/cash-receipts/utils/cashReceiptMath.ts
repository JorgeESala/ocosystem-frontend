import { formatMXN } from "@/utils/moneyNumbers";
import type { CashReceiptMethod } from "../types";

export const RECEIPT_TOLERANCE = 1;

export const difference = (received: number, expected: number) =>
  Math.round((received - expected) * 100) / 100;

export type ReceiptDifferenceStatus = "SHORTAGE" | "SURPLUS" | "EVEN";

export const receiptDifferenceStatus = (
  difference: number,
  tolerance = RECEIPT_TOLERANCE,
): ReceiptDifferenceStatus => {
  if (difference < -tolerance) return "SHORTAGE";
  if (difference > tolerance) return "SURPLUS";
  return "EVEN";
};

export const receiptDifferenceLabel = (
  status: ReceiptDifferenceStatus,
): string => {
  if (status === "SHORTAGE") return "Faltó";
  if (status === "SURPLUS") return "Sobró";
  return "Sin diferencia";
};

export const formatSignedMXN = (value: number) => {
  if (Math.abs(value) < 0.005) return formatMXN(0);
  return `${value > 0 ? "+" : "−"}${formatMXN(Math.abs(value))}`;
};

export const methodLabel = (method: CashReceiptMethod) =>
  method === "DEPOSIT" ? "Depósito" : "Efectivo";

export const methodLongLabel = (method: CashReceiptMethod) =>
  method === "DEPOSIT" ? "Depósito bancario" : "Efectivo con chofer";
