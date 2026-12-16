import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import SalesAndBatches from "../SalesAndBatches";
import {
  fetchBatchesByBranchesAndDateRange,
  fetchLatestBatches,
} from "@/services/api";

vi.mock("@/features/branches/branch/branch.queries", () => ({
  useBranches: () => ({ data: [{ id: 1, name: "Centro" }] }),
}));

vi.mock("@/services/api", () => ({
  fetchLatestBatches: vi.fn(async () => []),
  fetchBatchesByBranchesAndDateRange: vi.fn(async () => []),
}));

vi.mock("@/features/batch/branch/api/sales.queries", () => ({
  useSalesByBatches: () => ({ data: [], isLoading: false, isError: false }),
}));

vi.mock("@/features/batch/branch/BatchTable", () => ({
  BatchTable: ({ batches }: { batches: Array<{ id: number }> }) => (
    <div data-testid="batch-table">
      {batches.map((batch) => (
        <span key={batch.id}>{batch.id}</span>
      ))}
    </div>
  ),
}));

vi.mock("@/features/batch/branch/BranchGlobalSummary", () => ({
  BranchGlobalSummary: () => <div>branch-summary</div>,
}));

vi.mock("@/features/batch/branch/BatchEntryForm", () => ({
  default: () => null,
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
            path="/business/:slug/salesAndBatches"
            element={<SalesAndBatches />}
          />
          <Route
            path="/business/:slug/profit"
            element={<div>profit-route</div>}
          />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
};

describe("SalesAndBatches filters", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("reads multi-branch and date params and returns to profit", async () => {
    renderPage(
      "/business/sucursales/salesAndBatches?branches=1&start=2026-09-01&end=2026-09-07&returnTo=%2Fbusiness%2Fsucursales%2Fprofit",
    );

    expect(screen.getByText("Entradas y Ventas")).toBeTruthy();
    await waitFor(() =>
      expect(fetchBatchesByBranchesAndDateRange).toHaveBeenCalledWith(
        [1],
        expect.any(Date),
        expect.any(Date),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Volver a Ganancias" }));
    expect(screen.getByText("profit-route")).toBeTruthy();
    expect(fetchLatestBatches).not.toHaveBeenCalled();
  });

  it("accepts the legacy single branch parameter", async () => {
    renderPage("/business/sucursales/salesAndBatches?branch=1");

    await waitFor(() =>
      expect(fetchBatchesByBranchesAndDateRange).toHaveBeenCalledWith(
        [1],
        expect.any(Date),
        expect.any(Date),
      ),
    );
  });

  it("filters batches using the availability after losses", async () => {
    vi.mocked(fetchBatchesByBranchesAndDateRange).mockResolvedValueOnce([
      {
        id: 1,
        branchId: 1,
        date: "2026-10-01",
        chickenQuantity: 20,
        soldQuantity: 15,
        adjustedQuantity: 5,
        remainingQuantity: 0,
      } as never,
      {
        id: 2,
        branchId: 1,
        date: "2026-10-02",
        chickenQuantity: 20,
        soldQuantity: 5,
        adjustedQuantity: 3,
        remainingQuantity: 12,
      } as never,
    ]);

    renderPage("/business/sucursales/salesAndBatches?branches=1");

    const table = await screen.findByTestId("batch-table");
    await waitFor(() =>
      expect(within(table).getByText("2")).toBeInTheDocument(),
    );
    expect(within(table).queryByText("1")).not.toBeInTheDocument();
  });
});
