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

vi.mock("recharts", async (importOriginal) => ({
  ...(await importOriginal<typeof import("recharts")>()),
  ResponsiveContainer: MockResponsiveContainer,
}));

vi.mock("@/hooks/useAuthRole", () => ({
  useAuthRole: () => ({ isAdmin: true }),
}));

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
    data: report,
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
  useProductAnalytics: () => ({ data: analytics, isLoading: false }),
  useProductDetail: () => ({ data: null, isLoading: false, isError: false }),
}));

vi.mock("../api/wasteReport.queries", () => ({
  useWasteReport: () => ({ data: null, isLoading: false, isError: false }),
}));

describe("ConsolidatedSalesDashboard category costs", () => {
  beforeEach(() => {
    expectedSalesState.isError = false;
    expectedSalesState.refetch.mockClear();
    vi.mocked(XLSX.utils.aoa_to_sheet).mockClear();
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
});
