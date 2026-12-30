import { beforeEach, describe, expect, it, vi } from "vitest";

const httpMocks = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: httpMocks,
}));

import { executiveDashboardApi } from "@/features/executive-dashboard/api/executiveDashboard.api";

describe("executiveDashboardApi", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends the Sucursales tenant header and range to the dashboard endpoint", async () => {
    httpMocks.get.mockResolvedValue({ data: { summary: {} } });

    await executiveDashboardApi.getBranchesDashboard(
      [4, 9],
      "2026-12-01",
      "2026-12-07",
    );

    expect(httpMocks.get).toHaveBeenCalledWith(
      expect.stringContaining("/api/reports/branches/dashboard?"),
      expect.objectContaining({
        headers: { "X-Business-Code": "branches" },
      }),
    );
    const requestUrl = httpMocks.get.mock.calls[0][0] as string;
    expect(requestUrl).toContain("branchIds=4");
    expect(requestUrl).toContain("branchIds=9");
    expect(requestUrl).toContain("start=2026-12-01");
    expect(requestUrl).toContain("end=2026-12-07");
  });

  it("sends an explicit product tenant header for income statements", async () => {
    httpMocks.get.mockResolvedValue({
      data: { ingresos: { ventasNetas: 10 } },
    });

    await executiveDashboardApi.getIncomeStatement(
      "EGG",
      "2026-12-01",
      "2026-12-07",
    );

    expect(httpMocks.get).toHaveBeenCalledWith(
      "/api/v1/reports/income-statement?start=2026-12-01&end=2026-12-07",
      { headers: { "X-Business-Code": "egg" } },
    );
  });

  it("treats a 204 response from unit general cash as unavailable", async () => {
    httpMocks.get.mockResolvedValue({ status: 204, data: undefined });

    await expect(
      executiveDashboardApi.getUnitCash("LIVE_CHICKEN"),
    ).resolves.toBe(null);
    expect(httpMocks.get).toHaveBeenCalledWith("/api/v1/general-cash", {
      headers: { "X-Business-Code": "live_chicken" },
    });
  });

  it("uses the verified CEDIS entity type and date parameter names", async () => {
    httpMocks.get.mockResolvedValue({ data: [] });

    await executiveDashboardApi.getCedisFinancialSummary(
      "EGG",
      "EGGCEDIS",
      "2026-12-01",
      "2026-12-07",
    );

    expect(httpMocks.get).toHaveBeenCalledWith(
      "/api/read/accounts-payable/cedis-financial-summary?entityType=EGGCEDIS&from=2026-12-01&to=2026-12-07",
      { headers: { "X-Business-Code": "egg" } },
    );
  });
});
