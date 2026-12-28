import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  MemoryRouter,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import BranchCashReceiptsPage from "../pages/BranchCashReceiptsPage";
import type {
  CashReceipt,
  PendingCashReceipts,
  ReceivedMoneyReport,
} from "../types";

vi.mock("recharts", async (importOriginal) => {
  const actual = await importOriginal<typeof import("recharts")>();
  const { MockResponsiveContainer } = await import("@/test/rechartsMock");
  return { ...actual, ResponsiveContainer: MockResponsiveContainer };
});

vi.mock("flowbite-react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("flowbite-react")>();
  const { stringToDate, toLocalDateString } = await import(
    "@/utils/date.utils"
  );
  return {
    ...actual,
    Datepicker: ({
      value,
      onChange,
    }: {
      value?: Date | null;
      onChange?: (date: Date | null) => void;
    }) => (
      <input
        data-testid="mock-datepicker"
        type="date"
        value={value ? toLocalDateString(value) : ""}
        onChange={(event) =>
          onChange?.(
            event.target.value ? stringToDate(event.target.value) : null,
          )
        }
      />
    ),
  };
});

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
      <div data-testid="page-date-range">
        {format(value.start)}..{format(value.end)}
        <button
          type="button"
          onClick={() =>
            onChange({
              start: new Date(2026, 10, 2),
              end: new Date(2026, 10, 8),
            })
          }
        >
          mock-page-dates
        </button>
      </div>
    );
  },
}));

const state = vi.hoisted(() => ({
  pendingData: undefined as PendingCashReceipts | undefined,
  pendingLoading: false,
  pendingError: false,
  pendingArgs: [] as unknown[][],
  historyData: [] as CashReceipt[],
  historyLoading: false,
  historyError: false,
  reportData: undefined as ReceivedMoneyReport | undefined,
  reportArgs: [] as unknown[][],
  reportRefetch: vi.fn(),
  refetch: vi.fn(),
  settingsRefetch: vi.fn(),
}));

const branchState = vi.hoisted(() => ({
  branches: [
    { id: 1, name: "Norte" },
    { id: 2, name: "Sur" },
    { id: 3, name: "Centro" },
  ],
  excluded: [] as { branchId: number; branchName: string }[],
}));

const pending: PendingCashReceipts = {
  asOf: "2026-10-14",
  branches: [
    {
      branchId: 1,
      branchName: "Norte",
      defaultReceiptMethod: "DEPOSIT",
      trackingStartDate: "2026-10-01",
      pendingStart: "2026-10-12",
      pendingEnd: "2026-10-14",
      pendingDayCount: 2,
      expectedPending: 300,
      missingReportDays: 1,
      previousBalance: 50,
      totalPending: 350,
      lastReceivedDate: "2026-10-11",
      lastReceiptId: 9,
      daysSinceLastReceipt: 3,
      days: [
        {
          date: "2026-10-12",
          sales: 200,
          expenses: 0,
          expected: 200,
          hasPosReport: true,
          coveredByReceiptId: null,
          status: "PENDING",
        },
        {
          date: "2026-10-13",
          sales: 100,
          expenses: 0,
          expected: 100,
          hasPosReport: false,
          coveredByReceiptId: null,
          status: "MISSING_REPORT",
        },
      ],
      expectedByBusinessUnit: [
        { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 300 },
        { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 100 },
      ],
      pendingExpectedByBusinessUnit: [
        { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 200 },
        { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 100 },
      ],
    },
    {
      branchId: 2,
      branchName: "Sur",
      defaultReceiptMethod: "CASH",
      trackingStartDate: "2026-10-01",
      pendingStart: null,
      pendingEnd: null,
      pendingDayCount: 0,
      expectedPending: 0,
      missingReportDays: 0,
      previousBalance: 0,
      totalPending: 0,
      lastReceivedDate: null,
      daysSinceLastReceipt: null,
      days: [
        {
          date: "2026-10-12",
          sales: 200,
          expenses: 0,
          expected: 200,
          hasPosReport: true,
          coveredByReceiptId: 7,
          status: "COVERED",
        },
      ],
      expectedByBusinessUnit: [
        { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 100 },
      ],
      pendingExpectedByBusinessUnit: [],
    },
    {
      branchId: 3,
      branchName: "Centro",
      defaultReceiptMethod: "CASH",
      trackingStartDate: "2026-10-01",
      pendingStart: "2026-10-12",
      pendingEnd: "2026-10-12",
      pendingDayCount: 1,
      expectedPending: 100,
      missingReportDays: 0,
      previousBalance: -150,
      totalPending: -50,
      lastReceivedDate: "2026-10-09",
      daysSinceLastReceipt: 1,
      days: [],
      expectedByBusinessUnit: [],
      pendingExpectedByBusinessUnit: [],
    },
  ],
  totalExpectedPending: 300,
  totalPreviousBalance: 50,
  totalPending: 350,
  totalMissingReportDays: 1,
  expectedByBusinessUnit: [
    { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 400 },
    { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 100 },
  ],
  pendingExpectedByBusinessUnit: [
    { businessUnitId: 1, businessUnitName: "Pollo", expectedCash: 200 },
    { businessUnitId: 2, businessUnitName: "Huevo", expectedCash: 100 },
  ],
};

const historyReceipt: CashReceipt = {
  id: 9,
  branchId: 1,
  branchName: "Norte",
  periodStart: "2026-10-03",
  periodEnd: "2026-10-04",
  pickupDate: "2026-10-04",
  receivedDate: "2026-10-05",
  receivedAt: "2026-10-05T10:00:00Z",
  receivedMethod: "CASH",
  expectedSales: 1000,
  expectedExpenses: 100,
  expectedCash: 900,
  previousBalance: 0,
  receivedCash: 900,
  difference: 0,
  balanceAfter: 777,
  driverId: null,
  driverName: null,
  receivedBy: null,
  receivedByName: null,
  bankReference: null,
  notes: null,
  status: "CONFIRMED",
  createdAt: "2026-10-05T10:00:00Z",
  createdBy: null,
  voidedAt: null,
  voidReason: null,
  lines: [],
};

vi.mock("@/features/branches/branch/reportBranches.queries", () => ({
  useReportBranches: () => ({
    branches: branchState.branches,
    excluded: branchState.excluded,
    isLoading: false,
  }),
}));

vi.mock("../api/cashReceipts.queries", () => ({
  useCashReceiptSettings: () => ({
    data: [],
    isLoading: false,
    refetch: state.settingsRefetch,
  }),
  usePendingCashReceipts: (...args: unknown[]) => {
    state.pendingArgs.push(args);
    return {
      data: state.pendingData,
      isLoading: state.pendingLoading,
      isError: state.pendingError,
      isFetching: false,
      refetch: state.refetch,
    };
  },
  useCashReceiptsList: () => ({
    data: state.historyData,
    isLoading: state.historyLoading,
    isError: state.historyError,
    refetch: state.refetch,
  }),
  useReceivedMoneyReport: (...args: unknown[]) => {
    state.reportArgs.push(args);
    return {
      data: state.reportData,
      isLoading: false,
      isError: false,
      isFetching: false,
      refetch: state.reportRefetch,
    };
  },
}));

const receivedReport: ReceivedMoneyReport = {
  from: "2026-10-08",
  to: "2026-10-14",
  excludeChicken: false,
  businessUnits: [],
  rows: [],
  totalReceived: 0,
  totalsByBusinessUnit: [],
  omittedNoBreakdownReceipts: 0,
  omittedNoBreakdownTotal: 0,
  rangeDifferences: {
    shortageTotal: 720,
    shortageCount: 2,
    surplusTotal: 150,
    surplusCount: 1,
    balancedCount: 5,
  },
};

vi.mock("../components/RegisterCashReceiptModal", () => ({
  default: (props: {
    open: boolean;
    onSaved: () => void;
    onClose: () => void;
  }) =>
    props.open ? (
      <div>
        <button onClick={props.onSaved}>mock-register-saved</button>
        <button onClick={props.onClose}>mock-register-close</button>
      </div>
    ) : null,
}));
vi.mock("../components/CashReceiptDetailModal", () => ({
  default: (props: {
    open: boolean;
    receiptId: number | null;
    onVoided: () => void;
    onClose: () => void;
  }) =>
    props.open ? (
      <div>
        <span data-testid="detail-receipt-id">{props.receiptId}</span>
        <button onClick={props.onVoided}>mock-detail-voided</button>
        <button onClick={props.onClose}>mock-detail-close</button>
      </div>
    ) : null,
}));
vi.mock("../components/CashReceiptSettingsModal", () => ({
  default: (props: {
    open: boolean;
    onSaved: () => void;
    onClose: () => void;
  }) =>
    props.open ? (
      <div>
        <button onClick={props.onSaved}>mock-settings-saved</button>
        <button onClick={props.onClose}>mock-settings-close</button>
      </div>
    ) : null,
}));

vi.mock("../components/ReceivedMoneyReportSection", () => ({
  default: (props: {
    branchIds: number[];
    branchesLoading: boolean;
    dates: { start: Date; end: Date };
    onDatesChange: (range: { start: Date; end: Date }) => void;
    excludeChicken: boolean;
    onExcludeChickenChange: (value: boolean) => void;
    onOpenReceipt: (receiptId: number) => void;
  }) => {
    const format = (date: Date) =>
      `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
    return (
      <div data-testid="received-money-report-section">
        <span data-testid="received-branch-ids">
          {props.branchIds.join(",")}
        </span>
        <span data-testid="received-branches-loading">
          {String(props.branchesLoading)}
        </span>
        <span data-testid="received-dates">
          {format(props.dates.start)}..{format(props.dates.end)}
        </span>
        <span data-testid="received-exclude">
          {String(props.excludeChicken)}
        </span>
        <button
          type="button"
          onClick={() =>
            props.onDatesChange({
              start: new Date(2026, 11, 1),
              end: new Date(2026, 11, 7),
            })
          }
        >
          mock-section-dates
        </button>
        <button
          type="button"
          onClick={() => props.onExcludeChickenChange(!props.excludeChicken)}
        >
          mock-section-sin-pollo
        </button>
        <button type="button" onClick={() => props.onOpenReceipt(91)}>
          mock-section-open-receipt
        </button>
      </div>
    );
  },
}));

const LocationProbe = () => {
  const location = useLocation();
  const navigate = useNavigate();
  return (
    <>
      <span data-testid="location-search">{location.search}</span>
      <span data-testid="location-key">{location.key}</span>
      <button type="button" onClick={() => navigate(-1)}>
        mock-back
      </button>
      <button type="button" onClick={() => navigate(1)}>
        mock-forward
      </button>
    </>
  );
};

const renderPage = (entry = "/business/sucursales/conciliacion") =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <Routes>
        <Route
          path="/business/:slug/conciliacion"
          element={<BranchCashReceiptsPage />}
        />
      </Routes>
      <LocationProbe />
    </MemoryRouter>,
  );

describe("BranchCashReceiptsPage", () => {
  beforeEach(() => {
    branchState.branches = [
      { id: 1, name: "Norte" },
      { id: 2, name: "Sur" },
      { id: 3, name: "Centro" },
    ];
    branchState.excluded = [];
    state.pendingArgs.length = 0;
    state.pendingData = pending;
    state.pendingLoading = false;
    state.pendingError = false;
    state.historyData = [historyReceipt];
    state.historyLoading = false;
    state.historyError = false;
    state.reportData = receivedReport;
    state.reportArgs.length = 0;
    state.reportRefetch.mockReset();
  });

  it("shows the branch selector label only once and explains the shared filter", () => {
    renderPage();

    expect(screen.getAllByText("Sucursales")).toHaveLength(1);
    expect(screen.getByText("Filtro de sucursales")).toBeTruthy();
    expect(
      screen.getByText(
        "Aplica a Pendientes, Esperado por unidad, Dinero recibido y Una por una.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Ninguna seleccionada")).toBeTruthy();
  });

  it("renders one level of tabs with a description and no nested view toggles", () => {
    renderPage();

    expect(screen.getAllByRole("tablist")).toHaveLength(1);
    const tabs = within(
      screen.getByRole("tablist", {
        name: "Vistas de conciliación de efectivo",
      }),
    ).getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual([
      "Pendientes",
      "Esperado por unidad",
      "Dinero recibido",
      "Una por una",
    ]);
    expect(tabs[0].getAttribute("aria-selected")).toBe("true");
    expect(tabs[1].getAttribute("aria-selected")).toBe("false");
    expect(
      screen.getByText(
        "Días sin recepción y lo que falta por recibir por sucursal.",
      ),
    ).toBeTruthy();
    expect(
      screen.queryByRole("group", { name: "Vista de pendientes" }),
    ).toBeNull();
    expect(
      screen.queryByRole("group", { name: "Vista de recepciones" }),
    ).toBeNull();
    expect(screen.queryByText("Por sucursal")).toBeNull();
  });

  it("opens every view directly with its own description", () => {
    renderPage();

    fireEvent.click(screen.getByRole("tab", { name: "Esperado por unidad" }));
    expect(
      screen.getByText(
        "Esperado del rango por unidad de negocio, recibido o no.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Esperado por unidad de negocio")).toBeTruthy();
    expect(screen.queryByText("Esperado de días sin recepción")).toBeNull();
    expect(screen.queryByTestId("range-differences-summary")).toBeNull();
    expect(screen.queryByTestId("received-money-report-section")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Dinero recibido" }));
    expect(
      screen.getByText(
        "Recibido por sucursal en el rango y diferencias del periodo.",
      ),
    ).toBeTruthy();
    expect(screen.getByTestId("received-money-report-section")).toBeTruthy();
    expect(screen.getByTestId("range-differences-summary")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Una por una" }));
    expect(
      screen.getByText(
        "Cada recepción con su fecha, estado, desglose y diferencia.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("5 oct 2026")).toBeTruthy();
    expect(screen.getByTestId("range-differences-summary")).toBeTruthy();
    expect(screen.queryByTestId("received-money-report-section")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Pendientes" }));
    expect(
      screen.getByText(
        "Días sin recepción y lo que falta por recibir por sucursal.",
      ),
    ).toBeTruthy();
  });

  it("shows pending days and their expanded composition without carried balances", () => {
    renderPage();

    const summary = screen
      .getByText("Esperado de días sin recepción")
      .closest("section");
    expect(summary).toBeTruthy();
    expect(within(summary!).getByText("$300.00")).toBeTruthy();
    expect(within(summary!).getByText("3")).toBeTruthy();
    expect(screen.getAllByText("Por recibir").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$300.00").length).toBeGreaterThan(0);
    expect(screen.getAllByText("$100.00").length).toBeGreaterThan(0);
    expect(screen.queryByText("$350.00")).toBeNull();
    expect(screen.queryByText("Total pendiente")).toBeNull();
    expect(screen.queryByText("Saldo anterior")).toBeNull();
    expect(screen.queryByText(/Falta dinero|Sobra dinero/)).toBeNull();
    expect(screen.queryByText("Esperado por unidad de negocio")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Ver detalle pendiente de Norte" }),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", { name: "Ver detalle pendiente de Norte" }),
    );

    expect(screen.getByText("12 oct 2026")).toBeTruthy();
    expect(screen.getAllByText("Pendiente").length).toBeGreaterThan(0);
    expect(screen.getByText("Sin reporte")).toBeTruthy();
    expect(screen.getByText("Forma habitual:")).toBeTruthy();
    expect(screen.getByText("Pendiente por días:")).toBeTruthy();
    expect(screen.queryByText("Saldo anterior:")).toBeNull();
    expect(
      screen.getByText(
        "Solo se muestran los días que aún no tienen una recepción registrada.",
      ),
    ).toBeTruthy();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Ocultar detalle pendiente de Norte",
      }),
    );
    expect(screen.queryByText("12 oct 2026")).toBeNull();
  });

  it("opens the latest reception directly from the pending row", () => {
    renderPage();

    fireEvent.click(
      screen.getByRole("button", {
        name: /Ver última recepción de Norte del 11 oct 2026/,
      }),
    );
    expect(screen.getByTestId("detail-receipt-id").textContent).toBe("9");
  });

  it("switches between pending branches and expected by unit", () => {
    renderPage();

    fireEvent.click(screen.getByRole("tab", { name: "Esperado por unidad" }));
    expect(screen.getByText("Esperado por unidad de negocio")).toBeTruthy();
    expect(screen.getByText("Pollo")).toBeTruthy();
    expect(
      screen.queryByRole("button", { name: "Ver detalle pendiente de Norte" }),
    ).toBeNull();
    const expectedSelect = screen.getByRole("combobox", {
      name: "Sucursal del esperado",
    }) as HTMLSelectElement;
    expect(expectedSelect.value).toBe("");

    fireEvent.change(expectedSelect, { target: { value: "1" } });
    expect(state.pendingArgs[state.pendingArgs.length - 1][0]).toEqual([1]);
    expect(expectedSelect.value).toBe("1");
    expect(
      screen.getByRole("button", { name: "Limpiar selección" }),
    ).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Pendientes" }));
    expect(
      screen.getByRole("button", { name: "Ver detalle pendiente de Norte" }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("tab", { name: "Esperado por unidad" }));
    expect(
      (
        screen.getByRole("combobox", {
          name: "Sucursal del esperado",
        }) as HTMLSelectElement
      ).value,
    ).toBe("1");

    fireEvent.click(screen.getByRole("button", { name: "Limpiar selección" }));
    expect(state.pendingArgs[state.pendingArgs.length - 1][0]).toEqual([
      1, 2, 3,
    ]);
    expect(
      (
        screen.getByRole("combobox", {
          name: "Sucursal del esperado",
        }) as HTMLSelectElement
      ).value,
    ).toBe("");
  });

  it("shows receipts one by one and opens a reception detail", () => {
    renderPage();

    fireEvent.click(screen.getByRole("tab", { name: "Dinero recibido" }));
    expect(screen.getByTestId("received-money-report-section")).toBeTruthy();
    expect(screen.getByTestId("range-differences-summary")).toBeTruthy();

    fireEvent.click(screen.getByRole("tab", { name: "Una por una" }));
    expect(screen.getByText("5 oct 2026")).toBeTruthy();
    expect(screen.getByTestId("range-differences-summary")).toBeTruthy();
    expect(screen.queryByRole("columnheader", { name: "Saldo" })).toBeNull();
    expect(screen.queryByText("$777.00")).toBeNull();
    expect(
      screen.getByRole("columnheader", { name: "Diferencia" }),
    ).toBeTruthy();
    fireEvent.click(
      screen.getByRole("button", {
        name: /Ver detalle de la recepción de Norte del 5 oct 2026/,
      }),
    );
    expect(screen.getByTestId("detail-receipt-id").textContent).toBe("9");

    fireEvent.click(screen.getByText("mock-detail-voided"));
    expect(state.reportRefetch).toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Configurar" }));
    fireEvent.click(screen.getByText("mock-settings-saved"));

    fireEvent.click(
      screen.getByRole("button", { name: "Registrar recepción" }),
    );
    fireEvent.click(screen.getByText("mock-register-saved"));
    expect(state.reportRefetch).toHaveBeenCalledTimes(2);
  });

  it("filters receipts by status and shows the empty state", () => {
    state.historyData = [];
    renderPage();

    fireEvent.click(screen.getByRole("tab", { name: "Una por una" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), {
      target: { value: "VOIDED" },
    });

    expect(
      screen.getByText("No hay recepciones en el rango seleccionado."),
    ).toBeTruthy();
  });

  it("shows the range summary and keeps it unchanged with Sin pollo and the status filter", () => {
    renderPage();

    expect(state.reportArgs[state.reportArgs.length - 1][4]).toBe(false);
    fireEvent.click(screen.getByRole("tab", { name: "Dinero recibido" }));

    expect(screen.getByTestId("received-money-report-section")).toBeTruthy();
    expect(screen.getByTestId("range-differences-summary")).toBeTruthy();
    const summaryText = screen.getByTestId(
      "range-differences-summary",
    ).textContent;
    expect(state.reportArgs[state.reportArgs.length - 1][4]).toBe(true);
    expect(screen.getByText("Faltó")).toBeTruthy();
    expect(screen.getByText("$720.00")).toBeTruthy();
    expect(screen.getByText("Sobró")).toBeTruthy();
    expect(screen.getByText("$150.00")).toBeTruthy();
    expect(screen.getByText("Sin diferencia")).toBeTruthy();
    expect(screen.getByText("2 recepciones")).toBeTruthy();
    expect(screen.getByText("1 recepción")).toBeTruthy();
    expect(screen.getByText("5 recepciones")).toBeTruthy();
    expect(screen.getByText(/aunque Sin pollo esté activado/)).toBeTruthy();
    expect(screen.getByTestId("received-branch-ids").textContent).toBe("1,2,3");
    expect(screen.getByTestId("received-branches-loading").textContent).toBe(
      "false",
    );
    expect(screen.getByTestId("received-dates").textContent).toMatch(/\.\./);
    expect(screen.getByTestId("received-exclude").textContent).toBe("false");

    fireEvent.click(screen.getByRole("button", { name: "mock-section-dates" }));
    expect(screen.getByTestId("received-dates").textContent).toBe(
      "2026-12-01..2026-12-07",
    );
    expect(state.reportArgs[state.reportArgs.length - 1][1]).toBe("2026-12-01");
    expect(state.reportArgs[state.reportArgs.length - 1][2]).toBe("2026-12-07");
    fireEvent.click(
      screen.getByRole("button", { name: "mock-section-sin-pollo" }),
    );
    expect(screen.getByTestId("received-exclude").textContent).toBe("true");
    expect(state.reportArgs[state.reportArgs.length - 1][3]).toBe(true);
    expect(screen.getByTestId("range-differences-summary").textContent).toBe(
      summaryText,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "mock-section-open-receipt" }),
    );
    expect(screen.getByTestId("detail-receipt-id").textContent).toBe("91");
    fireEvent.click(screen.getByText("mock-detail-close"));

    fireEvent.click(screen.getByRole("tab", { name: "Una por una" }));
    expect(screen.getByTestId("range-differences-summary").textContent).toBe(
      summaryText,
    );
    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), {
      target: { value: "VOIDED" },
    });
    expect(screen.getByTestId("range-differences-summary").textContent).toBe(
      summaryText,
    );
    expect(screen.getByTestId("page-date-range").textContent).toBe(
      "2026-12-01..2026-12-07mock-page-dates",
    );
    fireEvent.click(screen.getByRole("button", { name: "mock-page-dates" }));
    expect(screen.getByTestId("page-date-range").textContent).toBe(
      "2026-11-02..2026-11-08mock-page-dates",
    );
    expect(state.reportArgs[state.reportArgs.length - 1][1]).toBe("2026-11-02");
    expect(state.reportArgs[state.reportArgs.length - 1][2]).toBe("2026-11-08");

    fireEvent.click(screen.getByRole("tab", { name: "Dinero recibido" }));
    expect(screen.getByTestId("received-dates").textContent).toBe(
      "2026-11-02..2026-11-08",
    );
    expect(screen.getByTestId("received-exclude").textContent).toBe("true");

    fireEvent.click(screen.getByRole("tab", { name: "Pendientes" }));
    expect(screen.queryByTestId("received-money-report-section")).toBeNull();
    expect(screen.queryByTestId("range-differences-summary")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Dinero recibido" }));
    expect(screen.getByTestId("received-dates").textContent).toBe(
      "2026-11-02..2026-11-08",
    );
    expect(screen.getByTestId("received-exclude").textContent).toBe("true");
  });

  it("handles pending loading and error states", () => {
    state.pendingLoading = true;
    const first = renderPage();
    expect(screen.getByRole("status")).toBeTruthy();
    first.unmount();

    state.pendingLoading = false;
    state.pendingError = true;
    renderPage();
    expect(
      screen.getByText(
        "No se pudo cargar el dinero pendiente de las sucursales.",
      ),
    ).toBeTruthy();
  });

  it("handles receipt loading and error states", () => {
    state.historyLoading = true;
    const first = renderPage();
    fireEvent.click(screen.getByRole("tab", { name: "Una por una" }));
    expect(screen.getByRole("status")).toBeTruthy();
    first.unmount();

    state.historyLoading = false;
    state.historyError = true;
    renderPage();
    fireEvent.click(screen.getByRole("tab", { name: "Una por una" }));
    expect(
      screen.getByText("No se pudieron cargar las recepciones."),
    ).toBeTruthy();
  });

  it("handles an empty pending summary and the all-covered detail", () => {
    state.pendingData = undefined;
    const first = renderPage();
    expect(screen.getByText("No hay sucursales para mostrar.")).toBeTruthy();
    first.unmount();

    state.pendingData = pending;
    renderPage();

    fireEvent.click(
      screen.getByRole("button", { name: "Ver detalle pendiente de Sur" }),
    );
    expect(
      screen.getByText(
        "Todos los días del rango ya tienen recepción registrada.",
      ),
    ).toBeTruthy();
    expect(screen.getByText("Sin recepciones")).toBeTruthy();
    expect(screen.queryByText("Sobra dinero")).toBeNull();
    expect(
      screen.getAllByRole("button", { name: "Registrar" })[1],
    ).toBeDisabled();
    expect(
      screen.getAllByRole("button", { name: "Registrar" })[2],
    ).not.toBeDisabled();
  });

  it("disables Registrar when there are no pending days even with an old balance", () => {
    branchState.branches = [...branchState.branches, { id: 4, name: "Oeste" }];
    const covered = pending.branches[1];
    state.pendingData = {
      ...pending,
      branches: [
        ...pending.branches,
        {
          ...covered,
          branchId: 4,
          branchName: "Oeste",
          pendingStart: null,
          pendingEnd: null,
          pendingDayCount: 0,
          expectedPending: 0,
          missingReportDays: 0,
          previousBalance: -900,
          totalPending: -900,
          lastReceivedDate: null,
          lastReceiptId: null,
          daysSinceLastReceipt: null,
          days: [],
          expectedByBusinessUnit: [],
          pendingExpectedByBusinessUnit: [],
        },
      ],
    };

    renderPage();

    const buttons = screen.getAllByRole("button", { name: "Registrar" });
    expect(buttons).toHaveLength(4);
    expect(buttons[0]).not.toBeDisabled();
    expect(buttons[1]).toBeDisabled();
    expect(buttons[2]).not.toBeDisabled();
    expect(buttons[3]).toBeDisabled();
    expect(screen.queryByText("$900.00")).toBeNull();
  });

  it("refreshes the range report after registering from Pendientes", () => {
    renderPage();

    fireEvent.click(
      screen.getByRole("button", { name: "Registrar recepción" }),
    );
    fireEvent.click(screen.getByText("mock-register-saved"));

    expect(state.reportRefetch).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("tab", { name: "Dinero recibido" }));
    expect(screen.getByTestId("range-differences-summary")).toBeTruthy();
    expect(state.reportArgs[state.reportArgs.length - 1][4]).toBe(true);
  });

  it("hides excluded branches and shows the exclusion note", () => {
    branchState.branches = [
      { id: 1, name: "Norte" },
      { id: 2, name: "Sur" },
    ];
    branchState.excluded = [{ branchId: 3, branchName: "Centro" }];

    renderPage();

    expect(
      screen.getByText(/1 sucursal excluida de la conciliación/),
    ).toBeTruthy();
    expect(
      screen.queryByRole("button", {
        name: "Ver detalle pendiente de Centro",
      }),
    ).toBeNull();
    fireEvent.click(screen.getByRole("tab", { name: "Esperado por unidad" }));
    const expectedSection = screen
      .getByText("Esperado por unidad de negocio")
      .closest("section");
    expect(expectedSection).toBeTruthy();
    expect(within(expectedSection!).getByText("Pollo")).toBeTruthy();
    expect(within(expectedSection!).queryByText("Centro")).toBeNull();
    const expectedSelect = screen.getByRole("combobox", {
      name: "Sucursal del esperado",
    });
    expect(
      within(expectedSelect).getByRole("option", { name: "Norte" }),
    ).toBeTruthy();
    expect(
      within(expectedSelect).queryByRole("option", { name: "Centro" }),
    ).toBeNull();
  });

  it("passes the expected date range to the pending query", () => {
    renderPage();
    fireEvent.click(screen.getByRole("tab", { name: "Esperado por unidad" }));

    const pickers = screen.getAllByTestId("mock-datepicker");
    expect(pickers).toHaveLength(2);

    fireEvent.change(pickers[0], { target: { value: "2026-10-01" } });
    fireEvent.change(screen.getAllByTestId("mock-datepicker")[1], {
      target: { value: "2026-10-10" },
    });

    expect(state.pendingArgs[state.pendingArgs.length - 1]).toEqual([
      [1, 2, 3],
      undefined,
      "2026-10-01",
      "2026-10-10",
    ]);
  });

  it("prefills the expected range with the last seven complete days", async () => {
    renderPage();

    await waitFor(() =>
      expect(state.pendingArgs[state.pendingArgs.length - 1]).toEqual([
        [1, 2, 3],
        undefined,
        "2026-10-08",
        "2026-10-14",
      ]),
    );
  });

  it("prunes unknown or duplicated branch ids from URL filters", async () => {
    const first = renderPage("/business/sucursales/conciliacion?branch=99");
    await waitFor(() =>
      expect(state.pendingArgs[state.pendingArgs.length - 1][0]).toEqual([
        1, 2, 3,
      ]),
    );
    first.unmount();

    state.pendingArgs.length = 0;
    renderPage("/business/sucursales/conciliacion?branches=1,1");
    await waitFor(() =>
      expect(state.pendingArgs[state.pendingArgs.length - 1][0]).toEqual([1]),
    );
    fireEvent.click(screen.getByRole("tab", { name: "Esperado por unidad" }));
    expect(
      (
        screen.getByRole("combobox", {
          name: "Sucursal del esperado",
        }) as HTMLSelectElement
      ).value,
    ).toBe("1");
  });

  it("syncs the active view with the URL, deep links and back navigation", async () => {
    renderPage("/business/sucursales/conciliacion?view=recibido&branches=1,2");

    expect(
      screen
        .getByRole("tab", { name: "Dinero recibido" })
        .getAttribute("aria-selected"),
    ).toBe("true");
    expect(screen.getByTestId("received-money-report-section")).toBeTruthy();
    await waitFor(() =>
      expect(state.reportArgs[state.reportArgs.length - 1][0]).toEqual([1, 2]),
    );
    const initialKey = screen.getByTestId("location-key").textContent;
    fireEvent.click(screen.getByRole("tab", { name: "Dinero recibido" }));
    expect(screen.getByTestId("location-key").textContent).toBe(initialKey);

    fireEvent.click(screen.getByRole("tab", { name: "Una por una" }));
    let params = new URLSearchParams(
      screen.getByTestId("location-search").textContent ?? "",
    );
    expect(params.get("view")).toBe("una-por-una");
    expect(params.get("branches")).toBe("1,2");
    expect(screen.getByText("5 oct 2026")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "mock-back" }));
    expect(
      screen
        .getByRole("tab", { name: "Dinero recibido" })
        .getAttribute("aria-selected"),
    ).toBe("true");
    expect(screen.getByTestId("received-money-report-section")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "mock-forward" }));
    expect(
      screen
        .getByRole("tab", { name: "Una por una" })
        .getAttribute("aria-selected"),
    ).toBe("true");

    fireEvent.click(screen.getByRole("button", { name: "mock-back" }));
    fireEvent.keyDown(screen.getByRole("tab", { name: "Dinero recibido" }), {
      key: "ArrowRight",
    });
    expect(
      screen
        .getByRole("tab", { name: "Una por una" })
        .getAttribute("aria-selected"),
    ).toBe("true");
    params = new URLSearchParams(
      screen.getByTestId("location-search").textContent ?? "",
    );
    expect(params.get("view")).toBe("una-por-una");

    fireEvent.keyDown(screen.getByRole("tab", { name: "Una por una" }), {
      key: "Home",
    });
    expect(
      screen
        .getByRole("tab", { name: "Pendientes" })
        .getAttribute("aria-selected"),
    ).toBe("true");

    fireEvent.keyDown(screen.getByRole("tab", { name: "Pendientes" }), {
      key: "ArrowLeft",
    });
    expect(
      screen
        .getByRole("tab", { name: "Una por una" })
        .getAttribute("aria-selected"),
    ).toBe("true");
    const detailKey = screen.getByTestId("location-key").textContent;
    fireEvent.keyDown(screen.getByRole("tab", { name: "Una por una" }), {
      key: "End",
    });
    expect(screen.getByTestId("location-key").textContent).toBe(detailKey);

    fireEvent.keyDown(screen.getByRole("tab", { name: "Una por una" }), {
      key: "Home",
    });
    fireEvent.keyDown(screen.getByRole("tab", { name: "Pendientes" }), {
      key: "ArrowRight",
      ctrlKey: true,
    });
    expect(
      screen
        .getByRole("tab", { name: "Pendientes" })
        .getAttribute("aria-selected"),
    ).toBe("true");
  });

  it("normalizes an unknown view parameter to Pendientes", async () => {
    renderPage("/business/sucursales/conciliacion?view=cualquiera&branches=1");

    expect(
      screen
        .getByRole("tab", { name: "Pendientes" })
        .getAttribute("aria-selected"),
    ).toBe("true");
    await waitFor(() => {
      const params = new URLSearchParams(
        screen.getByTestId("location-search").textContent ?? "",
      );
      expect(params.get("view")).toBe("pendientes");
      expect(params.get("branches")).toBe("1");
    });
  });

  it("keeps a receipt deep-link modal closed after changing views", () => {
    renderPage("/business/sucursales/conciliacion?receipt=9");
    expect(screen.getByTestId("detail-receipt-id").textContent).toBe("9");
    fireEvent.click(screen.getByText("mock-detail-close"));
    expect(screen.queryByTestId("detail-receipt-id")).toBeNull();

    fireEvent.click(screen.getByRole("tab", { name: "Esperado por unidad" }));

    expect(screen.queryByTestId("detail-receipt-id")).toBeNull();
    expect(screen.getByText("Esperado por unidad de negocio")).toBeTruthy();
    expect(
      new URLSearchParams(
        screen.getByTestId("location-search").textContent ?? "",
      ).get("receipt"),
    ).toBe("9");

    fireEvent.click(screen.getByRole("tab", { name: "Pendientes" }));
    expect(screen.queryByTestId("detail-receipt-id")).toBeNull();
    expect(
      screen.getByRole("button", { name: "Ver detalle pendiente de Norte" }),
    ).toBeTruthy();
  });

  it("reads the receipt and branch URL params", () => {
    const first = renderPage(
      "/business/sucursales/conciliacion?receipt=9&branches=1,2",
    );
    expect(screen.getByText("mock-detail-voided")).toBeTruthy();
    first.unmount();

    renderPage("/business/sucursales/conciliacion?branch=1");
    expect(screen.getAllByText("Norte").length).toBeGreaterThan(0);
  });
});
