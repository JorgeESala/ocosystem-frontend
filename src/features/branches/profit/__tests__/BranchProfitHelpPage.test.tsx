import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import BranchProfitHelpPage from "../pages/BranchProfitHelpPage";

describe("BranchProfitHelpPage", () => {
  it("explains expected cash without carried balances", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/profit/help"]}>
        <Routes>
          <Route
            path="/business/:slug/profit/help"
            element={<BranchProfitHelpPage />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("Por recibir")).toBeTruthy();
    expect(
      screen.getByText(/No incluye diferencias de recepciones anteriores/),
    ).toBeTruthy();
    expect(
      screen.getByText(
        /Las diferencias de cada recepción se revisan por separado y no se acumulan/,
      ),
    ).toBeTruthy();
    expect(screen.queryByText(/saldo acumulado/i)).toBeNull();
    expect(screen.queryByText(/saldo anterior/i)).toBeNull();
  });
});
