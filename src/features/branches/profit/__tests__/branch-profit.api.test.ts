import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/shared/api/http", () => {
  const mockGet = vi.fn();
  return { http: { get: mockGet } };
});

import { http } from "@/shared/api/http";
import { branchProfitApi } from "../api/branch-profit.api";

const mockedHttp = vi.mocked(http);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("branchProfitApi.getChickenReconciliation", () => {
  it("sends every branch and the date range to the reconciliation endpoint", async () => {
    const response = {
      start: "2026-09-01",
      end: "2026-09-07",
      expectedDays: 7,
      branches: [],
    };
    mockedHttp.get.mockResolvedValue({ data: response });

    const result = await branchProfitApi.getChickenReconciliation({
      branchIds: [2, 1],
      startDate: new Date(2026, 8, 1),
      endDate: new Date(2026, 8, 7),
    });

    expect(mockedHttp.get).toHaveBeenCalledTimes(1);
    const url = mockedHttp.get.mock.calls[0][0] as string;
    expect(url).toContain("/api/v1/branches/chicken-reconciliation?");
    expect(url).toContain("branchIds=2");
    expect(url).toContain("branchIds=1");
    expect(url).toContain("start=2026-09-01");
    expect(url).toContain("end=2026-09-07");
    expect(result).toBe(response);
  });
});
