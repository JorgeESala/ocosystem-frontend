import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MockResponsiveContainer } from "@/test/rechartsMock";
import ExecutiveDashboardPage from "@/features/executive-dashboard/pages/ExecutiveDashboardPage";
import type {
  ExecutiveAllowedBusinesses,
  ExecutiveDashboardView,
  ExecutiveUnitView,
} from "@/features/executive-dashboard/types/executiveDashboard.types";

vi.mock("recharts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("recharts")>()),
  ResponsiveContainer: MockResponsiveContainer,
}));

const queryMocks = vi.hoisted(() => ({
  useExecutiveDashboardData: vi.fn(),
}));

vi.mock(
  "@/features/executive-dashboard/api/executiveDashboard.queries",
  () => ({
    useExecutiveDashboardData: queryMocks.useExecutiveDashboardData,
  }),
);

const unit = (
  overrides: Partial<ExecutiveUnitView> = {},
): ExecutiveUnitView => ({
  code: "BRANCHES",
  name: "Sucursales",
  slug: "sucursales",
  sales: 1200,
  previousSales: 1000,
  chickenSales: 800,
  cost: 400,
  expenses: 200,
  profit: 200,
  cashBalance: 500,
  cashFlow: 50,
  receivable: 100,
  payable: 80,
  inventoryValue: 60,
  pendingReceipt: null,
  coverageLabel: "1 de 2 sucursales con reporte POS",
  coveragePct: 50,
  health: "partial",
  errorMessage: null,
  bridge: null,
  mermaLossQuantity: 3,
  inventoryQuantity: null,
  agedPayableBalance: null,
  agedPayableCount: null,
  retry: vi.fn(),
  ...overrides,
});

const dashboardView = (
  overrides: Partial<ExecutiveDashboardView> = {},
): ExecutiveDashboardView => ({
  units: [
    unit(),
    unit({
      code: "LIVE_CHICKEN",
      name: "Pollo vivo",
      slug: "pollo-vivo",
      sales: 2000,
      previousSales: 1800,
      chickenSales: null,
      cost: 1200,
      expenses: 300,
      profit: 500,
      cashBalance: 700,
      cashFlow: 80,
      receivable: 200,
      payable: 150,
      inventoryValue: 90,
      coverageLabel: "Estado de resultados disponible",
      coveragePct: null,
      health: "healthy",
      mermaLossQuantity: null,
      inventoryQuantity: 12,
    }),
    unit({
      code: "EGG",
      name: "Huevo",
      slug: "huevo",
      sales: 1500,
      previousSales: 1600,
      chickenSales: null,
      cost: 900,
      expenses: 200,
      profit: 400,
      cashBalance: 300,
      cashFlow: -20,
      receivable: 500,
      payable: 250,
      inventoryValue: 100,
      coverageLabel: "Estado de resultados disponible",
      coveragePct: null,
      health: "healthy",
      mermaLossQuantity: null,
      inventoryQuantity: 420,
    }),
  ],
  alerts: [],
  trend: [],
  isFetching: false,
  refetchAll: vi.fn(),
  ...overrides,
});

const renderPage = (
  allowedBusinesses: ExecutiveAllowedBusinesses = [
    "BRANCHES",
    "LIVE_CHICKEN",
    "EGG",
    "PIG",
    "VEGETABLES",
    "GROCERIES",
  ],
) =>
  render(
    <MemoryRouter>
      <ExecutiveDashboardPage allowedBusinesses={allowedBusinesses} />
    </MemoryRouter>,
  );

function formatCompactMoney(value: number): string {
  return new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

describe("ExecutiveDashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useExecutiveDashboardData.mockReturnValue(dashboardView());
  });

  it("renders the live-data executive overview and the partial-profit caveat", () => {
    renderPage();

    expect(
      screen.getByRole("heading", { name: "Panorama de la empresa" }),
    ).toBeTruthy();
    expect(screen.getByText("Ventas empresa")).toBeTruthy();
    expect(screen.getAllByText("Utilidad registrada").length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText("Parcial")).toBeTruthy();
    expect(
      screen.getAllByText(/Sucursales solo incluye pollo/).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText("Sucursales").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Pollo vivo").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Huevo").length).toBeGreaterThan(0);
    expect(screen.getByText("Unidades en preparación")).toBeTruthy();
    expect(screen.getByText("Cartera por cobrar")).toBeTruthy();
    expect(screen.getByText("Remesas pendientes de recibir")).toBeTruthy();
  });

  it("explains the sales source, comparison, and missing-data caveat on touch", () => {
    renderPage();

    const indicators = screen.getByRole("region", {
      name: "Indicadores consolidados",
    });
    const help = within(indicators).getByLabelText("¿Qué significa Ventas?");
    fireEvent.touchStart(help);

    const tooltipId = help.getAttribute("aria-describedby");
    expect(tooltipId).toBeTruthy();
    const tooltip = document.getElementById(tooltipId ?? "");
    if (!tooltip) throw new Error("No se encontró la ayuda de ventas.");
    expect(tooltip).toHaveClass("block");
    expect(tooltip).toHaveTextContent("Fuente:");
    expect(tooltip).toHaveTextContent("Resumen del tablero POS");
    expect(tooltip).toHaveTextContent("intervalo anterior de igual duración");
    expect(tooltip).toHaveTextContent("no se cuentan como cero");
  });

  it("explains the financial table calculations and branch caveat", () => {
    renderPage();
    fireEvent.click(
      screen.getByRole("tab", { name: "Comparativa y finanzas" }),
    );

    const help = screen.getByLabelText("¿Qué significa Tabla financiera?");
    fireEvent.touchStart(help);

    const tooltipId = help.getAttribute("aria-describedby");
    expect(tooltipId).toBeTruthy();
    const tooltip = document.getElementById(tooltipId ?? "");
    if (!tooltip) throw new Error("No se encontró la ayuda financiera.");
    expect(tooltip).toHaveTextContent("Participación = ventas de la unidad");
    expect(tooltip).toHaveTextContent("gastos = ventas de pollo");
    expect(tooltip).toHaveTextContent("no otros productos POS");
    expect(tooltip).toHaveTextContent("pueden ser parciales");
  });

  it("shows empty states when no configured units are available", () => {
    queryMocks.useExecutiveDashboardData.mockReturnValue(
      dashboardView({ units: [], trend: [] }),
    );
    renderPage([]);

    expect(
      screen.getByText("No hay unidades activas disponibles para mostrar."),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Datos disponibles en 0 de 0 unidades activas/),
    ).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("tab", { name: "Comparativa y finanzas" }),
    );
    expect(
      screen.getByRole("tabpanel", { name: "Comparativa y finanzas" }),
    ).not.toHaveAttribute("hidden");
    expect(
      screen.getByText(
        "No hay información financiera disponible porque no hay unidades activas.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "No hay puentes disponibles para las unidades visibles.",
      ),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("tab", { name: "Tendencias y cobertura" }),
    );
    expect(
      screen.getByText(
        "No hay tendencias ni cobertura disponibles porque no hay unidades activas.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByText(
        "No hay puntos de tendencia disponibles para este periodo.",
      ),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Cobertura y confiabilidad de datos"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Indicadores operativos propios"),
    ).not.toBeInTheDocument();
  });

  it("changes the selected period and asks the data hook for the new dates", () => {
    renderPage(["BRANCHES", "LIVE_CHICKEN", "EGG"]);
    fireEvent.click(screen.getByRole("button", { name: "30D" }));

    expect(queryMocks.useExecutiveDashboardData).toHaveBeenLastCalledWith(
      ["BRANCHES", "LIVE_CHICKEN", "EGG"],
      expect.objectContaining({
        start: expect.any(String),
        end: expect.any(String),
      }),
    );
  });

  it("switches tabs with visible selected styling and the matching panel", () => {
    renderPage();

    const tabList = screen.getByRole("tablist", {
      name: "Secciones del panorama",
    });
    const overviewTab = screen.getByRole("tab", { name: "Resumen general" });
    const financeTab = screen.getByRole("tab", {
      name: "Comparativa y finanzas",
    });

    expect(tabList.classList.contains("grid-cols-2")).toBe(true);
    expect(tabList.classList.contains("md:grid-cols-3")).toBe(true);
    expect(tabList.classList.contains("lg:flex")).toBe(true);
    expect(tabList.className).toContain("lg:flex-nowrap");
    expect(overviewTab.className).toContain("lg:shrink-0");
    expect(tabList.className).not.toContain("overflow-x-auto");
    expect(overviewTab.getAttribute("aria-selected")).toBe("true");
    expect(overviewTab.className).toContain("bg-transparent");
    expect(overviewTab.className).toContain("border-blue-400");
    expect(overviewTab.className).toContain("font-semibold");
    expect(overviewTab.className).toContain("text-white");
    expect(overviewTab.className).not.toContain("bg-white");
    expect(financeTab.className).toContain("font-medium");
    expect(financeTab.className).toContain("text-slate-400");
    const trendsTab = screen.getByRole("tab", {
      name: "Tendencias y cobertura",
    });
    expect(trendsTab.classList.contains("border-slate-800")).toBe(true);
    expect(trendsTab.classList.contains("lg:border-transparent")).toBe(true);
    expect(trendsTab.classList.contains("last:col-span-2")).toBe(true);
    expect(trendsTab.classList.contains("md:last:col-span-1")).toBe(true);

    fireEvent.click(financeTab);
    expect(financeTab.getAttribute("aria-selected")).toBe("true");
    expect(financeTab.className).toContain("border-blue-400");
    expect(financeTab.className).toContain("font-semibold");
    expect(overviewTab.className).toContain("text-slate-400");
    expect(
      screen.getByRole("tabpanel", { name: "Comparativa y finanzas" }).id,
    ).toBe("panel-finance");
    expect(screen.getByText("TOTAL EMPRESA")).toBeTruthy();
    expect(screen.getByText("Puente Ventas → Efectivo")).toBeTruthy();

    fireEvent.click(
      screen.getByRole("tab", { name: "Tendencias y cobertura" }),
    );
    expect(screen.getByText("Tendencia comparativa de ventas")).toBeTruthy();
    expect(screen.getByText("Cobertura y confiabilidad de datos")).toBeTruthy();
  });

  it("keeps receivables and pending branch remesa receipts separate", () => {
    queryMocks.useExecutiveDashboardData.mockReturnValue(
      dashboardView({
        units: [
          unit({
            code: "BRANCHES",
            name: "Sucursales",
            slug: "sucursales",
            receivable: null,
            pendingReceipt: 100,
          }),
          unit({
            code: "EGG",
            name: "Huevo",
            slug: "huevo",
            receivable: 200,
            pendingReceipt: null,
          }),
        ],
      }),
    );

    renderPage();

    const indicators = screen.getByRole("region", {
      name: "Indicadores consolidados",
    });
    expect(within(indicators).getByText("Cartera por cobrar")).toBeTruthy();
    expect(
      within(indicators).getByText("Remesas pendientes de recibir"),
    ).toBeTruthy();
    expect(within(indicators).getByText(formatCompactMoney(200))).toBeTruthy();
    expect(within(indicators).getByText(formatCompactMoney(100))).toBeTruthy();
    expect(within(indicators).queryByText(formatCompactMoney(300))).toBeNull();

    fireEvent.click(
      screen.getByRole("tab", { name: "Comparativa y finanzas" }),
    );
    expect(
      screen.getByRole("columnheader", { name: "Por cobrar" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("columnheader", { name: "Pendiente de recibir" }),
    ).toBeTruthy();
  });

  it("labels branch chicken expenses and the company total as partial", () => {
    renderPage(["BRANCHES", "LIVE_CHICKEN", "EGG"]);
    fireEvent.click(
      screen.getByRole("tab", { name: "Comparativa y finanzas" }),
    );

    expect(screen.getByRole("columnheader", { name: "Gastos*" })).toBeTruthy();
    const branchRow = screen.getByRole("row", { name: /Sucursales/ });
    const branchCells = within(branchRow).getAllByRole("cell");
    expect(branchCells[4]?.textContent).toContain("*");

    const totalRow = screen.getByRole("row", { name: /TOTAL EMPRESA/ });
    const totalCells = within(totalRow).getAllByRole("cell");
    expect(totalCells[4]?.textContent).toContain("*");
    expect(
      screen.getByText(
        /En Sucursales, costos, gastos y utilidad corresponden solo a pollo\. Los gastos totales son parciales porque no incluyen otros productos POS/,
      ),
    ).toBeTruthy();
    expect(totalCells[totalCells.length - 1]?.textContent).toBe(
      "Corte parcial",
    );
  });

  it("shows only preparation businesses the user can access", () => {
    queryMocks.useExecutiveDashboardData.mockReturnValue(
      dashboardView({
        units: [
          unit({
            code: "EGG",
            name: "Huevo",
            slug: "huevo",
          }),
        ],
      }),
    );

    renderPage(["EGG", "PIG"]);

    expect(screen.getByText("Cerdo")).toBeTruthy();
    expect(screen.queryByText("Verduras")).toBeNull();
    expect(screen.queryByText("Abarrotes")).toBeNull();
  });

  it("mounts the trend chart only after its panel becomes visible", () => {
    queryMocks.useExecutiveDashboardData.mockReturnValue(
      dashboardView({
        trend: [{ period: "2026-12-01", EGG: 300 }],
      }),
    );

    renderPage();

    expect(screen.queryByTestId("responsive-container")).toBeNull();
    fireEvent.click(
      screen.getByRole("tab", { name: "Tendencias y cobertura" }),
    );
    expect(screen.getByTestId("responsive-container")).toBeTruthy();
    expect(screen.getByTitle("Cajas")).toBeTruthy();
    expect(screen.getByTitle("Casilleros")).toBeTruthy();
  });

  it("does not mark product-only profit as partial when its data is complete", () => {
    queryMocks.useExecutiveDashboardData.mockReturnValue(
      dashboardView({
        units: [
          unit({
            code: "LIVE_CHICKEN",
            name: "Pollo vivo",
            slug: "pollo-vivo",
            health: "healthy",
            errorMessage: null,
          }),
          unit({
            code: "EGG",
            name: "Huevo",
            slug: "huevo",
            health: "healthy",
            errorMessage: null,
          }),
        ],
      }),
    );

    renderPage(["LIVE_CHICKEN", "EGG"]);

    const indicators = screen.getByRole("region", {
      name: "Indicadores consolidados",
    });
    expect(within(indicators).queryByText("Parcial")).toBeNull();
  });

  it("labels the prior comparison as partial when a unit has no prior sales", () => {
    queryMocks.useExecutiveDashboardData.mockReturnValue(
      dashboardView({
        units: [
          unit({
            code: "LIVE_CHICKEN",
            name: "Pollo vivo",
            slug: "pollo-vivo",
            sales: 500,
            previousSales: 400,
            health: "healthy",
          }),
          unit({
            code: "EGG",
            name: "Huevo",
            slug: "huevo",
            sales: 300,
            previousSales: null,
            health: "partial",
          }),
        ],
      }),
    );

    renderPage(["LIVE_CHICKEN", "EGG"]);

    const indicators = screen.getByRole("region", {
      name: "Indicadores consolidados",
    });
    expect(
      within(indicators).getByText(/Comparativo anterior:.*Parcial/),
    ).toBeTruthy();
  });

  it("shows unavailable financial totals without a partial percentage or asterisk", () => {
    queryMocks.useExecutiveDashboardData.mockReturnValue(
      dashboardView({
        units: [
          unit({
            code: "EGG",
            name: "Huevo",
            slug: "huevo",
            sales: null,
            previousSales: null,
            chickenSales: null,
            cost: null,
            expenses: null,
            profit: null,
            cashBalance: null,
            cashFlow: null,
            receivable: null,
            pendingReceipt: null,
            payable: null,
            inventoryValue: null,
            health: "error",
          }),
        ],
      }),
    );

    renderPage(["EGG"]);
    fireEvent.click(
      screen.getByRole("tab", { name: "Comparativa y finanzas" }),
    );

    const totalRow = screen.getByRole("row", { name: /TOTAL EMPRESA/ });
    const cells = within(totalRow).getAllByRole("cell");
    expect(cells[2]?.textContent).toBe("—");
    expect(cells[3]?.textContent).toBe("—");
    expect(cells[cells.length - 1]?.textContent).toBe("Sin datos");
  });

  it("opens a unit detail panel with its business link", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Sucursales/ }));

    expect(screen.getByText(/Resumen ejecutivo · Sucursales/)).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Abrir \/business\/sucursales/ }),
    ).toBeTruthy();
  });

  it("keeps healthy unit data visible when another unit query fails", () => {
    queryMocks.useExecutiveDashboardData.mockReturnValue(
      dashboardView({
        units: [
          unit({
            health: "error",
            sales: null,
            errorMessage: "No se pudo cargar Sucursales.",
          }),
          unit({
            code: "EGG",
            name: "Huevo",
            slug: "huevo",
            health: "healthy",
            sales: 1500,
            errorMessage: null,
          }),
        ],
      }),
    );

    renderPage();

    expect(screen.getByText("No se pudo cargar Sucursales.")).toBeTruthy();
    expect(screen.getAllByText("Huevo").length).toBeGreaterThan(0);
    expect(
      screen.getByRole("button", { name: "Reintentar Sucursales" }),
    ).toBeTruthy();
  });

  it("renders egg inventory with the shared quantity display", () => {
    renderPage();
    fireEvent.click(screen.getByRole("button", { name: /Huevo/ }));

    const detail = screen.getByRole("region", {
      name: "Resumen ejecutivo · Huevo",
    });
    expect(within(detail).getByTitle("Cajas")).toBeTruthy();
    expect(within(detail).getByTitle("Casilleros")).toBeTruthy();
  });
});
