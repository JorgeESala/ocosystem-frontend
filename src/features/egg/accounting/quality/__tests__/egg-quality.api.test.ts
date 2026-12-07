import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  downloadEggQualityExcel,
  downloadEggQualityPdf,
  getEggQualityBatches,
  getWeeklyEggQuality,
  triggerDownload,
} from "../egg-quality.api";

const httpMock = vi.hoisted(() => ({
  get: vi.fn(),
}));

vi.mock("@/shared/api/http", () => ({
  http: { get: httpMock.get },
}));

describe("egg-quality api", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    httpMock.get.mockResolvedValue({ data: [] });
  });

  it("consulta el reporte semanal con CEDIS", async () => {
    await getWeeklyEggQuality("2026-11-02", "2026-11-08", [1, 2]);

    expect(httpMock.get).toHaveBeenCalledWith(
      "/api/v1/egg-quality/by-week?startDate=2026-11-02&endDate=2026-11-08&cedisIds=1&cedisIds=2",
    );
  });

  it("normaliza fechas con hora al parámetro ISO", async () => {
    await getWeeklyEggQuality("2026-11-02T12:00:00", "2026-11-08T12:00:00", []);

    expect(httpMock.get).toHaveBeenCalledWith(
      "/api/v1/egg-quality/by-week?startDate=2026-11-02&endDate=2026-11-08",
    );
  });

  it("consulta el detalle de remesas con proveedor y CEDIS", async () => {
    await getEggQualityBatches("2026-11-02", 10, [1]);

    expect(httpMock.get).toHaveBeenCalledWith(
      "/api/v1/egg-quality/batches?weekStart=2026-11-02&supplierId=10&cedisIds=1",
    );
  });

  it("descarga el PDF como blob", async () => {
    httpMock.get.mockResolvedValue({ data: new Blob(["pdf"]) });

    const blob = await downloadEggQualityPdf("2026-11-02", "2026-11-08", 10, [
      1,
    ]);

    expect(httpMock.get).toHaveBeenCalledWith(
      "/api/v1/egg-quality/by-week/pdf?startDate=2026-11-02&endDate=2026-11-08&supplierId=10&cedisIds=1",
      { responseType: "blob" },
    );
    expect(blob.type).toBe("application/pdf");
  });

  it("descarga el Excel como blob", async () => {
    httpMock.get.mockResolvedValue({ data: new Blob(["xlsx"]) });

    const blob = await downloadEggQualityExcel(
      "2026-11-02",
      "2026-11-08",
      null,
      [1],
    );

    expect(httpMock.get).toHaveBeenCalledWith(
      "/api/v1/egg-quality/by-week/excel?startDate=2026-11-02&endDate=2026-11-08&cedisIds=1",
      { responseType: "blob" },
    );
    expect(blob.type).toBe(
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
  });

  it("dispara la descarga en el navegador", () => {
    const createObjectUrl = vi.fn(() => "blob:test");
    const revokeObjectUrl = vi.fn();
    Object.defineProperty(URL, "createObjectURL", {
      value: createObjectUrl,
      configurable: true,
    });
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeObjectUrl,
      configurable: true,
    });
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => {});

    triggerDownload(new Blob(["x"]), "nc-huevo.pdf");

    expect(createObjectUrl).toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalled();
    expect(revokeObjectUrl).toHaveBeenCalledWith("blob:test");
  });
});
