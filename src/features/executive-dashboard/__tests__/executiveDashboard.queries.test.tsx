import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BusinessType } from "@/business/business.types";
import { useExecutiveDashboardData } from "@/features/executive-dashboard/api/executiveDashboard.queries";
import { executiveDashboardApi } from "@/features/executive-dashboard/api/executiveDashboard.api";

const apiMocks = vi.hoisted(() => ({
  getBranches: vi.fn(),
  getBranchesDashboard: vi.fn(),
  getBranchesCash: vi.fn(),
  getBranchesCashFlow: vi.fn(),
  getBranchesFinancialSummary: vi.fn(),
  getDailyChecklist: vi.fn(),
  getIncomeStatement: vi.fn(),
  getUnitCash: vi.fn(),
  getCedisFinancialSummary: vi.fn(),
  getPayablesAging: vi.fn(),
  getWeeklySales: vi.fn(),
  getBatches: vi.fn(),
}));

vi.mock("@/features/executive-dashboard/api/executiveDashboard.api", () => ({
  executiveDashboardApi: apiMocks,
}));

const period = {
  start: "2026-12-01",
  end: "2026-12-07",
  previousStart: "2026-11-24",
  previousEnd: "2026-11-30",
};

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
}

describe("useExecutiveDashboardData", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.getIncomeStatement.mockImplementation(
      async (unit: string, start: string) => {
        if (unit === "LIVE_CHICKEN" && start === period.start) {
          throw new Error("Falla simulada");
        }
        return {
          ingresos: { ventasNetas: unit === "EGG" ? 500 : 300 },
          costoVentas: { total: 200 },
          gastosOperacion: { total: 50 },
          utilidadNeta: 250,
          efectivo: { neto: 20 },
          puente: {
            ventasContado: 200,
            ventasCredito: 100,
            cobros: 80,
            efectivoEntrado: 280,
            variacionCartera: 20,
            cuadreDisponible: false,
            cuadreDiferencia: null,
          },
        };
      },
    );
    apiMocks.getUnitCash.mockResolvedValue({ currentBalance: 100 });
    apiMocks.getCedisFinancialSummary.mockResolvedValue([
      { receivable: 40, debt: 20, inventoryValue: 80 },
    ]);
    apiMocks.getPayablesAging.mockResolvedValue([]);
    apiMocks.getWeeklySales.mockResolvedValue([]);
    apiMocks.getBatches.mockResolvedValue([]);
    apiMocks.getBranches.mockResolvedValue([]);
    apiMocks.getBranchesDashboard.mockResolvedValue(null);
    apiMocks.getBranchesCash.mockResolvedValue([]);
    apiMocks.getBranchesCashFlow.mockResolvedValue(null);
    apiMocks.getBranchesFinancialSummary.mockResolvedValue([]);
    apiMocks.getDailyChecklist.mockResolvedValue(null);
  });

  it("keeps a successful unit visible when another unit's income statement fails", async () => {
    const { result } = renderHook(
      () => useExecutiveDashboardData(["LIVE_CHICKEN", "EGG"], period),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(
        result.current.units.find((unit) => unit.code === "LIVE_CHICKEN")
          ?.health,
      ).toBe("error");
      expect(
        result.current.units.find((unit) => unit.code === "EGG")?.sales,
      ).toBe(500);
    });

    expect(executiveDashboardApi.getIncomeStatement).toHaveBeenCalled();
    expect(result.current.units).toHaveLength(2);
  });

  it("requests only allowed active units and leaves preparation units unqueried", async () => {
    const allowedBusinesses: BusinessType[] = [
      "EGG",
      "PIG",
      "VEGETABLES",
      "GROCERIES",
    ];
    const { result } = renderHook(
      () => useExecutiveDashboardData(allowedBusinesses, period),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.units[0]?.sales).toBe(500);
    });

    expect(result.current.units.map((unit) => unit.code)).toEqual(["EGG"]);
    expect(result.current.units[0]?.coveragePct).toBeNull();
    expect(apiMocks.getBranches).not.toHaveBeenCalled();
    expect(
      apiMocks.getIncomeStatement.mock.calls.every(([unit]) => unit === "EGG"),
    ).toBe(true);
    expect(
      apiMocks.getWeeklySales.mock.calls.every(([unit]) => unit === "EGG"),
    ).toBe(true);
  });

  it("counts balances older than 30 days without treating younger accounts as aged", async () => {
    apiMocks.getPayablesAging.mockResolvedValue([
      {
        accountsPayableId: 1,
        debtorId: 1,
        creditorId: 2,
        balance: 10,
        agingBucket: "0-30",
      },
      {
        accountsPayableId: 2,
        debtorId: 1,
        creditorId: 3,
        balance: 20,
        agingBucket: "31-60",
      },
      {
        accountsPayableId: 3,
        debtorId: 1,
        creditorId: 4,
        balance: 30,
        agingBucket: "90+",
      },
    ]);

    const { result } = renderHook(
      () => useExecutiveDashboardData(["EGG"], period),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.units[0]?.sales).toBe(500);
    });

    expect(result.current.units[0]?.agedPayableBalance).toBe(50);
    expect(result.current.units[0]?.agedPayableCount).toBe(2);
  });

  it("leaves aged balances unavailable when the aging request fails", async () => {
    apiMocks.getPayablesAging.mockRejectedValue(new Error("Falla simulada"));

    const { result } = renderHook(
      () => useExecutiveDashboardData(["EGG"], period),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.units[0]?.sales).toBe(500);
    });

    expect(result.current.units[0]?.agedPayableBalance).toBeNull();
    expect(result.current.units[0]?.agedPayableCount).toBeNull();
    expect(result.current.units[0]?.health).toBe("partial");
  });

  it("keeps branch remesa receipts separate from commercial receivables", async () => {
    apiMocks.getBranches.mockResolvedValue([
      { id: 4, name: "Norte" },
      { id: 9, name: "Centro" },
    ]);
    apiMocks.getBranchesDashboard.mockResolvedValue({
      summary: {
        totalSales: 1000,
        previousTotalSales: 900,
        chickenSales: 700,
        previousChickenSales: 650,
        otherProductsSales: 300,
        previousOtherProductsSales: 250,
        chickenCosts: 400,
        chickenProfit: 200,
        mermaLossQuantity: 3,
        trimmedBranches: 0,
      },
      coverage: {
        totalBranches: 2,
        branchesWithPosReport: 2,
        branchesWithChickenSales: 2,
      },
      branches: [
        { branchId: 4, branchName: "Norte", posDays: 7 },
        { branchId: 9, branchName: "Centro", posDays: 7 },
      ],
      daily: [{ day: "2026-12-01", totalSales: 100, chickenSales: 70 }],
    });
    apiMocks.getBranchesFinancialSummary.mockResolvedValue([
      {
        branchId: 4,
        branchName: "Norte",
        debt: 50,
        pendingAmount: 125,
        inventoryValue: 200,
        netBalance: 0,
        inventoryBreakdown: [],
      },
    ]);
    apiMocks.getBranchesCash.mockResolvedValue([
      { branchId: 4, currentBalance: 500 },
    ]);
    apiMocks.getBranchesCashFlow.mockResolvedValue({
      summary: { totalNeto: 40 },
    });
    apiMocks.getDailyChecklist.mockResolvedValue({ branches: [] });

    const { result } = renderHook(
      () => useExecutiveDashboardData(["BRANCHES"], period),
      { wrapper: createWrapper() },
    );

    await waitFor(() => {
      expect(result.current.units[0]?.sales).toBe(1000);
    });

    expect(result.current.units[0]?.receivable).toBeNull();
    expect(result.current.units[0]?.pendingReceipt).toBe(125);
    expect(result.current.units[0]?.expenses).toBe(100);
    expect(result.current.units[0]?.payable).toBe(50);
  });
});
