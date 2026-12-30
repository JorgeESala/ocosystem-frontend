import { describe, expect, it } from "vitest";
import { buildExecutiveAlerts } from "@/features/executive-dashboard/utils/alerts";

describe("buildExecutiveAlerts", () => {
  it("creates owner-level alerts for missing reports, cash differences, aged balances, and cash pressure", () => {
    const alerts = buildExecutiveAlerts([
      {
        unit: "BRANCHES",
        unitName: "Sucursales",
        missingPosBranches: ["Norte"],
        cashDifferenceAvailable: true,
        cashDifference: -250,
      },
      {
        unit: "EGG",
        unitName: "Huevo",
        agedPayableBalance: 1200,
        agedPayableCount: 2,
        receivableIncrease: 800,
        cashFlow: -300,
      },
    ]);

    expect(alerts.map((alert) => alert.title)).toEqual(
      expect.arrayContaining([
        "Falta un reporte POS",
        "Diferencia en el cuadre de caja",
        "Saldo con antigüedad mayor a 30 días",
        "Aumentó la cartera por cobrar",
        "Flujo de caja neto negativo",
      ]),
    );
    expect(
      alerts.find(
        (alert) => alert.title === "Saldo con antigüedad mayor a 30 días",
      )?.description,
    ).toContain("La antigüedad no confirma vencimiento contractual.");
  });

  it("does not turn unavailable data into zero-valued alerts", () => {
    expect(
      buildExecutiveAlerts([
        {
          unit: "LIVE_CHICKEN",
          unitName: "Pollo vivo",
          cashDifferenceAvailable: false,
          cashDifference: null,
          agedPayableBalance: null,
          receivableIncrease: null,
          cashFlow: null,
        },
      ]),
    ).toEqual([]);
  });

  it("does not flag exact reconciliation or non-negative cash flow", () => {
    expect(
      buildExecutiveAlerts([
        {
          unit: "EGG",
          unitName: "Huevo",
          cashDifferenceAvailable: true,
          cashDifference: 0,
          agedPayableBalance: 0,
          receivableIncrease: 0,
          cashFlow: 10,
        },
      ]),
    ).toEqual([]);
  });
});
