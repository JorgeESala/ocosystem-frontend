import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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

  it("muestra ventas reales y ganancia proporcional sin la venta del aliado", () => {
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
          realInitialQuantity: "80",
          realInitialWeight: "175",
          realSoldQuantity: "40",
          realSalesAmount: "1300",
        })}
      />,
    );

    expect(screen.queryByTestId("ally-sale-summary")).not.toBeInTheDocument();
    expect(screen.queryByText("Inversión Total")).not.toBeInTheDocument();
    expect(screen.getByText("40 aves")).toBeInTheDocument();
    expect(screen.getByText("80.00 kg")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(1300))).toBeInTheDocument();
    expect(screen.getByText("Precio Prom. Venta")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(16.25)}/kg`)).toBeInTheDocument();
    expect(
      screen.getByText(formatMXN(1300 - 90 * (1100 / 175))),
    ).toBeInTheDocument();
    expect(screen.getByText(/ventas de Ocosur y bajas/)).toBeInTheDocument();
  });

  it("aclara que las aves vendidas y las ventas son solo de Ocosur", async () => {
    const user = userEvent.setup();
    render(<ChickenFooterStats batch={batch()} />);

    await user.hover(screen.getByLabelText("¿Qué incluyen las aves vendidas?"));
    expect(
      await screen.findByText(/Solo incluye las aves vendidas por Ocosur/),
    ).toBeInTheDocument();

    await user.hover(screen.getByLabelText("¿Qué incluye el total de ventas?"));
    expect(
      await screen.findByText(/Solo incluye las ventas de Ocosur/),
    ).toBeInTheDocument();
  });
});
