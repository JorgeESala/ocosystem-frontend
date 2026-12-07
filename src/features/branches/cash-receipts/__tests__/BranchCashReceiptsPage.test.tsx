import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import BranchCashReceiptsPage from "../pages/BranchCashReceiptsPage";
import type { PendingCashReceipts } from "../types";

const pending: PendingCashReceipts = {
  asOf: "2026-10-14",
  branches: [
    {
      branchId: 1,
      branchName: "Norte",
      defaultReceiptMethod: "DEPOSIT",
      trackingStartDate: "2026-10-01",
      pendingStart: "2026-10-12",
      pendingEnd: "2026-10-14",
      pendingDayCount: 2,
      expectedPending: 300,
      missingReportDays: 1,
      previousBalance: 50,
      totalPending: 350,
      lastReceivedDate: "2026-10-11",
      daysSinceLastReceipt: 3,
      days: [
        {
          date: "2026-10-12",
          sales: 200,
          expenses: 0,
          expected: 200,
          hasPosReport: true,
          coveredByReceiptId: null,
          status: "PENDING",
        },
        {
          date: "2026-10-13",
          sales: 100,
          expenses: 0,
          expected: 100,
          hasPosReport: false,
          coveredByReceiptId: null,
          status: "MISSING_REPORT",
        },
      ],
    },
  ],
  totalExpectedPending: 300,
  totalPreviousBalance: 50,
  totalPending: 350,
  totalMissingReportDays: 1,
};

vi.mock("@/features/branches/branch/branch.queries", () => ({
  useBranches: () => ({
    data: [{ id: 1, name: "Norte" }],
    isLoading: false,
  }),
}));

vi.mock("../api/cashReceipts.queries", () => ({
  useCashReceiptSettings: () => ({ data: [], isLoading: false }),
  usePendingCashReceipts: () => ({
    data: pending,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useCashReceiptsList: () => ({
    data: [
      {
        id: 9,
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
        previousBalance: 0,
        receivedCash: 900,
        difference: 0,
        balanceAfter: 0,
        driverId: null,
        driverName: null,
        receivedBy: null,
        receivedByName: null,
        bankReference: null,
        notes: null,
        status: "CONFIRMED",
        createdAt: "2026-10-05T10:00:00Z",
        createdBy: null,
        voidedAt: null,
        voidReason: null,
        lines: [],
      },
    ],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("../components/RegisterCashReceiptModal", () => ({
  default: () => null,
}));
vi.mock("../components/CashReceiptDetailModal", () => ({
  default: () => null,
}));
vi.mock("../components/CashReceiptSettingsModal", () => ({
  default: () => null,
}));

describe("BranchCashReceiptsPage", () => {
  it("shows pending days and their state", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/cobranza"]}>
        <Routes>
          <Route
            path="/business/:slug/cobranza"
            element={<BranchCashReceiptsPage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getAllByText("Total pendiente").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$350.00").length).toBeGreaterThan(0);
    expect(screen.getByText("Norte")).toBeTruthy();

    fireEvent.click(screen.getByText("Norte"));

    expect(screen.getByText("12 oct 2026")).toBeTruthy();
    expect(screen.getAllByText("Pendiente").length).toBeGreaterThan(0);
    expect(screen.getByText("Sin reporte")).toBeTruthy();
  });

  it("shows the history and opens the actions", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/cobranza"]}>
        <Routes>
          <Route
            path="/business/:slug/cobranza"
            element={<BranchCashReceiptsPage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Historial" }));
    expect(screen.getByText("5 oct 2026")).toBeTruthy();
    fireEvent.click(screen.getByText("Ver"));

    fireEvent.click(screen.getByRole("button", { name: "Configurar" }));
    fireEvent.click(screen.getByRole("button", { name: "Registrar recepción" }));
  });
});
