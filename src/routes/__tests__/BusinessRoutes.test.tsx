import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { ConciliacionRedirect, EggCollectionsRedirect } from "../BusinessRoutes";

function LocationDisplay() {
  const location = useLocation();
  return <div>{location.search}</div>;
}

function PathDisplay() {
  const location = useLocation();
  return <div>{location.pathname}</div>;
}

describe("ConciliacionRedirect", () => {
  it("sends the old cobranza route to conciliacion", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/cobranza"]}>
        <Routes>
          <Route
            path="/business/:slug/cobranza"
            element={<ConciliacionRedirect />}
          />
          <Route
            path="/business/:slug/conciliacion"
            element={<PathDisplay />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByText("/business/sucursales/conciliacion"),
    ).toBeInTheDocument();
  });

  it("sends the old help route to the new help page", () => {
    render(
      <MemoryRouter initialEntries={["/business/sucursales/cobranza/help"]}>
        <Routes>
          <Route
            path="/business/:slug/cobranza/help"
            element={<ConciliacionRedirect help />}
          />
          <Route
            path="/business/:slug/conciliacion/help"
            element={<PathDisplay />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(
      screen.getByText("/business/sucursales/conciliacion/help"),
    ).toBeInTheDocument();
  });
});

describe("EggCollectionsRedirect", () => {
  it("sends the old collections page to the Cobrar tab", () => {
    render(
      <MemoryRouter initialEntries={["/business/huevo/collections"]}>
        <Routes>
          <Route
            path="/business/:slug/collections"
            element={<EggCollectionsRedirect />}
          />
          <Route
            path="/business/:slug/accounting"
            element={<LocationDisplay />}
          />
        </Routes>
      </MemoryRouter>,
    );

    expect(screen.getByText("?mode=COBRAR")).toBeInTheDocument();
  });
});
