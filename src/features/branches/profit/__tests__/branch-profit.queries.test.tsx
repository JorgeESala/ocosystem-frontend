import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { useChickenReconciliation } from "../api/branch-profit.queries";
import { branchProfitApi } from "../api/branch-profit.api";
import type { BranchProfitFilters } from "../types";

vi.mock("../api/branch-profit.api", () => ({
  branchProfitApi: {
    getReport: vi.fn(),
    getChickenReconciliation: vi.fn(),
  },
}));

const mockedApi = vi.mocked(branchProfitApi);

type Filters = BranchProfitFilters | null;

beforeEach(() => {
  vi.clearAllMocks();
});

const Probe = ({ filters }: { filters: Filters }) => {
  const query = useChickenReconciliation(filters);
  return (
    <span>
      {query.isLoading
        ? "loading"
        : query.data
          ? `branches:${query.data.branches.length}`
          : "empty"}
    </span>
  );
};

const renderProbe = (filters: Filters) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <Probe filters={filters} />
    </QueryClientProvider>,
  );
};

describe("useChickenReconciliation", () => {
  it("fetches the reconciliation for the active filters", async () => {
    mockedApi.getChickenReconciliation.mockResolvedValue({
      start: "2026-09-01",
      end: "2026-09-07",
      expectedDays: 7,
      branches: [],
    });

    renderProbe({
      branchIds: [1, 2],
      startDate: new Date(2026, 8, 1),
      endDate: new Date(2026, 8, 7),
    });

    await waitFor(() => expect(screen.getByText("branches:0")).toBeTruthy());
    expect(mockedApi.getChickenReconciliation).toHaveBeenCalledTimes(1);
  });

  it("stays disabled without filters", () => {
    renderProbe(null);
    expect(screen.getByText("empty")).toBeTruthy();
    expect(mockedApi.getChickenReconciliation).not.toHaveBeenCalled();
  });
});
