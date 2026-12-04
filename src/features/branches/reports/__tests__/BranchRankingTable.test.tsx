import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { BranchRankingTable } from "../components/BranchRankingTable";
import type { RankingSort } from "../components/BranchRankingTable";
import type { BranchRankingRow } from "../utils/consolidatedMetrics";

const row = (
  branchId: number,
  branchName: string,
  overrides: Partial<BranchRankingRow> = {},
): BranchRankingRow => ({
  branchId,
  branchName,
  totalSales: 1000,
  chickenSales: 800,
  totalTickets: 10,
  realTickets: 8,
  avgTicket: 125,
  totalSlaughtered: 20,
  mermaQuantity: 1.5,
  totalChickenTickets: 6,
  ticketsWithComplements: 3,
  attachRate: 50,
  daysWithReport: 7,
  chickenShare: 60,
  chickenSalesDelta: 10,
  missingDays: 0,
  expectedKg: null,
  expectedReportedKg: null,
  expectedVariancePct: null,
  expectedLoaded: true,
  salesWithoutWeight: 0,
  salesWithoutReportedKg: 0,
  expectedBirdsSold: 120,
  expectedAvgChickenWeight: 1.85,
  expectedMoney: 1000,
  expectedComparableMoney: 1000,
  expectedReportedMoney: 1000,
  expectedTotalReportedMoney: 1000,
  expectedMoneyDifference: 0,
  expectedEffectivePrice: 50,
  expectedComparableDays: 7,
  expectedSalesWithoutReportedMoney: 0,
  referenceProductBarcode: "REF",
  referencePriceMissing: false,
  ...overrides,
});

const defaultSort = { key: "chickenSales", direction: "desc" } as const;

const table = () => within(screen.getByTestId("ranking-table"));
const cards = () => within(screen.getByTestId("ranking-cards"));

const renderTable = (
  rows: BranchRankingRow[] = [row(1, "Sucursal Centro")],
  overrides: {
    sort?: RankingSort;
    onSortChange?: (sort: RankingSort) => void;
    onSelectBranch?: (branchId: number, branchName: string) => void;
    expectedError?: boolean;
  } = {},
) =>
  render(
    <BranchRankingTable
      rows={rows}
      expectedDays={7}
      onSelectBranch={overrides.onSelectBranch ?? vi.fn()}
      sort={overrides.sort ?? defaultSort}
      onSortChange={overrides.onSortChange ?? vi.fn()}
      expectedError={overrides.expectedError}
    />,
  );

describe("BranchRankingTable", () => {
  it("renders branch rows, coverage and the new column labels", () => {
    renderTable([
      row(1, "Sucursal Centro"),
      row(2, "Sucursal Norte", { daysWithReport: 4, missingDays: 3 }),
    ]);

    expect(table().getByText("Sucursal Centro")).toBeTruthy();
    expect(table().getByText("Sucursal Norte")).toBeTruthy();
    expect(table().getByText("4/7 días")).toBeTruthy();
    expect(
      table().getByRole("columnheader", { name: /Venta de pollo/ }),
    ).toBeTruthy();
    expect(table().getByText(/Pollo benef\. \(pzas\)/)).toBeTruthy();
    expect(table().getByText(/Cumplimiento kg/)).toBeTruthy();
    expect(table().getByText(/Merma total \(kg\)/)).toBeTruthy();
    expect(table().queryByText(/Ticket promedio/)).toBeNull();
    expect(cards().queryByText(/Ticket promedio/)).toBeNull();
  });

  it("shows chicken sales instead of total sales", () => {
    renderTable([
      row(1, "Sucursal Centro", { totalSales: 1000, chickenSales: 800 }),
    ]);

    expect(table().getByText("$800.00")).toBeTruthy();
    expect(table().queryByText("$1,000.00")).toBeNull();
    expect(
      table().queryByRole("columnheader", { name: /Venta real/ }),
    ).toBeNull();
    expect(cards().getByText("$800.00")).toBeTruthy();
    expect(cards().queryByText("$1,000.00")).toBeNull();
  });

  it("calls onSelectBranch when a table row is clicked", () => {
    const onSelectBranch = vi.fn();
    renderTable([row(7, "Sucursal Centro")], { onSelectBranch });

    fireEvent.click(table().getByText("Sucursal Centro"));

    expect(onSelectBranch).toHaveBeenCalledWith(7, "Sucursal Centro");
  });

  it("notifies sort changes when the chicken sales header is clicked", () => {
    const onSortChange = vi.fn();
    renderTable([row(1, "Sucursal Centro")], { onSortChange });

    fireEvent.click(
      table().getByRole("columnheader", { name: /Venta de pollo/ }),
    );

    expect(onSortChange).toHaveBeenCalledWith({
      key: "chickenSales",
      direction: "asc",
    });
  });

  it("notifies sort changes for the remaining sortable headers", () => {
    const onSortChange = vi.fn();
    renderTable([row(1, "Sucursal Centro")], { onSortChange });

    fireEvent.click(table().getByText(/Pollo benef\. \(pzas\)/));
    expect(onSortChange).toHaveBeenCalledWith({
      key: "totalSlaughtered",
      direction: "desc",
    });

    fireEvent.click(table().getByText(/Merma total \(kg\)/));
    expect(onSortChange).toHaveBeenCalledWith({
      key: "mermaQuantity",
      direction: "desc",
    });

    fireEvent.click(table().getByText(/Cobertura/));
    expect(onSortChange).toHaveBeenCalledWith({
      key: "daysWithReport",
      direction: "desc",
    });
  });

  it("opens the branch detail with the keyboard", () => {
    const onSelectBranch = vi.fn();
    renderTable([row(5, "Sucursal Poniente")], { onSelectBranch });

    const rowElement = table().getByText("Sucursal Poniente").closest("tr");
    expect(rowElement).not.toBeNull();

    fireEvent.keyDown(rowElement as HTMLTableRowElement, { key: "Enter" });
    expect(onSelectBranch).toHaveBeenCalledWith(5, "Sucursal Poniente");

    fireEvent.keyDown(rowElement as HTMLTableRowElement, { key: " " });
    expect(onSelectBranch).toHaveBeenCalledTimes(2);
  });

  it("sorts by the expected sales compliance", () => {
    const onSortChange = vi.fn();
    renderTable([row(1, "Sucursal Centro")], { onSortChange });

    fireEvent.click(table().getByText(/Cumplimiento kg/));

    expect(onSortChange).toHaveBeenCalledWith({
      key: "expectedVariancePct",
      direction: "desc",
    });
  });

  it("shows the reported and expected kg for a branch", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
      }),
    ]);

    expect(table().getByText(/1,050 vendidos/)).toBeTruthy();
    expect(table().getByText(/1,000 esperados/)).toBeTruthy();
    expect(table().getByText("105.0%")).toBeTruthy();
  });

  it("marks a branch for review when days are missing", () => {
    renderTable([
      row(1, "Sucursal Centro", { daysWithReport: 4, missingDays: 3 }),
    ]);

    expect(table().getByText("Revisar")).toBeTruthy();
  });

  it("marks a branch for review when the variance is high", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1150,
        expectedVariancePct: 15,
      }),
    ]);

    expect(table().getByText("Revisar")).toBeTruthy();
  });

  it("does not mark a healthy branch for review", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1020,
        expectedVariancePct: 2,
      }),
    ]);

    expect(table().queryByText("Revisar")).toBeNull();
  });

  it("shows a loading label instead of a review flag while expected data loads", () => {
    renderTable([row(1, "Sucursal Centro", { expectedLoaded: false })]);

    expect(table().getByText("Cargando kilos esperados")).toBeTruthy();
    expect(table().queryByText("Revisar")).toBeNull();
  });

  it("renders the branch cards for small screens", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
      }),
    ]);

    expect(cards().getAllByText("Sucursal Centro").length).toBeGreaterThan(0);
    expect(cards().getByText(/1,050 vendidos/)).toBeTruthy();
    expect(cards().getByText("7/7 días")).toBeTruthy();
  });

  it("shows the money comparison before kg compliance in the card", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
      }),
    ]);

    const money = cards().getByText("Venta mínima vs registrada");
    const kg = cards().getByText("Cumplimiento kg");

    expect(
      money.compareDocumentPosition(kg) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(cards().getAllByText(/Mín\. comp\./).length).toBe(1);
  });

  it("opens the branch detail from a card", () => {
    const onSelectBranch = vi.fn();
    renderTable([row(3, "Sucursal Sur")], { onSelectBranch });

    fireEvent.click(cards().getByText("Sucursal Sur"));

    expect(onSelectBranch).toHaveBeenCalledWith(3, "Sucursal Sur");
  });

  it("opens the branch detail from a card with the keyboard", () => {
    const onSelectBranch = vi.fn();
    renderTable([row(4, "Sucursal Oriente")], { onSelectBranch });

    const card = cards().getByRole("button", {
      name: "Ver detalle de Sucursal Oriente",
    });
    fireEvent.keyDown(card, { key: "Enter" });

    expect(onSelectBranch).toHaveBeenCalledWith(4, "Sucursal Oriente");
  });

  it("changes the sort key and direction from the mobile controls", () => {
    const onSortChange = vi.fn();
    renderTable([row(1, "Sucursal Centro")], { onSortChange });

    fireEvent.change(screen.getByLabelText("Ordenar por"), {
      target: { value: "expectedVariancePct" },
    });
    expect(onSortChange).toHaveBeenCalledWith({
      key: "expectedVariancePct",
      direction: "desc",
    });

    fireEvent.click(screen.getByText("Mayor a menor"));
    expect(onSortChange).toHaveBeenCalledWith({
      key: "chickenSales",
      direction: "asc",
    });
  });

  it("toggles the mobile direction back from ascending", () => {
    const onSortChange = vi.fn();
    renderTable([row(1, "Sucursal Centro")], {
      onSortChange,
      sort: { key: "chickenSales", direction: "asc" },
    });

    fireEvent.click(screen.getByText("Menor a mayor"));

    expect(onSortChange).toHaveBeenCalledWith({
      key: "chickenSales",
      direction: "desc",
    });
  });

  it("shows the money minimum and registered money in the table", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
        expectedMoney: 45000,
        expectedComparableMoney: 45000,
        expectedReportedMoney: 46000,
        expectedTotalReportedMoney: 46000,
        expectedMoneyDifference: 1000,
      }),
    ]);

    expect(
      table().getByText(/Mín\. comp\. \$45,000 · Comp\. \$46,000/),
    ).toBeTruthy();
  });

  it("flags a branch below the money minimum", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1000,
        expectedVariancePct: 0,
        expectedMoney: 1000,
        expectedReportedMoney: 900,
        expectedTotalReportedMoney: 900,
        expectedMoneyDifference: -100,
      }),
    ]);

    expect(table().getByText("Revisar")).toBeTruthy();
    expect(
      table().getByTitle("Venta registrada por debajo del mínimo."),
    ).toBeTruthy();
  });

  it("shows a missing reference label when the branch has no product", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
        expectedMoney: null,
        expectedReportedMoney: null,
        expectedTotalReportedMoney: null,
        expectedMoneyDifference: null,
        expectedEffectivePrice: null,
        expectedComparableDays: 0,
        expectedSalesWithoutReportedMoney: 0,
        referenceProductBarcode: null,
        referencePriceMissing: true,
      }),
    ]);

    expect(table().getByText("Sin producto de referencia")).toBeTruthy();
    expect(cards().getByText("Sin producto de referencia")).toBeTruthy();
    expect(table().getByText("Revisar")).toBeTruthy();
  });

  it("offers the expected calculation on hover", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 15.5,
        expectedReportedKg: 15.5,
        expectedVariancePct: 0,
        expectedMoney: 775,
        expectedComparableMoney: 775,
        expectedReportedMoney: 775,
        expectedMoneyDifference: 0,
        expectedBirdsSold: 10,
        expectedAvgChickenWeight: 1.8,
      }),
    ]);

    fireEvent.mouseEnter(
      table().getAllByLabelText(/Ver cálculo de la venta esperada/)[0],
    );

    const tooltip = screen.getByRole("tooltip");
    expect(within(tooltip).getByText("Sucursal Centro")).toBeTruthy();
    expect(
      within(tooltip).getByText(/Mínimo comparable: \$775\.00/),
    ).toBeTruthy();
    expect(
      within(tooltip).getByText(
        "Suma de kg esperados × precio de cada día con precio y monto registrado.",
      ),
    ).toBeTruthy();
    expect(
      within(tooltip)
        .getByText("Mínimo en dinero")
        .compareDocumentPosition(within(tooltip).getByText("Kilos esperados")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("shows partial missing warnings in the ranking calculation", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
        expectedMoney: 1000,
        expectedComparableMoney: 1000,
        expectedReportedMoney: 1000,
        expectedMoneyDifference: 0,
        expectedEffectivePrice: 55,
        expectedSalesWithoutReportedMoney: 1,
        referencePriceMissing: true,
      }),
    ]);

    fireEvent.mouseEnter(
      table().getAllByLabelText(/Ver cálculo de la venta esperada/)[0],
    );

    expect(
      screen.getByText("Falta precio de referencia en uno o más días."),
    ).toBeTruthy();
    expect(
      screen.getByText("Falta monto registrado en una o más ventas."),
    ).toBeTruthy();
  });

  it("does not flag a mixed comparable day as below the minimum", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1000,
        expectedVariancePct: 0,
        expectedMoney: 2000,
        expectedComparableMoney: 1000,
        expectedReportedMoney: 1000,
        expectedTotalReportedMoney: 1000,
        expectedMoneyDifference: 0,
        expectedSalesWithoutReportedMoney: 1,
      }),
    ]);

    expect(
      table().getByText(/Mín\. comp\. \$1,000 · Comp\. \$1,000/),
    ).toBeTruthy();
    expect(table().getByText("Revisar")).toBeTruthy();
    expect(table().getByTitle("1 venta sin monto registrado.")).toBeTruthy();
    expect(
      table().queryByText("Venta registrada por debajo del mínimo."),
    ).toBeNull();
  });

  it("shows a missing amount label when the price exists but the amount is missing", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
        expectedMoney: 1000,
        expectedReportedMoney: null,
        expectedTotalReportedMoney: null,
        expectedMoneyDifference: null,
        expectedSalesWithoutReportedMoney: 1,
        referenceProductBarcode: "REF",
        referencePriceMissing: false,
      }),
    ]);

    expect(table().getByText("Sin monto registrado")).toBeTruthy();
    expect(table().getByText("Revisar")).toBeTruthy();
    expect(table().getByTitle("1 venta sin monto registrado.")).toBeTruthy();
  });

  it("shows a missing price label when the product has no price", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
        expectedMoney: null,
        expectedReportedMoney: null,
        expectedTotalReportedMoney: null,
        expectedMoneyDifference: null,
        expectedEffectivePrice: null,
        expectedComparableDays: 0,
        expectedSalesWithoutReportedMoney: 0,
        referenceProductBarcode: "REF",
        referencePriceMissing: true,
      }),
    ]);

    expect(table().getByText("Sin precio de referencia")).toBeTruthy();
    expect(cards().getByText("Sin precio de referencia")).toBeTruthy();
    expect(table().getByText("Revisar")).toBeTruthy();
  });

  it("shows the money comparison in the mobile card", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
        expectedMoney: 45000,
        expectedComparableMoney: 45000,
        expectedReportedMoney: 46000,
        expectedMoneyDifference: 1000,
      }),
    ]);

    expect(cards().getByText(/Mín\. comp\. \$45,000\.00/)).toBeTruthy();
    expect(cards().getByText(/Comp\. \$46,000\.00/)).toBeTruthy();
    expect(cards().getByText(/Diferencia \$1,000\.00/)).toBeTruthy();
  });

  it("shows the expected sales error instead of loading forever", () => {
    renderTable(
      [
        row(1, "Sucursal Centro", {
          expectedLoaded: false,
          expectedKg: null,
          expectedReportedKg: null,
          expectedVariancePct: null,
          expectedMoney: null,
          expectedComparableMoney: null,
          expectedReportedMoney: null,
          expectedTotalReportedMoney: null,
          expectedMoneyDifference: null,
          expectedEffectivePrice: null,
          expectedComparableDays: 0,
          expectedSalesWithoutReportedMoney: 0,
          referenceProductBarcode: null,
          referencePriceMissing: false,
        }),
      ],
      { expectedError: true },
    );

    expect(
      table().getByText("No se pudo cargar la venta esperada"),
    ).toBeTruthy();
    expect(table().queryByText("Cargando kilos esperados")).toBeNull();
    expect(table().queryByText("Revisar")).toBeNull();
  });
});
