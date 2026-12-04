import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { EggQualitySection } from "../EggQualitySection";
import type { WeeklyEggQualityRow } from "../types";

const queryMocks = vi.hoisted(() => ({
  useWeeklyEggQuality: vi.fn(),
  useEggQualityBatches: vi.fn(),
}));

vi.mock("../egg-quality.queries", () => ({
  useWeeklyEggQuality: queryMocks.useWeeklyEggQuality,
  useEggQualityBatches: queryMocks.useEggQualityBatches,
}));

vi.mock("@/components/EntityMultiSelect", () => ({
  EntityMultiSelect: ({
    label,
    onChange,
  }: {
    label: string;
    onChange: (ids: number[]) => void;
  }) => (
    <button type="button" onClick={() => onChange([2])}>
      {label}
    </button>
  ),
}));

vi.mock("@/components/DateRangePicker", () => ({
  default: () => null,
}));

vi.mock("@/features/accounting/components/AccountingErrorAlert", () => ({
  AccountingErrorAlert: ({
    error,
    onRetry,
  }: {
    error: unknown;
    onRetry: () => void;
  }) => (
    <div>
      <span>{String(error)}</span>
      <button type="button" onClick={onRetry}>
        reintentar
      </button>
    </div>
  ),
}));

const rows: WeeklyEggQualityRow[] = [
  {
    weekStart: "2026-11-02",
    cedisId: 1,
    cedisName: "CEDIS Norte",
    supplierId: 10,
    supplierName: "Proveedor Alfa",
    batchCount: 2,
    affectedBatchCount: 2,
    receivedPieces: 150,
    rottenPieces: 14,
    brokenPieces: 5,
    totalBadPieces: 19,
    badPiecesPct: 12.667,
    rottenCost: 18,
    brokenCost: 5,
    totalCost: 23,
  },
  {
    weekStart: "2026-11-02",
    cedisId: 1,
    cedisName: "CEDIS Norte",
    supplierId: 20,
    supplierName: "Proveedor Beta",
    batchCount: 1,
    affectedBatchCount: 1,
    receivedPieces: 30,
    rottenPieces: 2,
    brokenPieces: 6,
    totalBadPieces: 8,
    badPiecesPct: 26.667,
    rottenCost: 4,
    brokenCost: 12,
    totalCost: 16,
  },
];

function renderSection(onCedisChange = vi.fn()) {
  return render(
    <EggQualitySection
      cedisOptions={[
        { id: 1, name: "CEDIS Norte" },
        { id: 2, name: "CEDIS Sur" },
      ]}
      selectedCedis={[1]}
      onCedisChange={onCedisChange}
    />,
  );
}

describe("EggQualitySection", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    queryMocks.useEggQualityBatches.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
    });
    queryMocks.useWeeklyEggQuality.mockReturnValue({
      data: rows,
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });
  });

  it("muestra el resumen y la tabla con los datos", () => {
    renderSection();

    expect(screen.getByText("Piezas podridas")).toBeInTheDocument();
    expect(screen.getByText("Total mal estado")).toBeInTheDocument();
    expect(screen.getAllByText("Proveedor Alfa").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Proveedor Beta").length).toBeGreaterThan(0);
  });

  it("muestra cargando mientras consulta", () => {
    queryMocks.useWeeklyEggQuality.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    renderSection();
    expect(screen.getByText("Cargando...")).toBeInTheDocument();
  });

  it("muestra el error y permite reintentar", () => {
    const refetch = vi.fn();
    queryMocks.useWeeklyEggQuality.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("fallo de red"),
      refetch,
    });

    renderSection();
    expect(screen.getByText(/fallo de red/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "reintentar" }));
    expect(refetch).toHaveBeenCalled();
  });

  it("filtra por proveedor desde la barra", () => {
    renderSection();

    fireEvent.change(screen.getByLabelText("Proveedor del reporte N-C"), {
      target: { value: "20" },
    });

    const table = screen.getByRole("table");
    expect(within(table).getByText("Proveedor Beta")).toBeInTheDocument();
    expect(within(table).queryByText("Proveedor Alfa")).not.toBeInTheDocument();
  });

  it("propaga el cambio de CEDIS", () => {
    const onCedisChange = vi.fn();
    renderSection(onCedisChange);

    fireEvent.click(screen.getByRole("button", { name: "CEDIS de huevo" }));
    expect(onCedisChange).toHaveBeenCalledWith([2]);
  });

  it("vuelve a consultar si cambia el CEDIS", async () => {
    const onCedisChange = vi.fn();
    renderSection(onCedisChange);

    fireEvent.click(screen.getByRole("button", { name: "CEDIS de huevo" }));

    await waitFor(() =>
      expect(queryMocks.useWeeklyEggQuality).toHaveBeenCalled(),
    );
  });
});
