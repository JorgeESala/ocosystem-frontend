import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { RecentPaymentsDrawer } from "../components/RecentPaymentsDrawer";

const mocks = vi.hoisted(() => ({
  cancelMutate: vi.fn(),
}));

vi.mock("@/features/accounting/api/payments.queries", () => ({
  useRecentPayments: vi.fn(() => ({
    data: [
      {
        id: 77,
        amount: 1000,
        paymentDate: "2026-12-10",
        paymentMethod: "DEPOSIT",
        folio: "DEP-700",
        status: "ACTIVE",
        createdAt: "2026-12-10T00:00:00",
        payerName: "Sucursal Centro",
        receiverName: "CEDIS FCP",
        remainingAmount: 0,
      },
    ],
    isLoading: false,
  })),
  useCancelPayment: vi.fn(() => ({
    mutate: mocks.cancelMutate,
    isPending: false,
  })),
}));

describe("RecentPaymentsDrawer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders cancel actions as red buttons", () => {
    render(<RecentPaymentsDrawer open onClose={vi.fn()} />);

    const cancelButton = screen.getByRole("button", {
      name: "Cancelar pago",
    });
    expect(cancelButton).toHaveClass("bg-red-700", "text-white");

    fireEvent.click(cancelButton);

    const confirmButton = screen.getByRole("button", { name: "Sí" });
    expect(confirmButton).toHaveClass("bg-red-700", "text-white");

    fireEvent.click(confirmButton);
    expect(mocks.cancelMutate).toHaveBeenCalledWith(77, expect.any(Object));
  });
});
