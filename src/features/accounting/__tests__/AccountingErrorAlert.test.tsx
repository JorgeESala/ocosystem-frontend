import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { AccountingErrorAlert } from "../components/AccountingErrorAlert";

describe("AccountingErrorAlert", () => {
  it("renders the retry action as a red button", () => {
    const onRetry = vi.fn();

    render(
      <AccountingErrorAlert
        error={new Error("fallo de carga")}
        onRetry={onRetry}
      />,
    );

    const retryButton = screen.getByRole("button", { name: "Reintentar" });
    expect(retryButton).toHaveClass("bg-red-700", "text-white");

    fireEvent.click(retryButton);
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
