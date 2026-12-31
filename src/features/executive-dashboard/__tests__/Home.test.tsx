import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AppLayout from "@/layouts/AppLayout";
import Home from "@/pages/Home";
import { useAuth } from "@/context/AuthContext";
import type { AuthUser } from "@/auth/auth.types";

const authMocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: authMocks.useAuth,
}));

vi.mock("@/components/SidebarApp", () => ({ default: () => null }));
vi.mock("@/features/assistant/components/AssistantDrawer", () => ({
  default: () => null,
}));

vi.mock("@/features/executive-dashboard/pages/ExecutiveDashboardPage", () => ({
  default: ({ allowedBusinesses }: { allowedBusinesses: string[] }) => (
    <div>
      <div>Executive overview test page</div>
      {allowedBusinesses.includes("PIG") ? <div>Preparación: Cerdo</div> : null}
      {allowedBusinesses.includes("VEGETABLES") ? (
        <div>Preparación: Verduras</div>
      ) : null}
      {allowedBusinesses.includes("GROCERIES") ? (
        <div>Preparación: Abarrotes</div>
      ) : null}
    </div>
  ),
}));

function CurrentPath() {
  const location = useLocation();
  return <div data-testid="current-path">{location.pathname}</div>;
}

const renderHome = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="*" element={<CurrentPath />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

const renderHomeWithLayout = () =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <MemoryRouter initialEntries={["/"]}>
        <Routes>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Home />} />
          </Route>
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );

function mockUser(user: AuthUser | null) {
  vi.mocked(useAuth).mockReturnValue({
    token: user ? "test-token" : null,
    user,
    login: vi.fn().mockResolvedValue(undefined),
    logout: vi.fn(),
    isAuthenticated: user !== null,
  });
}

describe("Home executive dashboard routing", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("keeps single-business users redirected to their business", () => {
    mockUser({
      id: 1,
      name: "Usuario",
      role: "USER",
      allowedBusinesses: ["EGG"],
    });

    renderHome();

    expect(screen.getByTestId("current-path").textContent).toBe(
      "/business/huevo",
    );
    expect(screen.queryByText("Executive overview test page")).toBeNull();
  });

  it("shows the executive dashboard to a multi-business admin", () => {
    mockUser({
      id: 2,
      name: "Gerente",
      role: "ADMIN",
      allowedBusinesses: ["BRANCHES", "LIVE_CHICKEN"],
    });

    renderHome();

    expect(screen.getByText("Executive overview test page")).toBeTruthy();
  });

  it("shows its navigation dropdown alongside the executive dashboard", () => {
    mockUser({
      id: 2,
      name: "Gerente",
      role: "ADMIN",
      allowedBusinesses: ["BRANCHES", "LIVE_CHICKEN"],
    });

    renderHomeWithLayout();

    expect(screen.getByText("Executive overview test page")).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: /Cambiar unidad de negocio: Panorama de la empresa/,
      }),
    ).toBeInTheDocument();
  });

  it("keeps navigation available when an allowed unit is not configured", () => {
    mockUser({
      id: 5,
      name: "Gerente",
      role: "ADMIN",
      allowedBusinesses: [
        "EGG",
        "REMOVED",
      ] as unknown as AuthUser["allowedBusinesses"],
    });

    renderHomeWithLayout();

    expect(screen.getByText("Executive overview test page")).toBeTruthy();
    expect(
      screen.getByRole("button", {
        name: /Cambiar unidad de negocio: Panorama de la empresa/,
      }),
    ).toBeInTheDocument();
  });

  it("explains when a single permission has no configured unit", () => {
    mockUser({
      id: 7,
      name: "Gerente",
      role: "ADMIN",
      allowedBusinesses: [
        "REMOVED",
      ] as unknown as AuthUser["allowedBusinesses"],
    });

    renderHomeWithLayout();

    expect(
      screen.getByRole("heading", { name: "Unidades de negocio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "No hay unidades de negocio disponibles con tus permisos. Revisa las unidades asignadas a tu cuenta.",
      ),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: /Cambiar unidad de negocio/ }),
    ).not.toBeInTheDocument();
  });

  it("shows launcher guidance when none of the allowed units are configured", () => {
    mockUser({
      id: 6,
      name: "Gerente",
      role: "ADMIN",
      allowedBusinesses: [
        "REMOVED",
        "OTHER",
      ] as unknown as AuthUser["allowedBusinesses"],
    });

    renderHomeWithLayout();

    expect(
      screen.getByRole("heading", { name: "Unidades de negocio" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "No hay unidades de negocio disponibles con tus permisos. Revisa las unidades asignadas a tu cuenta.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Executive overview test page")).toBeNull();
    expect(
      screen.queryByRole("button", { name: /Cambiar unidad de negocio/ }),
    ).not.toBeInTheDocument();
  });

  it("keeps dashboard-unsupported units in the business launcher", () => {
    mockUser({
      id: 8,
      name: "Gerente",
      role: "ADMIN",
      allowedBusinesses: ["PIG", "VEGETABLES"],
    });

    renderHomeWithLayout();

    expect(screen.getByRole("link", { name: "Cerdo" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Verduras" })).toBeInTheDocument();
    expect(screen.queryByText("Executive overview test page")).toBeNull();
    expect(
      screen.queryByText("Panorama de la empresa"),
    ).not.toBeInTheDocument();
  });

  it("preserves preparation units on the executive dashboard", () => {
    mockUser({
      id: 9,
      name: "Gerente",
      role: "ADMIN",
      allowedBusinesses: ["EGG", "PIG"],
    });

    renderHome();

    expect(screen.getByText("Preparación: Cerdo")).toBeInTheDocument();
  });

  it("keeps the existing unit launcher for a multi-business manager", () => {
    mockUser({
      id: 4,
      name: "Gerente de unidad",
      role: "MANAGER",
      allowedBusinesses: ["BRANCHES", "LIVE_CHICKEN"],
    });

    renderHome();

    expect(
      screen.getByRole("heading", { name: "Unidades de negocio" }),
    ).toBeTruthy();
    expect(screen.queryByText("Executive overview test page")).toBeNull();
  });

  it("keeps the existing unit launcher when no executive access applies", () => {
    mockUser({
      id: 3,
      name: "Usuario",
      role: "USER",
      allowedBusinesses: [],
    });

    renderHome();

    expect(
      screen.getByRole("heading", { name: "Unidades de negocio" }),
    ).toBeTruthy();
    expect(
      screen.getByText(
        "No hay unidades de negocio disponibles con tus permisos. Revisa las unidades asignadas a tu cuenta.",
      ),
    ).toBeInTheDocument();
    expect(screen.queryByText("Executive overview test page")).toBeNull();
  });
});
