import { useState } from "react";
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
  default: ({
    onChange,
  }: {
    onChange: (start: Date | null, end: Date | null) => void;
  }) => (
    <button
      type="button"
      onClick={() => onChange(new Date("2026-11-09"), new Date("2026-11-15"))}
    >
      cambiar rango
    </button>
  ),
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

  it("cambia y restablece el rango de fechas", () => {
    renderSection();

    fireEvent.click(screen.getByRole("button", { name: "cambiar rango" }));

    const reset = screen.getByRole("button", {
      name: "Restablecer (últimas 5 semanas)",
    });
    expect(reset).toBeInTheDocument();

    fireEvent.click(reset);

    expect(
      screen.queryByRole("button", {
        name: "Restablecer (últimas 5 semanas)",
      }),
    ).not.toBeInTheDocument();
  });

  it("consulta el rango por defecto en semanas completas", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-02T12:00:00-06:00"));
    try {
      renderSection();
      const calls = queryMocks.useWeeklyEggQuality.mock.calls;
      expect(calls[calls.length - 1]).toEqual([
        "2026-11-02",
        "2026-12-06",
        [1],
      ]);
    } finally {
      vi.useRealTimers();
    }
  });

  it("mantiene el proveedor mientras recarga", () => {
    const { rerender } = renderSection();

    fireEvent.change(screen.getByLabelText("Proveedor del reporte N-C"), {
      target: { value: "20" },
    });

    queryMocks.useWeeklyEggQuality.mockReturnValue({
      data: rows,
      isLoading: true,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    rerender(
      <EggQualitySection
        cedisOptions={[
          { id: 1, name: "CEDIS Norte" },
          { id: 2, name: "CEDIS Sur" },
        ]}
        selectedCedis={[1]}
        onCedisChange={vi.fn()}
      />,
    );

    expect(
      (screen.getByLabelText("Proveedor del reporte N-C") as HTMLSelectElement)
        .value,
    ).toBe("20");
  });

  it("limpia el proveedor cuando desaparece del nuevo rango", async () => {
    const { rerender } = renderSection();

    fireEvent.change(screen.getByLabelText("Proveedor del reporte N-C"), {
      target: { value: "20" },
    });
    expect(screen.getAllByText("Proveedor Beta").length).toBeGreaterThan(0);

    queryMocks.useWeeklyEggQuality.mockReturnValue({
      data: [rows[0]],
      isLoading: false,
      isError: false,
      error: null,
      refetch: vi.fn(),
    });

    rerender(
      <EggQualitySection
        cedisOptions={[
          { id: 1, name: "CEDIS Norte" },
          { id: 2, name: "CEDIS Sur" },
        ]}
        selectedCedis={[1]}
        onCedisChange={vi.fn()}
      />,
    );

    await waitFor(() => {
      expect(
        (
          screen.getByLabelText(
            "Proveedor del reporte N-C",
          ) as HTMLSelectElement
        ).value,
      ).toBe("ALL");
    });
    expect(screen.getAllByText("Proveedor Alfa").length).toBeGreaterThan(0);
  });

  it("vuelve a consultar cuando el CEDIS seleccionado cambia", async () => {
    const Harness = () => {
      const [selected, setSelected] = useState([1]);
      return (
        <EggQualitySection
          cedisOptions={[
            { id: 1, name: "CEDIS Norte" },
            { id: 2, name: "CEDIS Sur" },
          ]}
          selectedCedis={selected}
          onCedisChange={setSelected}
        />
      );
    };

    render(<Harness />);
    fireEvent.click(screen.getByRole("button", { name: "CEDIS de huevo" }));

    await waitFor(() => {
      const calls = queryMocks.useWeeklyEggQuality.mock.calls;
      expect(calls[calls.length - 1][2]).toEqual([2]);
    });
  });
});
