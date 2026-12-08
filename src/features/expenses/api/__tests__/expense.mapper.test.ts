import { describe, expect, it } from "vitest";
import { ExpenseCategoryCode } from "@/core/api/types";
import { mapFormToCreateDTO, mapFormToUpdateDTO } from "../expense.mapper";

const form = {
  date: new Date("2033-05-10T12:00:00"),
  amount: "1200",
  reason: "Gasolina",
  fuel: {
    vehicleId: "7",
    employeeId: "27",
    routeId: "3",
    tripId: "42",
  },
};

describe("expense.mapper - combustible", () => {
  it("incluye el despacho al crear gasolina", () => {
    const payload = mapFormToCreateDTO(ExpenseCategoryCode.FUEL, form);

    expect(payload).toMatchObject({
      categoryCode: "FUEL",
      amount: 1200,
      date: "2033-05-10",
      fuel: {
        vehicleId: 7,
        employeeId: 27,
        routeId: 3,
        tripId: 42,
      },
    });
  });

  it("mantiene el despacho al actualizar gasolina", () => {
    const payload = mapFormToUpdateDTO(ExpenseCategoryCode.FUEL, form);

    expect(payload.fuel?.tripId).toBe(42);
  });

  it("no envia despacho cuando la gasolina se captura desde Gastos", () => {
    const payload = mapFormToCreateDTO(ExpenseCategoryCode.FUEL, {
      ...form,
      fuel: { ...form.fuel, tripId: "" },
    });

    expect(payload.fuel?.tripId).toBeNull();
  });

  it("solo envia la confirmacion de cambio de camion cuando se solicita", () => {
    const withoutConfirmation = mapFormToCreateDTO(
      ExpenseCategoryCode.FUEL,
      form,
    );
    const withConfirmation = mapFormToCreateDTO(ExpenseCategoryCode.FUEL, {
      ...form,
      fuel: { ...form.fuel, confirmTripVehicleChange: true },
    });

    expect(withoutConfirmation.fuel?.confirmTripVehicleChange).toBe(false);
    expect(withConfirmation.fuel?.confirmTripVehicleChange).toBe(true);
  });
});
