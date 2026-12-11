import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import BranchProfitReportPage from "../pages/BranchProfitReportPage";
import type { BranchProfitFilters } from "../types";

const { mocks } = vi.hoisted(() => ({
  mocks: {
    reportCalls: [] as (BranchProfitFilters | null)[],
  },
}));

vi.mock("@/features/branches/branch/reportBranches.queries", () => ({
  useReportBranches: () => ({
    branches: [
      { id: 1, name: "Norte" },
      { id: 2, name: "Sur" },
    ],
    excluded: [],
    isLoading: false,
  }),
}));

vi.mock("../api/branch-profit.queries", () => ({
  useBranchProfitReport: (filters: BranchProfitFilters | null) => {
    mocks.reportCalls.push(filters);
    return {
      data: filters
        ? {
            start: "2026-09-01",
            end: "2026-09-07",
            totalSales: 1000,
            totalExpenses: 100,
            totalChickenCostsProRated: 400,
            profit: 500,
            batchDetails: [
              {
                batchId: 10,
                branchName: "Norte",
                totalBatchCost: 500,
                chickenQuantity: 20,
                avgChickenWeight: 2,
                pricePerKg: 20,
                quantitySoldInRange: 10,
                kgSoldInRange: 20,
                computedCostForRange: 400,
                totalSalesInRange: 1000,
                aspKg: 50,
              },
            ],
            cashDetails: [],
          }
        : undefined,
      isLoading: false,
      isError: false,
    };
  },
  useChickenReconciliation: () => ({
    data: {
      start: "2026-09-01",
      end: "2026-09-07",
      expectedDays: 7,
      branches: [
        {
          branchId: 1,
          branchName: "Norte",
          posSales: 1000,
          batchSales: 1000,
          salesDiff: 0,
          salesVariancePct: 0,
          posQuantity: 10,
          batchQuantity: 10,
          quantityDiff: 0,
          quantityVariancePct: 0,
          status: "MATCH",
          variancePct: 0,
          daysWithPosReport: 7,
          daysWithBatchSales: 7,
          expectedDays: 7,
          missingDates: [],
          daily: [],
        },
      ],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("@/features/branches/expenses/api/branch-expenses.queries", () => ({
  useBranchExpensesSearch: () => ({
    data: [],
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("@/features/branches/cash-receipts/api/cashReceipts.queries", () => ({
  usePendingCashReceipts: () => ({
    data: {
      asOf: "2026-09-07",
      branches: [
        {
          branchId: 1,
          branchName: "Norte",
          pendingDayCount: 1,
          previousBalance: 0,
        },
      ],
      totalExpectedPending: 100,
      totalPreviousBalance: 0,
      totalPending: 100,
      totalMissingReportDays: 1,
    },
    isLoading: false,
    isError: false,
  }),
}));

const renderPage = (entry: string) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[entry]}>
        <Routes>
          <Route
            path="/business/:slug/profit"
            element={<BranchProfitReportPage />}
          />
        </Routes>
        <LocationProbe />
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

const LocationProbe = () => {
  const location = useLocation();
  return (
    <div data-testid="location">{`${location.pathname}${location.search}`}</div>
  );
};

describe("BranchProfitReportPage scope params", () => {
  beforeEach(() => {
    sessionStorage.clear();
  });
  it("applies scope params and generates the report automatically", async () => {
    mocks.reportCalls = [];

    renderPage(
      "/business/sucursales/profit?branches=1,2&start=2026-09-01&end=2026-09-07",
    );

    const autoCall = mocks.reportCalls.find((filters) => filters !== null);
    expect(autoCall?.branchIds).toEqual([1, 2]);
    expect(autoCall?.startDate).toEqual(new Date(2026, 8, 1));
    expect(autoCall?.endDate).toEqual(new Date(2026, 8, 7));
    expect(await screen.findByText(/Resumen Ejecutivo/)).toBeTruthy();
  });

  it("keeps manual behavior without scope params", () => {
    mocks.reportCalls = [];

    renderPage("/business/sucursales/profit");

    expect(mocks.reportCalls).toEqual([null]);
    expect(screen.getByText(/todavía no tiene filtros aplicados/)).toBeTruthy();
  });

  it("ignores unknown branches and invalid ranges", () => {
    mocks.reportCalls = [];

    renderPage(
      "/business/sucursales/profit?branches=99&start=2026-09-07&end=2026-09-01",
    );

    expect(mocks.reportCalls).toEqual([null]);
    expect(screen.getByText(/todavía no tiene filtros aplicados/)).toBeTruthy();
  });

  it("writes the applied filters to the URL and session storage", async () => {
    mocks.reportCalls = [];

    renderPage(
      "/business/sucursales/profit?branches=1&start=2026-09-01&end=2026-09-07",
    );

    expect(await screen.findByText(/Resumen Ejecutivo/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Generar reporte/ }));

    await waitFor(() => {
      const location = screen.getByTestId("location").textContent ?? "";
      expect(location).toContain("branches=1");
      expect(location).toContain("start=2026-09-01");
      expect(location).toContain("end=2026-09-07");
    });
    expect(
      sessionStorage.getItem("branch-profit-filters:sucursales"),
    ).toContain('"branchIds":[1]');
  });

  it("restores the last applied filters from session storage", async () => {
    mocks.reportCalls = [];
    sessionStorage.setItem(
      "branch-profit-filters:sucursales",
      JSON.stringify({
        branchIds: [1],
        start: "2026-09-01",
        end: "2026-09-07",
      }),
    );

    renderPage("/business/sucursales/profit");

    await waitFor(() =>
      expect(
        mocks.reportCalls.find((filters) => filters !== null),
      ).toBeTruthy(),
    );
    const restored = mocks.reportCalls.find((filters) => filters !== null);
    expect(restored?.branchIds).toEqual([1]);
    expect(restored?.startDate).toEqual(new Date(2026, 8, 1));
    expect(restored?.endDate).toEqual(new Date(2026, 8, 7));
  });

  it("clears the URL and the stored filters", async () => {
    mocks.reportCalls = [];

    renderPage(
      "/business/sucursales/profit?branches=1&start=2026-09-01&end=2026-09-07",
    );

    expect(await screen.findByText(/Resumen Ejecutivo/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Limpiar/ }));

    await waitFor(() =>
      expect(
        screen.getByText(/todavía no tiene filtros aplicados/),
      ).toBeTruthy(),
    );
    expect(screen.getByTestId("location").textContent).not.toContain(
      "branches=",
    );
    expect(
      sessionStorage.getItem("branch-profit-filters:sucursales"),
    ).toBeNull();
  });
});
