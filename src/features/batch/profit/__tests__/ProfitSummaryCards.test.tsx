import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ProfitSummaryCards } from "../components/ProfitSummaryCards";
import { eggGrossProfitReport } from "./fixtures";
import { formatMXN } from "@/utils/moneyNumbers";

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
    expect(screen.getAllByText(formatMXN(400)).length).toBeGreaterThan(0);
    expect(screen.getByText(formatMXN(150))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(180))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(170))).toBeInTheDocument();
  });

  it("explica el cálculo del costo de operación con los valores del periodo anterior", () => {
    render(<ProfitSummaryCards report={eggGrossProfitReport} />);

    expect(
      screen.getByText("Costo de operación del periodo"),
    ).toBeInTheDocument();
    expect(screen.getByText(/Periodo anterior:/)).toBeInTheDocument();
    expect(
      screen.getByText(
        `(${formatMXN(10000)} + ${formatMXN(2000)}) ÷ ${formatMXN(60000)} = 20.00%`,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(`20.00% × ${formatMXN(900)} = ${formatMXN(180)}`),
    ).toBeInTheDocument();
  });

  it("muestra la fórmula de utilidad o pérdida con los totales del rango", () => {
    render(<ProfitSummaryCards report={eggGrossProfitReport} />);

    expect(
      screen.getByText(
        /Ventas reales − Costo primario − Costo de merma − Costo de operación/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `${formatMXN(900)} − ${formatMXN(400)} − ${formatMXN(150)} − ${formatMXN(180)} = ${formatMXN(170)}`,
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
          totalProfitOrLoss: 350,
        }}
      />,
    );

    expect(
      screen.getByText(
        "El periodo anterior no tuvo ventas reales; el costo de operación es $0.00.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/÷ \$0\.00/)).not.toBeInTheDocument();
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
