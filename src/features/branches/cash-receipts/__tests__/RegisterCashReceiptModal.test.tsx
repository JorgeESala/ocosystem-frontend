import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import RegisterCashReceiptModal from "../components/RegisterCashReceiptModal";
import type { CashReceiptPreview } from "../types";

const mutate = vi.fn();

const preview: CashReceiptPreview = {
  branchId: 1,
  branchName: "Norte",
  periodStart: "2026-10-03",
  periodEnd: "2026-10-04",
  expectedSales: 1000,
  expectedExpenses: 100,
  expectedCash: 900,
  previousBalance: 50,
  lines: [
    {
      id: null,
      businessUnitId: 1,
      businessUnitName: "Pollo",
      expectedSales: 1000,
      expectedExpenses: 100,
      expectedCash: 900,
      receivedCash: null,
      difference: null,
    },
  ],
  days: [],
  missingReportDays: 1,
};

vi.mock("@/features/employee/api/employees.queries", () => ({
  useDrivers: () => ({ data: [] }),
}));

vi.mock("../api/cashReceipts.queries", () => ({
  useCashReceiptPreview: () => ({
    data: preview,
    isLoading: false,
    isError: false,
  }),
  useCreateCashReceipt: () => ({
    mutate,
    isPending: false,
  }),
}));

describe("RegisterCashReceiptModal", () => {
  it("shows expected, received and accumulated balance independently", () => {
    render(
      <RegisterCashReceiptModal
        open
        onClose={() => {}}
        branches={[{ id: 1, name: "Norte" }]}
        settings={[]}
        initialBranchId={1}
        initialPeriodStart="2026-10-03"
        initialPeriodEnd="2026-10-04"
        onSaved={() => {}}
      />,
    );

    expect(screen.getByText("Esperado del periodo")).toBeTruthy();
    expect(screen.getByText("$900.00")).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "850" },
    });

    expect(screen.getByText("−$50.00")).toBeTruthy();
    expect(screen.getByText("$100.00")).toBeTruthy();
  });

  it("submits the reception with the selected period and method", () => {
    render(
      <RegisterCashReceiptModal
        open
        onClose={() => {}}
        branches={[{ id: 1, name: "Norte" }]}
        settings={[]}
        initialBranchId={1}
        initialPeriodStart="2026-10-03"
        initialPeriodEnd="2026-10-04"
        onSaved={() => {}}
      />,
    );

    fireEvent.click(screen.getByText("Igual al esperado"));
    fireEvent.click(screen.getByText("Confirmar recepción"));

    expect(mutate).toHaveBeenCalled();
    const payload = mutate.mock.calls[0][0];
    expect(payload.branchId).toBe(1);
    expect(payload.periodStart).toBe("2026-10-03");
    expect(payload.periodEnd).toBe("2026-10-04");
    expect(payload.receivedMethod).toBe("CASH");
    expect(payload.receivedCash).toBe(900);
  });

  it("supports deposits and validates the optional unit breakdown", () => {
    render(
      <RegisterCashReceiptModal
        open
        onClose={() => {}}
        branches={[{ id: 1, name: "Norte" }]}
        settings={[]}
        initialBranchId={1}
        initialPeriodStart="2026-10-03"
        initialPeriodEnd="2026-10-04"
        onSaved={() => {}}
      />,
    );

    expect(screen.getByText(/día sin reporte POS/)).toBeTruthy();
    fireEvent.click(screen.getByText("Depósito bancario"));
    expect(screen.getByText("Referencia o folio del depósito")).toBeTruthy();

    fireEvent.click(screen.getByText("Igual al esperado"));
    fireEvent.click(
      screen.getByText("Ver desglose por unidad de negocio"),
    );
    expect(screen.getByText("Pollo")).toBeTruthy();

    const inputs = screen.getAllByPlaceholderText("0.00");
    fireEvent.change(inputs[inputs.length - 1], {
      target: { value: "800" },
    });

    expect(screen.getByText(/Suma del desglose/)).toBeTruthy();
    expect(screen.getByText(/Recibido:/)).toBeTruthy();
  });
});
