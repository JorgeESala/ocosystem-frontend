import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import InventoryHelpPage from "../pages/InventoryHelpPage";

describe("InventoryHelpPage", () => {
  it("renders the guide for new users", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/existencias/help"]}>
        <Routes>
          <Route
            path="/business/:slug/existencias/help"
            element={<InventoryHelpPage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByText("Cómo usar Existencias de huevo"),
    ).toBeInTheDocument();
    expect(screen.getByText("Primeros pasos")).toBeInTheDocument();
    expect(screen.getByText("Indicadores principales")).toBeInTheDocument();
    expect(screen.getByText("Preguntas frecuentes")).toBeInTheDocument();
    expect(
      screen.getByText(/1 caja = 12 casilleros = 360 piezas/),
    ).toBeInTheDocument();
    expect(screen.getByText("¿Cada cuándo debo contar?")).toBeInTheDocument();
  });

  it("links back to Existencias", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/existencias/help"]}>
        <Routes>
          <Route
            path="/business/:slug/existencias/help"
            element={<InventoryHelpPage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByRole("link", { name: /Volver a existencias/i }),
    ).toHaveAttribute("href", "/business/sucursales/existencias");
  });
});
