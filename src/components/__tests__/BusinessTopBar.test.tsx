import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import BusinessTopBar from "../BusinessTopBar";

const mocks = vi.hoisted(() => ({
  allowedBusinesses: ["EGG", "BRANCHES"] as string[],
  role: "ADMIN" as "ADMIN" | "USER",
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    user: {
      allowedBusinesses: mocks.allowedBusinesses,
      role: mocks.role,
    },
  }),
}));

function CurrentPath() {
  const { pathname } = useLocation();
  return <div data-testid="current-path">{pathname}</div>;
}

const renderBar = (pathname: string) =>
  render(
    <MemoryRouter initialEntries={[pathname]}>
      <BusinessTopBar />
      <CurrentPath />
    </MemoryRouter>,
  );

describe("BusinessTopBar", () => {
  beforeEach(() => {
    mocks.allowedBusinesses = ["EGG", "BRANCHES"];
    mocks.role = "ADMIN";
  });

  it("shows the current unit and its breadcrumbs", () => {
    renderBar("/business/huevo/accounting");

    expect(
      screen.getByRole("button", {
        name: /Cambiar unidad de negocio: Huevo/,
      }),
    ).toHaveTextContent("Huevo");
    expect(screen.getByText("Finanzas")).toBeInTheDocument();
    expect(screen.getByText("Contabilidad")).toBeInTheDocument();
  });

  it("switches to another unit and opens its home", () => {
    renderBar("/business/huevo/accounting");

    fireEvent.click(
      screen.getByRole("button", {
        name: /Cambiar unidad de negocio: Huevo/,
      }),
    );
    fireEvent.click(screen.getByText("Sucursales"));

    expect(
      screen.getByRole("button", {
        name: /Cambiar unidad de negocio: Sucursales/,
      }),
    ).toHaveTextContent("Sucursales");
    expect(screen.getByText("Inicio")).toBeInTheDocument();
  });

  it("provides business navigation from the executive dashboard", () => {
    renderBar("/");

    const navigation = screen.getByRole("button", {
      name: /Cambiar unidad de negocio: Panorama de la empresa/,
    });
    expect(navigation).toHaveTextContent("Panorama de la empresa");
    expect(
      screen.queryByRole("navigation", { name: "Ruta de navegación" }),
    ).not.toBeInTheDocument();

    fireEvent.click(navigation);
    expect(
      screen.queryByText("Ver todas las unidades"),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByText("Huevo"));

    expect(
      screen.getByRole("button", {
        name: /Cambiar unidad de negocio: Huevo/,
      }),
    ).toHaveTextContent("Huevo");
  });

  it("keeps a return path to the dashboard with a stale business permission", () => {
    mocks.allowedBusinesses = ["EGG", "REMOVED"];
    renderBar("/business/huevo");

    fireEvent.click(
      screen.getByRole("button", {
        name: /Cambiar unidad de negocio: Huevo/,
      }),
    );
    fireEvent.click(screen.getByText("Ver todas las unidades"));

    expect(screen.getByTestId("current-path")).toHaveTextContent("/");
  });

  it("does not show the dashboard bar when no business is configured", () => {
    mocks.allowedBusinesses = ["REMOVED", "OTHER"];
    renderBar("/");

    expect(
      screen.queryByRole("button", { name: /Cambiar unidad de negocio/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Panorama de la empresa"),
    ).not.toBeInTheDocument();
  });

  it("does not show the executive business switcher to non-admin users", () => {
    mocks.role = "USER";
    renderBar("/");

    expect(
      screen.queryByRole("button", { name: /Cambiar unidad de negocio/ }),
    ).not.toBeInTheDocument();
  });

  it("does not show the executive switcher for a single-unit account at home", () => {
    mocks.allowedBusinesses = ["EGG"];
    renderBar("/");

    expect(
      screen.queryByRole("button", { name: /Cambiar unidad de negocio/ }),
    ).not.toBeInTheDocument();
    expect(
      screen.queryByText("Panorama de la empresa"),
    ).not.toBeInTheDocument();
  });

  it("shows a static unit label when the user has only one unit", () => {
    mocks.allowedBusinesses = ["EGG"];
    renderBar("/business/huevo/accounting");

    expect(screen.getByText("Huevo")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Cambiar unidad de negocio/ }),
    ).not.toBeInTheDocument();
  });
});
