import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import CashReceiptSettingsModal from "../components/CashReceiptSettingsModal";

const state = vi.hoisted(() => ({
  reject: false,
  pending: false,
}));

const mutateAsync = vi.fn();

vi.mock("../api/cashReceipts.queries", () => ({
  useUpdateCashReceiptSettings: () => ({
    mutateAsync,
    isPending: state.pending,
  }),
}));

const settings = [
  {
    branchId: 1,
    branchName: "Norte",
    defaultReceiptMethod: "CASH" as const,
    cashTrackingStartDate: "2026-10-01",
  },
];

const renderModal = (overrides: Record<string, unknown> = {}) =>
  render(
    <CashReceiptSettingsModal
      open
      onClose={() => {}}
      branches={[{ id: 1, name: "Norte" }]}
      settings={settings}
      isLoading={false}
      onSaved={() => {}}
      {...overrides}
    />,
  );

describe("CashReceiptSettingsModal", () => {
  beforeEach(() => {
    state.reject = false;
    state.pending = false;
    mutateAsync.mockReset();
    mutateAsync.mockImplementation(async () => {
      if (state.reject) throw new Error("No se pudo guardar");
      return {};
    });
  });

  it("saves the branch default method and tracking start", async () => {
    renderModal();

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

  it("requires a tracking start date before saving", async () => {
    renderModal();

    fireEvent.change(screen.getByDisplayValue("2026-10-01"), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByText("Guardar configuración"));

    expect(
      screen.getByText("Indica el inicio de control de cada sucursal."),
    ).toBeTruthy();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it("shows the save error", async () => {
    state.reject = true;
    renderModal();

    fireEvent.change(screen.getByRole("combobox"), {
      target: { value: "DEPOSIT" },
    });
    fireEvent.click(screen.getByText("Guardar configuración"));

    expect(await screen.findByText("No se pudo guardar")).toBeTruthy();
  });

  it("shows loading and defaults branches without settings", () => {
    const first = renderModal({ isLoading: true });
    expect(screen.getByRole("status")).toBeTruthy();
    first.unmount();

    renderModal({ settings: [] });

    expect(screen.getByText("Norte")).toBeTruthy();
    expect(screen.getByRole("combobox")).toBeTruthy();
  });
});
