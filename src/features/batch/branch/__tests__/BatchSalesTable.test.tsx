import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { BatchSalesTable } from "../BatchSalesTable";

const batch = {
  id: 1,
  branchId: 1,
  chickenQuantity: 100,
  avgChickenWeight: 2,
  kgTotal: 200,
  priceTotal: 1000,
} as never;

const baseSale = {
  id: 1,
  batchId: 1,
  branchId: 1,
  employeeId: 1,
  employeeName: "Chofer",
  clientId: null,
  clientName: "Cliente",
  quantitySold: 10,
  kgTotal: 20,
  kgGut: 1,
  saleTotal: 1000,
  date: "2026-10-01",
};

describe("BatchSalesTable coverage status", () => {
  it("shows the receipt link, manual legacy and missing reception states", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/remesas"]}>
        <Routes>
          <Route
            path="/business/:slug/remesas"
            element={
              <BatchSalesTable
                sales={[
                  {
                    ...baseSale,
                    id: 1,
                    officeReceived: true,
                    cashReceiptId: 9,
                  },
                  {
                    ...baseSale,
                    id: 2,
                    officeReceived: true,
                    cashReceiptId: null,
                  },
                  {
                    ...baseSale,
                    id: 3,
                    officeReceived: false,
                    cashReceiptId: null,
                  },
                ]}
                adjustments={[]}
                batch={batch}
                cuentaCounts={new Map()}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    const receiptLink = screen.getAllByText("Entrega #9")[0].closest("a");
    expect(receiptLink?.getAttribute("href")).toContain("receipt=9");
    expect(screen.getAllByText("Recibida manualmente").length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText("Sin entrega").length).toBeGreaterThan(0);
  });

  it("links sales without a branch to the general cash page", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/remesas"]}>
        <Routes>
          <Route
            path="/business/:slug/remesas"
            element={
              <BatchSalesTable
                sales={[
                  {
                    ...baseSale,
                    id: 4,
                    branchId: null,
                    officeReceived: false,
                    cashReceiptId: null,
                  },
                ]}
                adjustments={[]}
                batch={
                  {
                    ...(batch as Record<string, unknown>),
                    branchId: null,
                  } as never
                }
                cuentaCounts={new Map()}
              />
            }
          />
        </Routes>
      </MemoryRouter>,
    );

    const link = screen.getAllByText("Sin entrega")[0].closest("a");
    expect(link?.getAttribute("href")).toContain("conciliacion?branch=");
  });
});
