import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import FuelExpenseModal from "../components/FuelExpenseModal";
import type { TripSummaryDTO } from "@/features/trips/types/trip.types";

const mocks = vi.hoisted(() => ({
  createMutate: vi.fn(),
  updateMutate: vi.fn(),
  expense: null as unknown,
  expenseError: false,
  expenseLoading: false,
  vehiclesLoading: false,
  vehicles: [
    { id: 7, name: "Camion 1", fuelType: "GASOLINE" },
    { id: 8, name: "Camion 2", fuelType: "DIESEL" },
  ] as Array<{ id: number; name: string; fuelType: string }>,
}));

vi.mock("../api/expense.queries", () => ({
  useCreateExpense: () => ({ mutate: mocks.createMutate, isPending: false }),
  useUpdateExpense: () => ({ mutate: mocks.updateMutate, isPending: false }),
  useExpenseById: () => ({
    data: mocks.expense,
    isLoading: mocks.expenseLoading,
    isError: mocks.expenseError,
  }),
}));

vi.mock("@/core/vehicle/api/vehicle.queries", () => ({
  useVehicles: () => ({
    data: mocks.vehicles,
    isLoading: mocks.vehiclesLoading,
  }),
}));

const trip: TripSummaryDTO = {
  id: 42,
  driverId: 27,
  driverName: "Jorge",
  vehicleId: 7,
  vehicleName: "Camion 1",
  routeId: 3,
  routeName: "Centro",
  departureDate: "2033-05-10",
  batchSources: [],
  salesCount: 2,
  totalSaleAmount: 300,
  totalQuantity: 20,
  totalWeight: 30,
  totalKgSent: 31,
  fuelExpenseId: null,
  fuelExpenseAmount: null,
};

function renderModal(
  props: {
    trip?: TripSummaryDTO;
    expenseId?: number | null;
    onClose?: () => void;
  } = {},
) {
  const onClose = props.onClose ?? vi.fn();
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <FuelExpenseModal
        unitType="LIVE_CHICKEN"
        trip={props.trip ?? trip}
        expenseId={props.expenseId ?? null}
        onClose={onClose}
      />
    </QueryClientProvider>,
  );

  return { onClose };
}

describe("FuelExpenseModal", () => {
  beforeEach(() => {
    mocks.createMutate.mockReset();
    mocks.updateMutate.mockReset();
    mocks.expense = null;
    mocks.expenseError = false;
    mocks.expenseLoading = false;
    mocks.vehiclesLoading = false;
    mocks.vehicles = [
      { id: 7, name: "Camion 1", fuelType: "GASOLINE" },
      { id: 8, name: "Camion 2", fuelType: "DIESEL" },
    ];
  });

  it("registra la gasolina con chofer, ruta, camion y despacho del viaje", () => {
    renderModal();

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "1250" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Registrar gasto" }));

    expect(mocks.createMutate).toHaveBeenCalledTimes(1);
    const payload = mocks.createMutate.mock.calls[0][0];
    expect(payload).toMatchObject({
      categoryCode: "FUEL",
      amount: 1250,
      date: "2033-05-10",
      fuel: {
        tripId: 42,
        vehicleId: 7,
        employeeId: 27,
        routeId: 3,
      },
    });
  });

  it("pide elegir camion cuando el despacho no tiene uno", () => {
    mocks.vehicles = [];
    renderModal({ trip: { ...trip, vehicleId: null, vehicleName: null } });

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "500" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Registrar gasto" }));

    expect(screen.getByText("Seleccione un vehiculo.")).toBeInTheDocument();
    expect(mocks.createMutate).not.toHaveBeenCalled();
  });

  it("pide un monto mayor a cero", () => {
    renderModal();

    fireEvent.click(screen.getByRole("button", { name: "Registrar gasto" }));

    expect(
      screen.getByText("El monto debe ser mayor a cero."),
    ).toBeInTheDocument();
    expect(mocks.createMutate).not.toHaveBeenCalled();
  });

  it("muestra el error del servidor al guardar", async () => {
    mocks.createMutate.mockImplementation((_payload, options) =>
      options.onError({
        isAxiosError: true,
        response: {
          data: {
            message: "Ya existe un gasto de gasolina para este despacho",
          },
        },
      }),
    );
    renderModal();

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "500" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Registrar gasto" }));

    expect(
      await screen.findByText(
        "Ya existe un gasto de gasolina para este despacho",
      ),
    ).toBeInTheDocument();
  });

  it("muestra el estado de carga", () => {
    mocks.vehiclesLoading = true;

    renderModal();

    expect(screen.getByText("Cargando gasolina...")).toBeInTheDocument();
  });

  it("guarda y cierra al terminar", async () => {
    mocks.createMutate.mockImplementation((_payload, options) => {
      void options.onSuccess();
    });
    const { onClose } = renderModal();

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "500" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Registrar gasto" }));

    await waitFor(() => expect(onClose).toHaveBeenCalledTimes(1));
  });

  it("usa el mensaje generico cuando el error no trae detalle", async () => {
    mocks.createMutate.mockImplementation((_payload, options) =>
      options.onError(new Error("boom")),
    );
    renderModal();

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "500" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Registrar gasto" }));

    expect(
      await screen.findByText("No se pudo guardar el gasto de gasolina."),
    ).toBeInTheDocument();
  });

  it("permite cambiar el camion con confirmacion explicita", () => {
    renderModal();
    const saveButton = screen.getByRole("button", { name: "Registrar gasto" });

    expect(screen.getByText("Camión del despacho")).toBeInTheDocument();
    expect(screen.getByText("Camion 1")).toBeInTheDocument();
    expect(screen.queryByLabelText("Vehiculo")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Cambiar camión" }));
    fireEvent.change(screen.getByLabelText("Vehiculo"), {
      target: { value: "8" },
    });

    expect(
      screen.getByText(/Este despacho ya tiene asignado Camion 1/),
    ).toBeInTheDocument();
    expect(saveButton).toBeDisabled();

    fireEvent.click(
      screen.getByLabelText(
        "Actualizar también el camión del despacho a Camion 2.",
      ),
    );
    expect(saveButton).toBeEnabled();

    fireEvent.change(screen.getByLabelText("Descripcion"), {
      target: { value: "Gasolina premium" },
    });
    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "900" },
    });
    fireEvent.click(saveButton);

    expect(mocks.createMutate.mock.calls[0][0]).toMatchObject({
      reason: "Gasolina premium",
      fuel: { vehicleId: 8, confirmTripVehicleChange: true },
    });
  });

  it("no pide confirmacion si se vuelve al camion original", () => {
    renderModal();
    const saveButton = screen.getByRole("button", { name: "Registrar gasto" });

    fireEvent.click(screen.getByRole("button", { name: "Cambiar camión" }));
    fireEvent.change(screen.getByLabelText("Vehiculo"), {
      target: { value: "8" },
    });
    expect(
      screen.getByLabelText(
        "Actualizar también el camión del despacho a Camion 2.",
      ),
    ).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Vehiculo"), {
      target: { value: "7" },
    });

    expect(
      screen.queryByLabelText(
        "Actualizar también el camión del despacho a Camion 2.",
      ),
    ).not.toBeInTheDocument();
    expect(saveButton).toBeEnabled();
  });

  it("cancela el cambio de camion y restaura el original", () => {
    renderModal();

    fireEvent.click(screen.getByRole("button", { name: "Cambiar camión" }));
    fireEvent.change(screen.getByLabelText("Vehiculo"), {
      target: { value: "8" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancelar cambio" }));

    expect(
      screen.getByRole("button", { name: "Cambiar camión" }),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("Vehiculo")).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("spinbutton"), {
      target: { value: "500" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Registrar gasto" }));

    expect(mocks.createMutate.mock.calls[0][0]).toMatchObject({
      fuel: { vehicleId: 7 },
    });
  });

  it("indica que el camion se asignara cuando el despacho no tiene uno", () => {
    renderModal({ trip: { ...trip, vehicleId: null, vehicleName: null } });

    expect(
      screen.getByText("Este camión se asignará al despacho al guardar."),
    ).toBeInTheDocument();
    expect(screen.getByLabelText("Vehiculo")).toHaveValue("");
  });

  it("cierra el modal sin guardar", () => {
    const { onClose } = renderModal();

    fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(mocks.createMutate).not.toHaveBeenCalled();
  });

  it("avisa cuando no puede cargar la gasolina registrada", () => {
    mocks.expenseError = true;

    renderModal({ expenseId: 55 });

    expect(
      screen.getByText("No se pudo cargar la gasolina registrada."),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Cancelar" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Guardar cambios" }),
    ).not.toBeInTheDocument();
  });

  it("carga y actualiza la gasolina ya registrada del despacho", async () => {
    mocks.expense = {
      id: 55,
      categoryCode: "FUEL",
      reason: "Gasolina",
      amount: 1200,
      date: "2033-05-10",
      fuel: {
        vehicleId: 7,
        employeeId: 27,
        routeId: 3,
        tripId: 42,
      },
    };

    renderModal({ expenseId: 55 });

    expect(await screen.findByDisplayValue("1200")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(mocks.updateMutate).toHaveBeenCalledTimes(1));
    const { id, payload } = mocks.updateMutate.mock.calls[0][0];
    expect(id).toBe(55);
    expect(payload).toMatchObject({
      categoryCode: "FUEL",
      amount: 1200,
      fuel: {
        tripId: 42,
        vehicleId: 7,
        employeeId: 27,
        routeId: 3,
      },
    });
  });

  it("al editar un gasto con otro camion permite guardar sin cambiar el despacho", async () => {
    mocks.expense = {
      id: 56,
      categoryCode: "FUEL",
      reason: "Gasolina",
      amount: 1200,
      date: "2033-05-10",
      fuel: {
        vehicleId: 8,
        employeeId: 27,
        routeId: 3,
        tripId: 42,
      },
    };

    renderModal({ expenseId: 56 });

    expect(await screen.findByDisplayValue("1200")).toBeInTheDocument();
    expect(screen.getByText("Camión del despacho")).toBeInTheDocument();
    expect(screen.getAllByText("Camion 1").length).toBeGreaterThan(0);
    expect(screen.getByLabelText("Vehiculo")).toHaveValue("8");
    expect(
      screen.getByText(/Este despacho ya tiene asignado Camion 1/),
    ).toBeInTheDocument();

    const saveButton = screen.getByRole("button", {
      name: "Guardar cambios",
    });
    expect(saveButton).toBeEnabled();
    fireEvent.click(saveButton);

    await waitFor(() => expect(mocks.updateMutate).toHaveBeenCalledTimes(1));
    expect(mocks.updateMutate.mock.calls[0][0].payload.fuel).toMatchObject({
      vehicleId: 8,
      confirmTripVehicleChange: false,
    });
  });

  it("al editar un gasto con otro camion permite confirmar el cambio del despacho", async () => {
    mocks.expense = {
      id: 58,
      categoryCode: "FUEL",
      reason: "Gasolina",
      amount: 1200,
      date: "2033-05-10",
      fuel: {
        vehicleId: 8,
        employeeId: 27,
        routeId: 3,
        tripId: 42,
      },
    };

    renderModal({ expenseId: 58 });

    expect(await screen.findByDisplayValue("1200")).toBeInTheDocument();
    fireEvent.click(
      screen.getByLabelText(
        "Actualizar también el camión del despacho a Camion 2.",
      ),
    );
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(mocks.updateMutate).toHaveBeenCalledTimes(1));
    expect(mocks.updateMutate.mock.calls[0][0].payload.fuel).toMatchObject({
      vehicleId: 8,
      confirmTripVehicleChange: true,
    });
  });

  it("al editar un gasto con otro camion cancelar restaura el camion registrado", async () => {
    mocks.expense = {
      id: 59,
      categoryCode: "FUEL",
      reason: "Gasolina",
      amount: 1200,
      date: "2033-05-10",
      fuel: {
        vehicleId: 8,
        employeeId: 27,
        routeId: 3,
        tripId: 42,
      },
    };

    renderModal({ expenseId: 59 });

    expect(await screen.findByDisplayValue("1200")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Vehiculo"), {
      target: { value: "9" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Cancelar cambio" }));

    expect(screen.getByLabelText("Vehiculo")).toHaveValue("8");
    expect(
      screen.getByRole("button", { name: "Guardar cambios" }),
    ).toBeEnabled();
    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(mocks.updateMutate).toHaveBeenCalledTimes(1));
    expect(mocks.updateMutate.mock.calls[0][0].payload.fuel).toMatchObject({
      vehicleId: 8,
      confirmTripVehicleChange: false,
    });
  });

  it("al editar respeta el camion del gasto si el despacho no tiene uno", async () => {
    mocks.expense = {
      id: 57,
      categoryCode: "FUEL",
      reason: "Gasolina",
      amount: 1200,
      date: "2033-05-10",
      fuel: {
        vehicleId: 8,
        employeeId: 27,
        routeId: 3,
        tripId: 42,
      },
    };

    renderModal({
      trip: { ...trip, vehicleId: null, vehicleName: null },
      expenseId: 57,
    });

    expect(await screen.findByDisplayValue("1200")).toBeInTheDocument();
    expect(screen.getByLabelText("Vehiculo")).toHaveValue("8");
  });
});
