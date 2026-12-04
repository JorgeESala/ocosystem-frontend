import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import InventoryDetailDrawer from "../components/InventoryDetailDrawer";

const useInventoryCountDetail = vi.fn();

vi.mock("../api/inventory.queries", () => ({
  useInventoryCountDetail: (...args: unknown[]) =>
    useInventoryCountDetail(...args),
}));

const detail = {
  count: {
    id: 11,
    branchId: 1,
    branchName: "Sucursal Uno",
    countDate: "2026-12-02",
    countedAt: "2026-12-02T15:00:00Z",
    countedBy: "María López",
    notes: "Conteo semanal",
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
  previousCountDate: "2026-11-25",
  openingPieces: 3000,
  recordedReceiptPieces: 600,
  purchaseAdjustmentPieces: 0,
  soldPieces: 150,
  mermaPieces: 3,
  receipts: [
    {
      barcode: "HUEVO",
      name: "Casillero de huevo",
      categoryName: "Casillero de huevo",
      quantityPieces: 600,
    },
  ],
  sales: [
    {
      barcode: "HUEVO",
      name: "Casillero de huevo",
      categoryName: "Casillero de huevo",
      quantityPieces: 150,
    },
  ],
  merma: [
    {
      barcode: "230",
      name: "Merma de huevo",
      categoryName: "Merma",
      quantityPieces: 3,
    },
  ],
  revisions: [
    {
      id: 1,
      changedAt: "2026-12-02T16:00:00Z",
      changedBy: 2,
      previousValues: {},
      newValues: {},
      reason: "Corrección física",
    },
  ],
};

function renderDrawer(onEdit = vi.fn()) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <InventoryDetailDrawer countId={11} onClose={vi.fn()} onEdit={onEdit} />
    </QueryClientProvider>,
  );
}

describe("InventoryDetailDrawer", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useInventoryCountDetail.mockReturnValue({
      data: detail,
      isLoading: false,
      isError: false,
    });
  });

  it("shows the movement breakdown and product detail", () => {
    renderDrawer();

    expect(screen.getByText("Conteo de huevo")).toBeInTheDocument();
    expect(screen.getByText("Sucursal Uno")).toBeInTheDocument();
    expect(screen.getByText("Conteo anterior")).toBeInTheDocument();
    expect(screen.getByText("Recepciones")).toBeInTheDocument();
    expect(screen.getByText("Ventas")).toBeInTheDocument();
    expect(screen.getAllByText("Merma").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Casillero de huevo").length).toBeGreaterThan(0);
  });

  it("shows the revision history", () => {
    renderDrawer();

    expect(screen.getByText("Historial de cambios")).toBeInTheDocument();
    expect(screen.getByText("Corrección física")).toBeInTheDocument();
  });

  it("shows loading and error states", () => {
    useInventoryCountDetail.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
    });
    const { rerender } = renderDrawer();
    expect(screen.getByText("Conteo de huevo")).toBeInTheDocument();

    useInventoryCountDetail.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
    });
    rerender(
      <QueryClientProvider
        client={
          new QueryClient({
            defaultOptions: {
              queries: { retry: false },
              mutations: { retry: false },
            },
          })
        }
      >
        <InventoryDetailDrawer
          countId={11}
          onClose={vi.fn()}
          onEdit={vi.fn()}
        />
      </QueryClientProvider>,
    );
    expect(
      screen.getByText("No se pudo cargar el conteo."),
    ).toBeInTheDocument();
  });

  it("shows empty movements, no corrections and notes", () => {
    useInventoryCountDetail.mockReturnValue({
      data: {
        ...detail,
        receipts: [],
        sales: [],
        merma: [],
        revisions: [],
        count: { ...detail.count, notes: "Conteo semanal" },
      },
      isLoading: false,
      isError: false,
    });
    renderDrawer();

    expect(screen.getAllByText("Sin movimientos.").length).toBeGreaterThan(0);
    expect(screen.getByText("Sin correcciones.")).toBeInTheDocument();
    expect(screen.getByText("Conteo semanal")).toBeInTheDocument();
  });

  it("opens the edit form from the drawer", () => {
    const onEdit = vi.fn();
    renderDrawer(onEdit);

    fireEvent.click(screen.getByRole("button", { name: "Editar conteo" }));

    expect(onEdit).toHaveBeenCalledWith(detail.count);
  });

  it("shows a baseline without expected or difference", () => {
    useInventoryCountDetail.mockReturnValue({
      data: {
        ...detail,
        openingPieces: null,
        count: {
          ...detail.count,
          status: "BASELINE",
          lines: [
            {
              ...detail.count.lines[0],
              expectedBaseQuantity: null,
              differenceBaseQuantity: null,
            },
          ],
        },
      },
      isLoading: false,
      isError: false,
    });
    renderDrawer();

    expect(screen.getAllByText("—").length).toBeGreaterThan(0);
  });
});
