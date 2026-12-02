import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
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
  CreateAccountsPayableModal: () => null,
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
});
