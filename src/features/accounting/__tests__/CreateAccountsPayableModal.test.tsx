import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { CreateAccountsPayableModal } from "../components/CreateAccountsPayableModal";

const mocks = vi.hoisted(() => ({
  mutate: vi.fn(),
  isError: false,
  error: null as Error | null,
}));

vi.mock("../api/accounting-entities.queries", () => ({
  useAccountingEntities: () => ({
    data: [
      { id: 1, entityType: "EGGCEDIS", entityId: 1, name: "Felipe" },
      { id: 2, entityType: "BRANCH", entityId: 4, name: "Express FCP" },
    ],
    isLoading: false,
  }),
}));
vi.mock("../api/accounts-payable.queries", () => ({
  useCreateAccountsPayable: () => ({
    mutate: mocks.mutate,
    isPending: false,
    isError: mocks.isError,
    error: mocks.error,
  }),
}));
vi.mock("../api/solicitor.queries", () => ({
  useSolicitors: () => ({ data: [] }),
}));

const createdAccount = {
  id: 429,
  creditorId: 1,
  creditorName: "Felipe",
  debtorId: 2,
  debtorName: "Express FCP",
  totalAmount: 1500,
  balance: 1500,
  date: "2026-12-03",
  note: "",
};

describe("CreateAccountsPayableModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isError = false;
    mocks.error = null;
  });

  it("notifies the created account and closes the modal", () => {
    const onCreated = vi.fn();
    const onClose = vi.fn();
    mocks.mutate.mockImplementation(
      (
        _payload: unknown,
        options: { onSuccess: (response: { data: unknown }) => void },
      ) => options.onSuccess({ data: createdAccount }),
    );

    render(
      <CreateAccountsPayableModal
        open
        onClose={onClose}
        onCreated={onCreated}
      />,
    );

    const selects = screen.getAllByRole("combobox");
    fireEvent.change(selects[0], { target: { value: "1" } });
    fireEvent.change(selects[1], { target: { value: "2" } });
    fireEvent.change(screen.getByPlaceholderText("0.00"), {
      target: { value: "1500" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Crear cuenta" }));

    expect(onCreated).toHaveBeenCalledWith(createdAccount);
    expect(onClose).toHaveBeenCalled();
  });

  it("shows a creation error", () => {
    mocks.isError = true;
    mocks.error = new Error("No se pudo crear la cuenta");

    render(<CreateAccountsPayableModal open onClose={vi.fn()} />);

    expect(screen.getByText("No se pudo crear la cuenta")).toBeInTheDocument();
  });
});
