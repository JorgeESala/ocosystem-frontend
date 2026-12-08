import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { ExpenseCategoryCode } from "@/core/api/types";
import ExpenseEntryForm from "../components/ExpenseEntryForm";
import type { ExpenseDetailResponseDTO } from "../types/expense.types";

vi.mock("@/core/api/route/routes.queries", () => ({
  useRoutes: () => ({ data: [], isLoading: false }),
  useCreateRoute: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock("@/features/employee/api/employees.queries", () => ({
  useDrivers: () => ({ data: [], isLoading: false }),
}));

vi.mock("@/core/vehicle/api/vehicle.queries", () => ({
  useVehicles: () => ({ data: [], isLoading: false }),
}));

const fuelExpense: ExpenseDetailResponseDTO = {
  id: 55,
  categoryCode: ExpenseCategoryCode.FUEL,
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

describe("ExpenseEntryForm - gasolina de despacho", () => {
  it("conserva el despacho al editar un gasto de gasolina", () => {
    const onSubmit = vi.fn();

    render(
      <ExpenseEntryForm
        mode="edit"
        initialData={fuelExpense}
        onSubmit={onSubmit}
        onCancel={vi.fn()}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(screen.getByLabelText("Vehiculo")).toBeDisabled();
    expect(
      screen.getByText(
        "El camión de un despacho se corrige desde Entradas y Ventas.",
      ),
    ).toBeInTheDocument();
    expect(onSubmit).toHaveBeenCalledWith({
      categoryCode: ExpenseCategoryCode.FUEL,
      form: expect.objectContaining({
        fuel: expect.objectContaining({ tripId: "42" }),
      }),
    });
  });

  it("deja editar el camion cuando el gasto no pertenece a un despacho", () => {
    render(
      <ExpenseEntryForm
        mode="edit"
        initialData={{
          ...fuelExpense,
          fuel: {
            vehicleId: 7,
            employeeId: 27,
            routeId: 3,
            tripId: null,
          },
        }}
        onSubmit={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    expect(screen.getByLabelText("Vehiculo")).toBeEnabled();
    expect(
      screen.queryByText(
        "El camión de un despacho se corrige desde Entradas y Ventas.",
      ),
    ).not.toBeInTheDocument();
  });
});
