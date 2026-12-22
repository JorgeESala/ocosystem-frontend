import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import * as XLSX from "xlsx";
import { MockResponsiveContainer } from "@/test/rechartsMock";
import type { Permission } from "@/auth/permissions";
import type { ConsolidatedSalesReportDTO } from "../api/consolidatedSales.api";
import type { ProductAnalyticsDTO } from "../api/productAnalytics.api";
import { ConsolidatedSalesDashboard } from "../components/ConsolidatedSalesDashboard";

vi.mock("../components/ReferenceProductModal", () => ({
  ReferenceProductModal: ({ onClose }: { onClose: () => void }) => (
    <div>
      <p>Producto de referencia por sucursal</p>
      <button onClick={onClose}>Cerrar modal</button>
    </div>
  ),
}));

const expectedSalesState = vi.hoisted(() => ({
  isError: false,
  refetch: vi.fn(),
}));

const permissionState = vi.hoisted(() => ({
  role: "ADMIN" as "ADMIN" | "MANAGER" | "USER",
}));

const analyticsQueries = vi.hoisted(
  () => [] as (Record<string, unknown> | undefined)[],
);

vi.mock("recharts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("recharts")>()),
  ResponsiveContainer: MockResponsiveContainer,
}));

vi.mock("@/hooks/usePermissions", async () => {
  const permissions = await import("@/auth/permissions");
  return {
    usePermissions: () => {
      const role = permissionState.role;
      return {
        role,
        isAdmin: role === "ADMIN",
        can: (permission: string) =>
          permissions.hasPermission(role, permission as Permission),
      };
    },
  };
});

vi.mock("xlsx", () => ({
  utils: {
    book_new: vi.fn(() => ({})),
    aoa_to_sheet: vi.fn(() => ({})),
    book_append_sheet: vi.fn(),
  },
  writeFile: vi.fn(),
}));

vi.mock("../utils/scrollToSection", () => ({
  scrollToSection: vi.fn(),
}));

vi.mock("../utils/reportExcel", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../utils/reportExcel")>()),
  fetchAllProductAnalytics: vi.fn(async () => []),
}));

const report: ConsolidatedSalesReportDTO = {
  summary: {
    totalSales: 1000,
    totalUnits: 10,
    totalTickets: 5,
    realTickets: 4,
    totalSlaughtered: 5,
    totalChickenTickets: 3,
    ticketsWithComplements: 1,
    avgChickenOnlyTicketValue: 100,
    avgFullTicketValue: 200,
    attachRate: 50,
    avgTicket: 250,
    mermaQuantity: 0,
    mermaLossQuantity: 0,
  },
  previousSummary: null,
  branchSummary: [
    {
      branchId: 1,
      branchName: "Centro",
      totalSales: 1000,
      chickenSales: 800,
      totalTickets: 5,
      realTickets: 4,
      avgTicket: 250,
      totalSlaughtered: 5,
      mermaQuantity: 0,
      totalChickenTickets: 3,
      ticketsWithComplements: 1,
      attachRate: 50,
      daysWithReport: 7,
    },
  ],
  previousBranchSummary: [],
  dailySales: [
    { day: "2026-06-01", totalSales: 1000, totalTickets: 5, realTickets: 4 },
  ],
  categories: [
    { categoryId: 1, categoryName: "Pollo", totalSales: 800, quantitySold: 5 },
  ],
  categoryCosts: [{ categoryId: 1, categoryName: "Pollo", totalCost: 500 }],
};

let currentReport: ConsolidatedSalesReportDTO = report;

const analytics: ProductAnalyticsDTO = {
  startDate: "2026-06-01",
  endDate: "2026-06-07",
  total: 0,
  products: [],
};

vi.mock("../components/CategoryMixCard", () => ({
  CategoryMixCard: ({
    title,
    categories,
  }: {
    title?: string;
    categories: unknown[];
  }) => <div>{`${title ?? "Ventas por categoría"}:${categories.length}`}</div>,
}));

vi.mock("@/features/branches/branch/reportBranches.queries", () => ({
  useReportBranches: () => ({
    branches: [{ id: 1, name: "Centro" }],
    excluded: [],
    isLoading: false,
  }),
}));

vi.mock("../api/consolidatedSales.queries", () => ({
  useConsolidatedSalesReport: () => ({
    data: currentReport,
    isLoading: false,
    isError: false,
  }),
}));

vi.mock("../api/expectedSales.queries", () => ({
  useExpectedSalesReport: () => ({
    data: expectedSalesState.isError
      ? undefined
      : {
          summary: {
            expectedKg: 1000,
            reportedKg: 1050,
            differenceKg: 50,
            variancePct: 5,
            birdsSold: 600,
            avgChickenWeight: 1.9,
            salesCount: 3,
            salesWithoutWeight: 0,
            salesWithoutReportedKg: 0,
            daysWithData: 1,
            wastePerChickenKg: 0.25,
            expectedMoney: 45000,
            reportedMoney: 46000,
            comparableReportedMoney: 46000,
            moneyDifference: 1000,
            effectivePricePerKg: 45,
            daysWithoutPrice: 0,
            comparableDays: 1,
            branchesWithoutReference: 0,
            salesWithZeroMoney: 0,
            salesWithoutReportedMoney: 0,
            daysWithoutReportedMoney: 0,
          },
          branches: [
            {
              branchId: 1,
              branchName: "Centro",
              expectedKg: 1000,
              reportedKg: 1050,
              differenceKg: 50,
              variancePct: 5,
              birdsSold: 600,
              avgChickenWeight: 1.9,
              salesCount: 3,
              salesWithoutWeight: 0,
              salesWithoutReportedKg: 0,
              daysWithData: 1,
            },
          ],
          daily: [
            {
              branchId: 1,
              branchName: "Centro",
              day: "2026-06-01",
              expectedKg: 1000,
              reportedKg: 1050,
              differenceKg: 50,
              variancePct: 5,
              birdsSold: 600,
              avgChickenWeight: 1.9,
              salesCount: 3,
              salesWithoutWeight: 0,
              salesWithoutReportedKg: 0,
            },
          ],
        },
    isLoading: false,
    isError: expectedSalesState.isError,
    refetch: expectedSalesState.refetch,
  }),
}));

vi.mock("../api/productAnalytics.queries", () => ({
  useProductAnalytics: (
    _branchIds: number[],
    _start: Date,
    _end: Date,
    query?: Record<string, unknown>,
  ) => {
    analyticsQueries.push(query);
    return { data: analytics, isLoading: false };
  },
  useProductDetail: () => ({ data: null, isLoading: false, isError: false }),
}));

vi.mock("../api/wasteReport.queries", () => ({
  useWasteReport: () => ({ data: null, isLoading: false, isError: false }),
}));

describe("ConsolidatedSalesDashboard category costs", () => {
  beforeEach(() => {
    permissionState.role = "ADMIN";
    currentReport = report;
    expectedSalesState.isError = false;
    expectedSalesState.refetch.mockClear();
    analyticsQueries.length = 0;
    vi.mocked(XLSX.utils.aoa_to_sheet).mockClear();
    vi.mocked(XLSX.utils.book_append_sheet).mockClear();
    vi.mocked(XLSX.writeFile).mockClear();
  });

  it("renders the sales and costs category cards in the consolidated report", () => {
    render(
      <MemoryRouter>
        <ConsolidatedSalesDashboard
          dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
          onDatesChange={() => undefined}
          selectedBranchIds={[]}
          onSelectedBranchIdsChange={() => undefined}
          onSelectBranch={() => undefined}
        />
      </MemoryRouter>,
    );

    expect(screen.getByText("Ventas por categoría:1")).toBeTruthy();
    expect(screen.getByText("Costos por categoría:1")).toBeTruthy();
  });

  it("defaults the branch summary sort to pollo beneficiado", () => {
    render(
      <MemoryRouter>
        <ConsolidatedSalesDashboard
          dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
          onDatesChange={() => undefined}
          selectedBranchIds={[]}
          onSelectedBranchIdsChange={() => undefined}
          onSelectBranch={() => undefined}
        />
      </MemoryRouter>,
    );

    expect(screen.getByLabelText("Ordenar por")).toHaveValue(
      "totalSlaughtered",
    );
    expect(screen.getByText("Mayor a menor")).toBeTruthy();
  });

  it("exports expected sales without the expected section", async () => {
    const writeFile = vi.mocked(XLSX.writeFile);

    render(
      <MemoryRouter>
        <ConsolidatedSalesDashboard
          dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
          onDatesChange={() => undefined}
          selectedBranchIds={[]}
          onSelectedBranchIdsChange={() => undefined}
          onSelectBranch={() => undefined}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("heading", {
        name: "Resumen de sucursales (solo pollo)",
      }),
    ).toBeTruthy();
    expect(
      screen.queryByRole("heading", { name: /Venta esperada vs vendida/ }),
    ).toBeNull();
    expect(screen.queryByText("Venta Esperada")).toBeNull();

    fireEvent.click(
      screen.getByRole("button", { name: /Producto de referencia/ }),
    );
    expect(
      screen.getByText("Producto de referencia por sucursal"),
    ).toBeTruthy();
    fireEvent.click(screen.getByText("Cerrar modal"));

    fireEvent.click(screen.getByText(/Exportar Excel/));

    await waitFor(() => expect(writeFile).toHaveBeenCalled());

    const exportedRows = vi
      .mocked(XLSX.utils.aoa_to_sheet)
      .mock.calls.map(([rows]) => rows as (string | number)[][]);
    const summarySheet = exportedRows.find(
      (rows) => rows[0]?.[0] === "Reporte consolidado de sucursales",
    );
    const branchSheet = exportedRows.find(
      (rows) => rows[0]?.[0] === "Sucursal",
    );

    expect(summarySheet).toContainEqual([
      "Venta de pollo (reportes de sucursal)",
      800,
    ]);
    expect(branchSheet?.[0]).toContain("Venta de pollo");
    expect(branchSheet?.[0]).not.toContain("Ticket promedio");
    expect(branchSheet?.[0]).toHaveLength(18);
    expect(branchSheet?.[1]).toHaveLength(18);
    expect(branchSheet?.[1]?.[1]).toBe(800);
  });

  it("shows the expected sales error and retries", () => {
    expectedSalesState.isError = true;

    render(
      <MemoryRouter>
        <ConsolidatedSalesDashboard
          dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
          onDatesChange={() => undefined}
          selectedBranchIds={[]}
          onSelectedBranchIdsChange={() => undefined}
          onSelectBranch={() => undefined}
        />
      </MemoryRouter>,
    );

    expect(
      screen.getAllByText(/No se pudo cargar la venta esperada/).length,
    ).toBeGreaterThan(0);

    fireEvent.click(
      screen.getByRole("button", { name: /Reintentar venta esperada/ }),
    );

    expect(expectedSalesState.refetch).toHaveBeenCalledTimes(1);
  });

  it("selects today from the date presets", () => {
    const onDatesChange = vi.fn();

    render(
      <MemoryRouter>
        <ConsolidatedSalesDashboard
          dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
          onDatesChange={onDatesChange}
          selectedBranchIds={[]}
          onSelectedBranchIdsChange={() => undefined}
          onSelectBranch={() => undefined}
        />
      </MemoryRouter>,
    );

    const presets = within(screen.getByTestId("date-range-presets"));
    fireEvent.click(presets.getByRole("button", { name: "Hoy" }));

    expect(onDatesChange).toHaveBeenCalledTimes(1);
    const [start, end] = onDatesChange.mock.calls[0];
    const today = new Date().toDateString();
    expect(start.toDateString()).toBe(today);
    expect(end.toDateString()).toBe(today);
  });

  it("shows the full overview to admins", () => {
    render(
      <MemoryRouter>
        <ConsolidatedSalesDashboard
          dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
          onDatesChange={() => undefined}
          selectedBranchIds={[]}
          onSelectedBranchIdsChange={() => undefined}
          onSelectBranch={() => undefined}
        />
      </MemoryRouter>,
    );

    expect(screen.getAllByText("Pérdida Neta (Merma)").length).toBeGreaterThan(
      0,
    );
    expect(screen.getAllByText("Sucursales Reportando").length).toBeGreaterThan(
      0,
    );
    expect(screen.getByText("Tendencia de Ingresos Reales")).toBeTruthy();
    expect(screen.getByText("Productos Estrella (Top 5)")).toBeTruthy();
    expect(
      screen.getByRole("heading", {
        name: "Resumen de sucursales (solo pollo)",
      }),
    ).toBeTruthy();
  });

  it.each(["MANAGER", "USER"] as const)(
    "hides the overview for %s while keeping ranking and everything below",
    (role) => {
      permissionState.role = role;

      render(
        <MemoryRouter>
          <ConsolidatedSalesDashboard
            dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
            onDatesChange={() => undefined}
            selectedBranchIds={[]}
            onSelectedBranchIdsChange={() => undefined}
            onSelectBranch={() => undefined}
          />
        </MemoryRouter>,
      );

      expect(screen.queryAllByText("Pérdida Neta (Merma)")).toHaveLength(0);
      expect(screen.queryAllByText("Sucursales Reportando")).toHaveLength(0);
      expect(screen.queryByText("Tendencia de Ingresos Reales")).toBeNull();
      expect(screen.queryByText("Productos Estrella (Top 5)")).toBeNull();
      expect(
        screen.getByRole("heading", {
          name: "Resumen de sucursales (solo pollo)",
        }),
      ).toBeTruthy();
      expect(screen.getByText("Ventas por categoría:1")).toBeTruthy();
      expect(screen.getByText("Costos por categoría:1")).toBeTruthy();
      expect(screen.queryByText(/Tickets por día/)).toBeTruthy();
      expect(analyticsQueries.some((query) => query?.enabled === false)).toBe(
        true,
      );
    },
  );

  it("renders the restricted payload for managers and users", () => {
    permissionState.role = "USER";
    currentReport = {
      ...report,
      summary: {
        totalSales: report.summary.totalSales,
        realTickets: report.summary.realTickets,
        totalUnits: null,
        totalTickets: null,
        totalSlaughtered: null,
        totalChickenTickets: null,
        ticketsWithComplements: null,
        avgChickenOnlyTicketValue: null,
        avgFullTicketValue: null,
        attachRate: null,
        avgTicket: null,
        mermaQuantity: null,
        mermaLossQuantity: null,
      },
      previousSummary: null,
      dailySales: [
        {
          day: "2026-06-01",
          totalSales: null,
          totalTickets: null,
          realTickets: 4,
        },
      ],
    };

    render(
      <MemoryRouter>
        <ConsolidatedSalesDashboard
          dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
          onDatesChange={() => undefined}
          selectedBranchIds={[]}
          onSelectedBranchIdsChange={() => undefined}
          onSelectBranch={() => undefined}
        />
      </MemoryRouter>,
    );

    expect(screen.queryByText("Tendencia de Ingresos Reales")).toBeNull();
    expect(
      screen.getByRole("heading", {
        name: "Resumen de sucursales (solo pollo)",
      }),
    ).toBeTruthy();
    expect(screen.getByText("Ventas por categoría:1")).toBeTruthy();
    expect(screen.getAllByText("· 4 tickets").length).toBeGreaterThan(0);
  });

  it("keeps the full export for admins", async () => {
    render(
      <MemoryRouter>
        <ConsolidatedSalesDashboard
          dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
          onDatesChange={() => undefined}
          selectedBranchIds={[]}
          onSelectedBranchIdsChange={() => undefined}
          onSelectBranch={() => undefined}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Exportar Excel/ }));
    await waitFor(() => expect(XLSX.writeFile).toHaveBeenCalled());

    const sheetNames = vi
      .mocked(XLSX.utils.book_append_sheet)
      .mock.calls.map((call) => call[2]);

    expect(sheetNames).toEqual([
      "Resumen",
      "Sucursales",
      "Ventas Diarias",
      "Categorías",
      "Venta esperada",
      "Venta esperada por sucursal",
    ]);
  });

  it("exports only visible sheets for non-admin roles", async () => {
    permissionState.role = "MANAGER";

    render(
      <MemoryRouter>
        <ConsolidatedSalesDashboard
          dates={{ start: new Date(2026, 5, 1), end: new Date(2026, 5, 7) }}
          onDatesChange={() => undefined}
          selectedBranchIds={[]}
          onSelectedBranchIdsChange={() => undefined}
          onSelectBranch={() => undefined}
        />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: /Exportar Excel/ }));
    await waitFor(() => expect(XLSX.writeFile).toHaveBeenCalled());

    const sheetNames = vi
      .mocked(XLSX.utils.book_append_sheet)
      .mock.calls.map((call) => call[2]);

    expect(sheetNames).toEqual(["Sucursales", "Categorías"]);
  });
});
