import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import RouteOrdersPage from "../pages/RouteOrdersPage";

const LocationProbe = () => {
  const location = useLocation();
  return (
    <div data-testid="location">
      {location.pathname}
      {location.search}
    </div>
  );
};

const mocks = vi.hoisted(() => ({
  saveMutateAsync: vi.fn(),
  reorderLocalitiesMutateAsync: vi.fn(),
  downloadRouteOrdersExcel: vi.fn(),
  reloadOnceForChunkError: vi.fn(),
  canRecoverChunkError: vi.fn(),
  sheet: {
    date: "2030-01-07",
    route: { id: 1, name: "Ruta Centro" },
    localities: [
      { id: 1, name: "Centro" },
      { id: 2, name: "Norte" },
    ],
    clients: [
      {
        id: 10,
        name: "Cliente A",
        businessName: "Abarrotes A",
        localityId: 1,
        localityName: "Centro",
        lastSalePricePerCarton: null,
        lastSalePricePerKg: null,
      },
      {
        id: 11,
        name: "Cliente B",
        businessName: "Abarrotes B",
        localityId: 2,
        localityName: "Norte",
        lastSalePricePerCarton: null,
        lastSalePricePerKg: null,
      },
    ],
    order: {
      id: null,
      routeId: 1,
      orderDate: "2030-01-07",
      driverName: "",
      vehicleName: "",
      notes: "",
      lines: [],
    },
  },
}));

vi.mock("../api/routeOrders.queries", () => ({
  useRouteOrdersDay: () => ({
    data: [mocks.sheet],
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  }),
  useEggPriceReference: () => ({
    data: {
      id: 1,
      pricePerCarton: 65,
      pricePerBox: 780,
      effectiveFrom: "2030-01-01",
      notes: null,
      createdBy: null,
      updatedBy: null,
      createdAt: null,
      updatedAt: null,
    },
    isLoading: false,
    isFetching: false,
  }),
  useSaveRouteOrder: () => ({
    mutateAsync: mocks.saveMutateAsync,
    isPending: false,
  }),
  useSaveEggPriceReference: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useEggPriceReferenceHistory: () => ({
    data: [],
    isLoading: false,
    isError: false,
  }),
  useCreateRouteOrderTrip: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useLinkRouteOrderTrip: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
  useUnlinkRouteOrderTrip: () => ({
    mutateAsync: vi.fn(),
    isPending: false,
  }),
}));

vi.mock("@/features/trips/api/trips.queries", () => ({
  useTripsByRouteDate: () => ({ data: [], isLoading: false }),
  useTripSales: () => ({ data: [] }),
}));

vi.mock("@/core/api/route/routes.queries", () => ({
  useReorderRouteLocalities: () => ({
    mutateAsync: mocks.reorderLocalitiesMutateAsync,
    isPending: false,
  }),
}));

vi.mock("@/core/client/api/client.queries", () => ({
  useClients: () => ({ data: [] }),
}));

vi.mock("@/features/employee/api/employees.queries", () => ({
  useDrivers: () => ({
    data: [
      {
        id: 1,
        name: "Chofer Uno",
        email: "chofer@test.com",
        position: "DRIVER",
        active: true,
      },
    ],
    isLoading: false,
  }),
}));

vi.mock("@/shared/chunkRecovery", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/shared/chunkRecovery")>();
  return {
    ...actual,
    reloadOnceForChunkError: mocks.reloadOnceForChunkError,
    canRecoverChunkError: mocks.canRecoverChunkError,
  };
});

vi.mock("../utils/routeOrderExcel", () => ({
  downloadRouteOrdersExcel: mocks.downloadRouteOrdersExcel,
}));

vi.mock("@/core/vehicle/api/vehicle.queries", () => ({
  useVehicles: () => ({
    data: [{ id: 1, name: "Camión Uno" }],
    isLoading: false,
  }),
}));

vi.mock("flowbite-react", async (importOriginal) => {
  const actual = await importOriginal<typeof import("flowbite-react")>();
  return {
    ...actual,
    Datepicker: ({
      value,
      onChange,
    }: {
      value?: Date | null;
      onChange?: (date: Date | null) => void;
    }) => (
      <input
        data-testid="mock-datepicker"
        value={value ? value.toISOString().slice(0, 10) : ""}
        onChange={() => onChange?.(new Date("2030-01-07T00:00:00"))}
      />
    ),
  };
});

describe("RouteOrdersPage", () => {
  beforeEach(() => {
    mocks.saveMutateAsync.mockReset();
    mocks.reorderLocalitiesMutateAsync.mockReset();
    mocks.downloadRouteOrdersExcel.mockReset();
    mocks.downloadRouteOrdersExcel.mockResolvedValue(undefined);
    mocks.reloadOnceForChunkError.mockReset();
    mocks.canRecoverChunkError.mockReset();
    mocks.canRecoverChunkError.mockReturnValue(true);
    mocks.reorderLocalitiesMutateAsync.mockResolvedValue({
      id: 1,
      name: "Ruta Centro",
      localityIds: [2, 1],
    });
    mocks.saveMutateAsync.mockResolvedValue({
      id: 1,
      routeId: 1,
      orderDate: "2030-01-07",
      driverName: "",
      vehicleName: "",
      notes: "",
      lines: [],
    });
  });

  it("carga la ruta, calcula totales y guarda la hoja", async () => {
    render(
      <MemoryRouter initialEntries={["/business/egg/orders"]}>
        <RouteOrdersPage unitType="EGG" />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Cliente A")).toBeInTheDocument();
    expect(screen.queryByText("Clientes externos")).not.toBeInTheDocument();
    expect(screen.queryByText("Clientes internos")).not.toBeInTheDocument();
    expect(screen.getByText("Precio actual del huevo")).toBeInTheDocument();
    expect(screen.getAllByText("Total cajas").length).toBeGreaterThan(0);
    expect(screen.getByText("Viaje / Despacho")).toBeInTheDocument();
    expect(
      screen.getByText("Este pedido todavía no está vinculado a un viaje."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: /Crear viaje desde pedido/i }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: /Excel ruta/i }),
    ).toBeInTheDocument();

    const quantityInput = screen
      .getAllByRole("spinbutton")
      .find((input) => input.getAttribute("step") === "0.001");
    expect(quantityInput).toBeDefined();
    fireEvent.change(quantityInput as HTMLElement, {
      target: { value: "18" },
    });

    await waitFor(() =>
      expect(screen.getAllByText("$1,170.00").length).toBeGreaterThan(0),
    );

    fireEvent.click(screen.getByRole("button", { name: /Guardar/i }));

    await waitFor(() => expect(mocks.saveMutateAsync).toHaveBeenCalled());
    expect(mocks.saveMutateAsync.mock.calls[0][0]).toMatchObject({
      routeId: 1,
      orderDate: "2030-01-07",
      lines: [
        expect.objectContaining({
          clientId: 10,
          quantity: 18,
          unitPrice: 65,
        }),
      ],
    });
  });

  it("reordena las localidades desde el pedido y reordena el borrador", async () => {
    render(
      <MemoryRouter initialEntries={["/business/egg/orders"]}>
        <RouteOrdersPage unitType="EGG" />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Cliente A")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Ordenar por localidad" }),
    ).not.toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Reordenar localidades" }),
    );

    fireEvent.click(screen.getByRole("button", { name: "Mover Norte arriba" }));
    fireEvent.click(screen.getByRole("button", { name: "Guardar orden" }));

    await waitFor(() =>
      expect(mocks.reorderLocalitiesMutateAsync).toHaveBeenCalledWith({
        routeId: 1,
        localityIds: [2, 1],
      }),
    );

    await waitFor(() => {
      const rows = screen
        .getAllByTestId(/^client-/)
        .map((row) => row.getAttribute("data-testid"));
      expect(rows).toEqual(["client-11", "client-10"]);
    });
  });

  it("mueve una localidad desde la lista de clientes", async () => {
    render(
      <MemoryRouter initialEntries={["/business/egg/orders"]}>
        <RouteOrdersPage unitType="EGG" />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Cliente A")).toBeInTheDocument();
    expect(screen.getByTestId("locality-header-1")).toHaveTextContent("Centro");
    expect(screen.getByTestId("locality-header-2")).toHaveTextContent("Norte");

    fireEvent.click(
      screen.getByRole("button", { name: "Mover localidad Norte arriba" }),
    );

    await waitFor(() =>
      expect(mocks.reorderLocalitiesMutateAsync).toHaveBeenCalledWith({
        routeId: 1,
        localityIds: [2, 1],
      }),
    );

    await waitFor(() => {
      const headers = screen
        .getAllByTestId(/^locality-header-/)
        .map((header) => header.getAttribute("data-testid"));
      expect(headers).toEqual(["locality-header-2", "locality-header-1"]);
    });
  });

  it("mantiene el orden si falla el guardado desde la lista", async () => {
    mocks.reorderLocalitiesMutateAsync.mockRejectedValueOnce(
      new Error("falló"),
    );

    render(
      <MemoryRouter initialEntries={["/business/egg/orders"]}>
        <RouteOrdersPage unitType="EGG" />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Cliente A")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: "Mover localidad Norte arriba" }),
    );

    await waitFor(() =>
      expect(
        screen.getByText("No se pudo guardar el orden de localidades."),
      ).toBeInTheDocument(),
    );
    const headers = screen
      .getAllByTestId(/^locality-header-/)
      .map((header) => header.getAttribute("data-testid"));
    expect(headers).toEqual(["locality-header-1", "locality-header-2"]);
  });

  it("mueve una localidad entre todas las visibles de la ruta", async () => {
    const sheet = mocks.sheet as unknown as {
      localities: { id: number; name: string }[];
      clients: Array<Record<string, unknown>>;
      order: Record<string, unknown>;
    };
    const original = {
      localities: sheet.localities,
      clients: sheet.clients,
      order: sheet.order,
    };
    const line = (
      id: number,
      clientId: number,
      clientName: string,
      localityName: string,
      isInternalClient: boolean,
    ) => ({
      id,
      clientId,
      clientName,
      businessName: clientName,
      localityName,
      isInternalBranch: false,
      isInternalClient,
      headCount: 0,
      quantity: 5,
      unitPrice: 65,
      vegetables: "",
      condiments: "",
      groceries: "",
      comments: "",
      sortOrder: id - 1,
    });

    try {
      sheet.localities = [
        { id: 1, name: "Centro" },
        { id: 2, name: "Norte" },
        { id: 3, name: "Sur" },
      ];
      sheet.clients = [
        {
          id: 10,
          name: "Cliente A",
          businessName: "Abarrotes A",
          localityId: 1,
          localityName: "Centro",
          isInternalBranch: false,
          isInternalClient: false,
        },
        {
          id: 11,
          name: "Cliente B",
          businessName: "Abarrotes B",
          localityId: 2,
          localityName: "Norte",
          isInternalBranch: false,
          isInternalClient: true,
        },
        {
          id: 12,
          name: "Cliente C",
          businessName: "Abarrotes C",
          localityId: 3,
          localityName: "Sur",
          isInternalBranch: false,
          isInternalClient: false,
        },
      ];
      sheet.order = {
        id: null,
        routeId: 1,
        orderDate: "2030-01-07",
        driverName: "",
        vehicleName: "",
        notes: "",
        lines: [
          line(1, 10, "Cliente A", "Centro", false),
          line(2, 11, "Cliente B", "Norte", true),
          line(3, 12, "Cliente C", "Sur", false),
        ],
      };

      render(
        <MemoryRouter initialEntries={["/business/egg/orders"]}>
          <RouteOrdersPage unitType="EGG" />
        </MemoryRouter>,
      );

      expect(await screen.findByText("Cliente A")).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Clientes externos" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Clientes internos" }),
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole("button", { name: "Mover localidad Centro arriba" }),
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Mover localidad Sur abajo" }),
      ).toBeDisabled();
      expect(
        screen.getByRole("button", { name: "Mover localidad Norte arriba" }),
      ).toBeEnabled();
      expect(
        screen.getByRole("button", { name: "Mover localidad Norte abajo" }),
      ).toBeEnabled();

      fireEvent.click(
        screen.getByRole("button", { name: "Mover localidad Centro abajo" }),
      );

      await waitFor(() =>
        expect(mocks.reorderLocalitiesMutateAsync).toHaveBeenCalledWith({
          routeId: 1,
          localityIds: [2, 1, 3],
        }),
      );

      await waitFor(() => {
        const externalHeaders = screen
          .getAllByTestId(/^locality-header-/)
          .map((header) => header.getAttribute("data-testid"));
        expect(externalHeaders).toEqual([
          "locality-header-2",
          "locality-header-1",
          "locality-header-3",
        ]);
      });
    } finally {
      Object.assign(sheet, original);
    }
  });

  it("muestra un solo listado y permite mover entre internos y externos", async () => {
    const sheet = mocks.sheet as unknown as {
      localities: { id: number; name: string }[];
      clients: Array<Record<string, unknown>>;
      order: Record<string, unknown>;
    };
    const original = {
      localities: sheet.localities,
      clients: sheet.clients,
      order: sheet.order,
    };
    const line = (
      id: number,
      clientId: number,
      clientName: string,
      isInternalClient: boolean,
    ) => ({
      id,
      clientId,
      clientName,
      businessName: clientName,
      localityName: "Centro",
      isInternalBranch: false,
      isInternalClient,
      headCount: 0,
      quantity: 5,
      unitPrice: 65,
      vegetables: "",
      condiments: "",
      groceries: "",
      comments: "",
      sortOrder: id - 1,
    });

    try {
      sheet.localities = [{ id: 1, name: "Centro" }];
      sheet.clients = [
        {
          id: 10,
          name: "Cliente A",
          businessName: "Abarrotes A",
          localityId: 1,
          localityName: "Centro",
          isInternalBranch: false,
          isInternalClient: false,
        },
        {
          id: 11,
          name: "Cliente B",
          businessName: "Abarrotes B",
          localityId: 1,
          localityName: "Centro",
          isInternalBranch: false,
          isInternalClient: true,
        },
        {
          id: 12,
          name: "Cliente C",
          businessName: "Abarrotes C",
          localityId: 1,
          localityName: "Centro",
          isInternalBranch: false,
          isInternalClient: false,
        },
      ];
      sheet.order = {
        id: null,
        routeId: 1,
        orderDate: "2030-01-07",
        driverName: "",
        vehicleName: "",
        notes: "",
        lines: [
          line(1, 10, "Cliente A", false),
          line(2, 11, "Cliente B", true),
          line(3, 12, "Cliente C", false),
        ],
      };

      render(
        <MemoryRouter initialEntries={["/business/egg/orders"]}>
          <RouteOrdersPage unitType="EGG" />
        </MemoryRouter>,
      );

      expect(await screen.findByText("Cliente A")).toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Clientes internos" }),
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole("heading", { name: "Clientes externos" }),
      ).not.toBeInTheDocument();
      const internalCard = screen.getByText("Clientes internos").closest("div");
      const externalCard = screen.getByText("Clientes externos").closest("div");
      expect(internalCard).not.toBeNull();
      expect(externalCard).not.toBeNull();
      expect(
        within(internalCard as HTMLElement).getByText("1 con pedido"),
      ).toBeInTheDocument();
      expect(
        within(externalCard as HTMLElement).getByText("2 con pedido"),
      ).toBeInTheDocument();
      expect(
        within(screen.getByTestId("client-11")).getByText("Interno"),
      ).toBeInTheDocument();
      expect(
        within(screen.getByTestId("client-10")).queryByText("Interno"),
      ).not.toBeInTheDocument();
      expect(screen.getByTestId("move-down-10")).toBeEnabled();
      expect(screen.getByTestId("move-up-12")).toBeEnabled();

      fireEvent.click(screen.getByTestId("move-down-10"));

      await waitFor(() => {
        const rows = screen
          .getAllByTestId(/^client-/)
          .map((row) => row.getAttribute("data-testid"));
        expect(rows).toEqual(["client-11", "client-10", "client-12"]);
      });
    } finally {
      Object.assign(sheet, original);
    }
  });

  it("oculta las tarjetas si un grupo no tiene pedidos", async () => {
    const sheet = mocks.sheet as unknown as {
      localities: { id: number; name: string }[];
      clients: Array<Record<string, unknown>>;
      order: Record<string, unknown>;
    };
    const original = {
      localities: sheet.localities,
      clients: sheet.clients,
      order: sheet.order,
    };
    const line = (
      id: number,
      clientId: number,
      clientName: string,
      isInternalClient: boolean,
      quantity: number,
    ) => ({
      id,
      clientId,
      clientName,
      businessName: clientName,
      localityName: "Centro",
      isInternalBranch: false,
      isInternalClient,
      headCount: 0,
      quantity,
      unitPrice: 65,
      vegetables: "",
      condiments: "",
      groceries: "",
      comments: "",
      sortOrder: id - 1,
    });

    try {
      sheet.localities = [{ id: 1, name: "Centro" }];
      sheet.clients = [
        {
          id: 20,
          name: "Cliente Externo",
          businessName: "Abarrotes Externo",
          localityId: 1,
          localityName: "Centro",
          isInternalBranch: false,
          isInternalClient: false,
        },
        {
          id: 21,
          name: "Cliente Interno",
          businessName: "Abarrotes Interno",
          localityId: 1,
          localityName: "Centro",
          isInternalBranch: false,
          isInternalClient: true,
        },
      ];
      sheet.order = {
        id: null,
        routeId: 1,
        orderDate: "2030-01-07",
        driverName: "",
        vehicleName: "",
        notes: "",
        lines: [
          line(1, 20, "Cliente Externo", false, 5),
          line(2, 21, "Cliente Interno", true, 0),
        ],
      };

      render(
        <MemoryRouter initialEntries={["/business/egg/orders"]}>
          <RouteOrdersPage unitType="EGG" />
        </MemoryRouter>,
      );

      expect(await screen.findByText("Cliente Externo")).toBeInTheDocument();
      expect(screen.getByText("Cliente Interno")).toBeInTheDocument();
      expect(screen.queryByText("Clientes internos")).not.toBeInTheDocument();
      expect(screen.queryByText("Clientes externos")).not.toBeInTheDocument();
    } finally {
      Object.assign(sheet, original);
    }
  });

  it("permite elegir chofer y vehículo del catálogo y los guarda", async () => {
    render(
      <MemoryRouter initialEntries={["/business/egg/orders"]}>
        <RouteOrdersPage unitType="EGG" />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Cliente A")).toBeInTheDocument();
    expect(
      screen.getByLabelText("Ocultar clientes sin pedido al imprimir"),
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Sin chofer (opcional)"));
    fireEvent.click(screen.getByText("Chofer Uno"));

    fireEvent.click(screen.getByText("Sin vehículo (opcional)"));
    fireEvent.click(screen.getByText("Camión Uno"));

    fireEvent.click(screen.getByRole("button", { name: /Guardar/i }));

    await waitFor(() => expect(mocks.saveMutateAsync).toHaveBeenCalled());
    expect(mocks.saveMutateAsync.mock.calls[0][0]).toMatchObject({
      driverName: "Chofer Uno",
      vehicleName: "Camión Uno",
    });
  });

  it("recarga la aplicación al exportar con un módulo de Excel de una versión anterior", async () => {
    mocks.downloadRouteOrdersExcel.mockRejectedValue(
      new TypeError(
        "Failed to fetch dynamically imported module: https://ocosur.app/assets/exceljs.min-Dadn66-9.js",
      ),
    );
    mocks.reloadOnceForChunkError.mockReturnValue(true);

    render(
      <MemoryRouter initialEntries={["/business/egg/orders"]}>
        <RouteOrdersPage unitType="EGG" />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Cliente A")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Excel ruta/i }));

    await waitFor(() =>
      expect(mocks.reloadOnceForChunkError).toHaveBeenCalled(),
    );
    expect(
      screen.queryByText("No se pudo generar el Excel. Intenta de nuevo."),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText(
        "Hay una nueva versión de la aplicación. Recarga la página para continuar.",
      ),
    ).not.toBeInTheDocument();
  });

  it("avisa que hay una nueva versión si no se puede recargar al exportar todas las rutas", async () => {
    mocks.downloadRouteOrdersExcel.mockRejectedValue(
      new Error(
        'Failed to load module script: Expected a JavaScript-or-Wasm module script but the server responded with a MIME type of "text/html".',
      ),
    );
    mocks.reloadOnceForChunkError.mockReturnValue(false);

    render(
      <MemoryRouter initialEntries={["/business/egg/orders"]}>
        <RouteOrdersPage unitType="EGG" />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Cliente A")).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: /Excel todas las rutas/i }),
    );

    expect(
      await screen.findByText(
        "Hay una nueva versión de la aplicación. Recarga la página para continuar.",
      ),
    ).toBeInTheDocument();
  });

  it("muestra el aviso de error general cuando la exportación falla por otra causa", async () => {
    mocks.downloadRouteOrdersExcel.mockRejectedValue(
      new Error("No hay espacio disponible"),
    );

    render(
      <MemoryRouter initialEntries={["/business/egg/orders"]}>
        <RouteOrdersPage unitType="EGG" />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Cliente A")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Excel ruta/i }));

    expect(
      await screen.findByText("No se pudo generar el Excel. Intenta de nuevo."),
    ).toBeInTheDocument();
    expect(mocks.reloadOnceForChunkError).not.toHaveBeenCalled();
  });

  it("muestra el aviso de error general cuando falla el módulo de Excel sin conexión", async () => {
    mocks.downloadRouteOrdersExcel.mockRejectedValue(
      new TypeError(
        "Failed to fetch dynamically imported module: https://ocosur.app/assets/exceljs.min-Dadn66-9.js",
      ),
    );
    mocks.canRecoverChunkError.mockReturnValue(false);

    render(
      <MemoryRouter initialEntries={["/business/egg/orders"]}>
        <RouteOrdersPage unitType="EGG" />
      </MemoryRouter>,
    );

    expect(await screen.findByText("Cliente A")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Excel ruta/i }));

    expect(
      await screen.findByText("No se pudo generar el Excel. Intenta de nuevo."),
    ).toBeInTheDocument();
    expect(mocks.reloadOnceForChunkError).not.toHaveBeenCalled();
  });

  it("ofrece abrir las ventas del viaje vinculado", async () => {
    const order = mocks.sheet.order as unknown as Record<string, unknown>;
    order.tripId = 76;
    order.trip = {
      id: 76,
      driverId: 1,
      driverName: "Jorge",
      vehicleId: null,
      vehicleName: null,
      routeId: 1,
      routeName: "Ruta Centro",
      departureDate: "2030-01-07",
      totalKgLoaded: null,
      totalKgReturned: null,
      batchSources: [
        {
          id: 1,
          batchId: 129,
          batchLabel: "Remesa del 2026-11-18",
          kgLoaded: 0,
          createdAt: "2026-11-18T00:00:00Z",
        },
        {
          id: 2,
          batchId: 130,
          batchLabel: "Remesa del 2026-11-19",
          kgLoaded: 0,
          createdAt: "2026-11-19T00:00:00Z",
        },
      ],
      salesCount: 0,
    };

    try {
      render(
        <MemoryRouter initialEntries={["/business/egg/orders"]}>
          <Routes>
            <Route
              path="/business/:slug/orders"
              element={<RouteOrdersPage unitType="EGG" />}
            />
            <Route
              path="/business/:slug/salesAndBatches"
              element={<LocationProbe />}
            />
          </Routes>
        </MemoryRouter>,
      );

      const button = await screen.findByRole("button", {
        name: "Ver ventas del viaje",
      });
      fireEvent.click(button);

      await waitFor(() =>
        expect(screen.getByTestId("location")).toHaveTextContent(
          "/business/egg/salesAndBatches?tripId=76&batch=130",
        ),
      );
    } finally {
      order.tripId = null;
      order.trip = null;
    }
  });
});
