import { afterEach, describe, it, expect, vi, beforeEach } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import BranchExpensesPage from "../pages/BranchExpensesPage";
import type {
  BranchExpenseAnalyticsResponse,
  BranchExpenseResponseDTO,
} from "../types";

const mocks = vi.hoisted(() => ({
  useBranches: vi.fn(),
  useBranchExpensesSearch: vi.fn(),
  useBranchExpenseComparison: vi.fn(),
  useBranchExpenseAnalytics: vi.fn(),
  useExpenseCategories: vi.fn(),
  useBranchBusinessCategories: vi.fn(),
}));

vi.mock("@/features/branches/branch/branch.queries", () => ({
  useBranches: mocks.useBranches,
}));

vi.mock("../api/branch-expenses.queries", () => ({
  useBranchExpensesSearch: mocks.useBranchExpensesSearch,
  useBranchExpenseComparison: mocks.useBranchExpenseComparison,
  useBranchExpenseAnalytics: mocks.useBranchExpenseAnalytics,
}));

vi.mock("../api/branch-categories.queries", () => ({
  useExpenseCategories: mocks.useExpenseCategories,
  useBranchBusinessCategories: mocks.useBranchBusinessCategories,
}));

vi.mock("../components/BranchExpenseModal", () => ({
  default: () => null,
}));

const expense: BranchExpenseResponseDTO = {
  id: 1,
  branchId: 1,
  branchName: "Centro",
  expenseCategoryId: 11,
  expenseCategoryName: "Papeleria",
  businessUnitCategoryId: 21,
  businessUnitCategoryName: "Pollo",
  amount: 150,
  date: "2026-06-01",
  reason: "Compra de plumas",
};

const secondExpense: BranchExpenseResponseDTO = {
  id: 2,
  branchId: 1,
  branchName: "Centro",
  expenseCategoryId: 12,
  expenseCategoryName: "Limpieza",
  businessUnitCategoryId: 21,
  businessUnitCategoryName: "Pollo",
  amount: 300,
  date: "2026-06-02",
  reason: "Jabon y desinfectante",
};

const analytics: BranchExpenseAnalyticsResponse = {
  current: { totalAmount: 350, expenseCount: 2, averageAmount: 175 },
  previous: { totalAmount: 300, expenseCount: 2, averageAmount: 150 },
  amountDifference: 50,
  amountVariationPct: 16.67,
  countDifference: 0,
  countVariationPct: 0,
  buckets: [],
  categories: [
    {
      id: 10,
      code: "COSTO_VENTAS",
      name: "Costo de ventas",
      parentId: null,
      parentName: null,
      reportGroup: "COSTO",
      currentAmount: 350,
      currentCount: 2,
      previousAmount: 300,
      previousCount: 2,
      amountDifference: 50,
      amountVariationPct: 16.67,
      countDifference: 0,
      countVariationPct: 0,
      children: [
        {
          id: 11,
          code: "GAS_LP",
          name: "Gas LP",
          parentId: 10,
          parentName: "Costo de ventas",
          reportGroup: "COSTO",
          currentAmount: 350,
          currentCount: 2,
          previousAmount: 300,
          previousCount: 2,
          amountDifference: 50,
          amountVariationPct: 16.67,
          countDifference: 0,
          countVariationPct: 0,
          children: [],
        },
      ],
    },
  ],
  branches: [
    {
      id: 1,
      name: "Centro",
      currentAmount: 350,
      currentCount: 2,
      previousAmount: 300,
      previousCount: 2,
      amountDifference: 50,
      amountVariationPct: 16.67,
      countDifference: 0,
      countVariationPct: 0,
    },
  ],
  businessUnits: [],
};

const renderPage = () =>
  render(
    <MemoryRouter>
      <BranchExpensesPage />
    </MemoryRouter>,
  );

describe("BranchExpensesPage", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(2026, 10, 11));
    vi.clearAllMocks();
    mocks.useBranches.mockReturnValue({
      data: [{ id: 1, name: "Centro" }],
      isLoading: false,
    });
    mocks.useExpenseCategories.mockReturnValue({
      data: [
        { id: 11, name: "Papeleria" },
        { id: 12, name: "Limpieza" },
      ],
    });
    mocks.useBranchBusinessCategories.mockReturnValue({
      data: [{ id: 21, name: "Pollo" }],
    });
    mocks.useBranchExpensesSearch.mockReturnValue({
      data: [expense],
      isLoading: false,
      isError: false,
    });
    mocks.useBranchExpenseComparison.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    });
    mocks.useBranchExpenseAnalytics.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
    });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("consulta automáticamente el mes en curso y todas las sucursales", () => {
    renderPage();

    expect(mocks.useBranchExpensesSearch).toHaveBeenCalledWith({
      branchIds: [],
      startDate: new Date(2026, 10, 1),
      endDate: new Date(2026, 10, 11),
    });
    expect(mocks.useBranchExpenseComparison).toHaveBeenCalledWith({
      branchIds: [],
      businessUnitCategoryIds: [],
      expenseCategoryIds: [],
      reason: "",
      startDate: new Date(2026, 10, 1),
      endDate: new Date(2026, 10, 11),
      previousStartDate: new Date(2026, 9, 1),
      previousEndDate: new Date(2026, 9, 11),
    });

    expect(screen.getByText("Resumen Ejecutivo")).toBeTruthy();
    expect(screen.getByText(/Todas las sucursales/)).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Buscar" })).toBeNull();
  });

  it("compara octubre contra septiembre con el botón de sugerencia", () => {
    renderPage();

    fireEvent.click(
      screen.getByRole("button", { name: "Comparar últimos 2 meses" }),
    );

    expect(mocks.useBranchExpensesSearch).toHaveBeenLastCalledWith({
      branchIds: [],
      startDate: new Date(2026, 9, 1),
      endDate: new Date(2026, 9, 31),
    });
    expect(mocks.useBranchExpenseComparison).toHaveBeenLastCalledWith({
      branchIds: [],
      businessUnitCategoryIds: [],
      expenseCategoryIds: [],
      reason: "",
      startDate: new Date(2026, 9, 1),
      endDate: new Date(2026, 9, 31),
      previousStartDate: new Date(2026, 8, 1),
      previousEndDate: new Date(2026, 8, 30),
    });
  });

  it("compara todas las unidades cuando no hay una seleccionada", () => {
    renderPage();

    expect(mocks.useBranchExpenseComparison).toHaveBeenCalledWith(
      expect.objectContaining({
        businessUnitCategoryIds: [],
        expenseCategoryIds: [],
        reason: "",
      }),
    );
    expect(screen.getByText(/Todas las unidades/)).toBeTruthy();
  });

  it("filtra la comparativa por la unidad y el motivo seleccionados", () => {
    mocks.useBranchBusinessCategories.mockReturnValue({
      data: [
        { id: 21, name: "Pollo" },
        { id: 22, name: "Huevo" },
      ],
    });

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Huevo" }));
    fireEvent.change(screen.getByPlaceholderText("Ej. plumas"), {
      target: { value: "gas" },
    });

    expect(mocks.useBranchExpenseComparison).toHaveBeenLastCalledWith(
      expect.objectContaining({
        businessUnitCategoryIds: [22],
        reason: "gas",
      }),
    );
  });

  it("mantiene el selector de sucursales por encima del encabezado", () => {
    renderPage();

    const filterSection = screen.getByText("Sucursales").closest("section");

    expect(filterSection).toHaveClass("lg:z-40");
    expect(filterSection).toHaveClass("lg:top-[51px]");
  });

  it("explica cómo leer el resumen, los desgloses y la tabla", () => {
    renderPage();

    expect(screen.getByLabelText("¿Cómo leer esta página?")).toBeTruthy();
    expect(screen.getByLabelText("Total gastado")).toBeTruthy();
    expect(screen.getByLabelText("Movimientos")).toBeTruthy();
    expect(screen.getByLabelText("Promedio")).toBeTruthy();
    expect(screen.getByLabelText("Sucursal líder")).toBeTruthy();
    expect(screen.getAllByLabelText("Cómo leer este desglose")).toHaveLength(3);
    expect(screen.getByLabelText("Alcance de la búsqueda")).toBeTruthy();
  });

  it("incluye todas las unidades seleccionadas en la comparativa", () => {
    mocks.useBranchBusinessCategories.mockReturnValue({
      data: [
        { id: 21, name: "Pollo" },
        { id: 22, name: "Huevo" },
      ],
    });

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Huevo" }));
    fireEvent.click(screen.getByRole("button", { name: "Pollo" }));

    expect(mocks.useBranchExpenseComparison).toHaveBeenLastCalledWith(
      expect.objectContaining({
        businessUnitCategoryIds: [22, 21],
      }),
    );
    expect(screen.getByText(/2 unidades/)).toBeTruthy();
  });

  it("muestra los gastos devueltos por la consulta", () => {
    renderPage();

    expect(screen.getByText("Compra de plumas")).toBeTruthy();
    expect(screen.getAllByText("Centro").length).toBeGreaterThan(0);
  });

  it("muestra estado vacío cuando no hay gastos en el rango", () => {
    mocks.useBranchExpensesSearch.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });

    renderPage();

    expect(screen.getByText("No hay gastos registrados.")).toBeTruthy();
  });

  it("filtra por tipo de gasto con el selector desplegable", () => {
    mocks.useBranchExpensesSearch.mockReturnValue({
      data: [expense, secondExpense],
      isLoading: false,
      isError: false,
    });

    renderPage();

    expect(screen.getByText("Compra de plumas")).toBeTruthy();
    expect(screen.getByText("Jabon y desinfectante")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: /Tipo de gasto/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Limpieza" }));

    expect(screen.queryByText("Compra de plumas")).toBeNull();
    expect(screen.getByText("Jabon y desinfectante")).toBeTruthy();
    expect(mocks.useBranchExpenseComparison).toHaveBeenLastCalledWith(
      expect.objectContaining({ expenseCategoryIds: [12] }),
    );
  });

  it("limpia la selección de tipos de gasto con el botón Limpiar", () => {
    mocks.useBranchExpensesSearch.mockReturnValue({
      data: [expense, secondExpense],
      isLoading: false,
      isError: false,
    });

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /Tipo de gasto/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Limpieza" }));
    expect(screen.queryByText("Compra de plumas")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));

    expect(screen.getByText("Compra de plumas")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Tipo de gasto/ }),
    ).toHaveTextContent("Todos los tipos");
  });

  it("filtra por motivo de forma insensible a mayúsculas", () => {
    mocks.useBranchExpensesSearch.mockReturnValue({
      data: [expense, secondExpense],
      isLoading: false,
      isError: false,
    });

    renderPage();

    fireEvent.change(screen.getByPlaceholderText("Ej. plumas"), {
      target: { value: "JABON" },
    });

    expect(screen.queryByText("Compra de plumas")).toBeNull();
    expect(screen.getByText("Jabon y desinfectante")).toBeTruthy();
  });

  it("al hacer clic en un renglón del desglose aplica y quita el filtro", () => {
    mocks.useBranchExpensesSearch.mockReturnValue({
      data: [expense, secondExpense],
      isLoading: false,
      isError: false,
    });

    renderPage();

    const breakdownSection = screen
      .getByText("Desglose por tipo de gasto")
      .closest("section");
    expect(breakdownSection).toBeTruthy();

    const breakdownRow = within(breakdownSection!)
      .getByText("Limpieza")
      .closest("tr");
    expect(breakdownRow).toBeTruthy();

    fireEvent.click(breakdownRow!);

    expect(screen.queryByText("Compra de plumas")).toBeNull();
    expect(screen.getByText("Jabon y desinfectante")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Tipo de gasto/ }),
    ).toHaveTextContent("Limpieza");

    fireEvent.click(breakdownRow!);

    expect(screen.getByText("Compra de plumas")).toBeTruthy();
    expect(screen.getByText("Jabon y desinfectante")).toBeTruthy();
    expect(
      screen.getByRole("button", { name: /Tipo de gasto/ }),
    ).toHaveTextContent("Todos los tipos");
  });

  it("envía el tipo de gasto seleccionado al reporte", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /Tipo de gasto/ }));
    fireEvent.click(screen.getByRole("checkbox", { name: "Limpieza" }));
    fireEvent.click(screen.getByRole("button", { name: "Reporte" }));

    expect(mocks.useBranchExpenseAnalytics).toHaveBeenLastCalledWith(
      expect.objectContaining({ expenseCategoryIds: [12] }),
    );
  });

  it("consulta el reporte con el mes y el periodo anterior al abrir la pestaña", () => {
    renderPage();

    expect(mocks.useBranchExpenseAnalytics).toHaveBeenCalledWith(null);

    fireEvent.click(screen.getByRole("button", { name: "Reporte" }));

    expect(mocks.useBranchExpenseAnalytics).toHaveBeenLastCalledWith({
      branchIds: [],
      businessUnitCategoryIds: [],
      expenseCategoryIds: [],
      reason: "",
      startDate: new Date(2026, 10, 1),
      endDate: new Date(2026, 10, 11),
      previousStartDate: new Date(2026, 9, 1),
      previousEndDate: new Date(2026, 9, 11),
      granularity: "MONTH",
      includeNonOperating: false,
    });
  });

  it("muestra el reporte por categoría y sucursal al cambiar de pestaña", () => {
    mocks.useBranchExpenseAnalytics.mockReturnValue({
      data: analytics,
      isLoading: false,
      isError: false,
    });

    renderPage();
    fireEvent.click(screen.getByRole("button", { name: "Reporte" }));

    expect(screen.getByText("Gasto por categoría y subcategoría")).toBeTruthy();
    expect(screen.getByText("Gas LP")).toBeTruthy();
    expect(screen.getByText("Gasto por sucursal")).toBeTruthy();
    expect(screen.getByText("Gasto actual")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Movimientos" }));
    expect(screen.getByText("Resumen Ejecutivo")).toBeTruthy();
  });

  it("agrupa los tipos de gasto por categoría padre en el selector", () => {
    mocks.useExpenseCategories.mockReturnValue({
      data: [
        {
          id: 10,
          name: "Servicios",
          sortOrder: 20,
          active: true,
          selectable: false,
        },
        {
          id: 11,
          name: "Luz",
          parentId: 10,
          parentName: "Servicios",
          sortOrder: 20,
          active: true,
          selectable: true,
        },
      ],
    });

    renderPage();

    fireEvent.click(screen.getByRole("button", { name: /Tipo de gasto/ }));

    expect(screen.getByText("Servicios")).toBeTruthy();
    expect(screen.getByRole("checkbox", { name: "Luz" })).toBeTruthy();
  });

  it("muestra una fila de totales al final de la tabla", () => {
    renderPage();

    const totalRow = screen.getByText("Total de resultados").closest("tr");
    const cells = Array.from(totalRow?.querySelectorAll("td") ?? []).map(
      (cell) => cell.textContent,
    );
    expect(cells).toEqual(["Total de resultados", "$150.00", ""]);
  });

  it("reads URL filters and returns to the profit report", async () => {
    render(
      <MemoryRouter
        initialEntries={[
          "/business/sucursales/expenses?branches=1&start=2026-11-01&end=2026-11-10&returnTo=%2Fbusiness%2Fsucursales%2Fprofit",
        ]}
      >
        <Routes>
          <Route
            path="/business/:slug/expenses"
            element={<BranchExpensesPage />}
          />
          <Route
            path="/business/:slug/profit"
            element={<div>profit-route</div>}
          />
        </Routes>
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(mocks.useBranchExpensesSearch).toHaveBeenCalledWith(
        expect.objectContaining({
          branchIds: [1],
          startDate: new Date(2026, 10, 1),
          endDate: new Date(2026, 10, 10),
        }),
      ),
    );

    fireEvent.click(screen.getByRole("button", { name: "Volver a Ganancias" }));
    expect(screen.getByText("profit-route")).toBeTruthy();
  });

  it("accepts the legacy single branch parameter", async () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/expenses?branch=1"]}>
        <BranchExpensesPage />
      </MemoryRouter>,
    );

    await waitFor(() =>
      expect(mocks.useBranchExpensesSearch).toHaveBeenCalledWith(
        expect.objectContaining({ branchIds: [1] }),
      ),
    );
  });
});
