import { describe, expect, it } from "vitest";
import {
  calculateDeltaPct,
  calculateMarginPct,
  getMarginBase,
  getProfitLabel,
  sumAvailable,
} from "@/features/executive-dashboard/utils/aggregation";

describe("executive dashboard aggregation", () => {
  it("preserves unavailable values while summing available values", () => {
    expect(sumAvailable([120, null, 30])).toEqual({
      value: 150,
      available: 2,
      total: 3,
      isPartial: true,
    });
    expect(sumAvailable([null, null])).toEqual({
      value: null,
      available: 0,
      total: 2,
      isPartial: true,
    });
    expect(sumAvailable([])).toEqual({
      value: null,
      available: 0,
      total: 0,
      isPartial: false,
    });
  });

  it("does not calculate a sales delta without a valid previous base", () => {
    expect(calculateDeltaPct(120, 100)).toBe(20);
    expect(calculateDeltaPct(0, 100)).toBe(-100);
    expect(calculateDeltaPct(120, 0)).toBeNull();
    expect(calculateDeltaPct(null, 100)).toBeNull();
    expect(calculateDeltaPct(120, null)).toBeNull();
  });

  it("labels Sucursales profit as chicken-only and other profit as registered", () => {
    expect(getProfitLabel("BRANCHES")).toBe("Utilidad (pollo)*");
    expect(getProfitLabel("LIVE_CHICKEN")).toBe("Utilidad registrada");
    expect(getProfitLabel("EGG")).toBe("Utilidad registrada");
  });

  it("uses chicken sales as the Sucursales margin base", () => {
    expect(getMarginBase("BRANCHES", 1000, 600)).toBe(600);
    expect(getMarginBase("EGG", 1000, null)).toBe(1000);
    expect(calculateMarginPct(60, getMarginBase("BRANCHES", 1000, 600))).toBe(
      10,
    );
    expect(calculateMarginPct(60, 0)).toBeNull();
  });
});
