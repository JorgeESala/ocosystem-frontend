import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProfitBatchTable } from "../components/ProfitBatchTable";
import { chickenGrossProfitReport, eggGrossProfitReport } from "./fixtures";
import { formatHumanDate } from "@/utils/date.utils";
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
      screen.queryByRole("columnheader", { name: /CEDIS/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("columnheader", { name: /^Entrada/ }),
    ).not.toBeInTheDocument();

    expect(
      screen.queryByRole("columnheader", { name: /Costo proporcional/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("columnheader", { name: /Margen de contribución/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole("columnheader", { name: /Ventas en rango/i }),
    ).not.toBeInTheDocument();

    expect(screen.getByText(formatMXN(300))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(60))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(240))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(900))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(540))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(360))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(180))).toBeInTheDocument();
  });

  it("combina folio y fecha de entrada y quita la columna CEDIS para ahorrar espacio", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    expect(screen.getAllByRole("columnheader")).toHaveLength(9);
    expect(screen.queryByText("Carrillo Puerto")).not.toBeInTheDocument();

    const remesaButton = screen.getByRole("button", { name: "#68" });
    const remesaCell = remesaButton.closest("td");
    expect(remesaCell).not.toBeNull();
    expect(
      within(remesaCell as HTMLElement).getByText(
        formatHumanDate("2026-12-10", "short"),
      ),
    ).toBeInTheDocument();
    expect(
      within(remesaCell as HTMLElement).getByText("Fecha de entrada:"),
    ).toHaveClass("sr-only");

    const header = openTooltip("header-remesa");
    expect(
      header.getByText(/fecha en que la remesa fue registrada/i),
    ).toBeInTheDocument();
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
      header.getByText(`${formatMXN(600)} × 50.00% = ${formatMXN(300)}`),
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
      cell.getByText(`${formatMXN(600)} × 50.00% = ${formatMXN(300)}`),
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
    expect(allyInfo.getByTitle("Casilleros")).toHaveTextContent("6");
    expect(allyInfo.getByTitle("Piezas")).toHaveTextContent("20");
  });

  it("muestra la fórmula completa del costo de operación con la semana anterior a la entrada y los valores reales usados", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    const header = openTooltip("header-costo-operacion");
    expect(
      header.getByText("Costo de operación de la remesa"),
    ).toBeInTheDocument();
    expect(
      header.getByText(/semana calendario anterior \(lun–dom\) a la entrada/),
    ).toBeInTheDocument();
    expect(header.getByText(/hasta 8 semanas/)).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("header-costo-operacion-trigger"));

    const operatingInfo = openTooltip("operating-cost-info-68");
    expect(
      operatingInfo.getByText("Cálculo del costo de operación"),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(
        /Se usa la nómina más el combustible de la semana calendario anterior/,
      ),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(
        `Semana anterior: ${formatHumanDate("2026-11-30", "short")} – ${formatHumanDate("2026-12-06", "short")}`,
      ),
    ).toBeInTheDocument();
    expect(operatingInfo.getByText(/^Nómina:/)).toBeInTheDocument();
    expect(operatingInfo.getByText(/^Combustible:/)).toBeInTheDocument();
    expect(
      operatingInfo.getByText(/^Ventas reales de la semana:/),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(
        `(${formatMXN(10000)} + ${formatMXN(2000)}) ÷ ${formatMXN(60000)} = 20.00%`,
      ),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(`20.00% × ${formatMXN(900)} = ${formatMXN(180)}`),
    ).toBeInTheDocument();
    expect(
      operatingInfo.queryByTestId("operating-cost-fallback-note-68"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByTestId("operating-cost-fallback-marker-68"),
    ).not.toBeInTheDocument();
  });

  it("explica y marca cuando la semana anterior no tuvo ventas y se usó una semana anterior más cercana", () => {
    const fallbackRow = {
      ...eggGrossProfitReport.batchDetails[0],
      batchId: 96,
      previousWeekStart: "2026-11-30",
      previousWeekEnd: "2026-12-06",
      rateWeekStart: "2026-11-23",
      rateWeekEnd: "2026-11-29",
      rateWeekPayroll: 6000,
      rateWeekFuel: 3000,
      rateWeekRealSales: 30000,
      operatingRate: 0.3,
      operatingCost: 270,
      totalCost: 630,
      profitOrLoss: 270,
      operatingRateSource: "EARLIER_WEEK" as const,
    };
    render(
      <ProfitBatchTable
        report={{
          ...eggGrossProfitReport,
          totalOperatingCost: 270,
          totalProfitOrLoss: 270,
          batchDetails: [fallbackRow],
        }}
        unitType="EGG"
      />,
    );

    const marker = screen.getByTestId("operating-cost-fallback-marker-96");
    expect(marker).toHaveTextContent("*");
    expect(marker).toHaveAttribute(
      "aria-label",
      "Se usó una semana anterior por falta de ventas",
    );

    const operatingInfo = openTooltip("operating-cost-info-96");
    const previousWeek = `${formatHumanDate("2026-11-30", "short")} – ${formatHumanDate("2026-12-06", "short")}`;
    const usedWeek = `${formatHumanDate("2026-11-23", "short")} – ${formatHumanDate("2026-11-29", "short")}`;
    const note = operatingInfo.getByTestId("operating-cost-fallback-note-96");
    expect(note.textContent).toContain(
      `La semana anterior a la entrada (${previousWeek}) no tuvo ventas reales. Para no dejar el costo en cero, se usó la semana con ventas más cercana hacia atrás: ${usedWeek}. Se aplica la misma fórmula con la nómina y el combustible de esa semana.`,
    );
    expect(
      operatingInfo.getByText(`Semana usada: ${usedWeek}`),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(
        `(${formatMXN(6000)} + ${formatMXN(3000)}) ÷ ${formatMXN(30000)} = 30.00%`,
      ),
    ).toBeInTheDocument();
    expect(
      operatingInfo.getByText(`30.00% × ${formatMXN(900)} = ${formatMXN(270)}`),
    ).toBeInTheDocument();
  });

  it("explica y marca cuando no hubo ventas reales en la semana anterior ni en las 7 previas", () => {
    const noRateRow = {
      ...eggGrossProfitReport.batchDetails[0],
      batchId: 97,
      rateWeekStart: null,
      rateWeekEnd: null,
      rateWeekPayroll: 0,
      rateWeekFuel: 0,
      rateWeekRealSales: 0,
      operatingRate: 0,
      operatingCost: 0,
      totalCost: 360,
      profitOrLoss: 360,
      operatingRateSource: "NONE" as const,
    };
    render(
      <ProfitBatchTable
        report={{
          ...eggGrossProfitReport,
          totalOperatingCost: 0,
          totalProfitOrLoss: 360,
          batchDetails: [noRateRow],
        }}
        unitType="EGG"
      />,
    );

    const marker = screen.getByTestId("operating-cost-fallback-marker-97");
    expect(marker).toHaveTextContent("*");
    expect(marker).toHaveAttribute(
      "aria-label",
      "Sin ventas reales en las semanas de referencia",
    );

    const operatingInfo = openTooltip("operating-cost-info-97");
    const previousWeek = `${formatHumanDate("2026-11-30", "short")} – ${formatHumanDate("2026-12-06", "short")}`;
    const note = operatingInfo.getByTestId("operating-cost-fallback-note-97");
    expect(note.textContent).toContain(
      `La semana anterior a la entrada (${previousWeek}) y las 7 semanas previas no tuvieron ventas reales; el costo de operación de esta remesa es ${formatMXN(0)}.`,
    );
    expect(screen.queryByText(/÷ \$0\.00/)).not.toBeInTheDocument();
  });

  it("muestra las fórmulas reales de merma, inventario, costo total y utilidad", () => {
    render(<ProfitBatchTable report={eggGrossProfitReport} unitType="EGG" />);

    const merma = openTooltip("merma-info-68");
    expect(merma.getByText("Merma total de la remesa")).toBeInTheDocument();
    expect(
      merma.getByText("Participación de merma (sin aliado):"),
    ).toBeInTheDocument();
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
        `${formatMXN(600)} − ${formatMXN(300)} − ${formatMXN(60)} = ${formatMXN(240)}`,
      ),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("remaining-info-68-trigger"));

    const total = openTooltip("total-cost-info-68");
    expect(total.getByText("Costo total de la remesa")).toBeInTheDocument();
    expect(
      total.getByText(
        `${formatMXN(300)} + ${formatMXN(60)} + ${formatMXN(180)} = ${formatMXN(540)}`,
      ),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("total-cost-info-68-trigger"));

    const profit = openTooltip("profit-info-68");
    expect(
      profit.getByText("Utilidad o pérdida de la remesa"),
    ).toBeInTheDocument();
    expect(
      profit.getByText(
        `${formatMXN(900)} − ${formatMXN(540)} = ${formatMXN(360)}`,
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
    expect(screen.getByText(formatMXN(1180))).toBeInTheDocument();
    expect(screen.getByText(formatMXN(120))).toBeInTheDocument();

    const primary = openTooltip("primary-cost-info-71");
    expect(
      primary.getByText(
        `Costo primario de la remesa: ${formatMXN(2000)} − ${formatMXN(900)} = ${formatMXN(1100)}`,
      ),
    ).toBeInTheDocument();
    expect(
      primary.getByText(
        "Participación real vendida (sin aliado): 80 kg ÷ 160 kg = 50.00%",
      ),
    ).toBeInTheDocument();
    expect(
      primary.getByText(`${formatMXN(1100)} × 50.00% = ${formatMXN(550)}`),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("primary-cost-info-71-trigger"));

    const merma = openTooltip("merma-info-71");
    expect(merma.getByText("10 aves · 16 kg")).toBeInTheDocument();
    expect(
      merma.getByText(
        "Participación de merma (sin aliado): 16 kg ÷ 160 kg = 10.00%",
      ),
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
          totalMermaCost: 137.5,
          totalProfitOrLoss: 92.5,
          batchDetails: [
            {
              ...chickenGrossProfitReport.batchDetails[0],
              initialWeight: null,
              soldWeight: null,
              adjustedWeight: null,
              mermaCost: 137.5,
              remainingInventoryValue: 412.5,
              totalCost: 1207.5,
              profitOrLoss: 92.5,
            },
          ],
        }}
        unitType="LIVE_CHICKEN"
      />,
    );

    const primary = openTooltip("primary-cost-info-71");
    expect(
      primary.getByText(
        "Participación real vendida (sin aliado): 40 aves ÷ 80 aves = 50.00%",
      ),
    ).toBeInTheDocument();
    expect(
      primary.getByText(`${formatMXN(1100)} × 50.00% = ${formatMXN(550)}`),
    ).toBeInTheDocument();
    expect(primary.queryByTitle("Cajas")).not.toBeInTheDocument();
    expect(primary.queryByTitle("Piezas")).not.toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("primary-cost-info-71-trigger"));

    const merma = openTooltip("merma-info-71");
    expect(
      merma.getByText(
        "Participación de merma (sin aliado): 10 aves ÷ 80 aves = 12.50%",
      ),
    ).toBeInTheDocument();
    expect(
      merma.getByText(`${formatMXN(1100)} × 12.50% = ${formatMXN(137.5)}`),
    ).toBeInTheDocument();
  });

  it("evita fórmulas con cero cuando falta un peso parcial en pollo vivo", () => {
    render(
      <ProfitBatchTable
        report={{
          ...chickenGrossProfitReport,
          totalMermaCost: 137.5,
          totalProfitOrLoss: 92.5,
          batchDetails: [
            {
              ...chickenGrossProfitReport.batchDetails[0],
              soldWeight: null,
              adjustedWeight: null,
              mermaCost: 137.5,
              remainingInventoryValue: 412.5,
              totalCost: 1207.5,
              profitOrLoss: 92.5,
            },
          ],
        }}
        unitType="LIVE_CHICKEN"
      />,
    );

    const primary = openTooltip("primary-cost-info-71");
    expect(
      primary.getByText(
        "Participación real vendida (sin aliado): 40 aves ÷ 80 aves = 50.00%",
      ),
    ).toBeInTheDocument();
    expect(
      primary.getByText(`${formatMXN(1100)} × 50.00% = ${formatMXN(550)}`),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("primary-cost-info-71-trigger"));

    const merma = openTooltip("merma-info-71");
    expect(
      merma.getByText(
        "Participación de merma (sin aliado): 10 aves ÷ 80 aves = 12.50%",
      ),
    ).toBeInTheDocument();
    expect(
      merma.getByText(`${formatMXN(1100)} × 12.50% = ${formatMXN(137.5)}`),
    ).toBeInTheDocument();
  });

  it("muestra utilidad cero cuando solo hay venta del aliado y aún no hay ventas reales", () => {
    const allyOnly = {
      ...eggGrossProfitReport.batchDetails[0],
      batchId: 78,
      totalPaid: 22000,
      allySalesAmount: 11000,
      allyQuantity: 20,
      primaryCost: 11000,
      initialQuantity: 100,
      soldQuantity: 20,
      primarySoldCost: 0,
      adjustedQuantity: 0,
      mermaCost: 0,
      remainingInventoryValue: 11000,
      realSales: 0,
      operatingCost: 0,
      totalCost: 0,
      profitOrLoss: 0,
    };
    render(
      <ProfitBatchTable
        report={{
          ...eggGrossProfitReport,
          totalSales: 0,
          totalPrimaryCost: 0,
          totalMermaCost: 0,
          totalOperatingCost: 0,
          totalProfitOrLoss: 0,
          batchDetails: [allyOnly],
        }}
        unitType="EGG"
      />,
    );

    const profit = openTooltip("profit-info-78");
    expect(
      profit.getByText(`${formatMXN(0)} − ${formatMXN(0)} = ${formatMXN(0)}`),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("profit-info-78-trigger"));

    const primary = openTooltip("primary-cost-info-78");
    expect(
      primary.getByText(
        `Costo primario de la remesa: ${formatMXN(22000)} − ${formatMXN(11000)} = ${formatMXN(11000)}`,
      ),
    ).toBeInTheDocument();
    expect(
      primary.getByText(`${formatMXN(11000)} × 0.00% = ${formatMXN(0)}`),
    ).toBeInTheDocument();
  });

  it("conserva las fórmulas y etiquetas originales en una remesa sin aliado", () => {
    const row = {
      ...eggGrossProfitReport.batchDetails[0],
      batchId: 80,
      totalPaid: 1000,
      allySalesAmount: 0,
      allyQuantity: 0,
      allyWeight: 0,
      primaryCost: 1000,
      soldQuantity: 600,
      primarySoldCost: 600,
      adjustedQuantity: 80,
      mermaCost: 80,
      remainingInventoryValue: 320,
      realSales: 1200,
      operatingCost: 240,
      totalCost: 920,
      profitOrLoss: 280,
    };
    render(
      <ProfitBatchTable
        report={{
          ...eggGrossProfitReport,
          totalSales: 1200,
          totalPrimaryCost: 600,
          totalMermaCost: 80,
          totalOperatingCost: 240,
          totalProfitOrLoss: 280,
          batchDetails: [row],
        }}
        unitType="EGG"
      />,
    );

    const primary = openTooltip("primary-cost-info-80");
    expect(primary.getByText("Participación vendida:")).toBeInTheDocument();
    expect(primary.getByText("= 60.00%")).toBeInTheDocument();
    expect(primary.queryByText(/sin aliado/)).not.toBeInTheDocument();
    expect(
      primary.getByText(`${formatMXN(1000)} × 60.00% = ${formatMXN(600)}`),
    ).toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("primary-cost-info-80-trigger"));

    const merma = openTooltip("merma-info-80");
    expect(merma.getByText("Participación de merma:")).toBeInTheDocument();
    expect(merma.getByText("= 8.00%")).toBeInTheDocument();
    expect(merma.queryByText(/sin aliado/)).not.toBeInTheDocument();
    expect(
      merma.getByText(`${formatMXN(1000)} × 8.00% = ${formatMXN(80)}`),
    ).toBeInTheDocument();
  });

  it("no muestra una fórmula contradictoria cuando todo se vendió al aliado y no hay base disponible", () => {
    const allAlly = {
      ...eggGrossProfitReport.batchDetails[0],
      batchId: 79,
      totalPaid: 22000,
      allySalesAmount: 11000,
      allyQuantity: 100,
      primaryCost: 11000,
      initialQuantity: 100,
      soldQuantity: 100,
      primarySoldCost: 0,
      adjustedQuantity: 10,
      mermaCost: 0,
      remainingInventoryValue: 11000,
      realSales: 0,
      operatingCost: 0,
      totalCost: 0,
      profitOrLoss: 0,
    };
    render(
      <ProfitBatchTable
        report={{
          ...eggGrossProfitReport,
          totalSales: 0,
          totalPrimaryCost: 0,
          totalMermaCost: 0,
          totalOperatingCost: 0,
          totalProfitOrLoss: 0,
          batchDetails: [allAlly],
        }}
        unitType="EGG"
      />,
    );

    const primary = openTooltip("primary-cost-info-79");
    expect(
      primary.getByText(
        "Participación real vendida (sin aliado): sin cantidad inicial para calcular.",
      ),
    ).toBeInTheDocument();
    expect(
      primary.queryByText(`${formatMXN(11000)} × 0.00% = ${formatMXN(0)}`),
    ).not.toBeInTheDocument();
    fireEvent.mouseLeave(screen.getByTestId("primary-cost-info-79-trigger"));

    const merma = openTooltip("merma-info-79");
    expect(
      merma.getByText(
        "Participación de merma (sin aliado): sin cantidad inicial para calcular.",
      ),
    ).toBeInTheDocument();
    expect(
      merma.queryByText(`${formatMXN(11000)} × 0.00% = ${formatMXN(0)}`),
    ).not.toBeInTheDocument();
  });

  it("evita NaN en pollo vivo cuando el aliado tiene todo el peso disponible", () => {
    const row = {
      ...chickenGrossProfitReport.batchDetails[0],
      batchId: 72,
      allyQuantity: 100,
      allyWeight: 200,
      primarySoldCost: 0,
      adjustedWeight: 20,
      mermaCost: 0,
      remainingInventoryValue: 1100,
      totalCost: 0,
      profitOrLoss: 1300,
    };
    render(
      <ProfitBatchTable
        report={{
          ...chickenGrossProfitReport,
          totalPrimaryCost: 0,
          totalMermaCost: 0,
          totalProfitOrLoss: 1300,
          batchDetails: [row],
        }}
        unitType="LIVE_CHICKEN"
      />,
    );

    const primary = openTooltip("primary-cost-info-72");
    expect(
      primary.getByText(
        "Participación real vendida (sin aliado): sin cantidad inicial para calcular.",
      ),
    ).toBeInTheDocument();
    expect(primary.queryByText(/NaN/)).not.toBeInTheDocument();
    expect(
      primary.queryByText(`${formatMXN(1100)} × 0.00% = ${formatMXN(0)}`),
    ).not.toBeInTheDocument();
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
