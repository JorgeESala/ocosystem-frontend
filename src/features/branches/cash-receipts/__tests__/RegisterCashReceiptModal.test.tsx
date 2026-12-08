import { beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import RegisterCashReceiptModal from "../components/RegisterCashReceiptModal";
import type { CashReceiptPreview } from "../types";

const mutate = vi.fn();
const state = vi.hoisted(() => ({
  previewData: undefined as CashReceiptPreview | undefined,
  previewLoading: false,
  previewError: false,
  drivers: [] as { id: number; name: string }[],
}));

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
  useDrivers: () => ({ data: state.drivers }),
}));

vi.mock("../api/cashReceipts.queries", () => ({
  useCashReceiptPreview: () => ({
    data: state.previewData,
    isLoading: state.previewLoading,
    isError: state.previewError,
  }),
  useCreateCashReceipt: () => ({
    mutate,
    isPending: false,
  }),
}));

const renderModal = (overrides: Record<string, unknown> = {}) => {
  const onSaved = vi.fn();
  const onClose = vi.fn();
  const result = render(
    <RegisterCashReceiptModal
      open
      onClose={onClose}
      branches={[{ id: 1, name: "Norte" }]}
      settings={[]}
      initialBranchId={1}
      initialPeriodStart="2026-10-03"
      initialPeriodEnd="2026-10-04"
      onSaved={onSaved}
      {...overrides}
    />,
  );
  return { ...result, onSaved, onClose };
};

describe("RegisterCashReceiptModal", () => {
  beforeEach(() => {
    state.previewData = preview;
    state.previewLoading = false;
    state.previewError = false;
    state.drivers = [];
    mutate.mockReset();
    mutate.mockImplementation(() => {});
  });

  it("shows expected, received and accumulated balance independently", () => {
    renderModal();

    expect(screen.getByText("Esperado del periodo")).toBeTruthy();
    expect(screen.getByText("$900.00")).toBeTruthy();

    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "850" },
    });

    expect(screen.getByText("−$50.00")).toBeTruthy();
    expect(screen.getByText("$100.00")).toBeTruthy();
  });

  it("submits the reception with the selected period and method", () => {
    renderModal();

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
    renderModal();

    expect(screen.getByText(/día sin reporte POS/)).toBeTruthy();
    fireEvent.click(screen.getByText("Depósito bancario"));
    expect(screen.getByText("Referencia o folio del depósito")).toBeTruthy();

    fireEvent.click(screen.getByText("Igual al esperado"));
    fireEvent.click(
      screen.getByText("Ver desglose por unidad de negocio"),
    );
    expect(screen.getByText("Pollo")).toBeTruthy();

    const inputs = screen.getAllByPlaceholderText("0.00");
    const lineInput = inputs[inputs.length - 1];
    fireEvent.change(lineInput, { target: { value: "800" } });

    expect(screen.getByText(/Suma del desglose/)).toBeTruthy();
    expect(screen.getByText(/Recibido:/)).toBeTruthy();

    fireEvent.change(lineInput, { target: { value: "900" } });
    fireEvent.click(screen.getByText("Confirmar recepción"));

    const payload = mutate.mock.calls[0][0];
    expect(payload.lines).toEqual([
      { businessUnitId: 1, receivedCash: 900 },
    ]);
  });

  it("uses the branch default, driver and difference confirmation on save", () => {
    state.drivers = [{ id: 7, name: "Luis" }];
    const { onSaved, onClose } = renderModal({
      settings: [
        {
          branchId: 1,
          branchName: "Norte",
          defaultReceiptMethod: "DEPOSIT",
          cashTrackingStartDate: "2026-10-01",
        },
      ],
    });

    expect(screen.getByText(/Forma habitual de Norte/)).toBeTruthy();

    fireEvent.click(screen.getByText("Efectivo con chofer"));
    const driverSelect = screen.getAllByRole("combobox")[1];
    fireEvent.change(driverSelect, { target: { value: "7" } });
    fireEvent.change(screen.getByPlaceholderText("Opcional"), {
      target: { value: "Sin novedad" },
    });
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "800" },
    });
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(screen.getByText("Confirmar recepción"));

    mutate.mock.calls[0][1].onSuccess();
    const payload = mutate.mock.calls[0][0];
    expect(payload.receivedMethod).toBe("CASH");
    expect(payload.driverId).toBe(7);
    expect(payload.pickupDate).toBe("2026-10-04");
    expect(payload.notes).toBe("Sin novedad");
    expect(onSaved).toHaveBeenCalled();
    expect(onClose).toHaveBeenCalled();
  });

  it("sends deposits with their bank reference and shows mutation errors", async () => {
    renderModal();

    fireEvent.click(screen.getByText("Depósito bancario"));
    fireEvent.change(screen.getAllByPlaceholderText("Opcional")[0], {
      target: { value: "DEP-123" },
    });
    fireEvent.click(screen.getByText("Igual al esperado"));
    fireEvent.click(screen.getByText("Confirmar recepción"));

    const payload = mutate.mock.calls[0][0];
    expect(payload.receivedMethod).toBe("DEPOSIT");
    expect(payload.bankReference).toBe("DEP-123");
    expect(payload.pickupDate).toBeNull();
    expect(payload.driverId).toBeNull();

    act(() => {
      mutate.mock.calls[0][1].onError(new Error("No se pudo guardar"));
    });
    await waitFor(() =>
      expect(screen.getByText("No se pudo guardar")).toBeTruthy(),
    );
  });

  it("shows preview problems, plural days and an empty breakdown", () => {
    state.previewError = true;
    state.previewData = { ...preview, missingReportDays: 2, lines: [] };
    renderModal();

    expect(
      screen.getByText(
        "No se pudo calcular el esperado del periodo. Revisa las fechas.",
      ),
    ).toBeTruthy();
    expect(screen.getByText(/2 días sin reporte POS/)).toBeTruthy();

    fireEvent.click(
      screen.getByText("Ver desglose por unidad de negocio"),
    );
    expect(
      screen.getByText(
        "No hay ventas ni gastos por unidad en este periodo.",
      ),
    ).toBeTruthy();
  });

  it("defaults the period when there are no initial dates", () => {
    mutate.mockReset();
    mutate.mockImplementation(() => {});
    renderModal({ initialPeriodStart: null, initialPeriodEnd: null });

    expect(screen.getByText("Esperado del periodo")).toBeTruthy();

    const branchSelect = screen.getAllByRole("combobox")[0];
    fireEvent.change(branchSelect, { target: { value: "" } });
    expect(screen.getByText("Seleccionar sucursal")).toBeTruthy();
  });
});
