import { beforeEach, describe, expect, it, vi } from "vitest";
import { http } from "@/shared/api/http";
import { cashReceiptsApi } from "../api/cashReceipts.api";

vi.mock("@/shared/api/http", () => ({
  http: {
    get: vi.fn(),
    post: vi.fn(),
    put: vi.fn(),
  },
}));

const get = vi.mocked(http.get);
const post = vi.mocked(http.post);
const put = vi.mocked(http.put);

describe("cashReceiptsApi", () => {
  beforeEach(() => {
    get.mockReset().mockResolvedValue({ data: {} } as never);
    post.mockReset().mockResolvedValue({ data: {} } as never);
    put.mockReset().mockResolvedValue({ data: {} } as never);
  });

  it("builds the pending query with branch ids and expected range", async () => {
    await cashReceiptsApi.pending(
      [1, 2],
      "2026-10-14",
      "2026-10-01",
      "2026-10-10",
    );
    expect(get.mock.calls[0][0]).toContain("branchIds=1");
    expect(get.mock.calls[0][0]).toContain("branchIds=2");
    expect(get.mock.calls[0][0]).toContain("asOf=2026-10-14");
    expect(get.mock.calls[0][0]).toContain("expectedFrom=2026-10-01");
    expect(get.mock.calls[0][0]).toContain("expectedTo=2026-10-10");
  });

  it("builds the received money report query", async () => {
    await cashReceiptsApi.receivedMoneyReport(
      [1, 2],
      "2026-12-01",
      "2026-12-07",
      true,
    );
    const url = get.mock.calls[0][0] as string;
    expect(url).toContain("/api/v1/branches/cash-receipts/received-report?");
    expect(url).toContain("branchIds=1&branchIds=2");
    expect(url).toContain("from=2026-12-01");
    expect(url).toContain("to=2026-12-07");
    expect(url).toContain("excludeChicken=true");
  });

  it("builds the preview query", async () => {
    await cashReceiptsApi.preview(1, "2026-10-01", "2026-10-03");
    expect(get.mock.calls[0][0]).toContain(
      "branchId=1&periodStart=2026-10-01&periodEnd=2026-10-03",
    );
  });

  it("creates a receipt and lists with filters", async () => {
    const payload = {
      branchId: 1,
      periodStart: "2026-10-01",
      periodEnd: "2026-10-03",
      receivedDate: "2026-10-04",
      receivedMethod: "CASH" as const,
      receivedCash: 100,
    };
    await cashReceiptsApi.create(payload);
    expect(post).toHaveBeenCalledWith(
      "/api/v1/branches/cash-receipts",
      payload,
    );

    await cashReceiptsApi.list({
      branchIds: [1],
      from: "2026-10-01",
      to: "2026-10-31",
      status: "CONFIRMED",
    });
    const listUrl = get.mock.calls[get.mock.calls.length - 1]?.[0] as string;
    expect(listUrl).toContain("branchIds=1");
    expect(listUrl).toContain("from=2026-10-01");
    expect(listUrl).toContain("status=CONFIRMED");
  });

  it("checks whether the branch has sales for a date", async () => {
    get.mockResolvedValue({
      data: { hasSales: true, saleCount: 2 },
    } as never);

    const result = await cashReceiptsApi.salesCheck(1, "2026-10-01");

    expect(get).toHaveBeenCalledWith(
      "/api/v1/branches/cash-receipts/sales-check?branchId=1&date=2026-10-01",
    );
    expect(result.hasSales).toBe(true);
    expect(result.saleCount).toBe(2);
  });

  it("loads detail, voids and updates settings", async () => {
    await cashReceiptsApi.detail(9);
    expect(get).toHaveBeenCalledWith("/api/v1/branches/cash-receipts/9");

    await cashReceiptsApi.void(9, "Error");
    expect(post).toHaveBeenCalledWith(
      "/api/v1/branches/cash-receipts/9/void",
      { reason: "Error" },
    );

    await cashReceiptsApi.settings([1, 2]);
    expect(get.mock.calls[get.mock.calls.length - 1]?.[0]).toContain(
      "branchIds=1",
    );

    await cashReceiptsApi.updateSettings(1, {
      defaultReceiptMethod: "DEPOSIT",
      cashTrackingStartDate: "2026-10-01",
    });
    expect(put).toHaveBeenCalledWith(
      "/api/v1/branches/cash-receipts/settings/1",
      {
        defaultReceiptMethod: "DEPOSIT",
        cashTrackingStartDate: "2026-10-01",
      },
    );
  });
});
