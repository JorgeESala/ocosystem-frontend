import { describe, expect, it } from "vitest";
import { getMermaShare, getSoldShare } from "../utils/profitFormulas";
import { chickenGrossProfitReport, eggGrossProfitReport } from "./fixtures";

const eggRow = eggGrossProfitReport.batchDetails[0];
const chickenRow = chickenGrossProfitReport.batchDetails[0];

describe("profitFormulas", () => {
  it("calcula la participación vendida de huevo sobre las unidades disponibles sin aliado", () => {
    expect(getSoldShare(eggRow)).toEqual({
      usesWeight: false,
      usesEggDisplay: true,
      value: 400,
      initial: 800,
      ratio: 0.5,
      unitLabel: "unidades",
    });
  });

  it("devuelve participación cero sin dividir entre cero cuando todo el huevo se asignó al aliado", () => {
    expect(
      getSoldShare({
        ...eggRow,
        initialQuantity: 100,
        allyQuantity: 100,
        soldQuantity: 100,
      }),
    ).toMatchObject({ value: 0, initial: 0, ratio: 0 });
    expect(
      getMermaShare({
        ...eggRow,
        initialQuantity: 100,
        allyQuantity: 100,
        adjustedQuantity: 10,
      }),
    ).toMatchObject({ value: 10, initial: 0, ratio: 0 });
  });

  it("calcula las participaciones de pollo vivo por kilos excluyendo el peso del aliado", () => {
    expect(getSoldShare(chickenRow)).toMatchObject({
      usesWeight: true,
      usesEggDisplay: false,
      value: 80,
      initial: 160,
      ratio: 0.5,
      unitLabel: "kg",
    });
    expect(getMermaShare(chickenRow)).toMatchObject({
      usesWeight: true,
      usesEggDisplay: false,
      value: 16,
      initial: 160,
      ratio: 0.1,
      unitLabel: "kg",
    });
  });

  it("devuelve participación cero sin dividir entre cero cuando todo el peso se asignó al aliado", () => {
    const allAlly = {
      ...chickenRow,
      allyWeight: 200,
      soldWeight: 200,
      adjustedWeight: 20,
    };
    expect(getSoldShare(allAlly)).toMatchObject({
      usesWeight: true,
      value: 0,
      initial: 0,
      ratio: 0,
    });
    expect(getMermaShare(allAlly)).toMatchObject({
      usesWeight: true,
      value: 20,
      initial: 0,
      ratio: 0,
    });
  });

  it("usa cantidades en pollo vivo sin peso y excluye las aves del aliado", () => {
    const fallback = {
      ...chickenRow,
      initialWeight: null,
      soldWeight: null,
      adjustedWeight: null,
    };
    expect(getSoldShare(fallback)).toMatchObject({
      usesWeight: false,
      usesEggDisplay: false,
      value: 40,
      initial: 80,
      ratio: 0.5,
      unitLabel: "aves",
    });
    expect(getMermaShare(fallback)).toMatchObject({
      usesWeight: false,
      usesEggDisplay: false,
      value: 10,
      initial: 80,
      ratio: 0.125,
      unitLabel: "aves",
    });
  });

  it("mantiene las mismas bases cuando la remesa no tiene aliado", () => {
    const noAlly = {
      ...eggRow,
      allyQuantity: 0,
      allyWeight: 0,
      allySalesAmount: 0,
    };
    expect(getSoldShare(noAlly)).toMatchObject({
      value: 600,
      initial: 1000,
      ratio: 0.6,
    });
    expect(getMermaShare(noAlly)).toMatchObject({
      value: 80,
      initial: 1000,
      ratio: 0.08,
    });
  });
});
