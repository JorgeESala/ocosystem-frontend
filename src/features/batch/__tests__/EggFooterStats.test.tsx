import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { EggFooterStats } from "../components/egg/EggFooterStats";
import type { BatchResponseDTO } from "../types.batch";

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
});
