import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChickenFooterStats } from "../components/live-chicken/ChickenFooterStats";
import type { BatchResponseDTO } from "../types.batch";
import { formatMXN } from "@/utils/moneyNumbers";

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

  it("muestra la venta del aliado, la inversión total y las ventas reales", () => {
    render(
      <ChickenFooterStats
        batch={batch({
          soldQuantity: "60",
          weightSold: "120",
          totalSalesAmount: "2200",
          allyQuantity: "20",
          allyWeight: "40",
          allySalesAmount: "900",
          primaryCost: "1100",
          realSoldQuantity: "40",
          realSalesAmount: "1300",
        })}
      />,
    );

    const ally = screen.getByTestId("ally-sale-summary");
    expect(within(ally).getByText("Venta Aliado")).toBeInTheDocument();
    expect(within(ally).getByText("20 aves")).toBeInTheDocument();
    expect(within(ally).getByText(formatMXN(900))).toBeInTheDocument();
    expect(screen.getByText("40 aves")).toBeInTheDocument();
    expect(screen.getByText("80.00 kg")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(1300))).toBeInTheDocument();
    expect(screen.getByText("Inversión Total")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(1100))).toBeInTheDocument();
    expect(screen.getByText("Precio Prom. Venta")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(16.25)}/kg`)).toBeInTheDocument();
    expect(
      screen.getByText(formatMXN(1300 - 130 * (1100 / 215))),
    ).toBeInTheDocument();
  });
});
