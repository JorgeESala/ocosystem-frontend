import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: {
    get: mocks.get,
  },
}));

import {
  downloadGrossProfitReportPdf,
  getGrossProfitReport,
} from "../api/profit.api";
import { eggGrossProfitReport } from "./fixtures";

describe("profit.api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("consulta el reporte de ganancias brutas", async () => {
    mocks.get.mockResolvedValue({ data: eggGrossProfitReport });

    const result = await getGrossProfitReport("2026-12-09", "2026-12-15");

    expect(mocks.get).toHaveBeenCalledWith(
      "/api/v1/reports/gross-profit?start=2026-12-09&end=2026-12-15",
    );
    expect(result).toEqual(eggGrossProfitReport);
  });

  it("descarga el PDF de ganancias brutas", async () => {
    const blob = new Blob(["pdf"]);
    mocks.get.mockResolvedValue({ data: blob });

    const result = await downloadGrossProfitReportPdf(
      "2026-12-09",
      "2026-12-15",
    );

    expect(mocks.get).toHaveBeenCalledWith(
      "/api/v1/reports/gross-profit/pdf?start=2026-12-09&end=2026-12-15",
      { responseType: "blob" },
    );
    expect(result.type).toBe("application/pdf");
  });
});
