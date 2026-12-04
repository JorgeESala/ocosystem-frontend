import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import InventoryPage from "../pages/InventoryPage";

vi.mock("../../branch/reportBranches.queries", () => ({
  useReportBranches: vi.fn(() => ({
    branches: [
      { id: 1, name: "Sucursal Uno" },
      { id: 2, name: "Sucursal Dos" },
    ],
    isLoading: false,
  })),
}));

const useInventorySummary = vi.fn();
const useInventoryCounts = vi.fn();

vi.mock("../api/inventory.queries", () => ({
  useInventorySummary: (...args: unknown[]) => useInventorySummary(...args),
  useInventoryCounts: (...args: unknown[]) => useInventoryCounts(...args),
  useInventoryCountDetail: vi.fn(),
  useInventoryPreview: vi.fn(),
  useInventoryConfig: vi.fn(),
  useCreateInventoryCount: vi.fn(),
  useUpdateInventoryCount: vi.fn(),
  useUpdateInventoryConfig: vi.fn(),
}));

vi.mock("../components/InventoryCountModal", () => ({
  default: ({
    open,
    onSaved,
  }: {
    open: boolean;
    onSaved: (count: unknown) => void;
  }) =>
    open ? (
      <div data-testid="count-modal">
        <button
          type="button"
          onClick={() =>
            onSaved({
              id: 11,
              branchId: 1,
              branchName: "Sucursal Uno",
              countDate: "2026-12-02",
              countedAt: "2026-12-02T15:00:00Z",
              countedBy: "María López",
              notes: null,
              status: "DIFFERENCE",
              severity: "CRITICAL",
              dataComplete: true,
              missingReportDays: [],
              lines: [
                {
                  id: 1,
                  scope: "EGG",
                  categoryId: 9,
                  displayName: "Huevo",
                  baseUnit: "PIECE",
                  countedBaseQuantity: 3451,
                  expectedBaseQuantity: 3451,
                  differenceBaseQuantity: -150,
                  inputBreakdown: { boxes: 9, cartons: 7, pieces: 1 },
                  purchaseAdjustmentBaseQuantity: 0,
                  purchaseAdjustmentBreakdown: {
                    boxes: 0,
                    cartons: 0,
                    pieces: 0,
                  },
                },
              ],
              createdAt: "2026-12-02T15:00:00Z",
              updatedAt: "2026-12-02T15:00:00Z",
            })
          }
        >
          mock-save
        </button>
      </div>
    ) : null,
}));

vi.mock("../components/InventoryDetailDrawer", () => ({
  default: () => null,
}));

vi.mock("../components/InventoryConfigModal", () => ({
  default: ({ open }: { open: boolean }) =>
    open ? <div data-testid="config-modal">Config</div> : null,
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: vi.fn(() => ({
    user: { id: 1, name: "Admin", role: "ADMIN", allowedBusinesses: [] },
  })),
}));

import { useAuth } from "@/context/AuthContext";

const mockUseAuth = vi.mocked(useAuth);
const adminUser = {
  id: 1,
  name: "Admin",
  role: "ADMIN",
  allowedBusinesses: [],
};

vi.mock("@/components/BranchMultiSelect", () => ({
  default: () => <div data-testid="branch-select" />,
}));

const rows = [
  {
    branchId: 1,
    branchName: "Sucursal Uno",
    hasCount: true,
    lastCountId: 11,
    lastCountDate: "2026-12-02",
    lastCountedAt: "2026-12-02T15:00:00Z",
    lastCountedPieces: 3451,
    lastExpectedPieces: 3451,
    lastDifferencePieces: 0,
    lastStatus: "OK",
    lastSeverity: "OK",
    estimatedCurrentPieces: 3400,
    estimateComplete: true,
    estimateMissingReportDays: [],
    daysSinceCount: 1,
  },
  {
    branchId: 2,
    branchName: "Sucursal Dos",
    hasCount: false,
    lastCountId: null,
    lastCountDate: null,
    lastCountedAt: null,
    lastCountedPieces: null,
    lastExpectedPieces: null,
    lastDifferencePieces: null,
    lastStatus: null,
    lastSeverity: null,
    estimatedCurrentPieces: null,
    estimateComplete: true,
    estimateMissingReportDays: [],
    daysSinceCount: 0,
  },
];

const counts = [
  {
    id: 11,
    branchId: 1,
    branchName: "Sucursal Uno",
    countDate: "2026-12-02",
    countedAt: "2026-12-02T15:00:00Z",
    countedBy: "María López",
    notes: null,
    status: "OK",
    severity: "OK",
    dataComplete: true,
    missingReportDays: [],
    lines: [
      {
        id: 1,
        scope: "EGG",
        categoryId: 9,
        displayName: "Huevo",
        baseUnit: "PIECE",
        countedBaseQuantity: 3451,
        expectedBaseQuantity: 3451,
        differenceBaseQuantity: 0,
        inputBreakdown: { boxes: 9, cartons: 7, pieces: 1 },
        purchaseAdjustmentBaseQuantity: 0,
        purchaseAdjustmentBreakdown: { boxes: 0, cartons: 0, pieces: 0 },
      },
    ],
    createdAt: "2026-12-02T15:00:00Z",
    updatedAt: "2026-12-02T15:00:00Z",
  },
];

function renderPage(initialEntries: string[] = ["/"]) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter initialEntries={initialEntries}>
        <InventoryPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

const lastSummaryBranchIds = () => {
  const calls = useInventorySummary.mock.calls;
  return calls[calls.length - 1][0];
};

const lastCountsFilters = () => {
  const calls = useInventoryCounts.mock.calls;
  return calls[calls.length - 1][0];
};

describe("InventoryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockUseAuth.mockReturnValue({
      user: adminUser,
    } as unknown as ReturnType<typeof useAuth>);
    useInventorySummary.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
    });
    useInventoryCounts.mockReturnValue({
      data: counts,
      isLoading: false,
      isError: false,
    });
  });

  it("shows the egg stock title and latest stock per branch", () => {
    renderPage();

    expect(screen.getByText("Existencias de huevo")).toBeInTheDocument();
    expect(screen.getAllByText("Sucursal Uno").length).toBeGreaterThan(0);
    expect(screen.getByText("Estimado actual")).toBeInTheDocument();
    expect(screen.getByText("113.3")).toBeInTheDocument();
    expect(screen.getAllByText("Sin conteo").length).toBeGreaterThan(0);
  });

  it("shows the count history and who registered it", () => {
    renderPage();

    expect(screen.getByText("Historial de conteos")).toBeInTheDocument();
    expect(screen.getByText("María López")).toBeInTheDocument();
  });

  it("links to the help guide and shows table help", () => {
    const qc = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/business/huevo/existencias"]}>
          <Routes>
            <Route
              path="/business/:slug/existencias"
              element={<InventoryPage />}
            />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByRole("link", { name: "Ayuda" })).toHaveAttribute(
      "href",
      "/business/huevo/existencias/help",
    );
    const tableHelp = screen.getByLabelText("¿Cómo leer esta tabla?");
    expect(tableHelp).toBeInTheDocument();
    expect(tableHelp.closest(".overflow-x-auto")).toBeNull();
    expect(
      screen.getByLabelText("¿Qué significa la diferencia?"),
    ).toBeInTheDocument();
  });

  it("opens the count form from the header", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Registrar conteo" }));

    expect(screen.getByTestId("count-modal")).toBeInTheDocument();
  });

  it("shows the config button for admins", () => {
    renderPage();

    expect(
      screen.getByRole("button", { name: "Configuración" }),
    ).toBeInTheDocument();
  });

  it("shows the resulting difference after saving a count", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Registrar conteo" }));
    fireEvent.click(screen.getByRole("button", { name: "mock-save" }));

    expect(
      screen.getByText("Conteo guardado. Diferencia: -5.0 casilleros."),
    ).toBeInTheDocument();
  });

  it("applies the branch scope from the URL to the summary", () => {
    renderPage(["/business/sucursales/existencias?branches=1"]);

    expect(lastSummaryBranchIds()).toEqual([1]);
  });

  it("re-applies the branch scope when the URL changes while mounted", async () => {
    function PageWithNavigator() {
      const navigate = useNavigate();
      return (
        <>
          <button
            type="button"
            onClick={() =>
              navigate("/business/sucursales/existencias?branches=2")
            }
          >
            go-branch-2
          </button>
          <InventoryPage />
        </>
      );
    }
    const qc = new QueryClient({
      defaultOptions: {
        queries: { retry: false },
        mutations: { retry: false },
      },
    });
    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={["/business/sucursales/existencias"]}>
          <PageWithNavigator />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "go-branch-2" }));
    await waitFor(() => expect(lastSummaryBranchIds()).toEqual([2]));
  });

  it("applies the date scope from the URL to the history", async () => {
    renderPage([
      "/business/sucursales/existencias?branches=1&start=2026-11-01&end=2026-11-30",
    ]);

    await waitFor(() =>
      expect(lastCountsFilters()).toEqual(
        expect.objectContaining({
          branchIds: [1],
          from: "2026-11-01",
          to: "2026-11-30",
        }),
      ),
    );
  });

  it("shows the empty history and clears filters", () => {
    useInventoryCounts.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });
    renderPage();

    expect(
      screen.getByText("No hay conteos en el rango seleccionado."),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Limpiar" }));
    expect(screen.getByTestId("branch-select")).toBeInTheDocument();
  });

  it("opens the config modal and the row count form", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Configuración" }));
    expect(screen.getByTestId("config-modal")).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole("button", { name: "Registrar" })[0]);
    expect(screen.getByTestId("count-modal")).toBeInTheDocument();
  });

  it("hides the config button for non-admins", () => {
    mockUseAuth.mockReturnValue({
      user: { ...adminUser, role: "USER" },
    } as unknown as ReturnType<typeof useAuth>);
    renderPage();

    expect(
      screen.queryByRole("button", { name: "Configuración" }),
    ).not.toBeInTheDocument();
  });
});
