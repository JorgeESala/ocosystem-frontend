import { useEffect, useState } from "react";
import axios from "axios";
import {
  Alert,
  Button,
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
  const [vehicleId, setVehicleId] = useState(
    trip.vehicleId != null ? String(trip.vehicleId) : "",
  );
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!expense) return;
    setAmount(String(expense.amount));
    setDate(stringToDate(expense.date));
    setReason(expense.reason ?? "Gasolina");
    if (expense.fuel?.vehicleId != null) {
      setVehicleId(String(expense.fuel.vehicleId));
    }
  }, [expense]);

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

    const form = {
      amount,
      reason,
      date,
      fuel: {
        vehicleId,
        employeeId: String(trip.driverId),
        routeId: String(trip.routeId),
        tripId: String(trip.id),
      },
    };
    const onSuccess = async () => {
      try {
        await queryClient.invalidateQueries({
          queryKey: tripKeys(unitType).all,
        });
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
            </div>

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
              <Button onClick={handleSubmit} disabled={isSaving}>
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
