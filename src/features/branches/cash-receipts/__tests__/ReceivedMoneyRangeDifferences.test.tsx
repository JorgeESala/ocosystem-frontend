import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ReceivedMoneyRangeDifferences from "../components/ReceivedMoneyRangeDifferences";
import type { ReceivedMoneyReport } from "../types";

const baseReport: ReceivedMoneyReport = {
  from: "2026-12-16",
  to: "2026-12-22",
  excludeChicken: false,
  businessUnits: [],
  rows: [],
  totalReceived: 0,
  totalsByBusinessUnit: [],
  omittedNoBreakdownReceipts: 0,
  omittedNoBreakdownTotal: 0,
  rangeDifferences: {
    shortageTotal: 720,
    shortageCount: 2,
    surplusTotal: 150,
    surplusCount: 1,
    balancedCount: 5,
  },
};

describe("ReceivedMoneyRangeDifferences", () => {
  it("shows shortage, surplus and balanced receptions separately", () => {
    render(<ReceivedMoneyRangeDifferences report={baseReport} />);

    const summary = screen.getByTestId("range-differences-summary");
    expect(summary.textContent).toContain("Faltó");
    expect(summary.textContent).toContain("$720.00");
    expect(summary.textContent).toContain("2 recepciones");
    expect(summary.textContent).toContain("Sobró");
    expect(summary.textContent).toContain("$150.00");
    expect(summary.textContent).toContain("1 recepción");
    expect(summary.textContent).toContain("Sin diferencia");
    expect(summary.textContent).toContain("5 recepciones");
    expect(summary.textContent).toContain("16 dic 2026");
    expect(summary.textContent).toContain("22 dic 2026");
    expect(summary.textContent).toContain("aunque Sin pollo esté activado");
    expect(summary.textContent).toContain("no se acumulan");
  });

  it("does not render until the report has the range summary", () => {
    const first = render(<ReceivedMoneyRangeDifferences report={undefined} />);
    expect(screen.queryByTestId("range-differences-summary")).toBeNull();
    first.unmount();

    const withoutSummary: ReceivedMoneyReport = { ...baseReport };
    delete withoutSummary.rangeDifferences;
    render(<ReceivedMoneyRangeDifferences report={withoutSummary} />);
    expect(screen.queryByTestId("range-differences-summary")).toBeNull();
  });
});
