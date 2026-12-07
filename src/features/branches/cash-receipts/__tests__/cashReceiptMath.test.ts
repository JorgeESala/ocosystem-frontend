import { describe, expect, it } from "vitest";
import {
  balanceAfter,
  balanceStatus,
  difference,
  formatSignedMXN,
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
});
