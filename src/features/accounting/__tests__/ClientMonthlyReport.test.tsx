import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ClientMonthlyReport } from "../components/ClientMonthlyReport";
import type { PaymentApplication } from "../types/payment.types";

const mocks = vi.hoisted(() => ({
  useClientStatementSummary: vi.fn(),
  usePaymentApplications: vi.fn(),
  useCancelPayment: vi.fn(),
}));

vi.mock("@/features/accounting/api/client-summary.queries", () => ({
  useClientStatementSummary: mocks.useClientStatementSummary,
}));

vi.mock("@/features/accounting/api/payments.queries", () => ({
  usePaymentApplications: mocks.usePaymentApplications,
  useCancelPayment: mocks.useCancelPayment,
}));

const paymentMovement = {
  accountsPayableId: 11,
  creditorEntityId: 2,
  movementDate: "2026-09-05",
  movementType: "PAYMENT",
  balanceBefore: 1000,
  amount: 600,
  balanceAfter: 400,
  folio: "DEP-700",
  note: null,
  paymentId: 77,
  paymentStatus: "ACTIVE",
};

const chargeMovement = {
  accountsPayableId: 11,
  creditorEntityId: 2,
  movementDate: "2026-09-01",
  movementType: "CHARGE",
  balanceBefore: 0,
  amount: 1000,
  balanceAfter: 1000,
  folio: null,
  note: "Deuda de prueba",
  paymentId: null,
  paymentStatus: null,
};

const summaryWith = (movement: Record<string, unknown>) => ({
  debtorEntityId: 3,
  from: "2026-09-01",
  to: "2026-09-30",
  openingBalance: 0,
  totalCharges: 1000,
  totalPayments: 600,
  closingBalance: 400,
  movements: [chargeMovement, movement],
});

const application = (
  overrides: Partial<PaymentApplication> = {},
): PaymentApplication => ({
  accountsPayableId: 11,
  appliedAmount: 100,
  date: "2026-09-01",
  ...overrides,
});

const renderReport = (
  onSuccessToast = vi.fn(),
  onRangeChange = vi.fn(),
  onExportPdf = vi.fn(),
  overrides: { debtorLabel?: string; debtorName?: string } = {},
) => {
  render(
    <ClientMonthlyReport
      debtorEntityId={3}
      debtorName="Deudor Uno"
      from="2026-09-01"
      to="2026-09-30"
      onRangeChange={onRangeChange}
      creditorNames={new Map([[2, "Acreedor Uno"]])}
      onExportPdf={onExportPdf}
      onSuccessToast={onSuccessToast}
      {...overrides}
    />,
  );
  return { onSuccessToast, onRangeChange, onExportPdf };
};

describe("ClientMonthlyReport payment cancellation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.useClientStatementSummary.mockReturnValue({
      data: summaryWith(paymentMovement),
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });
    mocks.usePaymentApplications.mockReturnValue({
      data: [
        application({ accountsPayableId: 11, appliedAmount: 400 }),
        application({ accountsPayableId: 12, appliedAmount: 300 }),
      ],
      isLoading: false,
    });
    mocks.useCancelPayment.mockReturnValue({
      mutate: vi.fn(),
      isPending: false,
    });
  });

  it("offers a recent 30 day range", () => {
    const { onRangeChange } = renderReport();

    fireEvent.click(screen.getByRole("button", { name: "Últimos 30 días" }));

    expect(onRangeChange).toHaveBeenCalledWith(
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
      expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/),
    );
  });

  it("shows unapplied payments as saldo a favor and exports them", () => {
    mocks.useClientStatementSummary.mockReturnValue({
      data: {
        ...summaryWith(chargeMovement),
        payments: [
          {
            paymentId: 55,
            paymentDate: "2026-09-20",
            amount: 500,
            paymentMethod: "WIRE",
            folio: null,
            note: "Pago parcial",
            status: "ACTIVE",
            receiverEntityId: 99,
            appliedAmount: 100,
            remainingAmount: 400,
          },
        ],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    const { onExportPdf } = renderReport();

    expect(screen.getByText(/Pagos sin aplicar/)).toBeInTheDocument();
    expect(screen.getByText(/Saldo a favor \$400\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Aplicado \$100\.00/)).toBeInTheDocument();
    expect(screen.getByText(/Sin folio/)).toBeInTheDocument();
    expect(screen.getByText(/Entidad 99/)).toBeInTheDocument();
    expect(screen.getByText(/WIRE/)).toBeInTheDocument();
    expect(screen.getByText(/Pago parcial/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Exportar PDF" }));

    expect(onExportPdf).toHaveBeenCalledWith(
      expect.objectContaining({
        payments: [
          expect.objectContaining({
            paymentMethod: "WIRE",
            remainingAmount: 400,
            creditorName: "Entidad 99",
          }),
        ],
      }),
    );
  });

  it("uses branch wording in help, unapplied payment notes and export data", () => {
    mocks.useClientStatementSummary.mockReturnValue({
      data: {
        ...summaryWith(chargeMovement),
        payments: [
          {
            paymentId: 55,
            paymentDate: "2026-09-20",
            amount: 500,
            paymentMethod: "CASH",
            folio: null,
            note: null,
            status: "ACTIVE",
            receiverEntityId: 2,
            appliedAmount: 0,
            remainingAmount: 500,
          },
        ],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    const { onExportPdf } = renderReport(vi.fn(), vi.fn(), vi.fn(), {
      debtorLabel: "sucursal",
      debtorName: "Sucursal Centro",
    });

    expect(
      screen.getByText(/Lo que la sucursal debía al empezar el mes/),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no reducen el saldo de la sucursal/),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Exportar PDF" }));

    expect(onExportPdf).toHaveBeenCalledWith(
      expect.objectContaining({
        debtorLabel: "sucursal",
        debtorName: "Sucursal Centro",
      }),
    );
  });

  it("offers cancel on active payment movements and marks cancelled ones", () => {
    renderReport();
    expect(
      screen.getByRole("button", { name: "Cancelar pago" }),
    ).toBeInTheDocument();
  });

  it("renders the cancel actions as red buttons", () => {
    renderReport();

    const cancelButton = screen.getByRole("button", {
      name: "Cancelar pago",
    });
    expect(cancelButton).toHaveClass("bg-red-700", "text-white");

    fireEvent.click(cancelButton);

    expect(screen.getByRole("button", { name: /Sí, cancelar/ })).toHaveClass(
      "bg-red-700",
      "text-white",
    );
  });

  it("shows branch running totals and signed effects newest first", () => {
    mocks.useClientStatementSummary.mockReturnValue({
      data: {
        debtorEntityId: 3,
        from: "2026-09-01",
        to: "2026-09-30",
        openingBalance: 1000,
        totalCharges: 800,
        totalPayments: 800,
        closingBalance: 1000,
        movements: [
          {
            accountsPayableId: 11,
            creditorEntityId: 2,
            movementDate: "2026-09-01",
            movementType: "CHARGE",
            balanceBefore: 0,
            amount: 500,
            balanceAfter: 500,
            folio: null,
            note: null,
            paymentId: null,
            paymentStatus: null,
          },
          {
            accountsPayableId: 11,
            creditorEntityId: 2,
            movementDate: "2026-09-02",
            movementType: "PAYMENT",
            balanceBefore: 500,
            amount: 300,
            balanceAfter: 200,
            folio: "P-1",
            note: null,
            paymentId: 10,
            paymentStatus: "ACTIVE",
          },
          {
            accountsPayableId: 11,
            creditorEntityId: 2,
            movementDate: "2026-09-03",
            movementType: "REVERSAL",
            balanceBefore: 200,
            amount: -300,
            balanceAfter: 500,
            folio: null,
            note: null,
            paymentId: null,
            paymentStatus: null,
          },
          {
            accountsPayableId: 11,
            creditorEntityId: 2,
            movementDate: "2026-09-04",
            movementType: "PAYMENT",
            balanceBefore: 500,
            amount: 500,
            balanceAfter: 0,
            folio: "P-2",
            note: null,
            paymentId: 11,
            paymentStatus: "CANCELLED",
          },
        ],
        payments: [],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    renderReport();

    const totals = screen.getAllByText(/Saldo total después:/);
    expect(totals).toHaveLength(4);
    expect(totals[0]).toHaveTextContent("Saldo total después: $1,000.00");
    expect(totals[1]).toHaveTextContent("Saldo total después: $1,500.00");
    expect(totals[2]).toHaveTextContent("Saldo total después: $1,200.00");
    expect(totals[3]).toHaveTextContent("Saldo total después: $1,500.00");

    expect(screen.getByText("-$500.00")).toBeInTheDocument();
    expect(screen.getByText("+$300.00")).toBeInTheDocument();
    expect(screen.getByText("-$300.00")).toBeInTheDocument();
    expect(screen.getByText("+$500.00")).toBeInTheDocument();
  });

  it("hides zero-value synthetic cargo rows from the list and PDF export", () => {
    mocks.useClientStatementSummary.mockReturnValue({
      data: {
        debtorEntityId: 3,
        from: "2026-09-01",
        to: "2026-09-30",
        openingBalance: 1000,
        totalCharges: 0,
        totalPayments: 600,
        closingBalance: 400,
        movements: [
          {
            accountsPayableId: 11,
            creditorEntityId: 2,
            movementDate: "2026-09-01",
            movementType: "CHARGE",
            balanceBefore: 0,
            amount: 0,
            balanceAfter: 0,
            folio: null,
            note: null,
            paymentId: null,
            paymentStatus: null,
          },
          paymentMovement,
        ],
        payments: [],
      },
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    const { onExportPdf } = renderReport();

    expect(screen.queryByText("Cargo")).not.toBeInTheDocument();
    expect(screen.getAllByText(/Saldo total después:/)).toHaveLength(1);
    expect(
      screen.getByText(/Saldo total después: \$400\.00/),
    ).toBeInTheDocument();
    expect(screen.getByText("-$600.00")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Exportar PDF" }));

    expect(onExportPdf).toHaveBeenCalledWith(
      expect.objectContaining({
        movements: [
          expect.objectContaining({
            movementType: "PAYMENT",
            amount: 600,
          }),
        ],
      }),
    );
  });

  it("marks cancelled payments without a cancel action", () => {
    mocks.useClientStatementSummary.mockReturnValue({
      data: summaryWith({ ...paymentMovement, paymentStatus: "CANCELLED" }),
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    renderReport();

    expect(screen.getByText("Cancelado")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Cancelar pago" }),
    ).not.toBeInTheDocument();
  });

  it("shows the impact and only cancels after confirmation", () => {
    const cancelMutate = vi.fn();
    mocks.useCancelPayment.mockReturnValue({
      mutate: cancelMutate,
      isPending: false,
    });

    renderReport();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar pago" }));

    expect(
      screen.getByText(/Se reactivarán 2 deudas por \$700\.00 total/),
    ).toBeInTheDocument();
    expect(screen.getByText(/folio DEP-700/)).toBeInTheDocument();
    expect(cancelMutate).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: /Sí, cancelar/ }));

    expect(cancelMutate).toHaveBeenCalledWith(77, expect.any(Object));
  });

  it("notifies success after cancelling", () => {
    mocks.useCancelPayment.mockReturnValue({
      mutate: (_id: number, options?: { onSuccess?: () => void }) => {
        options?.onSuccess?.();
      },
      isPending: false,
    });

    const { onSuccessToast } = renderReport();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar pago" }));
    fireEvent.click(screen.getByRole("button", { name: /Sí, cancelar/ }));

    expect(onSuccessToast).toHaveBeenCalledWith(
      "Pago cancelado · folio DEP-700",
    );
  });
});
