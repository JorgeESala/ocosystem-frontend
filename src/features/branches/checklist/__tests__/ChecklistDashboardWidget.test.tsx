import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import ChecklistDashboardWidget from "../components/ChecklistDashboardWidget";

const mocks = vi.hoisted(() => ({
  refetch: vi.fn(),
}));

vi.mock("../api/checklist.queries", () => ({
  useCurrentWeekPerformance: vi.fn(() => ({
    data: undefined,
    isLoading: false,
    isError: true,
    refetch: mocks.refetch,
  })),
}));

describe("ChecklistDashboardWidget", () => {
  it("renders the retry action as a red button on error", () => {
    render(
      <MemoryRouter>
        <ChecklistDashboardWidget />
      </MemoryRouter>,
    );

    const retryButton = screen.getByRole("button", { name: "Reintentar" });
    expect(retryButton).toHaveClass("bg-red-700", "text-white");

    fireEvent.click(retryButton);
    expect(mocks.refetch).toHaveBeenCalledTimes(1);
  });
});
