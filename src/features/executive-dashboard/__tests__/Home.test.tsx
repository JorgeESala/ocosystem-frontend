import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/pages/Home";
import { useAuth } from "@/context/AuthContext";
import type { AuthUser } from "@/auth/auth.types";

const authMocks = vi.hoisted(() => ({
  useAuth: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: authMocks.useAuth,
}));

vi.mock("@/features/executive-dashboard/pages/ExecutiveDashboardPage", () => ({
  default: () => <div>Executive overview test page</div>,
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
    expect(screen.queryByText("Executive overview test page")).toBeNull();
  });
});
