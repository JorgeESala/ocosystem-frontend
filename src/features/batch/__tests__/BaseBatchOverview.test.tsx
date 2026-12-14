import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BaseBatchOverview } from "../components/BaseBatchOverview";
import type { BatchResponseDTO } from "../types.batch";
import { formatMXN } from "@/utils/moneyNumbers";

vi.mock("../api/batch.queries", () => ({
  useBatchFullDetail: () => ({ data: undefined, isLoading: false }),
}));

vi.mock("../components/BatchMovementModal", () => ({
  BatchMovementModal: () => <div>Modal de salida</div>,
}));

vi.mock("../components/RouteOrderSalesModal", () => ({
  RouteOrderSalesModal: () => <div>Modal de pedido</div>,
}));

vi.mock("../components/BatchEntryForm", () => ({
  BatchEntryForm: () => <div>Modal de edición</div>,
}));

vi.mock("../config/unitConfig", () => ({
  UNIT_CONFIG: {
    EGG: {
      MovementsTable: () => <div>Tabla de movimientos</div>,
    },
  },
}));

const batch: BatchResponseDTO = {
  id: 83,
  supplierId: 1,
  supplierName: "Bachoco",
  cedisId: 1,
  cedisName: "Carrillo Puerto",
  entryDate: "2026-12-03",
  totalAmount: "94750.36",
  primaryCost: "68323.776",
  type: "EGG",
  metadata: {},
  initialQuantity: "37230",
  soldQuantity: "0",
  adjustedQuantity: "0",
  remainingQuantity: "37230",
  remainingBoxes: 103,
  remainingCartons: 5,
  remainingPieces: 0,
};

const renderOverview = () =>
  render(
    <BaseBatchOverview
      batch={batch}
      statsComponent={<div>Estadísticas</div>}
      footerComponent={<div>Totales</div>}
    />,
  );

describe("BaseBatchOverview", () => {
  it("muestra la inversión total de remesa en la esquina inferior derecha del encabezado", () => {
    renderOverview();

    const total = screen.getByTestId("batch-total-investment");
    expect(total).toHaveTextContent("Inversión total de remesa");
    expect(total).toHaveTextContent(formatMXN(94750.36));
  });

  it("abre los modales de edición, salida y pedido", () => {
    renderOverview();

    fireEvent.click(screen.getByRole("button", { name: "Editar" }));
    expect(screen.getByText("Modal de edición")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "+ Salida" }));
    expect(screen.getByText("Modal de salida")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Pedido" }));
    expect(screen.getByText("Modal de pedido")).toBeInTheDocument();
  });

  it("expande el detalle de la remesa al hacer clic en el encabezado", () => {
    renderOverview();

    fireEvent.click(screen.getByText("Remesa #83"));

    expect(
      screen.getByText("Ventas y bajas de esta remesa"),
    ).toBeInTheDocument();
    expect(screen.getByText("Tabla de movimientos")).toBeInTheDocument();
  });
});
