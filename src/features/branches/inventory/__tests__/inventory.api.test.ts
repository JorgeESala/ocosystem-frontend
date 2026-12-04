import { describe, it, expect, vi, beforeEach } from "vitest";
import { inventoryApi } from "../api/inventory.api";

vi.mock("@/shared/api/http", () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

import { http } from "@/shared/api/http";

const mockedHttp = vi.mocked(http);

beforeEach(() => {
  vi.clearAllMocks();
});

describe("inventoryApi", () => {
  it("loads the summary with sorted branch ids and asOf date", async () => {
    mockedHttp.get.mockResolvedValue({ data: [] });

    await inventoryApi.summary([3, 1, 2], "2026-12-03");

    expect(mockedHttp.get).toHaveBeenCalledWith("/api/inventory/summary", {
      params: { scope: "EGG", branchIds: "1,2,3", asOf: "2026-12-03" },
    });
  });

  it("loads counts for a date range", async () => {
    mockedHttp.get.mockResolvedValue({ data: [] });

    await inventoryApi.list({
      branchIds: [2, 1],
      from: "2026-11-01",
      to: "2026-12-03",
    });

    expect(mockedHttp.get).toHaveBeenCalledWith("/api/inventory/counts", {
      params: {
        scope: "EGG",
        branchIds: "1,2",
        from: "2026-11-01",
        to: "2026-12-03",
      },
    });
  });

  it("loads a count detail", async () => {
    mockedHttp.get.mockResolvedValue({ data: { id: 9 } });

    const result = await inventoryApi.detail(9);

    expect(mockedHttp.get).toHaveBeenCalledWith("/api/inventory/counts/9");
    expect(result).toEqual({ id: 9 });
  });

  it("loads the preview for a branch and date", async () => {
    mockedHttp.get.mockResolvedValue({ data: {} });

    await inventoryApi.preview(4, "2026-12-03");

    expect(mockedHttp.get).toHaveBeenCalledWith(
      "/api/inventory/counts/preview",
      {
        params: { scope: "EGG", branchId: 4, countDate: "2026-12-03" },
      },
    );
  });

  it("creates a count", async () => {
    const payload = {
      scope: "EGG" as const,
      branchId: 4,
      countDate: "2026-12-03",
      countedBy: "María",
      notes: null,
      lines: [],
    };
    mockedHttp.post.mockResolvedValue({ data: { id: 1 } });

    await inventoryApi.create(payload);

    expect(mockedHttp.post).toHaveBeenCalledWith(
      "/api/inventory/counts",
      payload,
    );
  });

  it("updates a count with the correction reason", async () => {
    const payload = {
      scope: "EGG" as const,
      branchId: 4,
      countDate: "2026-12-03",
      countedBy: "María",
      notes: null,
      lines: [],
    };
    mockedHttp.put.mockResolvedValue({ data: { id: 1 } });

    await inventoryApi.update(1, payload, "Corrección física");

    expect(mockedHttp.put).toHaveBeenCalledWith(
      "/api/inventory/counts/1",
      payload,
      { params: { reason: "Corrección física" } },
    );
  });

  it("loads and updates the config", async () => {
    mockedHttp.get.mockResolvedValue({ data: { scope: "EGG" } });
    mockedHttp.put.mockResolvedValue({ data: { scope: "EGG" } });

    await inventoryApi.config();
    await inventoryApi.updateConfig({
      scope: "EGG",
      warningPct: 1,
      warningCartons: 1,
      criticalPct: 3,
      criticalCartons: 5,
      maxDaysWithoutCount: 7,
    });

    expect(mockedHttp.get).toHaveBeenCalledWith("/api/inventory/config", {
      params: { scope: "EGG" },
    });
    expect(mockedHttp.put).toHaveBeenCalledWith(
      "/api/inventory/config",
      expect.objectContaining({ scope: "EGG" }),
      { params: { scope: "EGG" } },
    );
  });
});
