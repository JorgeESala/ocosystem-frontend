import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import CashReceiptDetailModal from "../components/CashReceiptDetailModal";
import type { CashReceipt } from "../types";

const mutate = vi.fn();
const state = vi.hoisted(() => ({ receipt: null as unknown }));

const receipt: CashReceipt = {
  id: 1,
  branchId: 1,
  branchName: "Norte",
  periodStart: "2026-10-03",
  periodEnd: "2026-10-04",
  pickupDate: "2026-10-04",
  receivedDate: "2026-10-05",
  receivedAt: "2026-10-05T10:00:00Z",
  receivedMethod: "CASH",
  expectedSales: 1000,
  expectedExpenses: 100,
  expectedCash: 900,
  previousBalance: 50,
  receivedCash: 850,
  difference: -50,
  balanceAfter: 100,
  driverId: 2,
  driverName: "Chofer",
  receivedBy: 3,
  receivedByName: "María",
  bankReference: null,
  notes: "Sin novedad",
  status: "CONFIRMED",
  createdAt: "2026-10-05T10:00:00Z",
  createdBy: 3,
  voidedAt: null,
  voidReason: null,
  lines: [
    {
      id: 1,
      businessUnitId: 1,
      businessUnitName: "Pollo",
      expectedSales: 1000,
      expectedExpenses: 100,
      expectedCash: 900,
      receivedCash: 850,
      difference: -50,
    },
  ],
};

vi.mock("@/hooks/useAuthRole", () => ({
  useAuthRole: () => ({ isAdmin: true }),
}));

vi.mock("../api/cashReceipts.queries", () => ({
  useCashReceiptDetail: () => ({
    data: state.receipt,
    isLoading: false,
    isError: false,
  }),
  useVoidCashReceipt: () => ({
    mutate,
    isPending: false,
  }),
}));

describe("CashReceiptDetailModal", () => {
  beforeEach(() => {
    state.receipt = receipt;
  });

  it("shows the reception and allows an admin to void it", () => {
    render(
      <CashReceiptDetailModal
        open
        receiptId={1}
        onClose={() => {}}
        onVoided={() => {}}
      />,
    );

    expect(screen.getByText("Norte")).toBeTruthy();
    expect(screen.getAllByText("$900.00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$850.00").length).toBeGreaterThan(0);
    expect(screen.getByText("Sin novedad")).toBeTruthy();

    fireEvent.click(screen.getByText("Anular recepción"));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Error de captura" },
    });
    fireEvent.click(screen.getByText("Confirmar anulación"));

    expect(mutate).toHaveBeenCalledWith(
      { id: 1, reason: "Error de captura" },
      expect.any(Object),
    );
  });

  it("shows a voided deposit without the void action", () => {
    state.receipt = {
      ...receipt,
      receivedMethod: "DEPOSIT",
      driverId: null,
      driverName: null,
      bankReference: "DEP-123",
      lines: [],
      status: "VOIDED",
      voidedAt: "2026-10-06T10:00:00Z",
      voidReason: "Error de captura",
    };

    render(
      <CashReceiptDetailModal
        open
        receiptId={1}
        onClose={() => {}}
        onVoided={() => {}}
      />,
    );

    expect(screen.getByText("Depósito bancario")).toBeTruthy();
    expect(screen.getByText("DEP-123")).toBeTruthy();
    expect(screen.getAllByText(/Anulada/).length).toBeGreaterThan(0);
    expect(screen.queryByText("Anular recepción")).toBeNull();
  });
});
