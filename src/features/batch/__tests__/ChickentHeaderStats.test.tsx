import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ChickenHeaderStats } from "../components/live-chicken/ChickentHeaderStats";
import type { BatchResponseDTO } from "../types.batch";
import { formatMXN } from "@/utils/moneyNumbers";

const helpTriggerFor = (text: string): HTMLElement => {
  const trigger = screen.getByText(text).closest('[tabindex="0"]');
  if (!trigger) throw new Error(`No help trigger found for ${text}`);
  return trigger as HTMLElement;
};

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
  soldQuantity: "0",
  adjustedQuantity: "0",
  remainingQuantity: "100",
  remainingBoxes: 0,
  remainingCartons: 0,
  remainingPieces: 0,
  weightReal: "215",
  ...overrides,
});

describe("ChickentHeaderStats", () => {
  it("muestra el peso promedio por ave de la remesa", () => {
    render(<ChickenHeaderStats batch={batch()} />);

    expect(screen.getByText("Peso Promedio")).toBeInTheDocument();
    expect(screen.getByText("2.15 kg")).toBeInTheDocument();
  });

  it("muestra un guion cuando no hay peso o aves", () => {
    render(
      <ChickenHeaderStats
        batch={batch({ initialQuantity: "0", weightReal: "0" })}
      />,
    );

    expect(screen.getByText("—")).toBeInTheDocument();
  });

  it("muestra las aves vendidas, las bajas y la disponibilidad", () => {
    render(
      <ChickenHeaderStats
        batch={batch({
          soldQuantity: "20",
          adjustedQuantity: "5",
          remainingQuantity: "75",
        })}
      />,
    );

    expect(screen.getByText("Aves de Ocosur")).toBeInTheDocument();
    expect(screen.getByText("100 aves")).toBeInTheDocument();
    expect(screen.getByText("Aves Vendidas")).toBeInTheDocument();
    expect(screen.getByText("20 aves")).toBeInTheDocument();
    expect(screen.getByText("Bajas")).toBeInTheDocument();
    expect(screen.getByText("5 aves")).toBeInTheDocument();
    expect(screen.getByText("Disponible")).toBeInTheDocument();
    expect(screen.getByText("75 aves")).toBeInTheDocument();
  });

  it("muestra costo primario, precio real por kg y venta aliado", () => {
    render(
      <ChickenHeaderStats
        batch={batch({
          soldQuantity: "60",
          remainingQuantity: "40",
          primaryCost: "600",
          allyQuantity: "10",
          allyWeight: "20",
          allySalesAmount: "400",
          realSoldQuantity: "50",
        })}
      />,
    );

    expect(screen.queryByText("Costo Remesa")).not.toBeInTheDocument();
    expect(screen.getByText("Costo primario de remesa")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(600))).toBeInTheDocument();
    expect(screen.getByText("90 aves")).toBeInTheDocument();
    expect(screen.getByText("50 aves")).toBeInTheDocument();
    expect(screen.getByText("40 aves")).toBeInTheDocument();
    expect(screen.getByText("195.00 kg")).toBeInTheDocument();
    expect(screen.getByText("Precio Real / Kg")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(600 / 195)}/kg`)).toBeInTheDocument();
    expect(screen.getByTestId("ally-sale-summary")).toBeInTheDocument();
    expect(screen.getByText("Venta Aliado")).toBeInTheDocument();
    expect(screen.getByText("10 aves")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(400))).toBeInTheDocument();
  });

  it("reconcilia aves iniciales, vendidas y disponibles sin la venta aliado", () => {
    render(
      <ChickenHeaderStats
        batch={batch({
          initialQuantity: "100",
          soldQuantity: "60",
          adjustedQuantity: "0",
          remainingQuantity: "40",
          allyQuantity: "10",
          allyWeight: "20",
          realInitialQuantity: "90",
          realInitialWeight: "195",
          realSoldQuantity: "50",
        })}
      />,
    );

    expect(screen.getByText("90 aves")).toBeInTheDocument();
    expect(screen.getByText("50 aves")).toBeInTheDocument();
    expect(screen.getByText("40 aves")).toBeInTheDocument();
    expect(screen.getAllByText("10 aves").length).toBeGreaterThanOrEqual(1);
  });

  it("calcula el costo primario como pagado menos venta aliado si no viene el costo primario", () => {
    render(
      <ChickenHeaderStats
        batch={batch({
          primaryCost: undefined,
          totalAmount: "1000",
          allyQuantity: "10",
          allyWeight: "20",
          allySalesAmount: "400",
        })}
      />,
    );

    expect(screen.getByText("Costo primario de remesa")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(600))).toBeInTheDocument();
    expect(screen.queryByText(formatMXN(1000))).not.toBeInTheDocument();
  });

  it("usa las cantidades iniciales reales enviadas por el backend", () => {
    render(
      <ChickenHeaderStats
        batch={batch({
          soldQuantity: "60",
          remainingQuantity: "40",
          primaryCost: "600",
          allyQuantity: "10",
          allyWeight: "20",
          allySalesAmount: "400",
          realInitialQuantity: "90",
          realInitialWeight: "195",
          realSoldQuantity: "50",
        })}
      />,
    );

    expect(screen.getByText("Aves de Ocosur")).toBeInTheDocument();
    expect(screen.getByText("Peso Real Ocosur")).toBeInTheDocument();
    expect(screen.getByText("90 aves")).toBeInTheDocument();
    expect(screen.getByText("50 aves")).toBeInTheDocument();
    expect(screen.getByText("40 aves")).toBeInTheDocument();
    expect(screen.getByText("195.00 kg")).toBeInTheDocument();
    expect(screen.getByText(`${formatMXN(600 / 195)}/kg`)).toBeInTheDocument();
  });

  it("explica con tooltips de dónde salen las aves, el peso y el precio real de Ocosur", async () => {
    const user = userEvent.setup();
    render(
      <ChickenHeaderStats
        batch={batch({
          metadata: { declared_weight: 210 },
          soldQuantity: "60",
          remainingQuantity: "40",
          primaryCost: "600",
          allyQuantity: "10",
          allyWeight: "20",
          allySalesAmount: "400",
          realInitialQuantity: "90",
          realInitialWeight: "195",
          realSoldQuantity: "50",
        })}
      />,
    );

    await user.hover(screen.getByText("Aves de Ocosur"));
    expect(
      await screen.findByText(
        (content) =>
          content.includes("Aves registradas (100 aves)") &&
          content.includes("Aves del Aliado (10 aves)") &&
          content.includes("Aves de Ocosur (90 aves)"),
      ),
    ).toBeInTheDocument();

    await user.hover(screen.getByText("195.00 kg"));
    expect(
      await screen.findByText(
        (content) =>
          content.includes("Peso recibido (215.00 kg)") &&
          content.includes("Peso del Aliado (20.00 kg)") &&
          content.includes("Peso Real Ocosur (195.00 kg)"),
      ),
    ).toBeInTheDocument();

    await user.hover(screen.getByText("Dif. Kilos (Viaje)"));
    expect(
      await screen.findByText(
        (content) =>
          content.includes("215.00 kg recibidos") &&
          content.includes("210.00 kg declarados") &&
          content.includes("+5.00 kg"),
      ),
    ).toBeInTheDocument();

    await user.hover(screen.getByText(`${formatMXN(600 / 195)}/kg`));
    expect(
      await screen.findByText(
        (content) =>
          content.includes("195.00 kg de Ocosur") &&
          content.includes(`${formatMXN(600 / 195)}/kg`),
      ),
    ).toBeInTheDocument();
  });

  it("abre el tooltip al enfocar la tarjeta del dato con teclado", async () => {
    const user = userEvent.setup();
    render(
      <ChickenHeaderStats
        batch={batch({
          soldQuantity: "60",
          remainingQuantity: "40",
          primaryCost: "600",
          allyQuantity: "10",
          allyWeight: "20",
          allySalesAmount: "400",
          realInitialQuantity: "90",
          realInitialWeight: "195",
          realSoldQuantity: "50",
        })}
      />,
    );

    await user.tab();

    const trigger = helpTriggerFor("Aves de Ocosur");
    expect(trigger).toHaveFocus();
    const describedById = trigger.getAttribute("aria-describedby");
    expect(describedById).toBeTruthy();
    expect(document.getElementById(describedById!)).toHaveTextContent(
      "¿De dónde salen estas aves?",
    );
    expect(
      await screen.findByText(/Son las aves que le corresponden a Ocosur/),
    ).toBeInTheDocument();
  });

  it("evita mostrar divisiones entre cero en el tooltip de precio real", async () => {
    const user = userEvent.setup();
    render(
      <ChickenHeaderStats
        batch={batch({
          initialQuantity: "0",
          weightReal: "0",
          allyQuantity: "0",
          allyWeight: "0",
          realInitialQuantity: "0",
          realInitialWeight: "0",
          primaryCost: "0",
          totalAmount: "0",
          allySalesAmount: "0",
        })}
      />,
    );

    await user.hover(screen.getByText("Precio Real / Kg"));
    expect(
      await screen.findByText(
        "No hay kilos de Ocosur para calcular el precio real por kg.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/÷ 0/)).not.toBeInTheDocument();
  });

  it("oculta la venta aliado cuando no hay ventas de aliado", () => {
    render(<ChickenHeaderStats batch={batch()} />);

    expect(screen.queryByTestId("ally-sale-summary")).not.toBeInTheDocument();
  });
});
