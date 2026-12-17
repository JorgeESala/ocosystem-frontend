import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProfitSummaryCards } from "../components/ProfitSummaryCards";
import { eggGrossProfitReport } from "./fixtures";
import { formatMXN } from "@/utils/moneyNumbers";

const openTooltip = (testId: string) => {
  fireEvent.mouseEnter(screen.getByTestId(`${testId}-trigger`));
  return within(screen.getByTestId(testId));
};

describe("ProfitSummaryCards", () => {
  it("muestra las cinco tarjetas de ganancias brutas y oculta gastos y ganancia neta", () => {
    render(<ProfitSummaryCards report={eggGrossProfitReport} />);

    expect(screen.getByText("Ventas")).toBeInTheDocument();
    expect(screen.getByText("Costo primario")).toBeInTheDocument();
    expect(screen.getByText("Costo de merma")).toBeInTheDocument();
    expect(screen.getByText("Costo de operación")).toBeInTheDocument();
    expect(screen.getByText("Utilidad o pérdida")).toBeInTheDocument();

    expect(screen.queryByText("Gastos")).not.toBeInTheDocument();
    expect(screen.queryByText("Ganancia Neta")).not.toBeInTheDocument();
    expect(screen.queryByText("Costos Proporcionales")).not.toBeInTheDocument();

    expect(screen.getByText(formatMXN(900))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(300))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(60))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(180))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(360))).toBeInTheDocument();
  });

  it("muestra la fórmula de ventas con los importes reales del rango", () => {
    render(<ProfitSummaryCards report={eggGrossProfitReport} />);

    const tooltip = openTooltip("profit-card-sales");
    expect(tooltip.getByText("Ventas reales del periodo")).toBeInTheDocument();
    expect(
      tooltip.getByText(`Ventas registradas: ${formatMXN(1300)}`),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(`Venta aliado ignorada: ${formatMXN(400)}`),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(
        `${formatMXN(1300)} − ${formatMXN(400)} = ${formatMXN(900)}`,
      ),
    ).toBeInTheDocument();
  });

  it("muestra la fórmula de costo primario con los importes reales del rango", () => {
    render(<ProfitSummaryCards report={eggGrossProfitReport} />);

    const tooltip = openTooltip("profit-card-primary");
    expect(
      tooltip.getByText("Costo primario de lo vendido"),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(`Pagado por las remesas: ${formatMXN(1000)}`),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(`Venta aliado: ${formatMXN(400)}`),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(
        `${formatMXN(1000)} − ${formatMXN(400)} = ${formatMXN(600)}`,
      ),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(
        `${formatMXN(600)} − ${formatMXN(60)} − ${formatMXN(240)} = ${formatMXN(300)}`,
      ),
    ).toBeInTheDocument();
  });

  it("muestra la fórmula de merma con el ejemplo real y la suma del rango", () => {
    render(<ProfitSummaryCards report={eggGrossProfitReport} />);

    const tooltip = openTooltip("profit-card-merma");
    expect(tooltip.getByText("Costo de merma del periodo")).toBeInTheDocument();
    expect(
      tooltip.getByText(/Ejemplo real \(remesa #68\):/),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText("Participación de merma (sin aliado): 10.00%"),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(`${formatMXN(600)} × 10.00% = ${formatMXN(60)}`),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(`Suma de merma de 1 remesa = ${formatMXN(60)}`),
    ).toBeInTheDocument();
  });

  it("explica el cálculo del costo de operación con los valores del periodo anterior", () => {
    render(<ProfitSummaryCards report={eggGrossProfitReport} />);

    const tooltip = openTooltip("profit-card-operating");
    expect(
      tooltip.getByText("Costo de operación del periodo"),
    ).toBeInTheDocument();
    expect(tooltip.getByText(/Periodo anterior:/)).toBeInTheDocument();
    expect(
      tooltip.getByText(
        `(${formatMXN(10000)} + ${formatMXN(2000)}) ÷ ${formatMXN(60000)} = 20.00%`,
      ),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(`20.00% × ${formatMXN(900)} = ${formatMXN(180)}`),
    ).toBeInTheDocument();
  });

  it("muestra la fórmula de utilidad o pérdida con los totales del rango", () => {
    render(<ProfitSummaryCards report={eggGrossProfitReport} />);

    const tooltip = openTooltip("profit-card-profit");
    expect(
      tooltip.getByText(
        /Ventas reales − Costo primario − Costo de merma − Costo de operación/i,
      ),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(
        `${formatMXN(900)} − ${formatMXN(300)} − ${formatMXN(60)} − ${formatMXN(180)} = ${formatMXN(360)}`,
      ),
    ).toBeInTheDocument();
  });

  it("suma los valores reales de varias remesas en las fórmulas de las tarjetas", () => {
    const first = eggGrossProfitReport.batchDetails[0];
    render(
      <ProfitSummaryCards
        report={{
          ...eggGrossProfitReport,
          totalSales: 1400,
          totalPrimaryCost: 550,
          totalMermaCost: 110,
          totalOperatingCost: 180,
          totalProfitOrLoss: 560,
          batchDetails: [
            first,
            {
              ...first,
              batchId: 69,
              totalPaid: 500,
              allySalesAmount: 100,
              allyQuantity: 50,
              primaryCost: 400,
              soldQuantity: 200,
              primarySoldCost: 250,
              adjustedQuantity: 50,
              mermaCost: 50,
              remainingInventoryValue: 100,
              realSales: 500,
              operatingCost: 0,
              totalCost: 300,
              profitOrLoss: 200,
            },
          ],
        }}
      />,
    );

    const sales = openTooltip("profit-card-sales");
    expect(
      sales.getByText(`Ventas registradas: ${formatMXN(1900)}`),
    ).toBeInTheDocument();
    expect(
      sales.getByText(`Venta aliado ignorada: ${formatMXN(500)}`),
    ).toBeInTheDocument();
    expect(
      sales.getByText(
        `${formatMXN(1900)} − ${formatMXN(500)} = ${formatMXN(1400)}`,
      ),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("profit-card-sales-trigger"));

    const primary = openTooltip("profit-card-primary");
    expect(
      primary.getByText(
        `${formatMXN(1500)} − ${formatMXN(500)} = ${formatMXN(1000)}`,
      ),
    ).toBeInTheDocument();
    expect(
      primary.getByText(
        `${formatMXN(1000)} − ${formatMXN(110)} − ${formatMXN(340)} = ${formatMXN(550)}`,
      ),
    ).toBeInTheDocument();
  });

  it("explica cuando el periodo anterior no tuvo ventas reales sin dividir entre cero", () => {
    render(
      <ProfitSummaryCards
        report={{
          ...eggGrossProfitReport,
          previousPeriodRealSales: 0,
          operatingRate: 0,
          totalOperatingCost: 0,
          totalProfitOrLoss: 540,
        }}
      />,
    );

    const tooltip = openTooltip("profit-card-operating");
    expect(
      tooltip.getByText(
        "El periodo anterior no tuvo ventas reales; el costo de operación es $0.00.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/÷ \$0\.00/)).not.toBeInTheDocument();
  });

  it("conserva la etiqueta original de merma cuando la remesa no tiene aliado", () => {
    const noAlly = {
      ...eggGrossProfitReport.batchDetails[0],
      allySalesAmount: 0,
      allyQuantity: 0,
      allyWeight: 0,
      primaryCost: 1000,
      mermaCost: 80,
    };
    render(
      <ProfitSummaryCards
        report={{
          ...eggGrossProfitReport,
          totalPrimaryCost: 600,
          totalMermaCost: 80,
          batchDetails: [noAlly],
        }}
      />,
    );

    const tooltip = openTooltip("profit-card-merma");
    expect(
      tooltip.getByText("Participación de merma: 8.00%"),
    ).toBeInTheDocument();
    expect(
      tooltip.getByText(`${formatMXN(1000)} × 8.00% = ${formatMXN(80)}`),
    ).toBeInTheDocument();
  });

  it("no muestra una fórmula de merma contradictoria cuando no hay base disponible", () => {
    const allAlly = {
      ...eggGrossProfitReport.batchDetails[0],
      initialQuantity: 100,
      allyQuantity: 100,
      adjustedQuantity: 10,
      mermaCost: 110,
    };
    render(
      <ProfitSummaryCards
        report={{
          ...eggGrossProfitReport,
          totalMermaCost: 110,
          batchDetails: [allAlly],
        }}
      />,
    );

    const tooltip = openTooltip("profit-card-merma");
    expect(
      tooltip.getByText(
        "Participación de merma (sin aliado): sin cantidad inicial para calcular.",
      ),
    ).toBeInTheDocument();
    expect(
      tooltip.queryByText(`${formatMXN(600)} × 0.00% = ${formatMXN(110)}`),
    ).not.toBeInTheDocument();
  });

  it("pinta en rojo la utilidad o pérdida negativa", () => {
    render(
      <ProfitSummaryCards
        report={{ ...eggGrossProfitReport, totalProfitOrLoss: -50 }}
      />,
    );

    expect(screen.getByText(formatMXN(-50))).toHaveClass("text-rose-300");
  });
});
