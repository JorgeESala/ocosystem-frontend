import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import {
  InventoryCountBaseHelpContent,
  InventoryCountedHelpContent,
  InventoryDaysWithoutCountHelpContent,
  InventoryDifferenceHelpContent,
  InventoryEstimatedHelpContent,
  InventoryLastCountHelpContent,
  InventoryMaxDaysHelpContent,
  InventoryTableHelpContent,
  InventoryThresholdsHelpContent,
  InventoryUnrecordedPurchasesHelpContent,
} from "../components/InventoryHelpContent";

describe("InventoryHelpContent", () => {
  it("explains the estimated stock and the difference", () => {
    render(
      <>
        <InventoryEstimatedHelpContent />
        <InventoryDifferenceHelpContent />
      </>,
    );

    expect(
      screen.getByText(/último conteo más las recepciones/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/lo contado menos el estimado/i),
    ).toBeInTheDocument();
  });

  it("explains the table columns", () => {
    render(
      <>
        <InventoryCountedHelpContent />
        <InventoryDaysWithoutCountHelpContent />
        <InventoryLastCountHelpContent />
        <InventoryTableHelpContent />
      </>,
    );

    expect(screen.getByText(/1 casillero = 30 piezas/i)).toBeInTheDocument();
    expect(
      screen.getByText(/al superar el límite configurado/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/conteo más reciente/i)).toBeInTheDocument();
    expect(
      screen.getByText(/Contado: piezas del último conteo/i),
    ).toBeInTheDocument();
  });

  it("explains the count form", () => {
    render(
      <>
        <InventoryCountBaseHelpContent />
        <InventoryUnrecordedPurchasesHelpContent />
      </>,
    );

    expect(
      screen.getByText(/primer conteo de una sucursal/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no se capturaron en Recepción/i),
    ).toBeInTheDocument();
  });

  it("explains the configuration fields", () => {
    render(
      <>
        <InventoryThresholdsHelpContent />
        <InventoryMaxDaysHelpContent />
      </>,
    );

    expect(screen.getByText(/diferencia grave/i)).toBeInTheDocument();
    expect(screen.getByText(/alerta de conteo pendiente/i)).toBeInTheDocument();
  });
});
