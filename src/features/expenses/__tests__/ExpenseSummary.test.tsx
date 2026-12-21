import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import ExpenseSummary from "../components/ExpenseSummary";
import { formatMXN } from "@/utils/moneyNumbers";

const renderSummary = (
  overrides: Partial<Parameters<typeof ExpenseSummary>[0]> = {},
) =>
  render(
    <ExpenseSummary
      totalAmount={1000}
      expenseCount={4}
      dayCount={10}
      averageDailyAmount={100}
      scopeLabel="Rango 1 – 10 nov 2026"
      {...overrides}
    />,
  );

describe("ExpenseSummary", () => {
  it("shows the average daily expense and the days in the period", () => {
    renderSummary();

    expect(screen.getByText("Promedio diario")).toBeTruthy();
    expect(screen.getByText(formatMXN(100))).toBeTruthy();
    expect(
      screen.getByText("Calculado sobre 10 días del periodo"),
    ).toBeTruthy();
  });

  it("uses singular copy for a single day", () => {
    renderSummary({ dayCount: 1, averageDailyAmount: 1000 });

    expect(screen.getByText("Calculado sobre 1 día del periodo")).toBeTruthy();
  });

  it("shows a fallback hint when the range has no days", () => {
    renderSummary({ dayCount: 0, averageDailyAmount: 0 });

    expect(screen.getByText("Sin días en el periodo")).toBeTruthy();
    expect(screen.getByText(formatMXN(0))).toBeTruthy();
  });
});
