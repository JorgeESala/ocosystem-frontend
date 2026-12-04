import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { WeeklyEggQualityTable } from "../WeeklyEggQualityTable";
import type { WeeklyEggQualityRow } from "../types";

const queryMocks = vi.hoisted(() => ({
  useEggQualityBatches: vi.fn(),
}));

vi.mock("../egg-quality.queries", () => ({
  useEggQualityBatches: queryMocks.useEggQualityBatches,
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
      cedisIds={[1]}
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
        cedisIds={[1]}
      />,
    );

    expect(screen.getAllByText("Datos parciales").length).toBeGreaterThan(0);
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
});
