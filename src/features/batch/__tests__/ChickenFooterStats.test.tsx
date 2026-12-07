import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChickenFooterStats } from "../components/live-chicken/ChickenFooterStats";
import type { BatchResponseDTO } from "../types.batch";

const batch = (
  overrides: Partial<BatchResponseDTO> = {},
): BatchResponseDTO => ({
  id: 1,
  supplierId: 1,
  supplierName: "Proveedor",
  cedisId: 1,
  cedisName: "CEDIS",
  entryDate: "2030-01-07",
  totalAmount: "1000",
  type: "LIVE_CHICKEN",
  metadata: {},
  initialQuantity: "100",
  soldQuantity: "20",
  adjustedQuantity: "5",
  remainingQuantity: "75",
  remainingBoxes: 0,
  remainingCartons: 0,
  remainingPieces: 0,
  weightReal: "215",
  weightSold: "200",
  weightAdjusted: "10",
  totalSalesAmount: "9000",
  ...overrides,
});

describe("ChickenFooterStats", () => {
  it("muestra las aves vendidas y las bajas con la unidad correcta", () => {
    render(<ChickenFooterStats batch={batch()} />);

    expect(screen.getByText("Aves Vendidas")).toBeInTheDocument();
    expect(screen.getByText("20 aves")).toBeInTheDocument();
    expect(screen.getByText("Bajas Totales")).toBeInTheDocument();
    expect(screen.getByText("10.00 kg (5 aves)")).toBeInTheDocument();
  });

  it("muestra las aves restantes en el resumen de la remesa", () => {
    render(<ChickenFooterStats batch={batch()} />);

    expect(screen.getByText("Aves Restantes")).toBeInTheDocument();
    expect(screen.getByText("75 aves")).toBeInTheDocument();
  });
});
