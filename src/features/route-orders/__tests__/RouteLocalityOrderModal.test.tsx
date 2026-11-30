import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { RouteLocalityOrderModal } from "../components/RouteLocalityOrderModal";

const localities = [
  { id: 1, name: "FCP" },
  { id: 2, name: "Chunhuhub" },
  { id: 3, name: "Otro pueblo" },
];

describe("RouteLocalityOrderModal", () => {
  it("mueve localidades y guarda el orden", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    const onClose = vi.fn();

    render(
      <RouteLocalityOrderModal
        open
        routeName="Ruta Centro"
        localities={localities}
        onClose={onClose}
        onSave={onSave}
        isSaving={false}
      />,
    );

    expect(screen.getByText("Orden de localidades")).toBeInTheDocument();
    expect(screen.getByText("Ruta Centro")).toBeInTheDocument();
    expect(screen.getByTestId("locality-order-1")).toHaveTextContent("FCP");
    expect(screen.getByTestId("locality-order-2")).toHaveTextContent(
      "Chunhuhub",
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Mover Chunhuhub arriba" }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Guardar orden" }));

    expect(onSave).toHaveBeenCalledWith([2, 1, 3]);
    expect(onClose).not.toHaveBeenCalled();
  });

  it("deshabilita los extremos y el guardado mientras se guarda", () => {
    render(
      <RouteLocalityOrderModal
        open
        routeName="Ruta Centro"
        localities={localities}
        onClose={vi.fn()}
        onSave={vi.fn()}
        isSaving
      />,
    );

    expect(
      screen.getByRole("button", { name: "Mover FCP arriba" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "Mover Otro pueblo abajo" }),
    ).toBeDisabled();
    expect(screen.getByRole("button", { name: "Guardando..." })).toBeDisabled();
  });

  it("conserva el orden mientras está abierto aunque cambien las localidades", () => {
    const props = {
      open: true,
      routeName: "Ruta Centro",
      onClose: vi.fn(),
      onSave: vi.fn(),
      isSaving: false,
    };
    const { rerender } = render(
      <RouteLocalityOrderModal {...props} localities={localities} />,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Mover Chunhuhub arriba" }),
    );

    rerender(
      <RouteLocalityOrderModal
        {...props}
        localities={[...localities]}
      />,
    );

    expect(
      screen
        .getAllByTestId(/^locality-order-/)
        .map((element) => element.getAttribute("data-testid")),
    ).toEqual(["locality-order-2", "locality-order-1", "locality-order-3"]);
  });
});
