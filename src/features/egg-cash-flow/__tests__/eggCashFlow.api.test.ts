import { beforeEach, describe, expect, it, vi } from "vitest";

const httpMock = vi.hoisted(() => ({
  get: vi.fn(),
  delete: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: httpMock,
}));

import { eggCashFlowApi } from "../api/eggCashFlow.api";

describe("eggCashFlowApi feed alerts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("consulta los avisos persistidos", async () => {
    const alerts = [
      {
        id: 41,
        movementDate: "2026-10-05",
        sourceType: "EXPENSE",
        sourceId: 17,
        reason: "SKIPPED_CLOSED_WEEK",
        detail: "No se registró porque la semana está cerrada.",
        createdAt: "2026-10-12T10:00:00",
      },
    ];
    httpMock.get.mockResolvedValue({ data: alerts });

    const result = await eggCashFlowApi.getFeedAlerts();

    expect(httpMock.get).toHaveBeenCalledWith("/api/v1/egg-cash-flow/alerts");
    expect(result).toEqual(alerts);
  });

  it("descarta un aviso por identificador", async () => {
    await eggCashFlowApi.dismissFeedAlert(41);

    expect(httpMock.delete).toHaveBeenCalledWith(
      "/api/v1/egg-cash-flow/alerts/41",
    );
  });
});
