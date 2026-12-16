import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ValorEnInventarioHelp } from "../components/common/ValorEnInventarioHelp";

describe("ValorEnInventarioHelp", () => {
  it("explica el valor en inventario con el costo primario y las unidades de Ocosur", async () => {
    const user = userEvent.setup();
    render(<ValorEnInventarioHelp unit="piezas" />);

    await user.hover(screen.getByLabelText("¿Qué es el valor en inventario?"));

    expect(
      await screen.findByText(
        (content) =>
          content.includes("piezas restantes") &&
          content.includes("piezas de Ocosur") &&
          content.includes("costo primario de la remesa"),
      ),
    ).toBeInTheDocument();
    expect(screen.getByText("Piezas de Ocosur")).toBeInTheDocument();
    expect(screen.getByText(/menos lo vendido al Aliado/)).toBeInTheDocument();
  });
});
