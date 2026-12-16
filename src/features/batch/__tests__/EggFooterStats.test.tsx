import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { EggFooterStats } from "../components/egg/EggFooterStats";
import type { BatchResponseDTO } from "../types.batch";
import { formatMXN } from "@/utils/moneyNumbers";

const batch = {
  id: 1,
  type: "EGG",
  supplierId: 1,
  supplierName: "Proveedor Alfa",
  entryDate: "2026-11-02",
  totalAmount: 500,
  initialQuantity: "3600",
  soldQuantity: "100",
  adjustedQuantity: "50",
  totalSalesAmount: "1000",
  salesCount: 2,
} as unknown as BatchResponseDTO;

describe("EggFooterStats", () => {
  it("muestra el índice de bajas y explica que incluye podredumbre", () => {
    render(<EggFooterStats batch={batch} />);

    expect(screen.getByText("Índice de Bajas")).toBeInTheDocument();
    expect(screen.getByText(/podredumbre/)).toBeInTheDocument();
    expect(screen.getByText(/inventario de Ocosur/)).toBeInTheDocument();
    expect(screen.getByText("1.39%")).toBeInTheDocument();
  });

  it("aclara que las ventas mostradas son solo de Ocosur", async () => {
    const user = userEvent.setup();
    render(<EggFooterStats batch={batch} />);

    await user.hover(screen.getByLabelText("¿Qué incluye el total vendido?"));
    expect(
      await screen.findByText(/Solo incluye las piezas vendidas por Ocosur/),
    ).toBeInTheDocument();

    await user.hover(screen.getByLabelText("¿Qué incluye el total de ventas?"));
    expect(
      await screen.findByText(/Solo incluye las ventas de Ocosur/),
    ).toBeInTheDocument();
  });

  it("muestra ventas reales y ganancia proporcional sin la venta del aliado", () => {
    render(
      <EggFooterStats
        batch={
          {
            ...batch,
            initialQuantity: "1080",
            soldQuantity: "720",
            adjustedQuantity: "0",
            totalAmount: "1000",
            totalSalesAmount: "1300",
            allyQuantity: "360",
            allySalesAmount: "400",
            primaryCost: "600",
            realInitialQuantity: "720",
            realSoldQuantity: "360",
            realSalesAmount: "900",
          } as unknown as BatchResponseDTO
        }
      />,
    );

    expect(screen.queryByTestId("ally-sale-summary")).not.toBeInTheDocument();
    expect(screen.queryByText("Inversión Total")).not.toBeInTheDocument();
    expect(screen.getByText("Total Ventas ($)")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(900))).toBeInTheDocument();
    expect(screen.getByText("Precio Prom. Venta")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(2.5)} /pz`)).toBeInTheDocument();
    expect(screen.getByText(formatMXN(600))).toBeInTheDocument();
  });

  it("usa la cantidad inicial real para el índice de bajas y la ganancia", () => {
    render(
      <EggFooterStats
        batch={
          {
            ...batch,
            initialQuantity: "1080",
            soldQuantity: "720",
            adjustedQuantity: "36",
            totalAmount: "1000",
            totalSalesAmount: "1300",
            allyQuantity: "360",
            allySalesAmount: "400",
            primaryCost: "600",
            realInitialQuantity: "720",
            realSoldQuantity: "360",
            realSalesAmount: "900",
          } as unknown as BatchResponseDTO
        }
      />,
    );

    expect(screen.getByText("5.00%")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(570))).toBeInTheDocument();
  });
});
