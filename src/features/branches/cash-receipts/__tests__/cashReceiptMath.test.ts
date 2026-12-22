import { describe, expect, it } from "vitest";
import {
  balanceAfter,
  balanceStatus,
  difference,
  formatSignedMXN,
  methodLabel,
  methodLongLabel,
  receiptBalanceStatusLabel,
} from "../utils/cashReceiptMath";

describe("cashReceiptMath", () => {
  it("calculates the period difference and accumulated balance separately", () => {
    const diff = difference(850, 900);
    expect(diff).toBe(-50);
    expect(balanceAfter(50, diff)).toBe(100);
  });

  it("classifies exact, shortage and surplus balances", () => {
    expect(balanceStatus(0)).toBe("CUADRA");
    expect(balanceStatus(0.5)).toBe("CUADRA");
    expect(balanceStatus(100)).toBe("FALTANTE");
    expect(balanceStatus(-100)).toBe("SOBRANTE");
  });

  it("formats signed money", () => {
    expect(formatSignedMXN(-50)).toContain("50");
    expect(formatSignedMXN(0)).toBe("$0.00");
  });

  it("labels balance statuses and receipt methods", () => {
    expect(receiptBalanceStatusLabel("FALTANTE")).toBe("Falta dinero");
    expect(receiptBalanceStatusLabel("SOBRANTE")).toBe("Sobra dinero");
    expect(receiptBalanceStatusLabel("CUADRA")).toBe("Sin diferencia");
    expect(methodLabel("DEPOSIT")).toBe("Depósito");
    expect(methodLabel("CASH")).toBe("Efectivo");
    expect(methodLongLabel("DEPOSIT")).toBe("Depósito bancario");
    expect(methodLongLabel("CASH")).toBe("Efectivo con chofer");
  });
});
