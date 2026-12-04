import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import InventoryConfigModal from "../components/InventoryConfigModal";

const updateMutate = vi.fn();

vi.mock("../api/inventory.queries", () => ({
  useInventoryConfig: () => ({
    data: {
      scope: "EGG",
      warningPct: 1,
      warningBaseQuantity: 30,
      warningCartons: 1,
      criticalPct: 3,
      criticalBaseQuantity: 150,
      criticalCartons: 5,
      maxDaysWithoutCount: 7,
      updatedAt: null,
    },
    isLoading: false,
  }),
  useUpdateInventoryConfig: () => ({
    mutate: updateMutate,
    isPending: false,
  }),
}));

function renderModal() {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <InventoryConfigModal open onClose={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe("InventoryConfigModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows the configuration help next to the explanation", () => {
    renderModal();

    expect(
      screen.getByLabelText("Cómo funcionan los umbrales y los días de alerta"),
    ).toBeInTheDocument();
    expect(screen.getByRole("tooltip")).toHaveTextContent(
      /alerta de conteo pendiente/i,
    );
    expect(
      screen.queryByLabelText("Cuándo avisa el sistema"),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByLabelText("Cómo funcionan los umbrales"),
    ).not.toBeInTheDocument();
  });

  it("submits the thresholds in cartons", () => {
    renderModal();

    fireEvent.change(screen.getByLabelText("Advertencia (%)"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText("Advertencia (casilleros)"), {
      target: { value: "2" },
    });
    fireEvent.change(screen.getByLabelText("Crítico (%)"), {
      target: { value: "4" },
    });
    fireEvent.change(screen.getByLabelText("Crítico (casilleros)"), {
      target: { value: "4" },
    });
    fireEvent.change(screen.getByLabelText("Días sin conteo"), {
      target: { value: "3" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar configuración" }),
    );

    expect(updateMutate).toHaveBeenCalledWith(
      {
        scope: "EGG",
        warningPct: 2,
        warningCartons: 2,
        criticalPct: 4,
        criticalCartons: 4,
        maxDaysWithoutCount: 3,
      },
      expect.anything(),
    );
  });

  it("rejects zero days without count", () => {
    renderModal();

    fireEvent.change(screen.getByLabelText("Días sin conteo"), {
      target: { value: "0" },
    });
    fireEvent.click(
      screen.getByRole("button", { name: "Guardar configuración" }),
    );

    expect(
      screen.getByText(
        "Revisa los valores. Los porcentajes deben estar entre 0 y 100 y los días deben ser un entero mayor a cero.",
      ),
    ).toBeInTheDocument();
    expect(updateMutate).not.toHaveBeenCalled();
  });
});
