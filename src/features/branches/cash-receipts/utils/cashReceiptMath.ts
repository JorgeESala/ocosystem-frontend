import { formatMXN } from "@/utils/moneyNumbers";
import type { CashReceiptMethod } from "../types";

export const RECEIPT_TOLERANCE = 1;

export const difference = (received: number, expected: number) =>
  Math.round((received - expected) * 100) / 100;

export const balanceAfter = (previousBalance: number, diff: number) =>
  Math.round((previousBalance - diff) * 100) / 100;

export type ReceiptBalanceStatus = "CUADRA" | "FALTANTE" | "SOBRANTE";

export const balanceStatus = (
  balance: number,
  tolerance = RECEIPT_TOLERANCE,
): ReceiptBalanceStatus => {
  if (Math.abs(balance) <= tolerance) return "CUADRA";
  return balance > 0 ? "FALTANTE" : "SOBRANTE";
};

export const formatSignedMXN = (value: number) => {
  if (Math.abs(value) < 0.005) return formatMXN(0);
  return `${value > 0 ? "+" : "−"}${formatMXN(Math.abs(value))}`;
};

export const methodLabel = (method: CashReceiptMethod) =>
  method === "DEPOSIT" ? "Depósito" : "Efectivo";

export const methodLongLabel = (method: CashReceiptMethod) =>
  method === "DEPOSIT" ? "Depósito bancario" : "Efectivo con chofer";

export const receiptBalanceStatusLabel = (
  status: ReceiptBalanceStatus,
): string => {
  if (status === "FALTANTE") return "Falta dinero";
  if (status === "SOBRANTE") return "Sobra dinero";
  return "Sin diferencia";
};
