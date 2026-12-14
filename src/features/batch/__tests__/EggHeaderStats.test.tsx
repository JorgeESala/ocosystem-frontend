import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EggHeaderStats } from "../components/egg/EggHeaderStats";
import type { BatchResponseDTO } from "../types.batch";
import { formatMXN } from "@/utils/moneyNumbers";

const batch: BatchResponseDTO = {
  id: 1,
  supplierId: 1,
  supplierName: "Proveedor",
  cedisId: 1,
  cedisName: "CEDIS",
  entryDate: "2030-01-07",
  totalAmount: "1000",
  primaryCost: "600",
  type: "EGG",
  metadata: {},
  initialQuantity: "720",
  soldQuantity: "360",
  adjustedQuantity: "0",
  remainingQuantity: "360",
  allyQuantity: "360",
  allySalesAmount: "400",
  realSoldQuantity: "0",
  realSalesAmount: "0",
  remainingBoxes: 1,
  remainingCartons: 0,
  remainingPieces: 0,
};

describe("EggHeaderStats", () => {
  it("quita la inversión del encabezado y calcula costos con el costo primario", () => {
    render(<EggHeaderStats batch={batch} />);

    expect(screen.queryByText("Inversión Huevo")).not.toBeInTheDocument();
    expect(screen.getByText("Costo por Caja")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(300)} /cj`)).toBeInTheDocument();
    expect(screen.getByText("Costo por Pieza")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(600 / 720)} /pz`)).toBeInTheDocument();
  });
});
