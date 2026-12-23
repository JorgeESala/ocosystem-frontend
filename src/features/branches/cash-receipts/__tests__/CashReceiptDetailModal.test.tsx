import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";
import CashReceiptDetailModal from "../components/CashReceiptDetailModal";
import type { CashReceipt } from "../types";

const mutate = vi.fn();
const state = vi.hoisted(() => ({
  receipt: undefined as unknown,
  loading: false,
  error: false,
  admin: true,
}));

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
  balanceAfter: 777,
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
  dateExceptionReason: "El chofer llegó tarde",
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
  useAuthRole: () => ({ isAdmin: state.admin }),
}));

vi.mock("../api/cashReceipts.queries", () => ({
  useCashReceiptDetail: () => ({
    data: state.receipt,
    isLoading: state.loading,
    isError: state.error,
  }),
  useVoidCashReceipt: () => ({
    mutate,
    isPending: false,
  }),
}));

const renderModal = (overrides: Record<string, unknown> = {}) => {
  const onClose = vi.fn();
  const onVoided = vi.fn();
  const result = render(
    <CashReceiptDetailModal
      open
      receiptId={1}
      onClose={onClose}
      onVoided={onVoided}
      {...overrides}
    />,
  );
  return { ...result, onClose, onVoided };
};

describe("CashReceiptDetailModal", () => {
  beforeEach(() => {
    state.receipt = receipt;
    state.loading = false;
    state.error = false;
    state.admin = true;
    mutate.mockReset();
    mutate.mockImplementation(() => {});
  });

  it("shows the reception and allows an admin to void it", () => {
    const { onClose, onVoided } = renderModal();

    expect(screen.getByText("Norte")).toBeTruthy();
    expect(screen.getAllByText("$900.00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$850.00").length).toBeGreaterThan(0);
    expect(screen.getByText("Sin novedad")).toBeTruthy();
    expect(screen.getByText("Motivo de fecha distinta")).toBeTruthy();
    expect(screen.getByText("El chofer llegó tarde")).toBeTruthy();
    expect(screen.getByText(/−\$50\.00 · Faltó/)).toBeTruthy();
    expect(screen.queryByText("Saldo anterior")).toBeNull();
    expect(screen.queryByText("Saldo acumulado")).toBeNull();
    expect(screen.queryByText("$777.00")).toBeNull();
    expect(
      screen.getByText(/No se acumula para la siguiente recepción/),
    ).toBeTruthy();

    fireEvent.click(screen.getByText("Anular recepción"));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Error de captura" },
    });
    fireEvent.click(screen.getByText("Confirmar anulación"));

    expect(mutate).toHaveBeenCalledWith(
      { id: 1, reason: "Error de captura" },
      expect.any(Object),
    );

    act(() => {
      mutate.mock.calls[0][1].onSuccess();
    });
    expect(onVoided).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("explains missing breakdown in plain language", () => {
    state.receipt = {
      ...receipt,
      receivedCash: 850,
      lines: [
        {
          ...receipt.lines[0],
          businessUnitName: "Pollo",
          receivedCash: null,
          difference: null,
        },
        {
          ...receipt.lines[0],
          id: 2,
          businessUnitId: 2,
          businessUnitName: "Huevo",
          receivedCash: null,
          difference: null,
        },
      ],
    };
    renderModal();

    expect(screen.getByText("Sin desglose")).toBeTruthy();
    const notice = screen.getByTestId("receipt-breakdown-notice");
    expect(notice.textContent).toContain(
      "No se registró el desglose por unidad",
    );
    expect(notice.textContent).toContain("solo con el monto total");
    expect(notice.textContent).toContain("(Pollo, Huevo)");
  });

  it("explains partial breakdown with missing units and amount", () => {
    state.receipt = {
      ...receipt,
      receivedCash: 850,
      lines: [
        {
          ...receipt.lines[0],
          businessUnitName: "Pollo",
          receivedCash: 500,
          difference: 100,
        },
        {
          ...receipt.lines[0],
          id: 2,
          businessUnitId: 2,
          businessUnitName: "Huevo",
          receivedCash: null,
          difference: null,
        },
      ],
    };
    renderModal();

    const notice = screen.getByTestId("receipt-breakdown-notice");
    expect(notice.textContent).toContain(
      "El desglose por unidad está incompleto",
    );
    expect(notice.textContent).toContain("falta el recibido de Huevo.");
    expect(notice.textContent).toContain("$350.00");
    expect(notice.textContent).toContain("$850.00");
    expect(screen.getByText("Huevo").closest("tr")?.className).toContain(
      "bg-amber-950/20",
    );
  });

  it("does not show a breakdown notice when the breakdown is complete", () => {
    renderModal();

    expect(screen.queryByTestId("receipt-breakdown-notice")).toBeNull();
    expect(screen.queryByText("Sin desglose")).toBeNull();
    expect(screen.queryByText("Desglose parcial")).toBeNull();
  });

  it("shows the void error and can cancel the void", () => {
    renderModal();

    fireEvent.click(screen.getByText("Anular recepción"));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "Duplicada" },
    });
    fireEvent.click(screen.getByText("Confirmar anulación"));
    act(() => {
      mutate.mock.calls[0][1].onError(new Error("No se pudo anular"));
    });

    expect(screen.getByText("No se pudo anular")).toBeTruthy();

    fireEvent.click(screen.getByText("Cancelar"));
    expect(screen.queryByText("Confirmar anulación")).toBeNull();
  });

  it("shows loading and error states", () => {
    state.loading = true;
    const first = renderModal();
    expect(screen.getByRole("status")).toBeTruthy();
    first.unmount();

    state.loading = false;
    state.error = true;
    renderModal();
    expect(screen.getByText("No se pudo cargar la recepción.")).toBeTruthy();
  });

  it("hides the void action for non-admin users", () => {
    state.admin = false;
    renderModal();

    expect(screen.queryByText("Anular recepción")).toBeNull();
  });

  it("shows a voided deposit without the void action", () => {
    state.receipt = {
      ...receipt,
      receivedMethod: "DEPOSIT",
      pickupDate: null,
      driverId: null,
      driverName: null,
      receivedByName: null,
      bankReference: "DEP-123",
      notes: null,
      lines: [
        {
          id: 1,
          businessUnitId: 1,
          businessUnitName: "Pollo",
          expectedSales: 1000,
          expectedExpenses: 100,
          expectedCash: 900,
          receivedCash: null,
          difference: null,
        },
      ],
      status: "VOIDED",
      voidedAt: null,
      voidReason: null,
    };

    renderModal();

    expect(screen.getByText("Depósito bancario")).toBeTruthy();
    expect(screen.getByText("DEP-123")).toBeTruthy();
    expect(screen.getAllByText(/Anulada/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("—").length).toBeGreaterThanOrEqual(3);
    expect(screen.queryByText("Anular recepción")).toBeNull();
  });

  it("resets the void form when the modal closes", () => {
    const { rerender } = render(
      <CashReceiptDetailModal
        open
        receiptId={1}
        onClose={() => {}}
        onVoided={() => {}}
      />,
    );

    fireEvent.click(screen.getByText("Anular recepción"));
    rerender(
      <CashReceiptDetailModal
        open={false}
        receiptId={1}
        onClose={() => {}}
        onVoided={() => {}}
      />,
    );

    expect(screen.queryByText("Confirmar anulación")).toBeNull();
  });
});
