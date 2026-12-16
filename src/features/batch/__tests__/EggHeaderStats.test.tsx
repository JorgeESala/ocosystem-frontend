import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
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
  realInitialQuantity: "360",
  realSoldQuantity: "0",
  realSalesAmount: "0",
  remainingBoxes: 1,
  remainingCartons: 0,
  remainingPieces: 0,
};

describe("EggHeaderStats", () => {
  it("muestra costo primario, costos por unidad y venta aliado en el encabezado", () => {
    render(<EggHeaderStats batch={batch} />);

    expect(screen.queryByText("Inversión Huevo")).not.toBeInTheDocument();
    expect(screen.getByText("Inventario de Ocosur")).toBeInTheDocument();
    expect(screen.getByText("Costo primario de remesa")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(600))).toBeInTheDocument();
    expect(screen.getByText("Costo por Caja")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(600)} /cj`)).toBeInTheDocument();
    expect(screen.getByText("Costo por Pieza")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(600 / 360)} /pz`)).toBeInTheDocument();
    expect(
      screen.getByLabelText("¿De dónde sale el inventario de Ocosur?"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("¿Cómo se calcula el costo por caja?"),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText("¿Cómo se calcula el costo por pieza?"),
    ).toBeInTheDocument();

    const ally = screen.getByTestId("ally-sale-summary");
    expect(within(ally).getByText("Venta Aliado")).toBeInTheDocument();
    expect(within(ally).getByTitle("Cajas")).toHaveTextContent("1");
    expect(within(ally).getByText(formatMXN(400))).toBeInTheDocument();
  });

  it("calcula el costo primario como pagado menos venta aliado si no viene el costo primario", () => {
    render(
      <EggHeaderStats
        batch={{
          ...batch,
          primaryCost: undefined,
          totalAmount: "1000",
          allyQuantity: "360",
          allySalesAmount: "400",
        }}
      />,
    );

    expect(screen.getByText("Costo primario de remesa")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(600))).toBeInTheDocument();
    expect(screen.queryByText(formatMXN(1000))).not.toBeInTheDocument();
  });

  it("oculta la venta aliado cuando no hay ventas de aliado", () => {
    render(
      <EggHeaderStats
        batch={{
          ...batch,
          allyQuantity: "0",
          allySalesAmount: "0",
          primaryCost: "1000",
          realInitialQuantity: "720",
        }}
      />,
    );

    expect(screen.queryByTestId("ally-sale-summary")).not.toBeInTheDocument();
  });

  it("calcula la cantidad inicial real si el backend no envía el campo", () => {
    render(
      <EggHeaderStats
        batch={{
          ...batch,
          realInitialQuantity: undefined,
        }}
      />,
    );

    expect(screen.getByText(`${formatMXN(600)} /cj`)).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(600 / 360)} /pz`)).toBeInTheDocument();
  });

  it("explica con un tooltip cómo se descuenta la venta Aliado del inventario de Ocosur", async () => {
    const user = userEvent.setup();
    render(
      <EggHeaderStats
        batch={{
          ...batch,
          initialQuantity: "50400",
          soldQuantity: "14400",
          remainingQuantity: "36000",
          allyQuantity: "14400",
          realInitialQuantity: "36000",
        }}
      />,
    );

    await user.hover(
      screen.getByLabelText("¿De dónde sale el inventario de Ocosur?"),
    );

    const formula = await screen.findByText(
      (content) =>
        content.includes("Cantidad registrada (140 cajas)") &&
        content.includes("Venta Aliado (40 cajas)") &&
        content.includes("Inventario de Ocosur (100 cajas)"),
    );
    expect(formula).toBeInTheDocument();

    await user.hover(
      screen.getByLabelText("¿Cómo se calcula el costo por caja?"),
    );
    const costFormula = await screen.findByText(
      (content) =>
        content.includes("100 cajas de Ocosur") &&
        content.includes(`${formatMXN(6)}/cj`),
    );
    expect(costFormula).toBeInTheDocument();
  });

  it("evita mostrar divisiones entre cero en los tooltips de costo", async () => {
    const user = userEvent.setup();
    render(
      <EggHeaderStats
        batch={{
          ...batch,
          initialQuantity: "0",
          soldQuantity: "0",
          remainingQuantity: "0",
          allyQuantity: "0",
          allySalesAmount: "0",
          realInitialQuantity: "0",
          realSoldQuantity: "0",
          primaryCost: "0",
          totalAmount: "0",
        }}
      />,
    );

    await user.hover(
      screen.getByLabelText("¿Cómo se calcula el costo por caja?"),
    );
    expect(
      await screen.findByText(
        "No hay cajas de Ocosur para calcular el costo por caja.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/÷ 0/)).not.toBeInTheDocument();

    await user.hover(
      screen.getByLabelText("¿Cómo se calcula el costo por pieza?"),
    );
    expect(
      await screen.findByText(
        "No hay piezas de Ocosur para calcular el costo por pieza.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/÷ 0/)).not.toBeInTheDocument();
  });
});
