import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { BranchesAccountingSummary } from "../components/BranchesAccountingSummary";

vi.mock("@/features/branches/accounting/api/financial-summary.queries", () => ({
  useFinancialSummary: vi.fn(() => ({
    data: [
      {
        branchId: 5,
        branchName: "Centro",
        debt: 1000,
        pendingAmount: 0,
        inventoryValue: 0,
        netBalance: -1000,
        inventoryBreakdown: [],
      },
    ],
    isLoading: false,
    isError: false,
  })),
  useDownloadFinancialSummaryPdf: vi.fn(() => ({ download: vi.fn() })),
}));

describe("BranchesAccountingSummary", () => {
  it("opens the branch report from the financial summary row", () => {
    const onViewBranchReport = vi.fn();

    render(
      <BranchesAccountingSummary
        selectedBranchIds={[]}
        onViewBranchReport={onViewBranchReport}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reporte de la sucursal de Centro",
      }),
    );

    expect(onViewBranchReport).toHaveBeenCalledWith(5, "Centro");
  });
});
