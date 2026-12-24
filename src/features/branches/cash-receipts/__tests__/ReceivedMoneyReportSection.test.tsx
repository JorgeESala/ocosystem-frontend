import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { ReceivedMoneyReport } from "../types";
import ReceivedMoneyReportSection from "../components/ReceivedMoneyReportSection";
import { exportReceivedMoneyReport } from "../utils/receivedMoneyReport";
import { formatHumanDate } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";

const state = vi.hoisted(() => ({
  report: undefined as ReceivedMoneyReport | undefined,
  isLoading: false,
  isError: false,
  isFetching: false,
  refetch: vi.fn(),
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
              start: new Date(2026, 11, 10),
              end: new Date(2026, 11, 16),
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
      receivedDates: ["2026-12-01", "2026-12-03", "2026-12-05"],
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
      receivedDates: ["2026-12-01"],
    },
  ],
  totalReceived: 300,
  totalsByBusinessUnit: [
    { businessUnitId: 2, businessUnitName: "Huevo", receivedCash: 200 },
    { businessUnitId: 3, businessUnitName: "Verduras", receivedCash: 100 },
  ],
};

interface SectionProps {
  reportQuery: {
    data: ReceivedMoneyReport | undefined;
    isLoading: boolean;
    isError: boolean;
    isFetching: boolean;
    refetch: () => unknown;
  };
  branchIds: number[];
  branchesLoading: boolean;
  dates: { start: Date; end: Date };
  onDatesChange: (range: { start: Date; end: Date }) => void;
  excludeChicken: boolean;
  onExcludeChickenChange: (excludeChicken: boolean) => void;
  onOpenReceipt: (receiptId: number) => void;
}

const renderSection = (overrides: Partial<SectionProps> = {}) => {
  const onOpenReceipt = vi.fn();
  const props: SectionProps = {
    reportQuery: {
      data: state.report,
      isLoading: state.isLoading,
      isError: state.isError,
      isFetching: state.isFetching,
      refetch: state.refetch,
    },
    branchIds: [1, 2],
    branchesLoading: false,
    dates: { start: new Date(2026, 11, 1), end: new Date(2026, 11, 7) },
    onDatesChange: vi.fn(),
    excludeChicken: false,
    onExcludeChickenChange: vi.fn(),
    onOpenReceipt,
    ...overrides,
  };
  const utils = render(<ReceivedMoneyReportSection {...props} />);
  return { ...utils, props, onOpenReceipt };
};

describe("ReceivedMoneyReportSection", () => {
  beforeEach(() => {
    state.report = baseReport;
    state.isLoading = false;
    state.isError = false;
    state.isFetching = false;
    state.refetch.mockReset();
    vi.mocked(exportReceivedMoneyReport).mockClear();
  });

  it("renders the report with tooltips, compact dates, totals and export", () => {
    renderSection();

    expect(
      screen.getByRole("heading", { name: "Dinero recibido" }),
    ).toBeTruthy();
    expect(screen.getByLabelText("Dinero recibido")).toBeTruthy();
    expect(screen.getByLabelText("Fecha de recepción")).toBeTruthy();
    expect(screen.getByLabelText("Reporte sin pollo")).toBeTruthy();
    expect(screen.getByLabelText("Cuentas desde y hasta")).toBeTruthy();
    expect(screen.getByLabelText("Fechas de recepción")).toBeTruthy();
    expect(screen.getByLabelText("Total recibido y desglose")).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Pollo" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Huevo" })).toBeTruthy();
    expect(screen.getByRole("columnheader", { name: "Verduras" })).toBeTruthy();
    expect(screen.getByText("Norte")).toBeTruthy();
    expect(screen.getByText("Sur")).toBeTruthy();
    expect(screen.getAllByText(formatMXN(1000)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(formatMXN(200)).length).toBeGreaterThan(0);
    expect(screen.getAllByText(formatMXN(100)).length).toBeGreaterThan(0);
    expect(screen.getByText(formatMXN(1300))).toBeTruthy();
    expect(screen.getByText(formatMXN(500))).toBeTruthy();
    expect(screen.getByText(formatMXN(1800))).toBeTruthy();
    expect(screen.getByText(formatHumanDate("2026-12-01"))).toBeTruthy();
    expect(screen.getByText(formatHumanDate("2026-12-02"))).toBeTruthy();
    expect(screen.queryByText(formatHumanDate("2026-12-03"))).toBeNull();
    expect(screen.getByText("Sin desglose")).toBeTruthy();
    expect(screen.getAllByText("—")).toHaveLength(3);
    expect(screen.getByText("Total")).toBeTruthy();
    expect(
      screen.getAllByText(/Las celdas con — indican recepciones sin desglose/)
        .length,
    ).toBeGreaterThan(0);

    const compactButton = screen.getByRole("button", {
      name: /Ver las 3 fechas de recepción/,
    });
    expect(compactButton.textContent).toBe("+2");
    fireEvent.click(compactButton);
    const tooltip = screen.getByTestId("received-dates-tooltip");
    expect(
      within(tooltip).getByText(formatHumanDate("2026-12-01")),
    ).toBeTruthy();
    expect(
      within(tooltip).getByText(formatHumanDate("2026-12-03")),
    ).toBeTruthy();
    expect(
      within(tooltip).getByText(formatHumanDate("2026-12-05")),
    ).toBeTruthy();

    const exportButton = screen.getByRole("button", {
      name: /Exportar Excel/,
    }) as HTMLButtonElement;
    expect(exportButton.disabled).toBe(false);
    fireEvent.click(exportButton);
    expect(exportReceivedMoneyReport).toHaveBeenCalledWith(baseReport);
  });

  it("disables export while the workbook is being generated", async () => {
    let finishExport: (() => void) | undefined;
    vi.mocked(exportReceivedMoneyReport).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          finishExport = resolve;
        }),
    );
    renderSection();

    const button = screen.getByRole("button", { name: "Exportar Excel" });
    fireEvent.click(button);
    const busyButton = screen.getByRole("button", { name: "Exportando..." });
    expect(busyButton).toBeDisabled();
    fireEvent.click(busyButton);
    expect(exportReceivedMoneyReport).toHaveBeenCalledTimes(1);

    await act(async () => {
      finishExport?.();
    });
    expect(screen.getByRole("button", { name: "Exportar Excel" })).toBeTruthy();
  });

  it("shows an error and restores the export button when workbook generation fails", async () => {
    vi.mocked(exportReceivedMoneyReport).mockRejectedValueOnce(
      new Error("chunk load failed"),
    );
    renderSection();

    fireEvent.click(screen.getByRole("button", { name: "Exportar Excel" }));

    await waitFor(() =>
      expect(
        screen.getByText(
          "No se pudo generar el archivo Excel. Intenta de nuevo.",
        ),
      ).toBeTruthy(),
    );
    expect(
      screen.getByRole("button", { name: "Exportar Excel" }),
    ).toBeEnabled();
  });

  it("opens and closes the dates tooltip from hover, focus, click and outside interactions", () => {
    renderSection();
    const button = screen.getByRole("button", {
      name: /Ver las 3 fechas de recepción/,
    });

    fireEvent.mouseEnter(button);
    expect(screen.getByTestId("received-dates-tooltip").style.top).toBe("6px");
    fireEvent.mouseLeave(button);
    expect(screen.queryByTestId("received-dates-tooltip")).toBeNull();

    fireEvent.focus(button);
    expect(screen.getByTestId("received-dates-tooltip").style.top).toBe("6px");
    fireEvent.blur(button);
    expect(screen.queryByTestId("received-dates-tooltip")).toBeNull();

    fireEvent.click(button);
    expect(screen.getByTestId("received-dates-tooltip")).toBeTruthy();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByTestId("received-dates-tooltip")).toBeNull();

    fireEvent.click(button);
    fireEvent.scroll(window);
    expect(screen.queryByTestId("received-dates-tooltip")).toBeNull();

    fireEvent.click(button);
    fireEvent(window, new Event("resize"));
    expect(screen.queryByTestId("received-dates-tooltip")).toBeNull();
  });

  it("positions the dates tooltip above when there is no room below", () => {
    renderSection();
    const button = screen.getByRole("button", {
      name: /Ver las 3 fechas de recepción/,
    });
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue({
      left: 900,
      right: 920,
      top: 680,
      bottom: 700,
      width: 20,
      height: 20,
      x: 900,
      y: 680,
      toJSON: () => ({}),
    } as DOMRect);

    fireEvent.click(button);

    const tooltip = screen.getByTestId("received-dates-tooltip");
    expect(tooltip.style.bottom).not.toBe("");
    expect(tooltip.style.left).toBe("760px");
  });

  it("shows a dash when a row has no reception dates", () => {
    state.report = {
      ...baseReport,
      rows: [
        {
          ...baseReport.rows[0],
          receivedDates: [],
        },
      ],
    };
    renderSection();

    expect(screen.getByText("—")).toBeTruthy();
  });

  it("shows partial breakdown and missing total defaults", () => {
    state.report = {
      ...baseReport,
      rows: [
        {
          ...baseReport.rows[0],
          receivedTotal: 1500,
        },
      ],
      totalReceived: 1500,
      totalsByBusinessUnit: [],
    };
    renderSection();

    expect(screen.getByText("Desglose parcial")).toBeTruthy();
    expect(screen.queryByText("Sin desglose")).toBeNull();
    expect(screen.getAllByText(formatMXN(0))).toHaveLength(3);
    expect(screen.getAllByText(formatMXN(1500)).length).toBeGreaterThan(0);
  });

  it("groups report actions in a fixed right column and keeps the date filter flexible", () => {
    renderSection();

    const dateFilter = screen.getByTestId("received-report-date-filter");
    expect(dateFilter.className).toContain("min-w-0");
    expect(dateFilter.className).toContain("flex-1");
    expect(within(dateFilter).getByTestId("date-range")).toBeTruthy();

    const actions = screen.getByTestId("received-report-actions");
    expect(actions.className).toContain("lg:flex-col");
    expect(actions.className).toContain("lg:items-end");
    const checkbox = within(actions).getByRole("checkbox", {
      name: "Sin pollo",
    });
    const exportButton = within(actions).getByRole("button", {
      name: /Exportar Excel/,
    });
    expect(checkbox).toBeTruthy();
    expect(exportButton).toBeTruthy();
  });

  it("calls date and sin pollo callbacks and shows sin pollo state", () => {
    const { props } = renderSection();
    fireEvent.click(screen.getByRole("button", { name: "pick-dates" }));
    expect(props.onDatesChange).toHaveBeenCalledWith({
      start: new Date(2026, 11, 10),
      end: new Date(2026, 11, 16),
    });
    fireEvent.click(screen.getByRole("checkbox", { name: "Sin pollo" }));
    expect(props.onExcludeChickenChange).toHaveBeenCalledWith(true);
  });

  it("shows sin pollo mode with its callbacks and footnote", () => {
    state.report = sinPolloReport;
    const { props } = renderSection({ excludeChicken: true });

    expect(screen.getAllByText("Sin pollo").length).toBeGreaterThan(0);
    expect(
      (screen.getByRole("checkbox", { name: "Sin pollo" }) as HTMLInputElement)
        .checked,
    ).toBe(true);
    expect(
      screen.getByText(
        /En el reporte sin pollo se excluye la columna POLLO y su monto del total; las recepciones sin desglose que incluyen pollo se omiten y se listan en el aviso/,
      ),
    ).toBeTruthy();
    expect(screen.getByText(/se listan en el aviso del reporte/)).toBeTruthy();
    expect(screen.queryByRole("columnheader", { name: "Pollo" })).toBeNull();
    fireEvent.click(screen.getByRole("checkbox", { name: "Sin pollo" }));
    expect(props.onExcludeChickenChange).toHaveBeenCalledWith(false);
  });

  it("shows omitted notices, singular and plural, and the omitted empty state", () => {
    state.report = {
      ...sinPolloReport,
      rows: [],
      totalReceived: 0,
      totalsByBusinessUnit: [],
      omittedNoBreakdownReceipts: 2,
      omittedNoBreakdownTotal: 700,
    };
    const first = renderSection({ excludeChicken: true });

    expect(
      screen.getByText(
        /2 recepciones no se incluyen en este reporte sin pollo \(\$700\.00 recibidos\)/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Las recepciones se registraron solo con el monto total/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /El monto indicado es el total recibido de esas recepciones/,
      ),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /recepciones omitidas/ }),
    ).toBeNull();
    expect(
      screen.getByText(
        "No hay dinero recibido incluido en este reporte; las recepciones del rango se omitieron en Sin pollo.",
      ),
    ).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: /Exportar Excel/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
    first.unmount();

    state.report = {
      ...sinPolloReport,
      rows: [],
      totalReceived: 0,
      totalsByBusinessUnit: [],
      omittedNoBreakdownReceipts: 1,
      omittedNoBreakdownTotal: 500,
    };
    renderSection({ excludeChicken: true });

    expect(
      screen.getByText(
        /1 recepción no se incluye en este reporte sin pollo \(\$500\.00 recibidos\)/,
      ),
    ).toBeTruthy();
    expect(
      screen.getByText(/La recepción se registró solo con el monto total/),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /El monto indicado es el total recibido de la recepción, no solo el de Pollo/,
      ),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: /recepción omitida/ }),
    ).toBeNull();
    expect(
      (
        screen.getByRole("button", {
          name: /Exportar Excel/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(false);
  });

  it("shows the regular empty state and disables export when there is no money", () => {
    state.report = {
      ...baseReport,
      rows: [],
      totalReceived: 0,
      totalsByBusinessUnit: [],
    };
    renderSection();

    expect(
      screen.getByText("No hay dinero recibido en el rango seleccionado."),
    ).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: /Exportar Excel/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });

  it("exports and lists omitted receipts even when every receipt was omitted", () => {
    const report: ReceivedMoneyReport = {
      ...sinPolloReport,
      rows: [],
      totalReceived: 0,
      totalsByBusinessUnit: [],
      omittedNoBreakdownReceipts: 1,
      omittedNoBreakdownTotal: 500,
      omittedReceipts: [
        {
          receiptId: 91,
          branchId: 2,
          branchName: "Sur",
          periodStart: "2026-11-24",
          periodEnd: "2026-11-30",
          receivedDate: "2026-12-02",
          receivedTotal: 500,
        },
      ],
    };
    state.report = report;
    renderSection({ excludeChicken: true });

    expect(screen.getByTestId("omitted-receipts-table")).toBeTruthy();
    expect(
      screen.getByText(
        "No hay dinero recibido incluido en este reporte; las recepciones del rango se omitieron en Sin pollo.",
      ),
    ).toBeTruthy();
    const exportButton = screen.getByRole("button", {
      name: /Exportar Excel/,
    }) as HTMLButtonElement;
    expect(exportButton.disabled).toBe(false);
    fireEvent.click(exportButton);
    expect(exportReceivedMoneyReport).toHaveBeenCalledWith(report);
  });

  it("uses readable dark-theme colors for the omitted warning and report headers", () => {
    state.report = {
      ...sinPolloReport,
      omittedNoBreakdownReceipts: 1,
      omittedNoBreakdownTotal: 500,
      omittedReceipts: [
        {
          receiptId: 91,
          branchId: 2,
          branchName: "Sur",
          periodStart: "2026-11-24",
          periodEnd: "2026-11-30",
          receivedDate: "2026-12-02",
          receivedTotal: 500,
        },
      ],
    };
    renderSection({ excludeChicken: true });

    const warning = screen.getByRole("alert");
    expect(warning.className).toContain("bg-amber-950/30");
    expect(warning.className).toContain("text-amber-100");
    expect(warning.className).toContain("border-amber-500/40");
    expect(
      screen.getByText(/1 recepción no se incluye en este reporte sin pollo/)
        .className,
    ).toContain("text-amber-50");

    const omittedTable = screen.getByTestId("omitted-receipts-table");
    expect(omittedTable.className).toContain("bg-slate-950/60");
    expect(omittedTable.className).toContain("border-amber-500/30");
    const omittedHeader = within(omittedTable).getByRole("columnheader", {
      name: "Sucursal",
    });
    expect(omittedHeader.className).toContain("bg-amber-950/50");
    expect(omittedHeader.className).toContain("text-amber-100");
    expect(omittedHeader.className).toContain("px-4");

    const toggle = screen.getByRole("button", {
      name: "Ocultar recepción omitida",
    });
    expect(toggle.className).toContain("bg-amber-500/10");
    expect(toggle.className).toContain("text-amber-100");

    const reportHeader = screen.getByRole("columnheader", { name: "Huevo" });
    expect(reportHeader.className).toContain("bg-slate-900/80");
    expect(reportHeader.className).toContain("text-slate-300");
    expect(reportHeader.className).toContain("px-4");
    const footnote = screen
      .getAllByText(/Las celdas con — indican recepciones sin desglose/)
      .find((element) => element.tagName === "P");
    expect(footnote?.className).toContain("text-slate-400");
  });

  it("opens an omitted reception from its warning row or branch button", () => {
    const omitted = {
      receiptId: 91,
      branchId: 2,
      branchName: "Sur",
      periodStart: "2026-11-24",
      periodEnd: "2026-11-30",
      receivedDate: "2026-12-02",
      receivedTotal: 500,
    };
    state.report = {
      ...sinPolloReport,
      rows: [],
      totalReceived: 0,
      totalsByBusinessUnit: [],
      omittedNoBreakdownReceipts: 1,
      omittedNoBreakdownTotal: 500,
      omittedReceipts: [omitted],
    };
    const { onOpenReceipt } = renderSection({ excludeChicken: true });

    fireEvent.click(
      screen.getByRole("button", {
        name: /Ver recepción de Sur del 2 dic 2026/,
      }),
    );
    expect(onOpenReceipt).toHaveBeenCalledWith(91);

    const table = screen.getByTestId("omitted-receipts-table");
    fireEvent.click(within(table).getByText(formatHumanDate("2026-11-30")));
    expect(onOpenReceipt).toHaveBeenCalledTimes(2);
    expect(onOpenReceipt).toHaveBeenLastCalledWith(91);
  });

  it("opens the single affected reception directly from the breakdown label", () => {
    state.report = {
      ...baseReport,
      rows: [
        {
          ...baseReport.rows[1],
          receipts: [
            {
              receiptId: 77,
              periodStart: "2026-11-24",
              periodEnd: "2026-11-30",
              receivedDate: "2026-12-02",
              receivedTotal: 500,
              breakdownStatus: "NONE",
              missingBreakdownAmount: 500,
            },
          ],
        },
      ],
    };
    const { onOpenReceipt } = renderSection();

    const statusButton = screen.getByRole("button", {
      name: "Ver recepción sin desglose",
    });
    expect(statusButton.textContent).toBe("Sin desglose");
    fireEvent.click(statusButton);

    expect(onOpenReceipt).toHaveBeenCalledWith(77);
    expect(screen.queryByText("Recepciones de Sur")).toBeNull();
  });

  it("expands and lists each reception when several need breakdown review", () => {
    state.report = {
      ...baseReport,
      rows: [
        {
          branchId: 1,
          branchName: "Norte",
          periodStart: "2026-12-01",
          periodEnd: "2026-12-07",
          receivedDates: ["2026-12-08", "2026-12-10", "2026-12-12"],
          receivedTotal: 1800,
          hasBreakdown: true,
          amounts: [
            {
              businessUnitId: 1,
              businessUnitName: "Pollo",
              receivedCash: 1000,
            },
          ],
          receipts: [
            {
              receiptId: 1,
              periodStart: "2026-12-01",
              periodEnd: "2026-12-07",
              receivedDate: "2026-12-08",
              receivedTotal: 1000,
              breakdownStatus: "COMPLETE",
              missingBreakdownAmount: 0,
            },
            {
              receiptId: 2,
              periodStart: "2026-12-08",
              periodEnd: "2026-12-10",
              receivedDate: "2026-12-10",
              receivedTotal: 500,
              breakdownStatus: "NONE",
              missingBreakdownAmount: 500,
            },
            {
              receiptId: 3,
              periodStart: "2026-12-11",
              periodEnd: "2026-12-12",
              receivedDate: "2026-12-12",
              receivedTotal: 300,
              breakdownStatus: "PARTIAL",
              missingBreakdownAmount: 200,
            },
          ],
        },
      ],
      totalReceived: 1800,
      totalsByBusinessUnit: [
        { businessUnitId: 1, businessUnitName: "Pollo", receivedCash: 1000 },
      ],
    };
    const { onOpenReceipt } = renderSection();

    const statusButton = screen.getByRole("button", {
      name: "Ver 2 recepciones con desglose parcial",
    });
    fireEvent.click(statusButton);

    expect(onOpenReceipt).not.toHaveBeenCalled();
    expect(screen.getByText("Recepciones de Norte")).toBeTruthy();
    expect(screen.getByText("Desglose completo")).toBeTruthy();
    expect(screen.getAllByText("Desglose parcial").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Sin desglose").length).toBeGreaterThan(0);
    expect(screen.getByText("Sin asignar $500.00")).toBeTruthy();
    expect(screen.getByText("Sin asignar $200.00")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: /Ver detalle de la recepción del 10 dic 2026 de Norte/,
      }),
    );
    expect(onOpenReceipt).toHaveBeenCalledWith(2);
  });

  it("toggles a branch row to show its receptions and opens one", () => {
    state.report = {
      ...baseReport,
      rows: [
        {
          ...baseReport.rows[0],
          receipts: [
            {
              receiptId: 15,
              periodStart: "2026-11-24",
              periodEnd: "2026-11-30",
              receivedDate: "2026-12-01",
              receivedTotal: 1300,
              breakdownStatus: "COMPLETE",
              missingBreakdownAmount: 0,
            },
          ],
        },
      ],
    };
    const { onOpenReceipt } = renderSection();

    fireEvent.click(
      screen.getByRole("button", { name: "Ver recepciones de Norte" }),
    );
    expect(
      screen
        .getByRole("button", { name: "Ocultar recepciones de Norte" })
        .getAttribute("aria-expanded"),
    ).toBe("true");
    expect(screen.getByText("Recepciones de Norte")).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", {
        name: /Ver detalle de la recepción del 1 dic 2026 de Norte/,
      }),
    );
    expect(onOpenReceipt).toHaveBeenCalledWith(15);

    fireEvent.click(
      screen.getByRole("button", { name: "Ocultar recepciones de Norte" }),
    );
    expect(screen.queryByText("Recepciones de Norte")).toBeNull();
  });

  it("auto-opens the single omitted receipt and allows hiding and showing it", () => {
    state.report = {
      ...sinPolloReport,
      omittedNoBreakdownReceipts: 1,
      omittedNoBreakdownTotal: 500,
      omittedReceipts: [
        {
          receiptId: 91,
          branchId: 2,
          branchName: "Sur",
          periodStart: "2026-11-24",
          periodEnd: "2026-11-30",
          receivedDate: "2026-12-02",
          receivedTotal: 500,
        },
      ],
    };
    renderSection({ excludeChicken: true });

    const hideButton = screen.getByRole("button", {
      name: "Ocultar recepción omitida",
    });
    expect(hideButton.getAttribute("aria-expanded")).toBe("true");
    const table = screen.getByTestId("omitted-receipts-table");
    expect(table.id).not.toBe("");
    expect(hideButton.getAttribute("aria-controls")).toBe(table.id);
    expect(
      within(table).getByRole("table", {
        name: "Recepciones omitidas sin desglose",
      }),
    ).toBeTruthy();
    expect(
      within(table).getByRole("columnheader", { name: "Sucursal" }),
    ).toBeTruthy();
    expect(
      within(table).getByRole("columnheader", { name: "Cuentas desde" }),
    ).toBeTruthy();
    expect(
      within(table).getByRole("columnheader", { name: "Cuentas hasta" }),
    ).toBeTruthy();
    expect(
      within(table).getByRole("columnheader", { name: "Recibido el" }),
    ).toBeTruthy();
    expect(
      within(table).getByRole("columnheader", { name: "Total recibido" }),
    ).toBeTruthy();
    expect(within(table).getByText("Sur")).toBeTruthy();
    expect(within(table).getByText(formatHumanDate("2026-11-24"))).toBeTruthy();
    expect(within(table).getByText(formatHumanDate("2026-11-30"))).toBeTruthy();
    expect(within(table).getByText(formatHumanDate("2026-12-02"))).toBeTruthy();
    expect(within(table).getByText(formatMXN(500))).toBeTruthy();

    fireEvent.click(hideButton);

    expect(screen.queryByTestId("omitted-receipts-table")).toBeNull();
    const showButton = screen.getByRole("button", {
      name: "Ver recepción omitida",
    });
    expect(showButton.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(showButton);
    expect(screen.getByTestId("omitted-receipts-table")).toBeTruthy();
  });

  it("keeps multiple omitted receipts collapsed and lists each one when expanded", () => {
    state.report = {
      ...sinPolloReport,
      omittedNoBreakdownReceipts: 2,
      omittedNoBreakdownTotal: 750,
      omittedReceipts: [
        {
          receiptId: 91,
          branchId: 2,
          branchName: "Sur",
          periodStart: "2026-11-24",
          periodEnd: "2026-11-30",
          receivedDate: "2026-12-02",
          receivedTotal: 500,
        },
        {
          receiptId: 92,
          branchId: 1,
          branchName: "Norte",
          periodStart: "2026-11-17",
          periodEnd: "2026-11-23",
          receivedDate: "2026-12-04",
          receivedTotal: 250,
        },
      ],
    };
    renderSection({ excludeChicken: true });

    expect(screen.queryByTestId("omitted-receipts-table")).toBeNull();
    const showButton = screen.getByRole("button", {
      name: "Ver 2 recepciones omitidas",
    });
    expect(showButton.getAttribute("aria-expanded")).toBe("false");
    expect(showButton.getAttribute("aria-controls")).toBeNull();
    fireEvent.click(showButton);

    const table = screen.getByTestId("omitted-receipts-table");
    expect(showButton.getAttribute("aria-controls")).toBe(table.id);
    expect(within(table).getAllByRole("row")).toHaveLength(3);
    expect(within(table).getByText("Sur")).toBeTruthy();
    expect(within(table).getByText("Norte")).toBeTruthy();
    expect(within(table).getByText(formatHumanDate("2026-11-24"))).toBeTruthy();
    expect(within(table).getByText(formatHumanDate("2026-11-30"))).toBeTruthy();
    expect(within(table).getByText(formatHumanDate("2026-12-02"))).toBeTruthy();
    expect(within(table).getByText(formatMXN(500))).toBeTruthy();
    expect(within(table).getByText(formatHumanDate("2026-11-17"))).toBeTruthy();
    expect(within(table).getByText(formatHumanDate("2026-11-23"))).toBeTruthy();
    expect(within(table).getByText(formatHumanDate("2026-12-04"))).toBeTruthy();
    expect(within(table).getByText(formatMXN(250))).toBeTruthy();

    const hideButton = screen.getByRole("button", {
      name: "Ocultar 2 recepciones omitidas",
    });
    expect(hideButton.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(hideButton);
    expect(screen.queryByTestId("omitted-receipts-table")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Ver 2 recepciones omitidas" }),
    ).toBeTruthy();
  });

  it("handles branch loading, no branches, report loading and errors", () => {
    const first = renderSection({ branchesLoading: true });
    expect(screen.queryByText("Fecha de recepción")).toBeNull();
    first.unmount();

    const second = renderSection({ branchIds: [] });
    expect(
      screen.getByText("No hay sucursales disponibles para analizar."),
    ).toBeTruthy();
    second.unmount();

    state.isLoading = true;
    state.report = undefined;
    const third = renderSection();
    expect(screen.getByRole("button", { name: /Exportar Excel/ })).toBeTruthy();
    expect(screen.queryByText("Sin desglose")).toBeNull();
    third.unmount();

    state.isLoading = false;
    state.isError = true;
    renderSection();
    expect(
      screen.getByText("No se pudo cargar el dinero recibido."),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(state.refetch).toHaveBeenCalled();
  });

  it("shows an updating indicator while refreshing", () => {
    state.isFetching = true;
    renderSection();

    expect(
      screen.getByRole("status", { name: "Actualizando reporte" }),
    ).toBeTruthy();
    expect(
      (
        screen.getByRole("button", {
          name: /Exportar Excel/,
        }) as HTMLButtonElement
      ).disabled,
    ).toBe(true);
  });
});
