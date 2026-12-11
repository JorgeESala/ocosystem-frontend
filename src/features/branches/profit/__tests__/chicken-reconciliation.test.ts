import { describe, expect, it } from "vitest";
import type {
  ChickenReconciliationBranchDTO,
  ChickenReconciliationDailyDTO,
} from "../types";
import {
  aggregateReconciliation,
  filterDailyRows,
  firstComparableBranch,
  reconciliationVariancePct,
  sortReconciliationBranches,
} from "../utils/chicken-reconciliation";

const daily = (
  overrides: Partial<ChickenReconciliationDailyDTO> = {},
): ChickenReconciliationDailyDTO => ({
  date: "2026-09-01",
  posReported: true,
  posSales: 100,
  batchSales: 100,
  salesDiff: 0,
  salesVariancePct: 0,
  posQuantity: 10,
  batchQuantity: 10,
  quantityDiff: 0,
  quantityVariancePct: 0,
  status: "MATCH",
  ...overrides,
});

const branch = (
  overrides: Partial<ChickenReconciliationBranchDTO> = {},
): ChickenReconciliationBranchDTO => ({
  branchId: 1,
  branchName: "Norte",
  posSales: 100,
  batchSales: 100,
  salesDiff: 0,
  salesVariancePct: 0,
  posQuantity: 10,
  batchQuantity: 10,
  quantityDiff: 0,
  quantityVariancePct: 0,
  status: "MATCH",
  variancePct: 0,
  daysWithPosReport: 7,
  daysWithBatchSales: 7,
  expectedDays: 7,
  missingDates: [],
  daily: [daily()],
  ...overrides,
});

describe("chicken reconciliation utils", () => {
  it("sorts differences first and then by variance", () => {
    const sorted = sortReconciliationBranches([
      branch({
        branchId: 1,
        branchName: "Match",
        status: "MATCH",
        variancePct: 0,
      }),
      branch({
        branchId: 2,
        branchName: "Incomplete",
        status: "INCOMPLETE",
        variancePct: null,
      }),
      branch({
        branchId: 3,
        branchName: "Low difference",
        status: "DIFFERENCE",
        variancePct: 2,
      }),
      branch({
        branchId: 4,
        branchName: "High difference",
        status: "DIFFERENCE",
        variancePct: 8,
      }),
    ]);

    expect(sorted.map((row) => row.branchName)).toEqual([
      "High difference",
      "Low difference",
      "Incomplete",
      "Match",
    ]);
  });

  it("aggregates totals and returns the worst status", () => {
    const aggregate = aggregateReconciliation([
      branch({ branchId: 1, posSales: 100, batchSales: 100 }),
      branch({
        branchId: 2,
        status: "DIFFERENCE",
        variancePct: 8,
        posSales: 100,
        batchSales: 92,
        posQuantity: 10,
        batchQuantity: 9,
      }),
      branch({ branchId: 3, status: "INCOMPLETE", variancePct: null }),
    ]);

    expect(aggregate.status).toBe("DIFFERENCE");
    expect(aggregate.totalPosSales).toBe(300);
    expect(aggregate.totalBatchSales).toBe(292);
    expect(aggregate.salesDiff).toBe(-8);
    expect(aggregate.branchesWithDifference).toBe(1);
    expect(aggregate.branchesIncomplete).toBe(1);
    expect(aggregate.branchesMatch).toBe(1);
    expect(aggregate.maxVariancePct).toBe(8);
  });

  it("returns no data when every branch has no data", () => {
    const aggregate = aggregateReconciliation([
      branch({ branchId: 1, status: "NO_DATA", variancePct: null }),
    ]);
    expect(aggregate.status).toBe("NO_DATA");
  });

  it("filters daily rows to differences only", () => {
    const rows = [
      daily(),
      daily({
        date: "2026-09-02",
        status: "DIFFERENCE",
        salesDiff: -20,
      }),
      daily({
        date: "2026-09-03",
        posReported: false,
        status: "INCOMPLETE",
        salesDiff: null,
        quantityDiff: null,
      }),
    ];

    expect(filterDailyRows(rows, true)).toHaveLength(2);
    expect(filterDailyRows(rows, false)).toHaveLength(3);
  });

  it("uses the larger total as the variance denominator", () => {
    expect(reconciliationVariancePct(900, 1000)).toBeCloseTo(10);
    expect(reconciliationVariancePct(0, 0)).toBe(0);
  });

  it("picks the worst non-empty branch by default", () => {
    const selected = firstComparableBranch(
      [
        branch({ branchId: 1, branchName: "No data", status: "NO_DATA" }),
        branch({
          branchId: 2,
          branchName: "Difference",
          status: "DIFFERENCE",
          variancePct: 5,
        }),
      ],
      null,
    );

    expect(selected?.branchName).toBe("Difference");
  });
});
