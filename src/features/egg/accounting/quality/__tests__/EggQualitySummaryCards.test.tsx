import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { EggQualitySummaryCards } from "../EggQualitySummaryCards";
import type { WeeklyEggQualityRow } from "../types";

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
    rottenPieces: 0,
    brokenPieces: 6,
    totalBadPieces: 6,
    badPiecesPct: 20,
    rottenCost: 0,
    brokenCost: 12,
    totalCost: 12,
  },
];

describe("EggQualitySummaryCards", () => {
  it("distingue podrido, roto y total combinado", () => {
    render(<EggQualitySummaryCards rows={rows} />);

    expect(screen.getByText("Piezas podridas")).toBeInTheDocument();
    expect(screen.getByText("Piezas rotas")).toBeInTheDocument();
    expect(screen.getByText("Total mal estado")).toBeInTheDocument();
    expect(screen.getByText("Proveedor con mayor merma")).toBeInTheDocument();
    expect(screen.getByText("Proveedor Alfa")).toBeInTheDocument();
  });

  it("muestra un guion cuando no hay proveedores", () => {
    render(<EggQualitySummaryCards rows={[]} />);
    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("usa un guion cuando el proveedor no tiene nombre y omite filas sin proveedor", () => {
    render(
      <EggQualitySummaryCards
        rows={[
          {
            ...rows[0],
            supplierName: undefined as unknown as string,
          },
          {
            ...rows[1],
            supplierId: null as unknown as number,
          },
        ]}
      />,
    );

    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });
});
