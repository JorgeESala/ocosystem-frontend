import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("@/components/SidebarApp", () => ({
  default: () => <div data-testid="sidebar" />,
}));
vi.mock("@/components/BusinessTopBar", () => ({
  default: () => null,
}));
vi.mock("@/features/assistant/components/AssistantDrawer", () => ({
  default: () => <div data-testid="assistant-drawer" />,
}));

const useAuthRoleMock = vi.fn();
vi.mock("@/hooks/useAuthRole", () => ({
  useAuthRole: () => useAuthRoleMock(),
}));

import AppLayout from "../AppLayout";

function renderLayout() {
  return render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<div>Inicio</div>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe("AppLayout assistant visibility", () => {
  it("shows the assistant only for administrators", () => {
    useAuthRoleMock.mockReturnValue({ isAdmin: true });
    const { unmount } = renderLayout();
    expect(screen.getByTestId("assistant-drawer")).toBeInTheDocument();
    unmount();

    useAuthRoleMock.mockReturnValue({ isAdmin: false });
    renderLayout();
    expect(screen.queryByTestId("assistant-drawer")).not.toBeInTheDocument();
  });
});
