import { describe, expect, it } from "vitest";
import { eggQualityKeys } from "../egg-quality.keys";

describe("eggQualityKeys", () => {
  it("construye la llave semanal con los CEDIS ordenados", () => {
    expect(eggQualityKeys.weekly("2026-11-02", "2026-11-08", [2, 1])).toEqual([
      "egg",
      "quality",
      "weekly",
      "2026-11-02",
      "2026-11-08",
      "1,2",
    ]);
  });

  it("construye la llave de detalle con proveedor y CEDIS", () => {
    expect(eggQualityKeys.batches("2026-11-02", 10, [1])).toEqual([
      "egg",
      "quality",
      "batches",
      "2026-11-02",
      10,
      "1",
    ]);
  });

  it("usa ALL cuando no hay proveedor seleccionado", () => {
    expect(eggQualityKeys.batches("2026-11-02", null, [1])).toEqual([
      "egg",
      "quality",
      "batches",
      "2026-11-02",
      "ALL",
      "1",
    ]);
  });
});
