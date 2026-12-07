import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { WeeklyEggQualityTable } from "../WeeklyEggQualityTable";
import type { WeeklyEggQualityRow } from "../types";

const queryMocks = vi.hoisted(() => ({
  useEggQualityBatches: vi.fn(),
}));

vi.mock("../egg-quality.queries", () => ({
  useEggQualityBatches: queryMocks.useEggQualityBatches,
}));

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
  {
    weekStart: "2026-11-02",
    cedisId: 1,
    cedisName: "CEDIS Norte",
    supplierId: 20,
    supplierName: "Proveedor Beta",
    batchCount: 1,
    affectedBatchCount: 1,
    receivedPieces: 30,
    rottenPieces: 2,
    brokenPieces: 6,
    totalBadPieces: 8,
    badPiecesPct: 26.667,
    rottenCost: 4,
    brokenCost: 12,
    totalCost: 16,
  },
];

const batches = [
  {
    batchId: 101,
    entryDate: "2026-11-02",
    cedisId: 1,
    cedisName: "CEDIS Norte",
    supplierId: 10,
    supplierName: "Proveedor Alfa",
    receivedPieces: 100,
    rottenPieces: 10,
    brokenPieces: 5,
    totalBadPieces: 15,
    badPiecesPct: 15,
    costPerPiece: 1,
    rottenCost: 10,
    brokenCost: 5,
    totalCost: 15,
  },
];

function renderTable(rowsToRender: WeeklyEggQualityRow[]) {
  return render(
    <WeeklyEggQualityTable
      rows={rowsToRender}
      selectedStart="2026-11-02"
      selectedEnd="2026-11-08"
    />,
  );
}

describe("WeeklyEggQualityTable", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useEggQualityBatches.mockReturnValue({
      data: batches,
      isLoading: false,
      isError: false,
    });
    apiMocks.downloadEggQualityPdf.mockResolvedValue(new Blob(["pdf"]));
    apiMocks.downloadEggQualityExcel.mockResolvedValue(new Blob(["xlsx"]));
  });

  it("muestra CEDIS, proveedor y el total combinado", () => {
    renderTable(rows);

    expect(screen.getAllByText("CEDIS Norte").length).toBeGreaterThan(0);
    expect(screen.getByText("Proveedor Alfa")).toBeInTheDocument();

    const alfaRow = screen.getByRole("row", { name: /Proveedor Alfa/ });
    expect(within(alfaRow).getByText("19")).toBeInTheDocument();
  });

  it("muestra el estado vacío", () => {
    renderTable([]);
    expect(
      screen.getByText(
        "No hay bajas de huevo podrido o roto en el rango seleccionado.",
      ),
    ).toBeInTheDocument();
  });

  it("expande la semana y carga las remesas", () => {
    renderTable(rows);

    fireEvent.click(screen.getByRole("row", { name: /Proveedor Alfa/ }));

    expect(queryMocks.useEggQualityBatches).toHaveBeenCalledWith(
      "2026-11-02",
      10,
      [1],
      true,
    );
    expect(screen.getByText("Remesas de la semana")).toBeInTheDocument();
    expect(screen.getByText("#101")).toBeInTheDocument();
  });

  it("marca una semana parcial cuando el rango no la cubre completa", () => {
    render(
      <WeeklyEggQualityTable
        rows={rows}
        selectedStart="2026-11-04"
        selectedEnd="2026-11-08"
      />,
    );

    expect(screen.getAllByText("Datos parciales").length).toBeGreaterThan(0);
  });

  it("limita el detalle de la fila a su propio CEDIS", () => {
    const cedisSur = {
      ...rows[0],
      cedisId: 2,
      cedisName: "CEDIS Sur",
      supplierId: 30,
      supplierName: "Proveedor Gamma",
    };
    renderTable([...rows, cedisSur]);

    fireEvent.click(screen.getByRole("row", { name: /CEDIS Sur/ }));

    expect(queryMocks.useEggQualityBatches).toHaveBeenCalledWith(
      "2026-11-02",
      30,
      [2],
      true,
    );
  });

  it("explica cuando el filtro de proveedor deja la tabla vacia", () => {
    render(
      <WeeklyEggQualityTable
        rows={[]}
        selectedStart="2026-11-02"
        selectedEnd="2026-11-08"
        hasSupplierFilter
      />,
    );

    expect(
      screen.getByText(
        "No hay bajas de huevo podrido o roto para el proveedor seleccionado en este rango.",
      ),
    ).toBeInTheDocument();
  });

  it("ordena por podrido y luego invierte el orden", () => {
    renderTable(rows);

    fireEvent.click(screen.getAllByRole("button", { name: /Podrido/ })[0]);
    let names = screen
      .getAllByText(/Proveedor (Alfa|Beta)/)
      .map((element) => element.textContent);
    expect(names[0]).toBe("Proveedor Alfa");

    fireEvent.click(screen.getAllByRole("button", { name: /Podrido/ })[0]);
    names = screen
      .getAllByText(/Proveedor (Alfa|Beta)/)
      .map((element) => element.textContent);
    expect(names[0]).toBe("Proveedor Beta");
  });

  it("muestra cargando en el detalle de remesas", () => {
    queryMocks.useEggQualityBatches.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    });
    renderTable(rows);

    fireEvent.click(screen.getByRole("row", { name: /Proveedor Alfa/ }));

    expect(screen.getByText("Cargando remesas...")).toBeInTheDocument();
  });

  it("muestra error en el detalle de remesas", () => {
    queryMocks.useEggQualityBatches.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });
    renderTable(rows);

    fireEvent.click(screen.getByRole("row", { name: /Proveedor Alfa/ }));

    expect(
      screen.getByText("No se pudieron cargar las remesas de esta semana."),
    ).toBeInTheDocument();
  });

  it("muestra vacio en el detalle de remesas", () => {
    queryMocks.useEggQualityBatches.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });
    renderTable(rows);

    fireEvent.click(screen.getByRole("row", { name: /Proveedor Alfa/ }));

    expect(
      screen.getByText(
        "No hay remesas con huevo podrido o roto en esta semana.",
      ),
    ).toBeInTheDocument();
  });

  it("exporta la semana mostrada en PDF y Excel", async () => {
    renderTable(rows);
    fireEvent.click(screen.getByRole("row", { name: /Proveedor Alfa/ }));

    fireEvent.click(screen.getByRole("button", { name: "PDF" }));
    await waitFor(() =>
      expect(apiMocks.downloadEggQualityPdf).toHaveBeenCalledWith(
        "2026-11-02",
        "2026-11-08",
        10,
        [1],
      ),
    );
    expect(apiMocks.triggerDownload).toHaveBeenCalledWith(
      expect.any(Blob),
      "nc-huevo-2026-11-02_2026-11-08-prov-10.pdf",
    );

    fireEvent.click(screen.getByRole("button", { name: "Excel" }));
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

  it("muestra error si falla la exportacion semanal", async () => {
    apiMocks.downloadEggQualityPdf.mockRejectedValue(new Error("network"));
    renderTable(rows);
    fireEvent.click(screen.getByRole("row", { name: /Proveedor Alfa/ }));

    fireEvent.click(screen.getByRole("button", { name: "PDF" }));

    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(
        "No se pudo exportar esta semana. Intenta de nuevo.",
      ),
    );
  });

  it("permite expandir con el boton accesible", () => {
    renderTable(rows);

    const toggle = screen.getAllByRole("button", { name: "Ver remesas" })[0];
    expect(toggle).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(toggle);

    expect(
      screen.getAllByRole("button", { name: "Ocultar remesas" })[0],
    ).toHaveAttribute("aria-expanded", "true");
  });

  it("ordena por todas las columnas", () => {
    renderTable(rows);

    for (const label of [
      "Semana",
      "CEDIS",
      "Proveedor",
      "Remesas",
      "Recibidas",
      "Podrido",
      "Roto",
      "Total",
      "%",
      "$ Podrido",
      "$ Roto",
      "$ Total",
    ]) {
      fireEvent.click(screen.getByRole("button", { name: label }));
    }
  });
});
