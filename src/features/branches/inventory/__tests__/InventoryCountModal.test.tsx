import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import InventoryCountModal from "../components/InventoryCountModal";
import type { InventoryCountDTO } from "../types";

const useInventoryPreview = vi.fn();
const createMutate = vi.fn();
const updateMutate = vi.fn();

vi.mock("../api/inventory.queries", () => ({
  useInventoryPreview: (...args: unknown[]) => useInventoryPreview(...args),
  useCreateInventoryCount: () => ({
    mutate: createMutate,
    isPending: false,
  }),
  useUpdateInventoryCount: () => ({
    mutate: updateMutate,
    isPending: false,
  }),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: { id: 1, name: "María López", role: "USER", allowedBusinesses: [] },
  }),
}));

const initialCount: InventoryCountDTO = {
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
};

function renderModal(initial?: InventoryCountDTO) {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <InventoryCountModal
        open
        branches={[{ id: 1, name: "Sucursal Uno" }]}
        initialCount={initial}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    </QueryClientProvider>,
  );
}

describe("InventoryCountModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    createMutate.mockReset();
    updateMutate.mockReset();
    useInventoryPreview.mockReturnValue({
      data: {
        hasPreviousCount: true,
        previousCountDate: "2026-12-01",
        openingPieces: 3000,
        recordedReceiptPieces: 600,
        soldPieces: 150,
        mermaPieces: 0,
        expectedBeforeAdjustmentPieces: 3450,
        dataComplete: true,
        missingReportDays: [],
        hasPurchases: true,
      },
      isLoading: false,
    });
  });

  it("does not reveal the expected stock before saving", () => {
    renderModal();

    expect(screen.queryByText(/esperado/i)).not.toBeInTheDocument();
    expect(screen.queryByText("3450")).not.toBeInTheDocument();
    expect(screen.queryByText("115.0")).not.toBeInTheDocument();
  });

  it("submits boxes, cartons, pieces and the counted by name", () => {
    renderModal();

    fireEvent.change(screen.getByLabelText("Cajas"), {
      target: { value: "9" },
    });
    fireEvent.change(screen.getByLabelText("Casilleros"), {
      target: { value: "7" },
    });
    fireEvent.change(screen.getByLabelText("Piezas"), {
      target: { value: "1" },
    });
    fireEvent.change(screen.getByLabelText("Quién contó"), {
      target: { value: "María López" },
    });
    fireEvent.change(screen.getByLabelText("Notas"), {
      target: { value: "Conteo semanal" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar conteo" }));

    expect(createMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        scope: "EGG",
        branchId: 1,
        countedBy: "María López",
        notes: "Conteo semanal",
        lines: [
          expect.objectContaining({
            inputBreakdown: { boxes: 9, cartons: 7, pieces: 1 },
          }),
        ],
      }),
      expect.anything(),
    );
  });

  it("shows the baseline message when there is no previous count", () => {
    useInventoryPreview.mockReturnValue({
      data: {
        hasPreviousCount: false,
        previousCountDate: null,
        openingPieces: null,
        recordedReceiptPieces: 0,
        soldPieces: 0,
        mermaPieces: 0,
        expectedBeforeAdjustmentPieces: null,
        dataComplete: true,
        missingReportDays: [],
        hasPurchases: false,
      },
      isLoading: false,
    });
    renderModal();

    expect(screen.getByText(/Este será el conteo base/)).toBeInTheDocument();
  });

  it("warns about missing reports and unregistered purchases", () => {
    useInventoryPreview.mockReturnValue({
      data: {
        hasPreviousCount: true,
        previousCountDate: "2026-12-01",
        openingPieces: 3000,
        recordedReceiptPieces: 0,
        soldPieces: 150,
        mermaPieces: 0,
        expectedBeforeAdjustmentPieces: 2850,
        dataComplete: false,
        missingReportDays: ["2026-12-02"],
        hasPurchases: false,
      },
      isLoading: false,
    });
    renderModal();

    expect(
      screen.getByText(/No hay recepciones registradas/),
    ).toBeInTheDocument();
    expect(screen.getByText(/Faltan reportes de ventas/)).toBeInTheDocument();
  });

  it("rejects decimal quantities", () => {
    renderModal();

    fireEvent.change(screen.getByLabelText("Cajas"), {
      target: { value: "1.5" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar conteo" }));

    expect(
      screen.getByText(
        "Las cantidades deben ser números enteros mayores o iguales a cero",
      ),
    ).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();
  });

  it("requires explicit confirmation when everything is zero", () => {
    renderModal();

    fireEvent.change(screen.getByLabelText("Quién contó"), {
      target: { value: "María López" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar conteo" }));

    expect(
      screen.getByText("Confirma que no hay huevo en existencia"),
    ).toBeInTheDocument();
    expect(createMutate).not.toHaveBeenCalled();

    fireEvent.click(
      screen.getByLabelText("Confirmo que no hay huevo en existencia"),
    );
    fireEvent.click(screen.getByRole("button", { name: "Guardar conteo" }));

    expect(createMutate).toHaveBeenCalled();
  });

  it("submits an edit through the update mutation", () => {
    renderModal(initialCount);

    expect(screen.getByText("Editar conteo")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Guardar conteo" }));

    expect(updateMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 11,
        reason: "Corrección desde el panel",
        payload: expect.objectContaining({ countDate: "2026-12-02" }),
      }),
      expect.anything(),
    );
  });

  it("shows the server error when the count cannot be saved", () => {
    createMutate.mockImplementation(
      (_payload: unknown, options?: { onError?: (error: unknown) => void }) => {
        options?.onError?.({
          response: {
            data: { message: "Ya existe un conteo para esa sucursal y fecha" },
          },
        });
      },
    );
    renderModal();
    fireEvent.change(screen.getByLabelText("Cajas"), {
      target: { value: "1" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar conteo" }));

    expect(
      screen.getByText("Ya existe un conteo para esa sucursal y fecha"),
    ).toBeInTheDocument();
  });
});
