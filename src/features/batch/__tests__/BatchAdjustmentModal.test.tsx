import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { BatchAdjustmentModal } from "../components/BatchAdjustmentModal";

vi.mock("../api/batch.adjustments.queries", () => ({
  useCreateAdjustment: vi.fn(() => ({
    mutate: vi.fn(),
    isPending: false,
  })),
}));

describe("BatchAdjustmentModal", () => {
  it("renders the submit action as a red button", () => {
    render(
      <BatchAdjustmentModal
        unitType="EGG"
        batch={{ id: 1 } as never}
        open
        onClose={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "Registrar Baja" })).toHaveClass(
      "bg-red-700",
      "text-white",
    );
  });
});
