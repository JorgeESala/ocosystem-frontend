import { describe, expect, it } from "vitest";
import {
  formatEggUnits,
  formatMetricNumber,
} from "../components/common/metricFormat";

describe("metricFormat", () => {
  it("formatea números con separadores de miles y hasta dos decimales", () => {
    expect(formatMetricNumber(50400)).toBe("50,400");
    expect(formatMetricNumber(1.5)).toBe("1.5");
    expect(formatMetricNumber(Number.NaN)).toBe("0");
  });

  it("formatea piezas de huevo como cajas, casilleros y piezas", () => {
    expect(formatEggUnits(50400)).toBe("140 cajas");
    expect(formatEggUnits(360)).toBe("1 caja");
    expect(formatEggUnits(390)).toBe("1 caja, 1 casillero");
    expect(formatEggUnits(31)).toBe("1 casillero, 1 pieza");
    expect(formatEggUnits(0)).toBe("0 piezas");
  });
});
