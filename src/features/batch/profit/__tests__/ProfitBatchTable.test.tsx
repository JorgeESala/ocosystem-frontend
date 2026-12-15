import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfitBatchTable } from "../components/ProfitBatchTable";
import { chickenGrossProfitReport, eggGrossProfitReport } from "./fixtures";
import { formatMXN } from "@/utils/moneyNumbers";

vi.mock("@/features/batch/components/BatchPreviewDrawer", () => ({
  BatchPreviewDrawer: ({
    open,
    batchId,
  }: {
    open: boolean;
    batchId: number | null;
  }) => (open ? <div data-testid="batch-preview-drawer">{batchId}</div> : null),
}));

describe("ProfitBatchTable", () => {
  it("muestra las nuevas columnas y fórmulas de ganancias brutas para huevo", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    [
      "Remesa",
      "CEDIS",
      "Entrada",
      "Vendido",
      "Merma",
      "Costo primario",
      "Inventario restante",
      "Costo de operación",
      "Ventas",
      "Costo total",
      "Utilidad o pérdida",
    ].forEach((header) => {
      expect(
        screen.getByRole("columnheader", { name: new RegExp(`^${header}`) }),
      ).toBeInTheDocument();
    });

    expect(
      screen.queryByRole("columnheader", { name: /Costo proporcional/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("columnheader", { name: /Margen de contribución/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("columnheader", { name: /Ventas en rango/i }),
    ).not.toBeInTheDocument();

    expect(screen.getByText(formatMXN(400))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(150))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(50))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(900))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(730))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(170))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(180))).toBeInTheDocument();
  });

  it("explica en la tabla y en la celda de ventas que la venta del aliado se ignora", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    const allyInfo = within(screen.getByTestId("ally-info-68"));
    expect(allyInfo.getByText("Venta aliado ignorada")).toBeInTheDocument();
    expect(allyInfo.getByText(/Monto ignorado: \$400\.00/)).toBeInTheDocument();
    expect(screen.getAllByText(formatMXN(400)).length).toBeGreaterThan(0);
    expect(
      screen.getByText(
        `Costo primario de la remesa: ${formatMXN(1000)} − ${formatMXN(400)} = ${formatMXN(600)}`,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/incluye las vendidas al aliado/i),
    ).toBeInTheDocument();
  });

  it("muestra la fórmula completa del costo de operación con los valores reales usados", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    expect(
      screen.getByText("Costo de operación de la remesa"),
    ).toBeInTheDocument();
    const operatingInfo = within(screen.getByTestId("operating-cost-info-68"));
    expect(
      operatingInfo.getByText("Cálculo del costo de operación"),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(/Nómina periodo anterior:/),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(/Combustible periodo anterior:/),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(/Ventas reales periodo anterior:/),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(
        `(${formatMXN(10000)} + ${formatMXN(2000)}) ÷ ${formatMXN(60000)} = 20.00%`,
      ),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(`20.00% × ${formatMXN(900)} = ${formatMXN(180)}`),
    ).toBeInTheDocument();
  });

  it("muestra la conciliación de costo primario, merma e inventario restante", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    expect(
      screen.getByText("Inventario restante de la remesa"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `${formatMXN(400)} + ${formatMXN(150)} + ${formatMXN(50)} = ${formatMXN(600)}`,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        `${formatMXN(900)} − ${formatMXN(730)} = ${formatMXN(170)}`,
      ),
    ).toBeInTheDocument();
  });

  it("muestra aves, kilos y la venta del aliado en pollo vivo", () => {
    render(
      <ProfitBatchTable
        report={chickenGrossProfitReport}
        unitType="LIVE_CHICKEN"
      />,
    );

    expect(screen.getAllByText(/60/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("aves").length).toBeGreaterThan(0);
    expect(screen.getByText("Venta aliado ignorada")).toBeInTheDocument();
    expect(screen.getByText(/40 kg/)).toBeInTheDocument();
    const allyInfo = within(screen.getByTestId("ally-info-71"));
    expect(allyInfo.getByText(/Monto ignorado: \$900\.00/)).toBeInTheDocument();
    expect(allyInfo.getByText("20 aves")).toBeInTheDocument();
    expect(screen.getByText(formatMXN(1290))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(10))).toBeInTheDocument();
  });

  it("explica cuando el periodo anterior no tuvo ventas reales sin dividir entre cero", () => {
    render(
      <ProfitBatchTable
        report={{
          ...eggGrossProfitReport,
          previousPeriodRealSales: 0,
          operatingRate: 0,
          totalOperatingCost: 0,
          totalProfitOrLoss: 350,
          batchDetails: [
            {
              ...eggGrossProfitReport.batchDetails[0],
              operatingCost: 0,
              totalCost: 550,
              profitOrLoss: 350,
            },
          ],
        }}
        unitType="EGG"
      />,
    );

    const operatingInfo = within(screen.getByTestId("operating-cost-info-68"));
    expect(
      operatingInfo.getByText(
        "El periodo anterior no tuvo ventas reales; el costo de operación es $0.00.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText(/÷ \$0\.00/)).not.toBeInTheDocument();
  });

  it("pinta en rojo la utilidad o pérdida negativa de una remesa", () => {
    render(
      <ProfitBatchTable
        report={{
          ...eggGrossProfitReport,
          totalProfitOrLoss: -50,
          batchDetails: [
            {
              ...eggGrossProfitReport.batchDetails[0],
              profitOrLoss: -50,
            },
          ],
        }}
        unitType="EGG"
      />,
    );

    expect(screen.getByText(formatMXN(-50))).toHaveClass("text-rose-300");
  });

  it("muestra un mensaje cuando no hay remesas creadas en el periodo", () => {
    render(
      <ProfitBatchTable
        report={{ ...eggGrossProfitReport, batchDetails: [] }}
        unitType="EGG"
      />,
    );

    expect(
      screen.getByText("No hay remesas creadas en este periodo."),
    ).toBeInTheDocument();
  });

  it("abre el detalle de la remesa al hacer clic en el folio", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    fireEvent.click(screen.getByRole("button", { name: "#68" }));

    expect(screen.getByTestId("batch-preview-drawer")).toHaveTextContent("68");
  });
});
