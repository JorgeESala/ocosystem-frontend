import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import type { ReceivedMoneyReport } from "@/features/branches/cash-receipts/types";
import { formatHumanDate, toLocalDateString } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import ReceivedMoneyReportPage from "../pages/ReceivedMoneyReportPage";
import {
  defaultReceivedMoneyRange,
  exportReceivedMoneyReport,
} from "../utils/receivedMoneyReport";

const state = vi.hoisted(() => ({
  branches: [
    { id: 1, name: "Norte" },
    { id: 2, name: "Sur" },
  ],
  excluded: [{ branchId: 3, branchName: "Centro" }] as {
    branchId: number;
    branchName: string;
  }[],
  branchesLoading: false,
  report: undefined as ReceivedMoneyReport | undefined,
  isLoading: false,
  isError: false,
  isFetching: false,
  refetch: vi.fn(),
  queryArgs: [] as unknown[][],
}));

vi.mock("@/features/branches/branch/reportBranches.queries", () => ({
  useReportBranches: () => ({
    branches: state.branches,
    excluded: state.excluded,
    isLoading: state.branchesLoading,
  }),
}));

vi.mock(
  "@/features/branches/cash-receipts/api/cashReceipts.queries",
  () => ({
    useReceivedMoneyReport: (...args: unknown[]) => {
      state.queryArgs.push(args);
      return {
        data: state.report,
        isLoading: state.isLoading,
        isError: state.isError,
        isFetching: state.isFetching,
        refetch: state.refetch,
      };
    },
  }),
);

vi.mock("@/components/BranchMultiSelect", () => ({
  default: ({
    branches,
    selected,
    onChange,
  }: {
    branches: { id: number; name: string }[];
    selected: number[];
    onChange: (ids: number[]) => void;
  }) => (
    <div>
      <span data-testid="selected-branches">{selected.join(",")}</span>
      <span data-testid="branch-count">{branches.length}</span>
      <button type="button" onClick={() => onChange([1])}>
        pick-branch
      </button>
      <button type="button" onClick={() => onChange([])}>
        clear-branches
      </button>
    </div>
  ),
}));

vi.mock("@/components/DateRangeControls", () => ({
  default: ({
    value,
    onChange,
  }: {
    value: { start: Date; end: Date };
    onChange: (range: { start: Date; end: Date }) => void;
  }) => {
    const format = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return (
      <div>
        <span data-testid="date-range">
          {format(value.start)}..{format(value.end)}
        </span>
        <button
          type="button"
          onClick={() =>
            onChange({
              start: new Date(2026, 11, 1),
              end: new Date(2026, 11, 7),
            })
          }
        >
          pick-dates
        </button>
      </div>
    );
  },
}));

vi.mock("../utils/receivedMoneyReport", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("../utils/receivedMoneyReport")>();
  return { ...actual, exportReceivedMoneyReport: vi.fn() };
});

const baseReport: ReceivedMoneyReport = {
  from: "2026-12-01",
  to: "2026-12-07",
  excludeChicken: false,
  businessUnits: [
    { businessUnitId: 1, businessUnitName: "Pollo" },
    { businessUnitId: 2, businessUnitName: "Huevo" },
    { businessUnitId: 3, businessUnitName: "Verduras" },
  ],
  rows: [
    {
      branchId: 1,
      branchName: "Norte",
      periodStart: "2026-11-24",
      periodEnd: "2026-11-30",
      receivedDates: ["2026-12-01", "2026-12-03"],
      receivedTotal: 1300,
      hasBreakdown: true,
      amounts: [
        { businessUnitId: 1, businessUnitName: "Pollo", receivedCash: 1000 },
        { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 200 },
        { businessUnitId: 3, businessUnitName: "Verduras", receivedCash: 100 },
      ],
    },
    {
      branchId: 2,
      branchName: "Sur",
      periodStart: "2026-11-24",
      periodEnd: "2026-11-30",
      receivedDates: ["2026-12-02"],
      receivedTotal: 500,
      hasBreakdown: false,
      amounts: [],
    },
  ],
  totalReceived: 1800,
  totalsByBusinessUnit: [
    { businessUnitId: 1, businessUnitName: "Pollo", receivedCash: 1000 },
    { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 200 },
    { businessUnitId: 3, businessUnitName: "Verduras", receivedCash: 100 },
  ],
  omittedNoBreakdownReceipts: 0,
  omittedNoBreakdownTotal: 0,
};

const sinPolloReport: ReceivedMoneyReport = {
  ...baseReport,
  excludeChicken: true,
  businessUnits: [
    { businessUnitId: 2, businessUnitName: "Huevo" },
    { businessUnitId: 3, businessUnitName: "Verduras" },
  ],
  rows: [
    {
      ...baseReport.rows[0],
      receivedTotal: 300,
      amounts: [
        { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 200 },
        {
          businessUnitId: 3,
          businessUnitName: "Verduras",
          receivedCash: 100,
        },
      ],
    },
  ],
  totalReceived: 300,
  totalsByBusinessUnit: [
    { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 200 },
    { businessUnitId: 3, businessUnitName: "Verduras", receivedCash: 100 },
  ],
};

const LocationProbe = () => {
  const location = useLocation();
  return <div data-testid="location-search">{location.search}</div>;
};

const renderPage = (entry = "/business/sucursales/reports?tab=dinero-recibido") =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <ReceivedMoneyReportPage />
      <LocationProbe />
    </MemoryRouter>,
  );

describe("ReceivedMoneyReportPage", () => {
  beforeEach(() => {
    state.branches = [
      { id: 1, name: "Norte" },
      { id: 2, name: "Sur" },
    ];
    state.excluded = [{ branchId: 3, branchName: "Centro" }];
    state.branchesLoading = false;
    state.report = baseReport;
    state.isLoading = false;
    state.isError = false;
    state.isFetching = false;
    state.queryArgs.length = 0;
    state.refetch.mockReset();
    vi.mocked(exportReceivedMoneyReport).mockClear();
  });

  it("renders the report with dynamic units, missing breakdown and totals", () => {
    renderPage();

    const expectedRange = defaultReceivedMoneyRange();
    expect(state.queryArgs[0]).toEqual([
      [1, 2],
      toLocalDateString(expectedRange.start),
      toLocalDateString(expectedRange.end),
      false,
    ]);
    expect(
      screen.getByRole("heading", { name: "Dinero recibido" }),
    ).toBeTruthy();
    expect(
      screen.getByText(/1 sucursal excluida del análisis/),
    ).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Pollo" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Huevo" })).toBeTruthy();
    expect(
      screen.getByRole("columnheader", { name: "Verduras" }),
    ).toBeTruthy();
    expect(screen.getByText("Norte")).toBeTruthy();
    expect(screen.getByText("Sur")).toBeTruthy();
    expect(screen.getAllByText(formatMXN(1000)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(formatMXN(200)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(formatMXN(100)).length).toBeGreaterThan(0);
    expect(screen.getByText(formatMXN(1300))).toBeTruthy();
    expect(screen.getByText(formatMXN(500))).toBeTruthy();
    expect(screen.getByText(formatMXN(1800))).toBeTruthy();
    expect(
      screen.getByText(
        `${formatHumanDate("2026-12-01")}, ${formatHumanDate("2026-12-03")}`,
      ),
    ).toBeTruthy();
    expect(screen.getByText(formatHumanDate("2026-12-02"))).toBeTruthy();
    expect(
      screen.getAllByText(formatHumanDate("2026-11-24")).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText("Sin desglose")).toBeTruthy();
    expect(screen.getAllByText("—")).toHaveLength(3);
    expect(screen.getByText("Total")).toBeTruthy();
    expect(
      screen.getByText(/Las celdas con — indican recepciones sin desglose/),
    ).toBeTruthy();

    const exportButton = screen.getByRole("button", {
      name: /Exportar Excel/,
    }) as HTMLButtonElement;
    expect(exportButton.disabled).toBe(false);
    fireEvent.click(exportButton);
    expect(exportReceivedMoneyReport).toHaveBeenCalledWith(baseReport);
  });

  it("applies scope params from the URL and shows sin pollo mode", async () => {
    state.report = sinPolloReport;
    renderPage(
      "/business/sucursales/reports?tab=dinero-recibido&branches=1&start=2026-12-01&end=2026-12-07&excludeChicken=1",
    );

    await waitFor(() =>
      expect(state.queryArgs[state.queryArgs.length - 1]).toEqual([
        [1],
        "2026-12-01",
        "2026-12-07",
        true,
      ]),
    );
    expect(screen.getByTestId("date-range").textContent).toBe(
      "2026-12-01..2026-12-07",
    );
    expect(screen.getByTestId("selected-branches").textContent).toBe("1");
    expect(
      (screen.getByRole("checkbox", { name: "Sin pollo" }) as HTMLInputElement)
        .checked,
    ).toBe(true);
    expect(screen.queryByRole("columnheader", { name: "Pollo" })).toBeNull();
    expect(screen.getAllByText("Sin pollo").length).toBeGreaterThan(0);
    expect(
      screen.getByText(/En el reporte sin pollo se excluye la columna POLLO/),
    ).toBeTruthy();
    expect(screen.getAllByText(formatMXN(300)).length).toBeGreaterThan(0);
  });

  it("updates the URL and query when branches, dates and sin pollo change", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "pick-branch" }));
    fireEvent.click(screen.getByRole("button", { name: "pick-dates" }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Sin pollo" }));

    let search = screen.getByTestId("location-search").textContent ?? "";
    expect(search).toContain("branches=1");
    expect(search).toContain("start=2026-12-01");
    expect(search).toContain("end=2026-12-07");
    expect(search).toContain("excludeChicken=1");
    expect(search).toContain("tab=dinero-recibido");
    expect(state.queryArgs[state.queryArgs.length - 1]).toEqual([
      [1],
      "2026-12-01",
      "2026-12-07",
      true,
    ]);

    fireEvent.click(screen.getByRole("button", { name: "clear-branches" }));
    expect(state.queryArgs[state.queryArgs.length - 1]).toEqual([
      [1, 2],
      "2026-12-01",
      "2026-12-07",
      true,
    ]);
    search = screen.getByTestId("location-search").textContent ?? "";
    expect(search).not.toContain("branches=");

    fireEvent.click(screen.getByRole("checkbox", { name: "Sin pollo" }));
    expect(state.queryArgs[state.queryArgs.length - 1]).toEqual([
      [1, 2],
      "2026-12-01",
      "2026-12-07",
      false,
    ]);
    expect(screen.getByTestId("location-search").textContent).not.toContain(
      "excludeChicken=1",
    );
  });

  it("shows the omitted receipts notice, singular and plural, and the empty state", () => {
    state.report = {
      ...sinPolloReport,
      rows: [],
      totalReceived: 0,
      totalsByBusinessUnit: [],
      omittedNoBreakdownReceipts: 2,
      omittedNoBreakdownTotal: 700,
    };
    const first = renderPage();

    expect(
      screen.getByText(/Se omitieron 2 recepciones sin desglose que incluyen pollo/),
    ).toBeTruthy();
    expect(screen.getByText(/700\.00 recibidos/)).toBeTruthy();
    expect(
      screen.getByText("No hay dinero recibido en el rango seleccionado."),
    ).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: /Exportar Excel/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    first.unmount();

    state.report = {
      ...sinPolloReport,
      omittedNoBreakdownReceipts: 1,
      omittedNoBreakdownTotal: 500,
    };
    renderPage();

    expect(
      screen.getByText(/Se omitieron 1 recepción sin desglose que incluyen pollo/),
    ).toBeTruthy();
    expect(screen.getByText(/500\.00 recibidos/)).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: /Exportar Excel/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });

  it("handles branch loading, no branches, report loading and errors", () => {
    state.branchesLoading = true;
    const first = renderPage();
    expect(screen.queryByTestId("selected-branches")).toBeNull();
    first.unmount();

    state.branchesLoading = false;
    state.branches = [];
    const second = renderPage();
    expect(
      screen.getByText("No hay sucursales disponibles para analizar."),
    ).toBeTruthy();
    second.unmount();

    state.branches = [
      { id: 1, name: "Norte" },
      { id: 2, name: "Sur" },
    ];
    state.isLoading = true;
    state.report = undefined;
    const third = renderPage();
    expect(screen.getByTestId("selected-branches")).toBeTruthy();
    expect(screen.queryByText("Sin desglose")).toBeNull();
    third.unmount();

    state.isLoading = false;
    state.isError = true;
    renderPage();
    expect(
      screen.getByText("No se pudo cargar el dinero recibido."),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(state.refetch).toHaveBeenCalled();
  });

  it("shows an updating indicator while refreshing", () => {
    state.isFetching = true;
    renderPage();

    expect(
      screen.getByRole("status", { name: "Actualizando reporte" }),
    ).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: /Exportar Excel/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
  });

  it("labels a branch with some missing breakdowns as partial", () => {
    state.report = {
      ...baseReport,
      rows: [
        {
          ...baseReport.rows[0],
          receivedTotal: 1500,
        },
      ],
      totalReceived: 1500,
    };
    renderPage();

    expect(screen.getByText("Desglose parcial")).toBeTruthy();
    expect(screen.queryByText("Sin desglose")).toBeNull();
    expect(screen.getAllByText(formatMXN(1500)).length).toBeGreaterThan(0);
  });

  it("defaults missing unit totals to zero in the total row", () => {
    state.report = { ...baseReport, totalsByBusinessUnit: [] };
    renderPage();

    expect(screen.getAllByText(formatMXN(0))).toHaveLength(3);
    expect(screen.getByText(formatMXN(1800))).toBeTruthy();
  });
});
