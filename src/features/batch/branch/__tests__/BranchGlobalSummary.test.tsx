import { describe, expect, it } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { BranchGlobalSummary } from "../BranchGlobalSummary";

const batch = {
  id: 1,
  branchId: 1,
  date: "2026-10-01",
  chickenQuantity: 20,
  priceTotal: 100,
} as never;

const sale = {
  id: 1,
  batchId: 1,
  branchId: 1,
  employeeId: 1,
  employeeName: "Chofer",
  clientId: null,
  clientName: "Cliente",
  quantitySold: 2,
  kgTotal: 4,
  kgGut: 0,
  saleTotal: 100,
  date: "2026-10-01",
  officeReceived: false,
  cashReceiptId: null,
} as never;

describe("BranchGlobalSummary", () => {
  it("links pending sales to the cash reception page", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/remesas"]}>
        <Routes>
          <Route
            path="/business/:slug/remesas"
            element={
              <BranchGlobalSummary
                batches={[batch]}
                branches={[{ id: 1, name: "Norte" }]}
                bulkSales={[sale]}
                isBulkSalesLoading={false}
                isBulkSalesError={false}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("button", { name: "Ventas sin entrega" }),
    ).toBeTruthy();
    const link = screen.getByText("Registrar en Conciliación").closest("a");
    expect(link?.getAttribute("href")).toContain("branch=1");
  });

  it("usa la disponibilidad con bajas descontadas en el resumen", () => {
    const batchWithLosses = {
      id: 2,
      branchId: 1,
      date: "2026-10-01",
      chickenQuantity: 20,
      priceTotal: 1000,
      soldQuantity: 5,
      adjustedQuantity: 3,
      remainingQuantity: 12,
      availableCost: 600,
    } as never;

    render(
      <MemoryRouter initialEntries={["/business/sucursales/remesas"]}>
        <Routes>
          <Route
            path="/business/:slug/remesas"
            element={
              <BranchGlobalSummary
                batches={[batchWithLosses]}
                branches={[{ id: 1, name: "Norte" }]}
                bulkSales={[]}
                isBulkSalesLoading={false}
                isBulkSalesError={false}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Pollos disponibles" }));

    expect(screen.getAllByText("12 pollos").length).toBeGreaterThan(0);
    expect(screen.queryByText("15 pollos")).not.toBeInTheDocument();
  });
});
