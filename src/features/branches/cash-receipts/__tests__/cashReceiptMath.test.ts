import { describe, expect, it } from "vitest";
import {
  difference,
  formatSignedMXN,
  methodLabel,
  methodLongLabel,
  receiptDifferenceLabel,
  receiptDifferenceStatus,
} from "../utils/cashReceiptMath";

describe("cashReceiptMath", () => {
  it("calculates the difference of a single reception", () => {
    expect(difference(850, 900)).toBe(-50);
    expect(difference(950, 900)).toBe(50);
  });

  it("classifies shortage, surplus and no difference with a one-peso tolerance", () => {
    expect(receiptDifferenceStatus(0)).toBe("EVEN");
    expect(receiptDifferenceStatus(-1)).toBe("EVEN");
    expect(receiptDifferenceStatus(1)).toBe("EVEN");
    expect(receiptDifferenceStatus(-50)).toBe("SHORTAGE");
    expect(receiptDifferenceStatus(50)).toBe("SURPLUS");
  });

  it("formats signed money", () => {
    expect(formatSignedMXN(-50)).toContain("50");
    expect(formatSignedMXN(0)).toBe("$0.00");
  });

  it("labels difference statuses and receipt methods", () => {
    expect(receiptDifferenceLabel("SHORTAGE")).toBe("Faltó");
    expect(receiptDifferenceLabel("SURPLUS")).toBe("Sobró");
    expect(receiptDifferenceLabel("EVEN")).toBe("Sin diferencia");
    expect(methodLabel("DEPOSIT")).toBe("Depósito");
    expect(methodLabel("CASH")).toBe("Efectivo");
    expect(methodLongLabel("DEPOSIT")).toBe("Depósito bancario");
    expect(methodLongLabel("CASH")).toBe("Efectivo con chofer");
  });
});
