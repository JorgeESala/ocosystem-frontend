import { useEffect, useState } from "react";
import axios from "axios";
import {
  Alert,
  Button,
  Checkbox,
  Datepicker,
  Label,
  Modal,
  ModalBody,
  ModalHeader,
  Select,
  Textarea,
  TextInput,
} from "flowbite-react";
import { useQueryClient } from "@tanstack/react-query";
import { ExpenseCategoryCode } from "@/core/api/types";
import { useVehicles } from "@/core/vehicle/api/vehicle.queries";
import { routeOrderKeys } from "@/features/route-orders/api/routeOrders.keys";
import { tripKeys } from "@/features/trips/api/trips.keys";
import type { TripSummaryDTO } from "@/features/trips/types/trip.types";
import { formatHumanDate, stringToDate } from "@/utils/date.utils";
import {
  useCreateExpense,
  useExpenseById,
  useUpdateExpense,
} from "../api/expense.queries";
import { mapFormToCreateDTO, mapFormToUpdateDTO } from "../api/expense.mapper";
import type { ExpensesUnitType } from "../types/expense.types";

interface FuelExpenseModalProps {
  unitType: ExpensesUnitType;
  trip: TripSummaryDTO;
  expenseId?: number | null;
  onClose: () => void;
}

const resolveErrorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    const message = (error.response?.data as { message?: string } | undefined)
      ?.message;
    if (message) return message;
  }
  return "No se pudo guardar el gasto de gasolina.";
};

export default function FuelExpenseModal({
  unitType,
  trip,
  expenseId,
  onClose,
}: FuelExpenseModalProps) {
  const isEditing = expenseId != null;
  const queryClient = useQueryClient();
  const { data: vehicles = [], isLoading: loadingVehicles } = useVehicles();
  const {
    data: expense,
    isLoading: loadingExpense,
    isError: expenseLoadError,
  } = useExpenseById(unitType, expenseId ?? null);
  const createExpense = useCreateExpense(unitType);
  const updateExpense = useUpdateExpense(unitType);

  const [date, setDate] = useState<Date | null>(
    stringToDate(trip.departureDate),
  );
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("Gasolina");
  const tripVehicleId = trip.vehicleId != null ? String(trip.vehicleId) : "";
  const [vehicleId, setVehicleId] = useState(tripVehicleId);
  const [isChangingVehicle, setIsChangingVehicle] = useState(!tripVehicleId);
  const [vehicleChangeConfirmed, setVehicleChangeConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const currentVehicleName =
    trip.vehicleName ??
    vehicles.find((vehicle) => String(vehicle.id) === tripVehicleId)?.name ??
    "Camión asignado";
  const initialExpenseVehicleId =
    expense?.fuel?.vehicleId != null ? String(expense.fuel.vehicleId) : "";
  const vehicleChanged =
    tripVehicleId !== "" && vehicleId !== "" && vehicleId !== tripVehicleId;
  const requiresTripConfirmation =
    vehicleChanged && vehicleId !== initialExpenseVehicleId;
  const selectedVehicleName =
    vehicles.find((vehicle) => String(vehicle.id) === vehicleId)?.name ??
    (vehicleId === tripVehicleId
      ? currentVehicleName
      : "el camión seleccionado");

  useEffect(() => {
    if (!expense) return;
    setAmount(String(expense.amount));
    setDate(stringToDate(expense.date));
    setReason(expense.reason ?? "Gasolina");
    const expenseVehicleId =
      expense.fuel?.vehicleId != null ? String(expense.fuel.vehicleId) : "";
    if (expenseVehicleId && expenseVehicleId !== tripVehicleId) {
      setVehicleId(expenseVehicleId);
      setIsChangingVehicle(true);
    }
  }, [expense, tripVehicleId]);

  useEffect(() => {
    if (!vehicleChanged) {
      setVehicleChangeConfirmed(false);
    }
  }, [vehicleChanged]);

  const cancelVehicleChange = () => {
    const fallbackVehicleId = initialExpenseVehicleId || tripVehicleId;
    setVehicleId(fallbackVehicleId);
    setIsChangingVehicle(
      initialExpenseVehicleId !== "" &&
        initialExpenseVehicleId !== tripVehicleId,
    );
    setVehicleChangeConfirmed(false);
  };

  const isLoading = loadingVehicles || (isEditing && loadingExpense);
  const isSaving = createExpense.isPending || updateExpense.isPending;

  const handleSubmit = () => {
    setError(null);
    const numericAmount = Number(amount);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setError("El monto debe ser mayor a cero.");
      return;
    }
    if (!date) {
      setError("Seleccione una fecha.");
      return;
    }
    if (!vehicleId) {
      setError("Seleccione un vehiculo.");
      return;
    }
    if (requiresTripConfirmation && !vehicleChangeConfirmed) {
      setError("Confirma el cambio de camión del despacho.");
      return;
    }

    const form = {
      amount,
      reason,
      date,
      fuel: {
        vehicleId,
        employeeId: String(trip.driverId),
        routeId: String(trip.routeId),
        tripId: String(trip.id),
        confirmTripVehicleChange: vehicleChanged && vehicleChangeConfirmed,
      },
    };
    const onSuccess = async () => {
      try {
        await Promise.all([
          queryClient.invalidateQueries({
            queryKey: tripKeys(unitType).all,
          }),
          queryClient.invalidateQueries({
            queryKey: routeOrderKeys.all,
          }),
        ]);
      } finally {
        onClose();
      }
    };
    const onError = (mutationError: unknown) =>
      setError(resolveErrorMessage(mutationError));

    if (isEditing) {
      updateExpense.mutate(
        {
          id: expenseId,
          payload: mapFormToUpdateDTO(ExpenseCategoryCode.FUEL, form),
        },
        { onSuccess, onError },
      );
      return;
    }

    createExpense.mutate(mapFormToCreateDTO(ExpenseCategoryCode.FUEL, form), {
      onSuccess,
      onError,
    });
  };

  return (
    <Modal show onClose={onClose} size="md" popup>
      <ModalHeader>
        {isEditing ? "Editar gasolina" : "Registrar gasolina"}
      </ModalHeader>
      <ModalBody>
        {isLoading ? (
          <div className="py-6 text-center text-gray-400">
            Cargando gasolina...
          </div>
        ) : expenseLoadError ? (
          <div className="space-y-4">
            <Alert color="failure">
              No se pudo cargar la gasolina registrada.
            </Alert>
            <div className="flex justify-end">
              <Button color="gray" onClick={onClose}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-3 text-sm text-slate-300">
              <p className="font-medium text-white">
                Despacho del {formatHumanDate(trip.departureDate, "long")}
              </p>
              <p>Chofer: {trip.driverName ?? "—"}</p>
              <p>Ruta: {trip.routeName ?? "—"}</p>
            </div>

            {tripVehicleId ? (
              <div className="space-y-3">
                <div className="rounded-lg border border-slate-700 bg-slate-800/60 p-3">
                  <p className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                    Camión del despacho
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-3">
                    <p className="font-medium text-white">
                      {currentVehicleName}
                    </p>
                    {!isChangingVehicle && (
                      <Button
                        size="xs"
                        color="light"
                        onClick={() => setIsChangingVehicle(true)}
                      >
                        Cambiar camión
                      </Button>
                    )}
                  </div>
                </div>

                {isChangingVehicle && (
                  <div className="space-y-3">
                    <div>
                      <Label htmlFor="fuel-expense-vehicle">Vehiculo</Label>
                      <Select
                        id="fuel-expense-vehicle"
                        value={vehicleId}
                        onChange={(event) => {
                          setVehicleId(event.target.value);
                          setVehicleChangeConfirmed(false);
                        }}
                      >
                        <option value="">Seleccione un vehiculo</option>
                        {vehicles.map((vehicle) => (
                          <option key={vehicle.id} value={vehicle.id}>
                            {vehicle.name}
                          </option>
                        ))}
                      </Select>
                    </div>

                    <Alert color="warning">
                      Este despacho ya tiene asignado {currentVehicleName}. El
                      gasto quedará con {selectedVehicleName}. Si confirmas
                      abajo, también se actualizará el camión del despacho y el
                      pedido vinculado.
                    </Alert>

                    {vehicleChanged && (
                      <div className="flex items-start gap-2">
                        <Checkbox
                          id="fuel-expense-vehicle-change-confirmed"
                          checked={vehicleChangeConfirmed}
                          onChange={(event) =>
                            setVehicleChangeConfirmed(event.target.checked)
                          }
                        />
                        <Label
                          htmlFor="fuel-expense-vehicle-change-confirmed"
                          className="text-sm"
                        >
                          Actualizar también el camión del despacho a{" "}
                          {selectedVehicleName}.
                        </Label>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={cancelVehicleChange}
                      className="text-xs font-medium text-slate-400 underline-offset-2 hover:text-slate-300 hover:underline"
                    >
                      Cancelar cambio
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <Label htmlFor="fuel-expense-vehicle">Vehiculo</Label>
                <Select
                  id="fuel-expense-vehicle"
                  value={vehicleId}
                  onChange={(event) => setVehicleId(event.target.value)}
                >
                  <option value="">Seleccione un vehiculo</option>
                  {vehicles.map((vehicle) => (
                    <option key={vehicle.id} value={vehicle.id}>
                      {vehicle.name}
                    </option>
                  ))}
                </Select>
                <p className="mt-1 text-xs text-slate-400">
                  Este camión se asignará al despacho al guardar.
                </p>
              </div>
            )}

            <div>
              <Label>Fecha</Label>
              <Datepicker
                language="es-MX"
                value={date}
                onChange={(value) => value && setDate(value)}
              />
            </div>

            <div>
              <Label htmlFor="fuel-expense-amount">Monto</Label>
              <TextInput
                id="fuel-expense-amount"
                type="number"
                step="0.01"
                min={0}
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
              />
            </div>

            <div>
              <Label htmlFor="fuel-expense-reason">Descripcion</Label>
              <Textarea
                id="fuel-expense-reason"
                rows={2}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
              />
            </div>

            {error && <Alert color="failure">{error}</Alert>}

            <div className="flex justify-end gap-2 pt-2">
              <Button color="gray" onClick={onClose}>
                Cancelar
              </Button>
              <Button
                onClick={handleSubmit}
                disabled={
                  isSaving ||
                  (requiresTripConfirmation && !vehicleChangeConfirmed)
                }
              >
                {isSaving
                  ? "Guardando..."
                  : isEditing
                    ? "Guardar cambios"
                    : "Registrar gasto"}
              </Button>
            </div>
          </div>
        )}
      </ModalBody>
    </Modal>
  );
}
