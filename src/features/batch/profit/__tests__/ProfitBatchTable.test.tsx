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

const openTooltip = (testId: string) => {
  fireEvent.mouseEnter(screen.getByTestId(`${testId}-trigger`));
  return within(screen.getByTestId(testId));
};

describe("ProfitBatchTable", () => {
  it("muestra las nuevas columnas y valores de ganancias brutas para huevo", () => {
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

    expect(screen.getByText(formatMXN(450))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(60))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(90))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(900))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(690))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(210))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(180))).toBeInTheDocument();
  });

  it("renderiza los tooltips en el body para que no los recorte la tabla", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    const tooltip = openTooltip("header-costo-primario");
    expect(
      tooltip.getByText("Costo primario de lo vendido"),
    ).toBeInTheDocument();
    expect(screen.getByTestId("header-costo-primario").parentElement).toBe(
      document.body,
    );
  });

  it("muestra la fórmula de costo primario con números reales y sin placeholders", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    const header = openTooltip("header-costo-primario");
    expect(
      header.getByText(
        `Costo primario de la remesa: ${formatMXN(1000)} − ${formatMXN(400)} = ${formatMXN(600)}`,
      ),
    ).toBeInTheDocument();
    expect(
      header.getByText(`${formatMXN(600)} × 75.00% = ${formatMXN(450)}`),
    ).toBeInTheDocument();
    expect(header.queryByText(/proporción vendida/i)).not.toBeInTheDocument();

    fireEvent.mouseLeave(screen.getByTestId("header-costo-primario-trigger"));
    const cell = openTooltip("primary-cost-info-68");
    expect(
      cell.getByText(
        `Costo primario de la remesa: ${formatMXN(1000)} − ${formatMXN(400)} = ${formatMXN(600)}`,
      ),
    ).toBeInTheDocument();
    expect(
      cell.getByText(`${formatMXN(600)} × 75.00% = ${formatMXN(450)}`),
    ).toBeInTheDocument();
  });

  it("explica en la tabla y en la celda de ventas que la venta del aliado se ignora", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    const soldHeader = openTooltip("header-vendido");
    expect(
      soldHeader.getByText(/incluye las vendidas al aliado/i),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("header-vendido-trigger"));

    const allyInfo = openTooltip("ally-info-68");
    expect(allyInfo.getByText("Venta aliado ignorada")).toBeInTheDocument();
    expect(
      allyInfo.getByText(`Monto ignorado: ${formatMXN(400)}`),
    ).toBeInTheDocument();
    expect(
      allyInfo.getByText(
        `${formatMXN(1300)} − ${formatMXN(400)} = ${formatMXN(900)}`,
      ),
    ).toBeInTheDocument();
    expect(allyInfo.getByTitle("Casilleros")).toHaveTextContent("8");
    expect(allyInfo.getByTitle("Piezas")).toHaveTextContent("10");
  });

  it("muestra la fórmula completa del costo de operación con los valores reales usados", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    const header = openTooltip("header-costo-operacion");
    expect(
      header.getByText("Costo de operación de la remesa"),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("header-costo-operacion-trigger"));

    const operatingInfo = openTooltip("operating-cost-info-68");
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

  it("muestra las fórmulas reales de merma, inventario, costo total y utilidad", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    const merma = openTooltip("merma-info-68");
    expect(merma.getByText("Merma total de la remesa")).toBeInTheDocument();
    expect(merma.getByText("Participación de merma:")).toBeInTheDocument();
    expect(merma.getByText("= 10.00%")).toBeInTheDocument();
    expect(
      merma.getByText(`${formatMXN(600)} × 10.00% = ${formatMXN(60)}`),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("merma-info-68-trigger"));

    const inventory = openTooltip("remaining-info-68");
    expect(
      inventory.getByText("Inventario restante de la remesa"),
    ).toBeInTheDocument();
    expect(
      inventory.getByText(
        `${formatMXN(600)} − ${formatMXN(450)} − ${formatMXN(60)} = ${formatMXN(90)}`,
      ),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("remaining-info-68-trigger"));

    const total = openTooltip("total-cost-info-68");
    expect(total.getByText("Costo total de la remesa")).toBeInTheDocument();
    expect(
      total.getByText(
        `${formatMXN(450)} + ${formatMXN(60)} + ${formatMXN(180)} = ${formatMXN(690)}`,
      ),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("total-cost-info-68-trigger"));

    const profit = openTooltip("profit-info-68");
    expect(
      profit.getByText("Utilidad o pérdida de la remesa"),
    ).toBeInTheDocument();
    expect(
      profit.getByText(
        `${formatMXN(900)} − ${formatMXN(690)} = ${formatMXN(210)}`,
      ),
    ).toBeInTheDocument();
  });

  it("muestra las fórmulas por kilo, aves y aliado en pollo vivo", () => {
    render(
      <ProfitBatchTable
        report={chickenGrossProfitReport}
        unitType="LIVE_CHICKEN"
      />,
    );

    expect(screen.getAllByText(/60/).length).toBeGreaterThan(0);
    expect(screen.getAllByText("aves").length).toBeGreaterThan(0);
    expect(screen.getByText(formatMXN(1290))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(10))).toBeInTheDocument();

    const primary = openTooltip("primary-cost-info-71");
    expect(
      primary.getByText(
        `Costo primario de la remesa: ${formatMXN(2000)} − ${formatMXN(900)} = ${formatMXN(1100)}`,
      ),
    ).toBeInTheDocument();
    expect(
      primary.getByText("Participación vendida: 120 kg ÷ 200 kg = 60.00%"),
    ).toBeInTheDocument();
    expect(
      primary.getByText(`${formatMXN(1100)} × 60.00% = ${formatMXN(660)}`),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("primary-cost-info-71-trigger"));

    const merma = openTooltip("merma-info-71");
    expect(merma.getByText("10 aves · 20 kg")).toBeInTheDocument();
    expect(
      merma.getByText("Participación de merma: 20 kg ÷ 200 kg = 10.00%"),
    ).toBeInTheDocument();
    expect(
      merma.getByText(`${formatMXN(1100)} × 10.00% = ${formatMXN(110)}`),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("merma-info-71-trigger"));

    const allyInfo = openTooltip("ally-info-71");
    expect(allyInfo.getByText("Venta aliado ignorada")).toBeInTheDocument();
    expect(
      allyInfo.getByText(`Monto ignorado: ${formatMXN(900)}`),
    ).toBeInTheDocument();
    expect(allyInfo.getByText("20 aves")).toBeInTheDocument();
    expect(allyInfo.getByText("Peso aliado: 40 kg")).toBeInTheDocument();
    expect(
      allyInfo.getByText(
        `${formatMXN(2200)} − ${formatMXN(900)} = ${formatMXN(1300)}`,
      ),
    ).toBeInTheDocument();
  });

  it("usa aves y no iconos de huevo cuando pollo vivo no tiene pesos registrados", () => {
    render(
      <ProfitBatchTable
        report={{
          ...chickenGrossProfitReport,
          batchDetails: [
            {
              ...chickenGrossProfitReport.batchDetails[0],
              initialWeight: null,
              soldWeight: null,
              adjustedWeight: null,
            },
          ],
        }}
        unitType="LIVE_CHICKEN"
      />,
    );

    const primary = openTooltip("primary-cost-info-71");
    expect(
      primary.getByText("Participación vendida: 60 aves ÷ 100 aves = 60.00%"),
    ).toBeInTheDocument();
    expect(
      primary.getByText(`${formatMXN(1100)} × 60.00% = ${formatMXN(660)}`),
    ).toBeInTheDocument();
    expect(primary.queryByTitle("Cajas")).not.toBeInTheDocument();
    expect(primary.queryByTitle("Piezas")).not.toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("primary-cost-info-71-trigger"));

    const merma = openTooltip("merma-info-71");
    expect(
      merma.getByText("Participación de merma: 10 aves ÷ 100 aves = 10.00%"),
    ).toBeInTheDocument();
    expect(
      merma.getByText(`${formatMXN(1100)} × 10.00% = ${formatMXN(110)}`),
    ).toBeInTheDocument();
  });

  it("evita fórmulas con cero cuando falta un peso parcial en pollo vivo", () => {
    render(
      <ProfitBatchTable
        report={{
          ...chickenGrossProfitReport,
          batchDetails: [
            {
              ...chickenGrossProfitReport.batchDetails[0],
              soldWeight: null,
              adjustedWeight: null,
            },
          ],
        }}
        unitType="LIVE_CHICKEN"
      />,
    );

    const primary = openTooltip("primary-cost-info-71");
    expect(
      primary.getByText("Participación vendida: 60 aves ÷ 100 aves = 60.00%"),
    ).toBeInTheDocument();
    expect(
      primary.getByText(`${formatMXN(1100)} × 60.00% = ${formatMXN(660)}`),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("primary-cost-info-71-trigger"));

    const merma = openTooltip("merma-info-71");
    expect(
      merma.getByText("Participación de merma: 10 aves ÷ 100 aves = 10.00%"),
    ).toBeInTheDocument();
    expect(
      merma.getByText(`${formatMXN(1100)} × 10.00% = ${formatMXN(110)}`),
    ).toBeInTheDocument();
  });

  it("explica cuando el periodo anterior no tuvo ventas reales sin dividir entre cero", () => {
    render(
      <ProfitBatchTable
        report={{
          ...eggGrossProfitReport,
          previousPeriodRealSales: 0,
          operatingRate: 0,
          totalOperatingCost: 0,
          totalProfitOrLoss: 390,
          batchDetails: [
            {
              ...eggGrossProfitReport.batchDetails[0],
              operatingCost: 0,
              totalCost: 510,
              profitOrLoss: 390,
            },
          ],
        }}
        unitType="EGG"
      />,
    );

    const operatingInfo = openTooltip("operating-cost-info-68");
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
