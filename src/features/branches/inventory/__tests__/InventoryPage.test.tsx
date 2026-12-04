import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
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
  default: () => null,
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: 1, name: "Admin", role: "ADMIN", allowedBusinesses: [] },
  }),
}));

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

function renderPage() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <MemoryRouter>
        <InventoryPage />
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("InventoryPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
});
