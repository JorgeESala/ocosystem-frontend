import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BatchRow } from "../BatchRow";

vi.mock("../api/sales.queries", () => ({
  useSalesByBatch: () => ({ data: [], isLoading: false, isError: false }),
}));

vi.mock("@/features/batch/api/batch.queries", () => ({
  useBatchAdjustments: () => ({ data: [] }),
}));

vi.mock("../BatchSalesTable", () => ({
  BatchSalesTable: () => <div data-testid="batch-sales-table" />,
}));

vi.mock("../BatchEntryForm", () => ({
  default: () => null,
}));

vi.mock("@/components/SaleEntryForm", () => ({
  default: () => null,
}));

const renderRow = (batch: unknown, chickensRemaining?: number) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/business/sucursales/remesas"]}>
        <Routes>
          <Route
            path="/business/:slug/remesas"
            element={
              <BatchRow
                batch={batch as never}
                branches={[]}
                cuentaCounts={new Map()}
                chickensRemaining={chickensRemaining}
              />
            }
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

describe("BatchRow availability", () => {
  it("muestra la disponibilidad enviada por el padre", () => {
    renderRow(
      {
        id: 1,
        branchId: 1,
        provider: "Proveedor",
        date: "2026-10-01",
        chickenQuantity: 20,
        remainingQuantity: 12,
        kgTotal: 200,
        pricePerKg: 34,
        priceTotal: 1000,
        avgChickenWeight: 10,
      },
      12,
    );

    expect(screen.getByText(/Disponibles: 12/)).toBeInTheDocument();
  });

  it("usa la disponibilidad de la remesa si el padre no la envía", () => {
    renderRow({
      id: 2,
      branchId: 1,
      provider: "Proveedor",
      date: "2026-10-01",
      chickenQuantity: 20,
      remainingQuantity: 7,
      kgTotal: 200,
      pricePerKg: 34,
      priceTotal: 1000,
      avgChickenWeight: 10,
    });

    expect(screen.getByText(/Disponibles: 7/)).toBeInTheDocument();
  });

  it("marca la disponibilidad negativa cuando el cálculo la devuelve", () => {
    renderRow(
      {
        id: 3,
        branchId: 1,
        provider: "Proveedor",
        date: "2026-10-01",
        chickenQuantity: 20,
        remainingQuantity: -2,
        kgTotal: 200,
        pricePerKg: 34,
        priceTotal: 1000,
        avgChickenWeight: 10,
      },
      -2,
    );

    expect(screen.getByText("Disponibilidad negativa")).toBeInTheDocument();
  });
});
