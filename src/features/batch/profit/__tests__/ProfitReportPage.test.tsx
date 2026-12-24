import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ProfitReportPage } from "../pages/ProfitReportPage";
import { eggGrossProfitReport } from "./fixtures";

const mocks = vi.hoisted(() => ({
  useProfitReport: vi.fn(),
  downloadProfitReportPdf: vi.fn(),
  triggerDownload: vi.fn(),
}));

vi.mock("../api/profit.queries", () => ({
  useProfitReport: mocks.useProfitReport,
}));

vi.mock("../api/profit.api", () => ({
  downloadGrossProfitReportPdf: mocks.downloadProfitReportPdf,
}));

vi.mock("@/features/branches/accounting/api/financial-summary.api", () => ({
  triggerDownload: mocks.triggerDownload,
}));

vi.mock("@/features/batch/components/BatchPreviewDrawer", () => ({
  BatchPreviewDrawer: () => <div data-testid="batch-preview-drawer" />,
}));

describe("ProfitReportPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 11, 15, 12, 0, 0));
    vi.clearAllMocks();
    mocks.useProfitReport.mockReturnValue({
      data: eggGrossProfitReport,
      isLoading: false,
      isError: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("abre por defecto con los últimos 7 días y muestra el encabezado de ganancias brutas", () => {
    render(<ProfitReportPage unitType="EGG" />);

    expect(
      screen.getByRole("heading", { name: "Ganancias Brutas · Huevo" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Ventas, costo primario, merma y gastos de operación asignados por semana.",
      ),
    ).toBeInTheDocument();
    expect(mocks.useProfitReport).toHaveBeenCalledWith(
      "EGG",
      "2026-12-09",
      "2026-12-15",
    );
    expect(screen.queryByText("Gastos por categoría")).not.toBeInTheDocument();
  });

  it("restablece el rango de últimos 7 días al pulsar Limpiar", () => {
    render(<ProfitReportPage unitType="EGG" />);
    expect(mocks.useProfitReport).toHaveBeenCalledWith(
      "EGG",
      "2026-12-09",
      "2026-12-15",
    );

    vi.setSystemTime(new Date(2026, 11, 16, 12, 0, 0));
    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));

    expect(mocks.useProfitReport).toHaveBeenLastCalledWith(
      "EGG",
      "2026-12-10",
      "2026-12-16",
    );
  });

  it("descarga el PDF de ganancias brutas con el nuevo endpoint", async () => {
    mocks.downloadProfitReportPdf.mockResolvedValue(new Blob(["pdf"]));
    render(<ProfitReportPage unitType="EGG" />);

    fireEvent.click(screen.getByRole("button", { name: "Exportar PDF" }));

    await waitFor(() =>
      expect(mocks.downloadProfitReportPdf).toHaveBeenCalledWith(
        "2026-12-09",
        "2026-12-15",
      ),
    );
    await waitFor(() =>
      expect(mocks.triggerDownload).toHaveBeenCalledWith(
        expect.any(Blob),
        "reporte_ganancias_brutas_egg.pdf",
      ),
    );
  });

  it("muestra el título de pollo vivo", () => {
    render(<ProfitReportPage unitType="LIVE_CHICKEN" />);

    expect(
      screen.getByRole("heading", { name: "Ganancias Brutas · Pollo vivo" }),
    ).toBeInTheDocument();
  });
});
