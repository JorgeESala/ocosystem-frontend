import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import GeneralCashSummaryWidget from "../components/GeneralCashSummaryWidget";

const mocks = vi.hoisted(() => ({
  refetch: vi.fn(),
}));

vi.mock("../api/generalCash.queries", () => ({
  useCashReserves: vi.fn(() => ({
    data: [],
    isLoading: false,
    isError: true,
    refetch: mocks.refetch,
  })),
}));

describe("GeneralCashSummaryWidget", () => {
  it("renders the retry action as a red button on error", () => {
    render(
      <MemoryRouter>
        <GeneralCashSummaryWidget />
      </MemoryRouter>,
    );

    const retryButton = screen.getByRole("button", { name: "Reintentar" });
    expect(retryButton).toHaveClass("bg-red-700", "text-white");

    fireEvent.click(retryButton);
    expect(mocks.refetch).toHaveBeenCalledTimes(1);
  });
});
