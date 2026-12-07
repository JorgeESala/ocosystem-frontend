import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CashReceiptSettingsModal from "../components/CashReceiptSettingsModal";

const mutateAsync = vi.fn().mockResolvedValue({});

vi.mock("../api/cashReceipts.queries", () => ({
  useUpdateCashReceiptSettings: () => ({
    mutateAsync,
    isPending: false,
  }),
}));

describe("CashReceiptSettingsModal", () => {
  it("saves the branch default method and tracking start", async () => {
    render(
      <CashReceiptSettingsModal
        open
        onClose={() => {}}
        branches={[{ id: 1, name: "Norte" }]}
        settings={[
          {
            branchId: 1,
            branchName: "Norte",
            defaultReceiptMethod: "CASH",
            cashTrackingStartDate: "2026-10-01",
          },
        ]}
        isLoading={false}
        onSaved={() => {}}
      />,
    );

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "DEPOSIT" },
    });
    fireEvent.change(screen.getByDisplayValue("2026-10-01"), {
      target: { value: "2026-10-05" },
    });
    fireEvent.click(screen.getByText("Guardar configuración"));

    await waitFor(() =>
      expect(mutateAsync).toHaveBeenCalledWith({
        branchId: 1,
        payload: {
          defaultReceiptMethod: "DEPOSIT",
          cashTrackingStartDate: "2026-10-05",
        },
      }),
    );
  });
});
