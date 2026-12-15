import { describe, expect, it } from "vitest";
import { computeTooltipPosition } from "../utils/tooltipPosition";

const anchor = (top: number, left: number) => ({
  top,
  bottom: top + 20,
  left,
  right: left + 20,
  width: 20,
  height: 20,
});

describe("computeTooltipPosition", () => {
  it("coloca el tooltip arriba cuando hay espacio", () => {
    const position = computeTooltipPosition(
      anchor(400, 500),
      { width: 300, height: 120 },
      { width: 1200, height: 800 },
    );

    expect(position).toEqual({ top: 272, left: 360, placement: "top" });
  });

  it("lo coloca abajo cuando no cabe arriba", () => {
    const position = computeTooltipPosition(
      anchor(60, 500),
      { width: 300, height: 120 },
      { width: 1200, height: 800 },
    );

    expect(position).toEqual({ top: 88, left: 360, placement: "bottom" });
  });

  it("lo pega al margen izquierdo sin salirse de la pantalla", () => {
    const position = computeTooltipPosition(
      anchor(400, 2),
      { width: 300, height: 120 },
      { width: 1200, height: 800 },
    );

    expect(position.left).toBe(8);
  });

  it("lo pega al margen derecho sin salirse de la pantalla", () => {
    const position = computeTooltipPosition(
      anchor(400, 1170),
      { width: 300, height: 120 },
      { width: 1200, height: 800 },
    );

    expect(position.left).toBe(892);
  });

  it("lo mantiene dentro del alto visible cuando no cabe ni arriba ni abajo", () => {
    const position = computeTooltipPosition(
      anchor(40, 500),
      { width: 300, height: 700 },
      { width: 1200, height: 760 },
    );

    expect(position.top).toBeGreaterThanOrEqual(8);
    expect(position.top).toBeLessThanOrEqual(52);
  });
});
