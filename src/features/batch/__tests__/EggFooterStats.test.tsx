import { describe, expect, it } from "vitest";
import { render, screen, within } from "@testing-library/react";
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
    expect(screen.getByText("1.39%")).toBeInTheDocument();
  });

  it("muestra la venta del aliado, la inversión total y ventas reales", () => {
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
            realSoldQuantity: "360",
            realSalesAmount: "900",
          } as unknown as BatchResponseDTO
        }
      />,
    );

    const ally = screen.getByTestId("ally-sale-summary");
    expect(within(ally).getByText("Venta Aliado")).toBeInTheDocument();
    expect(within(ally).getByTitle("Cajas")).toHaveTextContent("1");
    expect(within(ally).getByText(formatMXN(400))).toBeInTheDocument();

    expect(screen.getByText("Inversión Total")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(600))).toBeInTheDocument();
    expect(screen.getByText("Total Ventas ($)")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(900))).toBeInTheDocument();
    expect(screen.getByText("Precio Prom. Venta")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(2.5)} /pz`)).toBeInTheDocument();
    expect(screen.getByText(formatMXN(500))).toBeInTheDocument();
  });
});
