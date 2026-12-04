import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import InventoryStatusBadge from "../components/InventoryStatusBadge";

describe("InventoryStatusBadge", () => {
  it("labels baseline and no count", () => {
    const { rerender } = render(
      <InventoryStatusBadge status="BASELINE" severity="OK" />,
    );
    expect(screen.getByText("Línea base")).toBeInTheDocument();

    rerender(<InventoryStatusBadge status={null} severity={null} />);
    expect(screen.getByText("Sin conteo")).toBeInTheDocument();
  });

  it("labels OK, warning, critical and incomplete differences", () => {
    const { rerender } = render(
      <InventoryStatusBadge status="OK" severity="OK" />,
    );
    expect(screen.getByText("Sin diferencia")).toBeInTheDocument();

    rerender(<InventoryStatusBadge status="DIFFERENCE" severity="WARNING" />);
    expect(screen.getByText("Diferencia")).toBeInTheDocument();

    rerender(<InventoryStatusBadge status="DIFFERENCE" severity="CRITICAL" />);
    expect(screen.getByText("Diferencia")).toBeInTheDocument();

    rerender(<InventoryStatusBadge status="INCOMPLETE" severity="OK" />);
    expect(screen.getByText("Datos incompletos")).toBeInTheDocument();

    rerender(<InventoryStatusBadge status="NO_PURCHASES" severity="OK" />);
    expect(screen.getByText("Sin compras registradas")).toBeInTheDocument();
  });
});
