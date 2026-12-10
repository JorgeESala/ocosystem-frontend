import { describe, expect, it } from "vitest";
import { splitLoadedWeight } from "../utils/loadedWeightSplit";

describe("splitLoadedWeight", () => {
  it("reparte el total por cabezas cuando no hay pesos manuales", () => {
    const result = splitLoadedWeight(100, [
      { lineId: 1, headCount: 25, manualWeight: 0 },
      { lineId: 2, headCount: 15, manualWeight: 0 },
    ]);

    expect(result.error).toBeNull();
    expect(result.allocations).toEqual([
      { lineId: 1, weight: 62.5 },
      { lineId: 2, weight: 37.5 },
    ]);
  });

  it("deja fuera del reparto los pesos capturados manualmente", () => {
    const result = splitLoadedWeight(100, [
      { lineId: 1, headCount: 40, manualWeight: 25 },
      { lineId: 2, headCount: 10, manualWeight: 0 },
    ]);

    expect(result.manualTotal).toBe(25);
    expect(result.remainingTotal).toBe(75);
    expect(result.allocations).toEqual([{ lineId: 2, weight: 75 }]);
  });

  it("avisa cuando los pesos manuales superan el total cargado", () => {
    const result = splitLoadedWeight(50, [
      { lineId: 1, headCount: 10, manualWeight: 30 },
      { lineId: 2, headCount: 10, manualWeight: 30 },
    ]);

    expect(result.error).toBe("manual_exceeds_total");
    expect(result.allocations).toEqual([]);
  });

  it("ajusta la última línea para que la suma sea exacta", () => {
    const result = splitLoadedWeight(100, [
      { lineId: 1, headCount: 1, manualWeight: 0 },
      { lineId: 2, headCount: 1, manualWeight: 0 },
      { lineId: 3, headCount: 1, manualWeight: 0 },
    ]);

    expect(result.allocations.map((item) => item.weight)).toEqual([
      33.333, 33.333, 33.334,
    ]);
  });

  it("avisa cuando no hay cabezas para repartir", () => {
    const result = splitLoadedWeight(100, [
      { lineId: 1, headCount: 0, manualWeight: 0 },
    ]);

    expect(result.error).toBe("no_heads");
    expect(result.allocations).toEqual([]);
  });

  it("no reparte cuando el total es cero", () => {
    const result = splitLoadedWeight(0, [
      { lineId: 1, headCount: 10, manualWeight: 0 },
    ]);

    expect(result.error).toBeNull();
    expect(result.allocations).toEqual([]);
  });
});
