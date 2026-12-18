import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import BusinessRoutes from "../BusinessRoutes";

vi.mock("@/features/branches/inventory/pages/InventoryPage", () => ({
  default: () => <div>Existencias de huevo</div>,
}));

vi.mock("@/features/branches/inventory/pages/InventoryHelpPage", () => ({
  default: () => <div>Ayuda de existencias de huevo</div>,
}));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/business/:slug/*" element={<BusinessRoutes />} />
      </Routes>
    </MemoryRouter>,
  );

describe("branches inventory routes", () => {
  it("opens the egg inventory page for branches", () => {
    renderAt("/business/sucursales/existencias");

    expect(screen.getByText("Existencias de huevo")).toBeInTheDocument();
  });

  it("opens the egg inventory help page for branches", () => {
    renderAt("/business/sucursales/existencias/help");

    expect(
      screen.getByText("Ayuda de existencias de huevo"),
    ).toBeInTheDocument();
  });
});
