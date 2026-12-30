import { describe, expect, it } from "vitest";
import { buildTrendData } from "@/features/executive-dashboard/utils/trends";

describe("buildTrendData", () => {
  it("groups branch daily sales by week and combines weekly unit totals", () => {
    expect(
      buildTrendData({
        units: ["BRANCHES", "LIVE_CHICKEN", "EGG"],
        branchesDaily: [
          {
            day: "2026-12-01",
            totalSales: 100,
            chickenSales: 70,
            otherProductsSales: 30,
          },
          {
            day: "2026-12-02",
            totalSales: 150,
            chickenSales: 100,
            otherProductsSales: 50,
          },
        ],
        liveChickenWeekly: [
          {
            weekStart: "2026-12-01",
            totalQuantity: 10,
            totalSales: 500,
            allyQuantity: 0,
            allyWeight: 0,
            allySales: 0,
            supplierBreakdown: [],
          },
        ],
        eggWeekly: [
          {
            weekStart: "2026-12-01",
            totalQuantity: 20,
            totalSales: 300,
            allyQuantity: 0,
            allyWeight: 0,
            allySales: 0,
            supplierBreakdown: [],
          },
        ],
      }),
    ).toEqual([
      {
        period: "2026-11-30",
        BRANCHES: 250,
        LIVE_CHICKEN: 500,
        EGG: 300,
      },
    ]);
  });

  it("does not create points for units outside the allowed set", () => {
    expect(
      buildTrendData({
        units: ["EGG"],
        branchesDaily: [
          {
            day: "2026-12-01",
            totalSales: 100,
            chickenSales: 70,
            otherProductsSales: 30,
          },
        ],
        liveChickenWeekly: [
          {
            weekStart: "2026-12-01",
            totalQuantity: 10,
            totalSales: 500,
            allyQuantity: 0,
            allyWeight: 0,
            allySales: 0,
            supplierBreakdown: [],
          },
        ],
        eggWeekly: [
          {
            weekStart: "2026-12-01",
            totalQuantity: 20,
            totalSales: 300,
            allyQuantity: 0,
            allyWeight: 0,
            allySales: 0,
            supplierBreakdown: [],
          },
        ],
      }),
    ).toEqual([{ period: "2026-11-30", EGG: 300 }]);
  });
});
