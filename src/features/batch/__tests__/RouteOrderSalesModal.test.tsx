import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { RouteOrderSalesModal } from "../components/RouteOrderSalesModal";
import type { BatchResponseDTO } from "../types.batch";
import type { RouteOrderSaleCandidateDTO } from "@/features/route-orders/types/routeOrder.types";
import { toLocalDateString } from "@/utils/date.utils";

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  candidates: [] as RouteOrderSaleCandidateDTO[],
}));

const hookArgs = vi.hoisted(() => ({ calls: [] as unknown[][] }));

vi.mock("@/features/route-orders/api/routeOrders.queries", () => ({
  useRouteOrderSaleCandidates: (...args: unknown[]) => {
    hookArgs.calls.push(args);
    return {
      data: mocks.candidates,
      isLoading: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
      refetch: vi.fn(),
    };
  },
  useGenerateRouteOrderSales: () => ({
    mutate: mocks.mutate,
    isPending: false,
  }),
  useRegenerateRouteOrderSales: () => ({
    mutate: mocks.mutate,
    isPending: false,
  }),
}));

vi.mock("@/features/employee/api/employees.queries", () => ({
  useDrivers: () => ({ data: [{ id: 1, name: "Chofer Uno" }] }),
}));

const batch: BatchResponseDTO = {
  id: 10,
  supplierId: 1,
  supplierName: "Proveedor",
  cedisId: 1,
  cedisName: "CEDIS",
  entryDate: "2030-01-07",
  totalAmount: "0",
  type: "LIVE_CHICKEN",
  metadata: {},
  initialQuantity: "0",
  soldQuantity: "0",
  adjustedQuantity: "0",
  remainingQuantity: "0",
  remainingBoxes: 0,
  remainingCartons: 0,
  remainingPieces: 0,
};

const candidate = (
  overrides: Partial<RouteOrderSaleCandidateDTO> = {},
): RouteOrderSaleCandidateDTO => ({
  orderId: 1,
  lineId: 1,
  unitType: "LIVE_CHICKEN",
  routeId: 1,
  routeName: "Ruta Centro",
  driverId: 1,
  driverName: "Chofer Uno",
  tripId: null,
  clientId: 10,
  clientName: "Cliente A",
  businessName: "Abarrotes A",
  localityName: "Centro",
  isInternalBranch: false,
  isInternalClient: false,
  headCount: 10,
  quantity: 0,
  unitPrice: 35,
  alreadySold: false,
  ...overrides,
});

const renderModal = (batchOverrides: Partial<BatchResponseDTO> = {}) =>
  render(
    <RouteOrderSalesModal
      batch={{ ...batch, ...batchOverrides }}
      onClose={vi.fn()}
    />,
  );

describe("RouteOrderSalesModal", () => {
  it("selecciona por defecto los pendientes y deshabilita los ya vendidos", () => {
    mocks.candidates = [
      candidate(),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        alreadySold: true,
      }),
    ];

    renderModal();

    expect(screen.getByTestId("select-1")).toBeChecked();
    expect(screen.getByTestId("select-2")).toBeDisabled();
  });

  it("prellena los kilos vendidos con el peso del pedido", () => {
    mocks.candidates = [candidate({ weight: 219.616 })];

    renderModal();

    expect(screen.getByTestId("kg-1")).toHaveValue(219.616);
  });

  it("permite agregar otra venta a un cliente ya vendido", () => {
    mocks.candidates = [
      candidate({
        alreadySold: true,
      }),
    ];

    renderModal();

    expect(screen.getByTestId("select-1")).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: /Agregar otra/i }));

    expect(screen.getByTestId("select-1")).not.toBeDisabled();
    expect(screen.getByTestId("select-1")).toBeChecked();
    expect(screen.getByText("Forzada")).toBeInTheDocument();
  });

  it("avisa y permite regenerar un pedido con cambios pendientes", () => {
    mocks.mutate.mockReset();
    mocks.candidates = [
      candidate({
        alreadySold: true,
        salesRegenerationRequired: true,
      }),
    ];

    renderModal();

    expect(
      screen.getByText(/Hay pedidos con cambios pendientes/i),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Regenerar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate.mock.calls[0][0]).toMatchObject({
      orderId: 1,
      payload: {
        batchId: 10,
        lines: [
          {
            orderId: 1,
            lineId: 1,
            driverId: 1,
            headCount: 10,
            weight: 100,
            kgSent: 100,
            unitPrice: 35,
          },
        ],
      },
    });
  });

  it("regenera todas las líneas aunque el filtro oculte alguna", () => {
    mocks.mutate.mockReset();
    mocks.candidates = [
      candidate({
        unitType: "EGG",
        clientName: "Cliente A",
        quantity: 10,
        alreadySold: true,
        salesRegenerationRequired: true,
      }),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        unitType: "EGG",
        quantity: 5,
        alreadySold: false,
      }),
    ];

    render(
      <RouteOrderSalesModal
        batch={{ ...batch, type: "EGG" }}
        onClose={vi.fn()}
      />,
    );

    fireEvent.change(screen.getByPlaceholderText(/Cliente, negocio o ruta/i), {
      target: { value: "Cliente A" },
    });
    expect(screen.queryByText("Cliente B")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Regenerar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    const payload = mocks.mutate.mock.calls[0][0].payload;
    expect(payload.lines).toHaveLength(2);
    expect(
      payload.lines.map((line: { lineId: number }) => line.lineId),
    ).toEqual([1, 2]);
  });

  it("regenera líneas de pollo ocultas usando sus kilos guardados", () => {
    mocks.mutate.mockReset();
    mocks.candidates = [
      candidate({
        clientName: "Cliente A",
        weight: 100,
        kgSent: 102,
        alreadySold: true,
        salesRegenerationRequired: true,
      }),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        weight: 50,
        kgSent: 51,
        alreadySold: false,
      }),
    ];

    renderModal();

    fireEvent.change(screen.getByPlaceholderText(/Cliente, negocio o ruta/i), {
      target: { value: "Cliente A" },
    });
    expect(screen.queryByText("Cliente B")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Regenerar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    const payload = mocks.mutate.mock.calls[0][0].payload;
    expect(payload.lines).toHaveLength(2);
    expect(payload.lines).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ lineId: 1, weight: 100, kgSent: 102 }),
        expect.objectContaining({ lineId: 2, weight: 50, kgSent: 51 }),
      ]),
    );
  });

  it("genera la venta con cabezas, kilos y kilos enviados", () => {
    mocks.mutate.mockReset();
    mocks.candidates = [candidate()];

    renderModal();

    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "100" },
    });
    expect((screen.getByTestId("kg-sent-1") as HTMLInputElement).value).toBe(
      "100",
    );

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate.mock.calls[0][0]).toMatchObject({
      batchId: 10,
      date: toLocalDateString(new Date()),
      lines: [
        {
          orderId: 1,
          lineId: 1,
          driverId: 1,
          force: false,
          headCount: 10,
          weight: 100,
          kgSent: 100,
          unitPrice: 35,
        },
      ],
    });
  });

  it("prellena el total con los kilos por el precio", () => {
    mocks.candidates = [candidate({ weight: 100 })];

    renderModal();

    expect(screen.getByTestId("total-1")).toHaveValue(3500);
  });

  it("recalcula el precio por kilo al cambiar el total", () => {
    mocks.candidates = [candidate({ weight: 100 })];

    renderModal();

    fireEvent.change(screen.getByTestId("total-1"), {
      target: { value: "4000" },
    });

    expect(screen.getByTestId("total-1")).toHaveValue(4000);
    expect(screen.getByTestId("price-1")).toHaveValue(40);
  });

  it("recalcula el total al cambiar el precio por kilo", () => {
    mocks.candidates = [candidate({ weight: 100 })];

    renderModal();

    fireEvent.change(screen.getByTestId("price-1"), {
      target: { value: "45" },
    });

    expect(screen.getByTestId("total-1")).toHaveValue(4500);
  });

  it("conserva el total capturado al cambiar los kilos", () => {
    mocks.candidates = [candidate({ weight: 100 })];

    renderModal();

    fireEvent.change(screen.getByTestId("total-1"), {
      target: { value: "4000" },
    });
    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "200" },
    });

    expect(screen.getByTestId("total-1")).toHaveValue(4000);
    expect(screen.getByTestId("price-1")).toHaveValue(20);
  });

  it("recalcula el total al cambiar los kilos si el precio fue lo último editado", () => {
    mocks.candidates = [candidate({ weight: 100 })];

    renderModal();

    fireEvent.change(screen.getByTestId("price-1"), {
      target: { value: "40" },
    });
    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "200" },
    });

    expect(screen.getByTestId("total-1")).toHaveValue(8000);
  });

  it("envía el precio derivado del total capturado", () => {
    mocks.mutate.mockReset();
    mocks.candidates = [candidate({ weight: 219.616, kgSent: 219.616 })];

    renderModal();

    fireEvent.change(screen.getByTestId("total-1"), {
      target: { value: "9000" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    const line = mocks.mutate.mock.calls[0][0].lines[0];
    expect(line.weight * line.unitPrice).toBeCloseTo(9000, 2);
  });

  it("muestra el total de aves, kilos y dinero seleccionados", () => {
    mocks.candidates = [candidate({ weight: 100, kgSent: 102 })];

    renderModal();

    expect(screen.getByTestId("selected-aves")).toHaveTextContent("10");
    expect(screen.getByTestId("selected-kg")).toHaveTextContent("100.00");
    expect(screen.getByTestId("selected-kg-sent")).toHaveTextContent("102.00");
    expect(screen.getAllByText("$3,500.00").length).toBeGreaterThan(0);
  });

  it("muestra las aves pedidas y seleccionadas por ruta", () => {
    mocks.candidates = [candidate()];

    renderModal();

    expect(screen.getByTestId("group-totals-1")).toHaveTextContent(
      "Pedido: 10 aves",
    );
    expect(screen.getByTestId("group-totals-1")).toHaveTextContent(
      "Seleccionado: 10 aves",
    );
  });

  it("muestra los casilleros pedidos y seleccionados en huevo", () => {
    mocks.candidates = [
      candidate({ unitType: "EGG", quantity: 10, headCount: 0 }),
    ];

    render(
      <RouteOrderSalesModal
        batch={{ ...batch, type: "EGG" }}
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByTestId("group-totals-1")).toHaveTextContent(
      "Pedido: 10 casilleros",
    );
    expect(screen.getByTestId("group-totals-1")).toHaveTextContent(
      "Seleccionado: 10 casilleros",
    );
    expect(screen.getByText("Pedido (cas.)")).toBeInTheDocument();
    expect(
      screen.queryByTestId("batch-available-aves"),
    ).not.toBeInTheDocument();
  });

  it("avisa cuando la selección supera la disponibilidad de la remesa", () => {
    mocks.candidates = [candidate()];

    renderModal({ remainingQuantity: "5" });

    expect(screen.getByTestId("batch-available-aves")).toHaveTextContent(
      "5 aves",
    );
    expect(
      screen.getByText(/supera la disponibilidad de la remesa/i),
    ).toBeInTheDocument();
  });

  it("no avisa cuando la selección cabe en la disponibilidad", () => {
    mocks.candidates = [candidate()];

    renderModal({ remainingQuantity: "20" });

    expect(
      screen.queryByText(/supera la disponibilidad de la remesa/i),
    ).not.toBeInTheDocument();
  });

  it("avisa cuando una venta forzada supera la disponibilidad", () => {
    mocks.candidates = [candidate({ alreadySold: true })];

    renderModal({ remainingQuantity: "5" });
    expect(
      screen.queryByText(/supera la disponibilidad de la remesa/i),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Agregar otra/i }));

    expect(
      screen.getByText(/supera la disponibilidad de la remesa/i),
    ).toBeInTheDocument();
  });

  it("muestra las aves y kilos generados en el resultado", () => {
    mocks.mutate.mockReset();
    mocks.candidates = [candidate({ weight: 100, kgSent: 102 })];
    mocks.mutate.mockImplementation((_payload, options) => {
      options.onSuccess({
        createdCount: 1,
        updatedCount: 0,
        skippedCount: 0,
        totalAmount: 3500,
        createdSaleIds: [1],
        skippedLineIds: [],
        tripIds: [1],
      });
    });

    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(screen.getByTestId("result-aves")).toHaveTextContent("10 aves");
    expect(screen.getByTestId("result-kg")).toHaveTextContent("100.00 kg");
    expect(screen.getByTestId("result-kg-sent")).toHaveTextContent("102.00 kg");
  });

  it("no cuenta en el resultado las líneas omitidas", () => {
    mocks.mutate.mockReset();
    mocks.candidates = [
      candidate({ weight: 100, kgSent: 102 }),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        weight: 50,
        kgSent: 51,
      }),
    ];
    mocks.mutate.mockImplementation((_payload, options) => {
      options.onSuccess({
        createdCount: 1,
        updatedCount: 0,
        skippedCount: 1,
        totalAmount: 3500,
        createdSaleIds: [1],
        skippedLineIds: [2],
        tripIds: [1],
      });
    });

    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(screen.getByTestId("result-aves")).toHaveTextContent("10 aves");
    expect(screen.getByTestId("result-kg")).toHaveTextContent("100.00 kg");
    expect(screen.getByTestId("result-kg-sent")).toHaveTextContent("102.00 kg");
  });

  it("no cuenta en el resultado los pedidos que requieren regeneración", () => {
    mocks.mutate.mockReset();
    mocks.candidates = [candidate({ weight: 100, kgSent: 102 })];
    mocks.mutate.mockImplementation((_payload, options) => {
      options.onSuccess({
        createdCount: 0,
        updatedCount: 0,
        skippedCount: 0,
        totalAmount: 0,
        createdSaleIds: [],
        skippedLineIds: [],
        tripIds: [],
        regenerationRequiredOrderIds: [1],
      });
    });

    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(screen.getByTestId("result-aves")).toHaveTextContent("0 aves");
  });

  it("oculta el resultado anterior si falla una regeneración", () => {
    mocks.mutate.mockReset();
    mocks.candidates = [
      candidate({
        alreadySold: true,
        salesRegenerationRequired: true,
        weight: 100,
        kgSent: 102,
      }),
    ];
    mocks.mutate
      .mockImplementationOnce((_payload, options) => {
        options.onSuccess({
          createdCount: 1,
          updatedCount: 0,
          skippedCount: 0,
          totalAmount: 3500,
          createdSaleIds: [1],
          skippedLineIds: [],
          tripIds: [1],
        });
      })
      .mockImplementationOnce((_payload, options) => {
        options.onError("falló");
      });

    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Agregar otra/i }));
    fireEvent.click(screen.getByRole("button", { name: /^Generar ventas/ }));
    expect(screen.getByText(/Se generaron/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Regenerar ventas/i }));

    expect(screen.queryByText(/Se generaron/i)).not.toBeInTheDocument();
    expect(
      screen.getByText(/No se pudieron regenerar las ventas/i),
    ).toBeInTheDocument();
  });
});

describe("RouteOrderSalesModal - kilos enviados opcionales", () => {
  beforeEach(() => {
    mocks.mutate.mockReset();
  });

  function clearKgSent() {
    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "100" },
    });
    fireEvent.change(screen.getByTestId("kg-sent-1"), {
      target: { value: "" },
    });
  }

  it("usa los kilos vendidos cuando faltan los kilos enviados", () => {
    mocks.candidates = [candidate()];
    renderModal();
    clearKgSent();

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(
      screen.queryByText("Captura los kilos enviados de Cliente A."),
    ).not.toBeInTheDocument();
    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate.mock.calls[0][0].lines[0]).toMatchObject({
      weight: 100,
      kgSent: 100,
    });
  });

  it("avisa cuando faltan kilos enviados", () => {
    mocks.candidates = [candidate()];
    renderModal();
    clearKgSent();

    expect(
      screen.getByText(/Faltan kilos enviados en 1 cliente/i),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Se usarán los kilos vendidos/i),
    ).toBeInTheDocument();
  });

  it("permite usar los kilos vendidos desde el aviso", () => {
    mocks.candidates = [candidate()];
    renderModal();
    clearKgSent();

    fireEvent.click(
      screen.getByRole("button", { name: "Usar kilos vendidos" }),
    );

    expect(screen.getByTestId("kg-sent-1")).toHaveValue(100);
    expect(
      screen.queryByText(/Faltan kilos enviados/i),
    ).not.toBeInTheDocument();
  });

  it("quita el aviso al capturar los kilos enviados", () => {
    mocks.candidates = [candidate()];
    renderModal();
    clearKgSent();

    fireEvent.change(screen.getByTestId("kg-sent-1"), {
      target: { value: "101" },
    });

    expect(
      screen.queryByText(/Faltan kilos enviados/i),
    ).not.toBeInTheDocument();
  });

  it("no avisa cuando los kilos enviados están capturados", () => {
    mocks.candidates = [candidate({ weight: 100, kgSent: 102 })];
    renderModal();

    expect(
      screen.queryByText(/Faltan kilos enviados/i),
    ).not.toBeInTheDocument();
  });

  it("avisa solo por las líneas seleccionadas sin kilos enviados", () => {
    mocks.candidates = [
      candidate({ weight: 100, kgSent: null }),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        weight: 50,
        kgSent: 51,
      }),
    ];
    renderModal();

    expect(
      screen.getByText(/Faltan kilos enviados en 1 cliente/i),
    ).toBeInTheDocument();
  });

  it("no avisa por líneas que no se van a generar", () => {
    mocks.candidates = [candidate({ weight: 100, kgSent: null })];
    renderModal();

    fireEvent.click(screen.getByTestId("select-1"));

    expect(
      screen.queryByText(/Faltan kilos enviados/i),
    ).not.toBeInTheDocument();
  });

  it("suma los kilos vendidos cuando faltan los kilos enviados", () => {
    mocks.candidates = [candidate()];
    renderModal();
    clearKgSent();

    expect(screen.getByTestId("selected-kg-sent")).toHaveTextContent("100.00");
  });

  it("regenera con los kilos vendidos cuando faltan los kilos enviados", () => {
    mocks.candidates = [
      candidate({
        weight: 100,
        kgSent: null,
        alreadySold: true,
        salesRegenerationRequired: true,
      }),
    ];
    renderModal();

    expect(
      screen.getByText(/Faltan kilos enviados en 1 cliente/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Regenerar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate.mock.calls[0][0].payload.lines[0]).toMatchObject({
      weight: 100,
      kgSent: 100,
    });
  });

  it("avisa por todas las líneas que se regenerarán", () => {
    mocks.candidates = [
      candidate({
        weight: 100,
        kgSent: null,
        alreadySold: true,
        salesRegenerationRequired: true,
      }),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        weight: 50,
        kgSent: null,
        alreadySold: true,
        salesRegenerationRequired: true,
      }),
    ];
    renderModal();

    expect(
      screen.getByText(/Faltan kilos enviados en 2 clientes/i),
    ).toBeInTheDocument();
  });

  it("usa los kilos vendidos cuando los kilos enviados llegan en cero", () => {
    mocks.candidates = [candidate({ weight: 100, kgSent: 0 })];
    renderModal();

    expect(
      screen.getByText(/Faltan kilos enviados en 1 cliente/i),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate.mock.calls[0][0].lines[0]).toMatchObject({
      weight: 100,
      kgSent: 100,
    });
  });

  it("no avisa por líneas ocultas si no hay regeneración visible", () => {
    mocks.candidates = [
      candidate({
        clientName: "Cliente Visible",
        weight: 100,
        kgSent: 100,
      }),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente Oculto",
        weight: 50,
        kgSent: null,
        alreadySold: true,
        salesRegenerationRequired: true,
      }),
    ];
    renderModal();

    fireEvent.change(screen.getByPlaceholderText(/Cliente, negocio o ruta/i), {
      target: { value: "Cliente Visible" },
    });

    expect(
      screen.queryByRole("button", { name: /Regenerar ventas/i }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(/Faltan kilos enviados/i),
    ).not.toBeInTheDocument();
  });

  it("copia los kilos vendidos completos al escribir número por número", () => {
    mocks.candidates = [candidate()];
    renderModal();

    const kg = screen.getByTestId("kg-1");
    fireEvent.change(kg, { target: { value: "3" } });
    fireEvent.change(kg, { target: { value: "36" } });

    expect(screen.getByTestId("kg-sent-1")).toHaveValue(36);
  });

  it("sigue copiando los kilos vendidos después de usar los kilos vendidos", () => {
    mocks.candidates = [candidate()];
    renderModal();

    const kg = screen.getByTestId("kg-1");
    const kgSent = screen.getByTestId("kg-sent-1");
    fireEvent.change(kg, { target: { value: "3" } });
    fireEvent.change(kgSent, { target: { value: "" } });
    fireEvent.click(
      screen.getByRole("button", { name: "Usar kilos vendidos" }),
    );
    fireEvent.change(kg, { target: { value: "36" } });

    expect(kgSent).toHaveValue(36);
    expect(
      screen.queryByText(/Faltan kilos enviados/i),
    ).not.toBeInTheDocument();
  });

  it("respeta los kilos enviados capturados manualmente", () => {
    mocks.candidates = [candidate()];
    renderModal();

    const kg = screen.getByTestId("kg-1");
    const kgSent = screen.getByTestId("kg-sent-1");
    fireEvent.change(kg, { target: { value: "100" } });
    fireEvent.change(kgSent, { target: { value: "90" } });
    fireEvent.change(kg, { target: { value: "110" } });

    expect(kgSent).toHaveValue(90);
  });

  it("respeta los kilos enviados aunque coincidan con los vendidos", () => {
    mocks.candidates = [candidate()];
    renderModal();

    const kg = screen.getByTestId("kg-1");
    const kgSent = screen.getByTestId("kg-sent-1");
    fireEvent.change(kg, { target: { value: "100" } });
    fireEvent.change(kgSent, { target: { value: "90" } });
    fireEvent.change(kg, { target: { value: "90" } });
    fireEvent.change(kg, { target: { value: "95" } });

    expect(kgSent).toHaveValue(90);
  });

  it("conserva los kilos enviados guardados al editar una venta", () => {
    mocks.candidates = [
      candidate({
        weight: 100,
        kgSent: 100,
        alreadySold: true,
        salesRegenerationRequired: true,
      }),
    ];
    renderModal();

    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "120" },
    });

    expect(screen.getByTestId("kg-sent-1")).toHaveValue(100);
  });

  it("regenera con los kilos enviados guardados al editar una venta", () => {
    mocks.candidates = [
      candidate({
        weight: 100,
        kgSent: 100,
        alreadySold: true,
        salesRegenerationRequired: true,
      }),
    ];
    renderModal();

    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "120" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Regenerar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate.mock.calls[0][0].payload.lines[0]).toMatchObject({
      weight: 120,
      kgSent: 100,
    });
  });

  it("limpia el error al corregir los kilos vendidos", () => {
    mocks.candidates = [candidate()];
    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));
    expect(
      screen.getByText(/Faltan kilos vendidos en 1 cliente: Cliente A/i),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "100" },
    });

    expect(
      screen.queryByText(/Faltan kilos vendidos/i),
    ).not.toBeInTheDocument();
  });

  it("conserva el error del servidor al editar", () => {
    mocks.candidates = [candidate()];
    mocks.mutate.mockImplementation((_payload, options) => {
      options.onError(new Error("Ya existe una venta para este cliente."));
    });
    renderModal();

    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "100" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));
    expect(
      screen.getByText("Ya existe una venta para este cliente."),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "101" },
    });

    expect(
      screen.getByText("Ya existe una venta para este cliente."),
    ).toBeInTheDocument();
  });
});

describe("RouteOrderSalesModal - kilos cargados por remesa", () => {
  beforeEach(() => {
    mocks.mutate.mockReset();
    hookArgs.calls.length = 0;
  });

  it("consulta las candidatas para la remesa actual", () => {
    mocks.candidates = [candidate()];
    renderModal();

    expect(hookArgs.calls[0]?.[1]).toBe(10);
  });

  it("prellena los kilos cargados de la remesa", () => {
    mocks.candidates = [candidate({ batchKgLoaded: 100 })];
    renderModal();

    expect(screen.getByTestId("batch-kg-loaded-1")).toHaveValue(100);
  });

  it("usa el total del viaje cuando la remesa aún no tiene kilos", () => {
    mocks.candidates = [
      candidate({
        batchKgLoaded: null,
        tripTotalKgLoaded: 100,
        tripBatchCount: 1,
      }),
    ];
    renderModal();

    expect(screen.getByTestId("batch-kg-loaded-1")).toHaveValue(100);
  });

  it("no usa el total del viaje cuando hay varias remesas", () => {
    mocks.candidates = [
      candidate({
        batchKgLoaded: null,
        tripTotalKgLoaded: 125,
        tripBatchCount: 2,
      }),
    ];
    renderModal();

    expect(screen.getByTestId("batch-kg-loaded-1")).toHaveValue(null);
  });

  it("no llena los kilos vendidos al capturar el total", () => {
    mocks.candidates = [
      candidate({ headCount: 10, weight: null, batchKgLoaded: null }),
    ];
    renderModal();

    fireEvent.change(screen.getByTestId("batch-kg-loaded-1"), {
      target: { value: "100" },
    });

    expect(screen.getByTestId("kg-1")).toHaveValue(null);
    expect(screen.getByTestId("kg-sent-1")).toHaveValue(null);
    expect(screen.getByTestId("total-1")).toHaveValue(0);
    expect(screen.getByTestId("price-1")).toHaveValue(35);
  });

  it("marca la primera fila visible que le falta kg vendido", () => {
    mocks.candidates = [
      candidate({
        clientName: "Cliente A",
        headCount: 10,
        weight: null,
        batchKgLoaded: 100,
      }),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        headCount: 10,
        weight: null,
        batchKgLoaded: 100,
      }),
    ];
    renderModal();

    fireEvent.change(screen.getByPlaceholderText(/Cliente, negocio o ruta/i), {
      target: { value: "Cliente B" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(
      screen.getByText(/Faltan kilos vendidos en 2 clientes/i),
    ).toBeInTheDocument();
    expect(screen.getByTestId("kg-2")).toHaveAttribute(
      "title",
      "Captura los kilos vendidos",
    );
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("pide capturar los kilos vendidos al regenerar", () => {
    mocks.candidates = [
      candidate({
        alreadySold: true,
        salesRegenerationRequired: true,
        weight: null,
      }),
    ];
    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Regenerar ventas/i }));

    expect(
      screen.getByText(/Faltan kilos vendidos en 1 cliente: Cliente A/i),
    ).toBeInTheDocument();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("genera huevo sin pedir kilos vendidos", () => {
    mocks.candidates = [
      candidate({
        unitType: "EGG",
        quantity: 10,
        headCount: 0,
        weight: null,
        kgSent: null,
      }),
    ];
    render(
      <RouteOrderSalesModal
        batch={{ ...batch, type: "EGG" }}
        onClose={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate.mock.calls[0][0].lines[0]).toMatchObject({
      quantity: 10,
    });
  });

  it("pide capturar los kilos vendidos al generar", () => {
    mocks.candidates = [
      candidate({ headCount: 10, weight: null, batchKgLoaded: 100 }),
    ];
    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(
      screen.getByText(/Faltan kilos vendidos en 1 cliente: Cliente A/i),
    ).toBeInTheDocument();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("lista los clientes sin kilos vendidos", () => {
    mocks.candidates = [
      candidate({ headCount: 10, weight: null, batchKgLoaded: 100 }),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        headCount: 10,
        weight: null,
        batchKgLoaded: 100,
      }),
    ];
    renderModal();

    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(
      screen.getByText(
        /Faltan kilos vendidos en 2 clientes: Cliente A, Cliente B/i,
      ),
    ).toBeInTheDocument();
    expect(mocks.mutate).not.toHaveBeenCalled();
  });

  it("genera con los kilos vendidos capturados a mano", () => {
    mocks.candidates = [
      candidate({ headCount: 10, weight: null, batchKgLoaded: 100 }),
    ];
    renderModal();

    fireEvent.change(screen.getByTestId("kg-1"), {
      target: { value: "36" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    expect(mocks.mutate.mock.calls[0][0].lines[0]).toMatchObject({
      batchKgLoaded: 100,
      weight: 36,
      kgSent: 36,
      weightCalculated: false,
    });
  });

  it("omite el total guardado cuando ya hay ventas y no se captura la parte nueva", () => {
    mocks.candidates = [
      candidate({
        alreadySold: true,
        existingSaleBatchId: 10,
        existingSaleWeight: 25,
        existingBatchSaleWeight: 25,
        batchKgLoaded: 25,
      }),
      candidate({
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        weight: 100,
        kgSent: 100,
        batchKgLoaded: 25,
        existingBatchSaleWeight: 25,
      }),
    ];
    renderModal();

    fireEvent.change(screen.getByPlaceholderText(/Cliente, negocio o ruta/i), {
      target: { value: "ZZZ" },
    });
    fireEvent.click(screen.getByRole("button", { name: /Generar ventas/i }));

    expect(mocks.mutate).toHaveBeenCalledTimes(1);
    const payload = mocks.mutate.mock.calls[0][0];
    const line = payload.lines.find(
      (item: { lineId: number }) => item.lineId === 2,
    );
    expect(line.batchKgLoaded).toBeUndefined();
  });

  it("muestra el total del lote con la parte nueva", () => {
    mocks.candidates = [
      candidate({
        alreadySold: true,
        existingSaleBatchId: 10,
        existingSaleWeight: 25,
        existingBatchSaleWeight: 25,
        batchKgLoaded: 25,
      }),
    ];
    renderModal();

    fireEvent.change(screen.getByTestId("batch-kg-loaded-1"), {
      target: { value: "75" },
    });

    expect(screen.getByText(/Total del lote: 100.00 kg/i)).toBeInTheDocument();
  });

  it("avisa cuando ya hay ventas registradas para la remesa", () => {
    mocks.candidates = [
      candidate({
        alreadySold: true,
        existingSaleBatchId: 10,
        existingSaleWeight: 25,
        batchKgLoaded: 25,
      }),
    ];
    renderModal();

    expect(
      screen.getByText(/Ya hay 25.00 kg registrados/i),
    ).toBeInTheDocument();
  });

  it("prellena el total completo al regenerar", () => {
    mocks.candidates = [
      candidate({
        alreadySold: true,
        existingSaleBatchId: 10,
        existingSaleWeight: 100,
        batchKgLoaded: 100,
        salesRegenerationRequired: true,
      }),
    ];
    renderModal();

    expect(screen.getByTestId("batch-kg-loaded-1")).toHaveValue(100);
    expect(
      screen.getByText(/este total reemplaza el registrado/i),
    ).toBeInTheDocument();
  });

  it("muestra la marca histórica de peso calculado", () => {
    mocks.candidates = [
      candidate({
        alreadySold: true,
        existingSaleBatchId: 10,
        existingSaleWeight: 100,
        existingSaleWeightCalculated: true,
        batchKgLoaded: 100,
        salesRegenerationRequired: true,
      }),
    ];
    renderModal();

    expect(screen.getAllByText("Peso calculado").length).toBeGreaterThan(0);
    expect(screen.getByText(/usará el peso calculado/i)).toBeInTheDocument();
  });

  it("muestra el total cargado de cada remesa en cada grupo", () => {
    mocks.candidates = [
      candidate({ orderId: 1, batchKgLoaded: 100 }),
      candidate({
        orderId: 2,
        lineId: 2,
        clientId: 11,
        clientName: "Cliente B",
        routeName: "Ruta Dos",
        batchKgLoaded: 25,
      }),
    ];
    renderModal();

    expect(screen.getByTestId("batch-kg-loaded-1")).toHaveValue(100);
    expect(screen.getByTestId("batch-kg-loaded-2")).toHaveValue(25);
  });
});
