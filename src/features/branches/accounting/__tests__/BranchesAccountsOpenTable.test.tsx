import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import type { AccountsPayableResponse } from "@/features/live-chicken/accounting/accounts-payable/types";
import { BranchesAccountsOpenTable } from "../components/BranchesAccountsOpenTable";

vi.mock("@/features/batch/components/BatchPreviewDrawer", () => ({
  BatchPreviewDrawer: () => null,
}));

const row: AccountsPayableResponse = {
  id: 1,
  creditorId: 2,
  creditorName: "CEDIS Centro",
  debtorId: 30,
  debtorName: "Sucursal Centro",
  totalAmount: 500,
  balance: 500,
  date: "2026-12-01",
  note: "",
  sourceType: "OTHER",
};

describe("BranchesAccountsOpenTable", () => {
  it("opens the branch report from the row action", () => {
    const onViewBranchReport = vi.fn();

    render(
      <BranchesAccountsOpenTable
        data={[row]}
        onPay={vi.fn()}
        onViewHistory={vi.fn()}
        onViewBranchReport={onViewBranchReport}
      />,
    );

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reporte de la sucursal de Sucursal Centro",
      }),
    );

    expect(onViewBranchReport).toHaveBeenCalledWith(row);
  });
});
