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
    expectedDays?: number;
    onRetryExpected?: () => void;
    onConfigureReference?: () => void;
  } = {},
) =>
  render(
    <BranchRankingTable
      rows={rows}
      expectedDays={overrides.expectedDays ?? 7}
      onSelectBranch={overrides.onSelectBranch ?? vi.fn()}
      sort={overrides.sort ?? defaultSort}
      onSortChange={overrides.onSortChange ?? vi.fn()}
      expectedError={overrides.expectedError}
      onRetryExpected={overrides.onRetryExpected}
      onConfigureReference={overrides.onConfigureReference}
    />,
  );

describe("BranchRankingTable", () => {
  it("renders branch rows, coverage and the summary column labels", () => {
    renderTable([
      row(1, "Sucursal Centro"),
      row(2, "Sucursal Norte", { daysWithReport: 4, missingDays: 3 }),
    ]);

    expect(
      screen.getByRole("heading", {
        name: "Resumen de sucursales (solo pollo)",
      }),
    ).toBeTruthy();
    expect(table().getByText("Sucursal Centro")).toBeTruthy();
    expect(table().getByText("Sucursal Norte")).toBeTruthy();
    expect(table().getByText("4/7 días")).toBeTruthy();
    expect(
      table().getByRole("columnheader", { name: /Venta de pollo/ }),
    ).toBeTruthy();
    expect(table().getByText(/Pollo benef\. \(pzas\)/)).toBeTruthy();
    expect(table().getByText(/Cumplimiento kg/)).toBeTruthy();
    expect(
      table().getByRole("columnheader", { name: "Mín. comp." }),
    ).toBeTruthy();
    expect(
      table().queryByRole("columnheader", { name: "Venta comp." }),
    ).toBeNull();
    expect(
      table().getByRole("columnheader", { name: /Diferencia vs mínimo/ }),
    ).toBeTruthy();
    expect(table().getAllByRole("columnheader")).toHaveLength(8);
    expect(
      table()
        .getAllByRole("columnheader")
        .map((header) => header.textContent?.trim()),
    ).toEqual([
      "Sucursal",
      "Pollo benef. (pzas)",
      "Venta de pollo",
      "Mín. comp.",
      "Diferencia vs mínimo",
      "Cumplimiento kg",
      "Merma total (kg)",
      "Cobertura",
    ]);
    expect(table().getByText(/Merma total \(kg\)/)).toBeTruthy();
    expect(table().queryByText(/Ticket promedio/)).toBeNull();
    expect(cards().queryByText(/Ticket promedio/)).toBeNull();
  });

  it("shows chicken sales instead of total sales", () => {
    renderTable([
      row(1, "Sucursal Centro", { totalSales: 9999, chickenSales: 800 }),
    ]);

    expect(table().getAllByText("$800.00").length).toBeGreaterThan(0);
    expect(table().queryByText("$9,999.00")).toBeNull();
    expect(
      table().queryByRole("columnheader", { name: /Venta real/ }),
    ).toBeNull();
    expect(cards().getByText("$800.00")).toBeTruthy();
    expect(cards().queryByText("$1,000.00")).toBeNull();
  });

  it("puts pollo beneficiado before venta de pollo in the row", () => {
    renderTable([
      row(1, "Sucursal Centro", { totalSlaughtered: 20, chickenSales: 800 }),
    ]);

    const branchRow = table().getByRole("row", {
      name: "Ver detalle de Sucursal Centro",
    });
    const cells = within(branchRow).getAllByRole("cell");

    expect(cells[1].textContent).toContain("20");
    expect(cells[2].textContent).toContain("$800.00");
  });

  it("keeps body cells aligned with the headers", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        totalSlaughtered: 20,
        chickenSales: 800,
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedVariancePct: 5,
        expectedComparableMoney: 45000,
        expectedReportedMoney: 46000,
        expectedMoneyDifference: 1000,
        mermaQuantity: 1.5,
        daysWithReport: 7,
        missingDays: 0,
      }),
    ]);

    const branchRow = table().getByRole("row", {
      name: "Ver detalle de Sucursal Centro",
    });
    const cells = within(branchRow).getAllByRole("cell");

    expect(cells).toHaveLength(8);
    expect(cells[0].textContent).toContain("Sucursal Centro");
    expect(cells[1].textContent).toContain("20");
    expect(cells[2].textContent).toContain("$800.00");
    expect(cells[3].textContent).toContain("$45,000.00");
    expect(cells[4].textContent).toContain("$1,000.00");
    expect(cells[5].textContent).toContain("105.0%");
    expect(cells[6].textContent).toContain("1.5 kg");
    expect(cells[7].textContent).toContain("7/7 días");
  });

  it("orders the mobile sort options like the table", () => {
    renderTable([row(1, "Sucursal Centro")]);

    const select = screen.getByLabelText("Ordenar por") as HTMLSelectElement;

    expect(
      Array.from(select.options).map((option) => option.textContent),
    ).toEqual([
      "Pollo beneficiado",
      "Venta de pollo",
      "Diferencia vs mínimo",
      "Cumplimiento",
      "Merma total",
      "Cobertura",
    ]);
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

    expect(table().getAllByText(/1,050 vendidos/).length).toBeGreaterThan(0);
    expect(table().getAllByText(/1,000 esperados/).length).toBeGreaterThan(0);
    expect(table().getAllByText("105.0%").length).toBeGreaterThan(0);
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

  it("puts pollo beneficiado before venta de pollo in the mobile card", () => {
    renderTable([row(1, "Sucursal Centro")]);

    const card = cards().getByRole("button", {
      name: "Ver detalle de Sucursal Centro",
    });
    const labels = within(card).getAllByText(
      /^(Pollo beneficiado|Venta de pollo)$/,
    );

    expect(labels[0].textContent).toBe("Pollo beneficiado");
    expect(labels[1].textContent).toBe("Venta de pollo");

    const compliance = within(card).getByText("Cumplimiento kg");
    const merma = within(card).getByText("Merma total");
    const coverage = within(card).getByText("Cobertura");

    expect(
      compliance.compareDocumentPosition(merma) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      merma.compareDocumentPosition(coverage) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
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

  it("shows the minimum, comparable sale and difference per branch", () => {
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

    expect(table().getAllByText("$45,000.00").length).toBeGreaterThan(0);
    expect(table().getAllByText(/Comp\. \$46,000\.00/).length).toBeGreaterThan(
      0,
    );
    expect(table().getAllByText("$1,000.00").length).toBeGreaterThan(0);
    expect(
      table().getByLabelText("$45,000.00. Ver cálculo de la venta esperada"),
    ).toBeTruthy();
  });

  it("shows the comparable sale only when it differs from chicken sales", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        chickenSales: 800,
        expectedComparableMoney: 700,
        expectedReportedMoney: 800,
        expectedMoneyDifference: 100,
      }),
      row(2, "Sucursal Norte", {
        chickenSales: 200,
        expectedComparableMoney: 100,
        expectedReportedMoney: 150,
        expectedMoneyDifference: 50,
      }),
    ]);

    expect(table().queryByText(/Comp\. \$800\.00/)).toBeNull();
    expect(table().getByText(/Comp\. \$150\.00/)).toBeTruthy();
    expect(table().getByText(/Comp\. \$950\.00/)).toBeTruthy();
  });

  it("shows a total row with weighted compliance and coverage", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        chickenSales: 800,
        totalSlaughtered: 20,
        mermaQuantity: 1.5,
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedComparableMoney: 45000,
        expectedReportedMoney: 46000,
        expectedMoneyDifference: 1000,
        daysWithReport: 7,
      }),
      row(2, "Sucursal Norte", {
        chickenSales: 200,
        totalSlaughtered: 10,
        mermaQuantity: 0.5,
        expectedKg: 2000,
        expectedReportedKg: 1800,
        expectedComparableMoney: 90000,
        expectedReportedMoney: 85000,
        expectedMoneyDifference: -5000,
        daysWithReport: 6,
        missingDays: 1,
      }),
    ]);

    const total = within(screen.getByTestId("ranking-total-row"));
    const cells = total.getAllByRole("cell");

    expect(cells).toHaveLength(8);
    expect(cells[1].textContent).toContain("30");
    expect(cells[2].textContent).toContain("$1,000.00");
    expect(cells[3].textContent).toContain("$135,000.00");
    expect(cells[4].textContent).toContain("-$4,000.00");
    expect(cells[5].textContent).toContain("95.0%");
    expect(cells[6].textContent).toContain("2 kg");
    expect(cells[7].textContent).toContain("13/14 días");

    expect(total.getByText("Total")).toBeTruthy();
    expect(total.getByText("2 sucursales")).toBeTruthy();
    expect(total.getByText("$1,000.00")).toBeTruthy();
    expect(total.getByText("30")).toBeTruthy();
    expect(total.getByText("2 kg")).toBeTruthy();
    expect(total.getByText("$135,000.00")).toBeTruthy();
    expect(total.getByText(/Comp\. \$131,000\.00/)).toBeTruthy();
    expect(total.getByText("-$4,000.00")).toBeTruthy();
    expect(total.getByText("95.0%")).toBeTruthy();
    expect(total.getByText("-5.0%")).toBeTruthy();
    expect(total.getByText("2,850 vendidos · 3,000 esperados")).toBeTruthy();
    expect(total.getByText("13/14 días")).toBeTruthy();
  });

  it("notes when only some branches have a comparable minimum", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedComparableMoney: 1000,
        expectedReportedMoney: 1200,
        expectedMoneyDifference: 200,
      }),
      row(2, "Sucursal Norte", {
        expectedComparableMoney: null,
        expectedReportedMoney: 5000,
        expectedMoneyDifference: null,
      }),
    ]);

    const total = within(screen.getByTestId("ranking-total-row"));

    expect(
      total.getByText("1 de 2 con mínimo y venta comparables"),
    ).toBeTruthy();
    expect(total.getByText("$1,000.00")).toBeTruthy();
    expect(total.getByText(/Comp\. \$1,200\.00/)).toBeTruthy();
    expect(total.getByText("$200.00")).toBeTruthy();
  });

  it("shows em dashes in the total row without expected data", () => {
    renderTable(
      [
        row(1, "Sucursal Centro", {
          expectedKg: null,
          expectedReportedKg: null,
          expectedVariancePct: null,
          expectedComparableMoney: null,
          expectedReportedMoney: null,
          expectedMoneyDifference: null,
        }),
      ],
      { expectedDays: 0 },
    );

    const total = within(screen.getByTestId("ranking-total-row"));

    expect(total.getAllByText("—").length).toBeGreaterThanOrEqual(5);
    expect(
      total.getByText("0 de 1 con mínimo y venta comparables"),
    ).toBeTruthy();
  });

  it("does not open a branch from the total row", () => {
    const onSelectBranch = vi.fn();
    renderTable([row(1, "Sucursal Centro")], { onSelectBranch });

    const total = within(screen.getByTestId("ranking-total-row"));
    fireEvent.click(total.getByText("Total"));

    const mobileTotal = within(screen.getByTestId("ranking-cards-total"));
    fireEvent.click(mobileTotal.getByText("Total"));

    expect(onSelectBranch).not.toHaveBeenCalled();
  });

  it("sorts by difference from the header", () => {
    const onSortChange = vi.fn();
    renderTable([row(1, "Sucursal Centro")], { onSortChange });

    fireEvent.click(
      table().getByRole("columnheader", { name: /Diferencia vs mínimo/ }),
    );

    expect(onSortChange).toHaveBeenCalledWith({
      key: "expectedMoneyDifference",
      direction: "desc",
    });
  });

  it("keeps null differences last when sorting", () => {
    renderTable(
      [
        row(1, "Sucursal Centro", { expectedMoneyDifference: null }),
        row(2, "Sucursal Norte", { expectedMoneyDifference: -5000 }),
        row(3, "Sucursal Sur", { expectedMoneyDifference: -1000 }),
      ],
      { sort: { key: "expectedMoneyDifference", direction: "asc" } },
    );

    const rows = table().getAllByRole("row");

    expect(rows[1].textContent).toContain("Sucursal Norte");
    expect(rows[2].textContent).toContain("Sucursal Sur");
    expect(rows[3].textContent).toContain("Sucursal Centro");
  });

  it("shows the totals above the mobile cards", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        chickenSales: 800,
        expectedKg: 1000,
        expectedReportedKg: 1050,
        expectedComparableMoney: 45000,
        expectedReportedMoney: 46000,
        expectedMoneyDifference: 1000,
        daysWithReport: 7,
      }),
      row(2, "Sucursal Norte", {
        chickenSales: 200,
        expectedKg: 2000,
        expectedReportedKg: 1800,
        expectedComparableMoney: 90000,
        expectedReportedMoney: 85000,
        expectedMoneyDifference: -5000,
        daysWithReport: 6,
        missingDays: 1,
      }),
    ]);

    const total = within(screen.getByTestId("ranking-cards-total"));
    const labels = total.getAllByText(/^(Pollo beneficiado|Venta de pollo)$/);

    expect(labels[0].textContent).toBe("Pollo beneficiado");
    expect(labels[1].textContent).toBe("Venta de pollo");
    expect(total.getByText("Total")).toBeTruthy();
    expect(total.getByText("2 sucursales")).toBeTruthy();
    expect(total.getByText("95.0%")).toBeTruthy();
    expect(total.getByText("-5.0%")).toBeTruthy();
    expect(total.getByText("2,850 vendidos · 3,000 esperados")).toBeTruthy();
    expect(total.getByText("$135,000.00")).toBeTruthy();
    expect(total.getByText(/Comp\. \$131,000\.00/)).toBeTruthy();
    expect(total.getByText("-$4,000.00")).toBeTruthy();
    expect(total.getByText("13/14 días")).toBeTruthy();
    expect(total.queryByText("Venta comp.")).toBeNull();
  });

  it("does not repeat the comparable sale in the mobile card when it matches", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        chickenSales: 1000,
        expectedKg: 1000,
        expectedReportedKg: 1000,
        expectedVariancePct: 0,
        expectedComparableMoney: 900,
        expectedReportedMoney: 1000,
        expectedMoneyDifference: 100,
      }),
    ]);

    expect(cards().queryByText(/Comp\. \$1,000\.00/)).toBeNull();
    expect(cards().getByText(/Mín\. comp\. \$900\.00/)).toBeTruthy();
  });

  it("does not repeat the comparable sale in the totals when they match", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        chickenSales: 1000,
        expectedKg: 1000,
        expectedReportedKg: 1000,
        expectedVariancePct: 0,
        expectedComparableMoney: 900,
        expectedReportedMoney: 1000,
        expectedMoneyDifference: 100,
      }),
    ]);

    const total = within(screen.getByTestId("ranking-total-row"));
    expect(total.queryByText(/Comp\./)).toBeNull();
    expect(total.getByText("$900.00")).toBeTruthy();
    expect(total.getByText("$100.00")).toBeTruthy();

    const mobileTotal = within(screen.getByTestId("ranking-cards-total"));
    expect(mobileTotal.queryByText(/Comp\./)).toBeNull();
    expect(mobileTotal.getByText("$900.00")).toBeTruthy();
    expect(mobileTotal.getByText("$100.00")).toBeTruthy();
  });

  it("offers reference configuration and expected retry", () => {
    const onConfigureReference = vi.fn();
    const onRetryExpected = vi.fn();
    renderTable([row(1, "Sucursal Centro")], {
      onConfigureReference,
      onRetryExpected,
      expectedError: true,
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Producto de referencia/ }),
    );
    expect(onConfigureReference).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: /Reintentar/ }));
    expect(onRetryExpected).toHaveBeenCalledTimes(1);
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

  it("renders a negative difference in red", () => {
    renderTable([
      row(1, "Sucursal Centro", {
        expectedKg: 1000,
        expectedReportedKg: 1000,
        expectedVariancePct: 0,
        expectedComparableMoney: 45000,
        expectedReportedMoney: 44990,
        expectedMoneyDifference: -10,
      }),
    ]);

    const difference = table().getAllByText("-$10.00")[0];

    expect(difference.className).toContain("text-red-400");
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

    expect(table().getAllByText("$1,000.00").length).toBeGreaterThanOrEqual(2);
    expect(table().getAllByText("$0.00").length).toBeGreaterThan(0);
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
