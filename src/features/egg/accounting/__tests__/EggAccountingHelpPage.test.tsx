import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { EggAccountingHelpPage } from "../pages/EggAccountingHelpPage";

function renderHelp() {
  return render(
    <MemoryRouter initialEntries={["/business/huevo/accounting/help"]}>
      <Routes>
        <Route
          path="/business/:slug/accounting/help"
          element={<EggAccountingHelpPage />}
        />
      </Routes>
    </MemoryRouter>,
  );
}

describe("EggAccountingHelpPage", () => {
  it("explica la pestaña N-C y cómo se calcula el monto", () => {
    renderHelp();

    expect(screen.getByText("N-C")).toBeInTheDocument();
    expect(
      screen.getByText("¿Qué incluye el reporte N-C?"),
    ).toBeInTheDocument();
    expect(
      screen.getByText("¿Cómo se calcula el monto del N-C?"),
    ).toBeInTheDocument();
    expect(
      screen.getByText(/no genera movimientos contables/i),
    ).toBeInTheDocument();
  });
});
