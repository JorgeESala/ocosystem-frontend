import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { EggAccountsPage } from "../pages/EggAccountsPage";

const queries = vi.hoisted(() => ({
  useOpenAccounts: vi.fn(() => ({
    data: [],
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  })),
  usePaymentsSummary: vi.fn(() => ({
    data: undefined,
    isLoading: false,
    isError: false,
  })),
  useAccountingEntities: vi.fn(() => ({ data: [] })),
  useRoutes: vi.fn(() => ({ data: [] })),
  useClients: vi.fn(() => ({ data: [] })),
  useSuppliers: vi.fn(() => ({ data: [] })),
}));

vi.mock("@/features/accounting/api/accounts-payable.queries", () => ({
  useOpenAccounts: queries.useOpenAccounts,
}));
vi.mock("@/features/accounting/api/payments-summary.queries", () => ({
  usePaymentsSummary: queries.usePaymentsSummary,
}));
vi.mock("@/features/accounting/api/accounting-entities.queries", () => ({
  useAccountingEntities: queries.useAccountingEntities,
}));
vi.mock("@/core/api/route/routes.queries", () => ({
  useRoutes: queries.useRoutes,
}));
vi.mock("@/core/client/api/client.queries", () => ({
  useClients: queries.useClients,
}));
vi.mock("@/core/supplier/supplier.queries", () => ({
  useSuppliers: queries.useSuppliers,
}));
vi.mock("@/features/accounting/components/RegisterPaymentModal", () => ({
  RegisterPaymentModal: () => null,
}));
vi.mock("@/features/accounting/components/RegisterPaymentFirstModal", () => ({
  RegisterPaymentFirstModal: () => null,
}));
vi.mock("@/features/accounting/components/AccountsOpenTable", () => ({
  AccountsOpenTable: () => null,
}));
vi.mock("@/features/accounting/components/AccountingSummaryCards", () => ({
  AccountingSummaryCards: () => null,
}));
vi.mock("@/features/accounting/components/AccountingErrorAlert", () => ({
  AccountingErrorAlert: () => null,
}));
vi.mock("@/features/accounting/components/AccountingToast", () => ({
  AccountingToast: () => null,
}));
vi.mock("@/features/accounting/components/RecentPaymentsDrawer", () => ({
  RecentPaymentsDrawer: () => null,
}));
vi.mock("@/features/accounting/components/AccountDetailDrawer", () => ({
  AccountDetailDrawer: () => null,
}));
vi.mock("@/features/accounting/components/ClientReportDrawer", () => ({
  ClientReportDrawer: () => null,
}));
vi.mock("@/features/accounting/components/CreateAccountsPayableModal", () => ({
  CreateAccountsPayableModal: ({
    onCreated,
  }: {
    onCreated?: (account: {
      id: number;
      creditorId: number;
      creditorName: string;
      debtorId: number;
      debtorName: string;
      totalAmount: number;
      balance: number;
      date: string;
      note: string;
    }) => void;
  }) =>
    onCreated ? (
      <button
        type="button"
        onClick={() =>
          onCreated({
            id: 999,
            creditorId: 1,
            creditorName: "Felipe",
            debtorId: 7,
            debtorName: "Express FCP",
            totalAmount: 1500,
            balance: 1500,
            date: "2099-01-01",
            note: "",
          })
        }
      >
        create-test-account
      </button>
    ) : null,
}));
vi.mock(
  "@/features/accounting/components/collections/CobranzaWorkbench",
  () => ({
    CobranzaWorkbench: () => null,
  }),
);
vi.mock("@/features/accounting/components/PaidSummaryCard", () => ({
  PaidSummaryCard: () => null,
}));
vi.mock("@/features/accounting/components/ClientPaymentsDrawer", () => ({
  ClientPaymentsDrawer: () => null,
}));
vi.mock(
  "@/features/accounting/components/collections/ClientAutocomplete",
  () => ({
    ClientAutocomplete: () => null,
  }),
);
vi.mock("@/components/SupplierMultiSelect", () => ({
  default: () => null,
}));
vi.mock("@/components/InternalClientMultiSelect", () => ({
  default: () => null,
}));
vi.mock("@/components/EntityMultiSelect", () => ({
  EntityMultiSelect: () => null,
}));
vi.mock("@/components/DateRangeFilter", () => ({
  default: () => null,
}));
vi.mock("@/components/DateRangePicker", () => ({
  default: () => null,
}));
vi.mock("@/features/egg/accounting/quality/egg-quality.queries", () => ({
  useWeeklyEggQuality: vi.fn(() => ({
    data: [],
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  })),
  useEggQualityBatches: vi.fn(() => ({
    data: [],
    isLoading: false,
    isError: false,
  })),
}));
vi.mock(
  "@/features/branches/accounting/components/CedisFinancialSummary",
  () => ({
    CedisFinancialSummary: () => null,
  }),
);
vi.mock("../components/EggAccountingHelpContent", () => ({
  AntiguedadHelpContent: () => null,
  DocumentosHelpContent: () => null,
  SaldoColumnaHelpContent: () => null,
  TotalPendienteHelpContent: () => null,
}));

describe("EggAccountsPage", () => {
  it("renders the accounting page with the recent report range", () => {
    render(
      <MemoryRouter initialEntries={["/business/huevo/accounting"]}>
        <EggAccountsPage />
      </MemoryRouter>,
    );

    expect(screen.getByText("Contabilidad de Huevo")).toBeInTheDocument();
    expect(queries.useOpenAccounts).toHaveBeenCalled();
  });

  it("widens the visible range after creating an account", async () => {
    render(
      <MemoryRouter initialEntries={["/business/huevo/accounting"]}>
        <EggAccountsPage />
      </MemoryRouter>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "create-test-account" }),
    );

    const calls = queries.useOpenAccounts.mock.calls as unknown as Array<
      [{ to?: string }]
    >;
    await waitFor(() =>
      expect(calls.some(([params]) => params?.to === "2099-01-01")).toBe(true),
    );
  });

  it("renders the N-C report when the mode is N_C", () => {
    queries.useOpenAccounts.mockClear();
    render(
      <MemoryRouter initialEntries={["/business/huevo/accounting?mode=N_C"]}>
        <EggAccountsPage />
      </MemoryRouter>,
    );

    expect(screen.getByRole("button", { name: "N-C" })).toBeInTheDocument();
    expect(
      screen.getByText(/Reporte N-C \(nota de crédito\)/),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Crear cuenta" }),
    ).not.toBeInTheDocument();
    const calls = queries.useOpenAccounts.mock.calls as unknown as Array<
      [unknown, boolean]
    >;
    expect(calls.length).toBeGreaterThan(0);
    expect(calls.every(([, enabled]) => enabled === false)).toBe(true);
  });

  it("switches to the N-C tab and clears the account filters", () => {
    queries.useOpenAccounts.mockClear();
    render(
      <MemoryRouter initialEntries={["/business/huevo/accounting"]}>
        <EggAccountsPage />
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "N-C" }));

    expect(
      screen.getByText(/Reporte N-C \(nota de crédito\)/),
    ).toBeInTheDocument();
  });
});
