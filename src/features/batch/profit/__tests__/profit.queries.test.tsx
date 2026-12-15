import React from "react";
import { renderHook, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { eggGrossProfitReport } from "./fixtures";

const mocks = vi.hoisted(() => ({
  getGrossProfitReport: vi.fn(),
}));

vi.mock("../api/profit.api", () => ({
  getGrossProfitReport: mocks.getGrossProfitReport,
}));

import { useProfitReport } from "../api/profit.queries";

describe("profit.queries", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("usa el endpoint de ganancias brutas al consultar el reporte", async () => {
    mocks.getGrossProfitReport.mockResolvedValue(eggGrossProfitReport);
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    const wrapper = ({ children }: { children: React.ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(
      () => useProfitReport("EGG", "2026-12-09", "2026-12-15"),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(mocks.getGrossProfitReport).toHaveBeenCalledWith(
      "2026-12-09",
      "2026-12-15",
    );
    expect(result.current.data).toEqual(eggGrossProfitReport);
  });
});
