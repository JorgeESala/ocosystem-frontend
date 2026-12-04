import { describe, it, expect } from "vitest";
import {
  countedPieces,
  differenceTone,
  formatCartons,
  parseIntegerInput,
  statusLabel,
} from "../utils/inventory-format";

describe("inventory format", () => {
  it("formats pieces as cartons", () => {
    expect(formatCartons(3451)).toBe("115.0");
    expect(formatCartons(30)).toBe("1.0");
    expect(formatCartons(0)).toBe("0.0");
  });

  it("counts boxes, cartons and pieces", () => {
    expect(countedPieces({ boxes: 2, cartons: 3, pieces: 5 })).toBe(815);
  });

  it("parses integer inputs and rejects negatives or decimals", () => {
    expect(parseIntegerInput("")).toBe(0);
    expect(parseIntegerInput("12")).toBe(12);
    expect(parseIntegerInput("1.0")).toBe(1);
    expect(parseIntegerInput("1.5")).toBeNull();
    expect(parseIntegerInput("-1")).toBeNull();
    expect(parseIntegerInput("abc")).toBeNull();
  });

  it("classifies difference tones", () => {
    expect(differenceTone(-30)).toBe("negative");
    expect(differenceTone(30)).toBe("positive");
    expect(differenceTone(0)).toBe("neutral");
  });

  it("labels statuses in Spanish", () => {
    expect(statusLabel("BASELINE")).toBe("Línea base");
    expect(statusLabel("OK")).toBe("Sin diferencia");
    expect(statusLabel("DIFFERENCE")).toBe("Diferencia");
    expect(statusLabel("INCOMPLETE")).toBe("Datos incompletos");
    expect(statusLabel("NO_PURCHASES")).toBe("Sin compras registradas");
  });
});
