import { describe, expect, it } from "vitest";
import { ExpenseCategoryCode } from "@/core/api/types";
import { buildExpenseSummary } from "../expense-summary";
import type { ExpenseResponseDTO } from "../../types/expense.types";

const expense = (
  overrides: Partial<ExpenseResponseDTO> = {},
): ExpenseResponseDTO => ({
  id: 1,
  categoryCode: ExpenseCategoryCode.FUEL,
  categoryName: "Combustible",
  expenseType: "COMBUSTIBLE",
  amount: 100,
  date: "2026-11-03",
  ...overrides,
});

describe("buildExpenseSummary", () => {
  it("divides the total by the calendar days in the range", () => {
    const summary = buildExpenseSummary(
      [
        expense({ id: 1, amount: 700 }),
        expense({
          id: 2,
          amount: 300,
          categoryCode: ExpenseCategoryCode.WATER,
          categoryName: "Agua",
          expenseType: "SERVICIOS",
        }),
      ],
      { start: new Date(2026, 10, 1), end: new Date(2026, 10, 10) },
    );

    expect(summary.totalAmount).toBe(1000);
    expect(summary.expenseCount).toBe(2);
    expect(summary.dayCount).toBe(10);
    expect(summary.averageDailyAmount).toBe(100);
  });

  it("uses all calendar days even when expenses exist only on some days", () => {
    const summary = buildExpenseSummary(
      [expense({ amount: 500, date: "2026-11-05" })],
      { start: new Date(2026, 10, 1), end: new Date(2026, 10, 11) },
    );

    expect(summary.dayCount).toBe(11);
    expect(summary.averageDailyAmount).toBeCloseTo(500 / 11);
  });

  it("returns the total as the daily average for a single-day range", () => {
    const summary = buildExpenseSummary(
      [expense({ id: 1, amount: 250 }), expense({ id: 2, amount: 150 })],
      { start: new Date(2026, 10, 5), end: new Date(2026, 10, 5) },
    );

    expect(summary.dayCount).toBe(1);
    expect(summary.averageDailyAmount).toBe(400);
  });

  it("returns zero when there are no expenses", () => {
    const summary = buildExpenseSummary([], {
      start: new Date(2026, 10, 1),
      end: new Date(2026, 10, 11),
    });

    expect(summary.totalAmount).toBe(0);
    expect(summary.expenseCount).toBe(0);
    expect(summary.dayCount).toBe(11);
    expect(summary.averageDailyAmount).toBe(0);
  });

  it("returns zero daily average when the range has no days", () => {
    const summary = buildExpenseSummary([expense({ amount: 500 })], {
      start: new Date(2026, 10, 11),
      end: new Date(2026, 10, 1),
    });

    expect(summary.dayCount).toBe(0);
    expect(summary.averageDailyAmount).toBe(0);
  });

  it("keeps breakdowns and top category based on visible expenses", () => {
    const summary = buildExpenseSummary(
      [
        expense({
          id: 1,
          amount: 800,
          categoryCode: ExpenseCategoryCode.FUEL,
          categoryName: "Combustible",
        }),
        expense({
          id: 2,
          amount: 200,
          categoryCode: ExpenseCategoryCode.WATER,
          categoryName: "Agua",
          expenseType: "SERVICIOS",
        }),
      ],
      { start: new Date(2026, 10, 1), end: new Date(2026, 10, 4) },
    );

    expect(summary.averageDailyAmount).toBe(250);
    expect(summary.topCategory?.label).toBe("Combustible");
    expect(summary.byCategory).toHaveLength(2);
  });
});
