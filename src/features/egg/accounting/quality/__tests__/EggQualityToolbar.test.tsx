import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EggQualityToolbar } from "../EggQualityToolbar";
import type { WeeklyEggQualityRow } from "../types";

const apiMocks = vi.hoisted(() => ({
  downloadEggQualityPdf: vi.fn(),
  downloadEggQualityExcel: vi.fn(),
  triggerDownload: vi.fn(),
}));

vi.mock("../egg-quality.api", () => ({
  downloadEggQualityPdf: apiMocks.downloadEggQualityPdf,
  downloadEggQualityExcel: apiMocks.downloadEggQualityExcel,
  triggerDownload: apiMocks.triggerDownload,
}));

const rows: WeeklyEggQualityRow[] = [
  {
    weekStart: "2026-11-02",
    cedisId: 1,
    cedisName: "CEDIS Norte",
    supplierId: 10,
    supplierName: "Proveedor Alfa",
    batchCount: 2,
    affectedBatchCount: 2,
    receivedPieces: 150,
    rottenPieces: 14,
    brokenPieces: 5,
    totalBadPieces: 19,
    badPiecesPct: 12.667,
    rottenCost: 18,
    brokenCost: 5,
    totalCost: 23,
  },
];

function renderToolbar(
  options: {
    rows?: WeeklyEggQualityRow[];
    supplierId?: number | null;
    onSupplierChange?: (id: number | null) => void;
  } = {},
) {
  return render(
    <EggQualityToolbar
      rows={options.rows ?? rows}
      startDate="2026-11-02"
      endDate="2026-11-08"
      supplierId={options.supplierId ?? null}
      cedisIds={[1]}
      onSupplierChange={options.onSupplierChange ?? vi.fn()}
    />,
  );
}

describe("EggQualityToolbar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiMocks.downloadEggQualityPdf.mockResolvedValue(new Blob(["pdf"]));
    apiMocks.downloadEggQualityExcel.mockResolvedValue(new Blob(["xlsx"]));
  });

  it("exporta el PDF con el CEDIS y el rango seleccionados", async () => {
    renderToolbar();

    fireEvent.click(screen.getByRole("button", { name: /Exportar PDF/ }));

    await waitFor(() =>
      expect(apiMocks.downloadEggQualityPdf).toHaveBeenCalledWith(
        "2026-11-02",
        "2026-11-08",
        null,
        [1],
      ),
    );
    expect(apiMocks.triggerDownload).toHaveBeenCalledWith(
      expect.any(Blob),
      "nc-huevo-2026-11-02_2026-11-08.pdf",
    );
  });

  it("exporta el Excel con el proveedor seleccionado", async () => {
    renderToolbar({ supplierId: 10 });

    fireEvent.click(screen.getByRole("button", { name: /Exportar Excel/ }));

    await waitFor(() =>
      expect(apiMocks.downloadEggQualityExcel).toHaveBeenCalledWith(
        "2026-11-02",
        "2026-11-08",
        10,
        [1],
      ),
    );
    expect(apiMocks.triggerDownload).toHaveBeenCalledWith(
      expect.any(Blob),
      "nc-huevo-2026-11-02_2026-11-08-prov-10.xlsx",
    );
  });

  it("cambia el proveedor seleccionado", () => {
    const onSupplierChange = vi.fn();
    renderToolbar({ onSupplierChange });

    fireEvent.change(screen.getByLabelText("Proveedor del reporte N-C"), {
      target: { value: "10" },
    });
    expect(onSupplierChange).toHaveBeenCalledWith(10);

    fireEvent.change(screen.getByLabelText("Proveedor del reporte N-C"), {
      target: { value: "ALL" },
    });
    expect(onSupplierChange).toHaveBeenCalledWith(null);
  });

  it("deshabilita las exportaciones sin filas", () => {
    renderToolbar({ rows: [] });

    expect(screen.getByRole("button", { name: /Exportar PDF/ })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Exportar Excel/ }),
    ).toBeDisabled();
  });

  it("muestra un error si falla la exportacion", async () => {
    apiMocks.downloadEggQualityPdf.mockRejectedValue(new Error("network"));
    renderToolbar();

    fireEvent.click(screen.getByRole("button", { name: /Exportar PDF/ }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo exportar el PDF. Intenta de nuevo.",
      ),
    );
  });

  it("muestra un error si falla la exportacion de Excel", async () => {
    apiMocks.downloadEggQualityExcel.mockRejectedValue(new Error("network"));
    renderToolbar();

    fireEvent.click(screen.getByRole("button", { name: /Exportar Excel/ }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo exportar el Excel. Intenta de nuevo.",
      ),
    );
  });

  it("usa el id como respaldo cuando el proveedor no tiene nombre", () => {
    renderToolbar({
      rows: [
        {
          ...rows[0],
          supplierName: undefined as unknown as string,
        },
      ],
    });

    expect(
      screen.getByRole("option", { name: "Proveedor 10" }),
    ).toBeInTheDocument();
  });
});
