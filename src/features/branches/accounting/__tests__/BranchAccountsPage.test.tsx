import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { BranchAccountsPage } from "../pages/BranchAccountsPage";

const mocks = vi.hoisted(() => ({
  accounts: [
    {
      id: 1,
      creditorId: 2,
      creditorName: "CEDIS Centro",
      debtorId: 30,
      debtorName: "Sucursal Centro",
      totalAmount: 1000,
      balance: 600,
      date: "2026-12-01",
      note: "",
      sourceType: "OTHER",
    },
  ],
  entities: [
    { id: 30, name: "Sucursal Centro", entityType: "BRANCH", entityId: 5 },
    { id: 31, name: "Sucursal Norte", entityType: "BRANCH", entityId: 6 },
  ],
  branches: [
    { id: 5, name: "Sucursal Centro" },
    { id: 6, name: "Sucursal Norte" },
  ],
}));

vi.mock("@/features/accounting/api/accounts-payable.queries", () => ({
  useOpenAccounts: vi.fn(() => ({
    data: mocks.accounts,
    isLoading: false,
    isError: false,
    error: null,
    refetch: vi.fn(),
  })),
}));

vi.mock("@/features/accounting/api/accounting-entities.queries", () => ({
  useAccountingEntities: vi.fn(() => ({ data: mocks.entities })),
}));

vi.mock("@/features/branches/branch/branch.queries", () => ({
  useBranches: vi.fn(() => ({ data: mocks.branches, isLoading: false })),
}));

vi.mock("@/components/BranchMultiSelect", () => ({
  default: ({ onChange }: { onChange: (ids: number[]) => void }) => (
    <div>
      <button type="button" onClick={() => onChange([5])}>
        select-branch-5
      </button>
      <button type="button" onClick={() => onChange([5, 6])}>
        select-two-branches
      </button>
    </div>
  ),
}));

vi.mock("@/components/DateRangeFilter", () => ({
  default: () => null,
}));

vi.mock(
  "@/features/branches/accounting/components/RegisterBranchPaymentModal",
  () => ({
    RegisterBranchPaymentModal: () => null,
  }),
);

vi.mock(
  "@/features/branches/accounting/components/CreateBranchAccountsPayableModal",
  () => ({
    CreateBranchAccountsPayableModal: () => null,
  }),
);

vi.mock("@/features/accounting/components/AccountingSummaryCards", () => ({
  AccountingSummaryCards: () => null,
}));

vi.mock("@/features/accounting/components/AccountingErrorAlert", () => ({
  AccountingErrorAlert: () => null,
}));

vi.mock("@/features/accounting/components/AccountingToast", () => ({
  AccountingToast: ({ message }: { message: string | null }) =>
    message ? <div>{message}</div> : null,
}));

vi.mock("@/features/accounting/components/RegisterPaymentFirstModal", () => ({
  RegisterPaymentFirstModal: () => null,
}));

vi.mock("@/features/accounting/components/RecentPaymentsDrawer", () => ({
  RecentPaymentsDrawer: () => null,
}));

vi.mock("@/features/batch/components/BatchPreviewDrawer", () => ({
  BatchPreviewDrawer: () => null,
}));

vi.mock(
  "@/features/branches/accounting/components/BranchesAccountingSummary",
  () => ({
    BranchesAccountingSummary: ({
      onViewBranchReport,
    }: {
      onViewBranchReport?: (branchId: number, branchName: string) => void;
    }) => (
      <button
        type="button"
        onClick={() => onViewBranchReport?.(5, "Sucursal Centro")}
      >
        open-financial-branch-report
      </button>
    ),
  }),
);

vi.mock("@/features/accounting/components/ClientReportDrawer", () => ({
  ClientReportDrawer: ({
    open,
    title,
    debtorEntityId,
    debtorName,
    debtorLabel,
  }: {
    open: boolean;
    title: string;
    debtorEntityId?: number;
    debtorName?: string;
    debtorLabel?: string;
  }) =>
    open ? (
      <div data-testid="branch-report-drawer">
        <span>{title}</span>
        <span>{`${debtorEntityId}|${debtorName}|${debtorLabel}`}</span>
      </div>
    ) : null,
}));

vi.mock("@/features/accounting/components/AccountDetailDrawer", () => ({
  AccountDetailDrawer: ({
    open,
    account,
    onOpenClientReport,
    clientReportLabel,
  }: {
    open: boolean;
    account?: { id: number } | null;
    onOpenClientReport?: (account: { id: number }) => void;
    clientReportLabel?: string;
  }) =>
    open ? (
      <div>
        <span>{clientReportLabel}</span>
        <button
          type="button"
          onClick={() => account && onOpenClientReport?.(account)}
        >
          open-account-report
        </button>
      </div>
    ) : null,
}));

const renderPage = (entry = "/business/sucursales/accounting") =>
  render(
    <MemoryRouter initialEntries={[entry]}>
      <BranchAccountsPage />
    </MemoryRouter>,
  );

describe("BranchAccountsPage branch report", () => {
  beforeEach(() => {
    mocks.entities = [
      { id: 30, name: "Sucursal Centro", entityType: "BRANCH", entityId: 5 },
      { id: 31, name: "Sucursal Norte", entityType: "BRANCH", entityId: 6 },
    ];
  });

  it("opens the branch report for a table row", () => {
    renderPage();

    fireEvent.click(
      screen.getByRole("button", {
        name: "Reporte de la sucursal de Sucursal Centro",
      }),
    );

    const drawer = screen.getByTestId("branch-report-drawer");
    expect(
      within(drawer).getByText("Reporte de la sucursal"),
    ).toBeInTheDocument();
    expect(
      within(drawer).getByText("30|Sucursal Centro|sucursal"),
    ).toBeInTheDocument();
  });

  it("opens the report for a single branch selected in the filter", () => {
    renderPage("/business/sucursales/accounting?branch=6");

    fireEvent.click(
      screen.getByRole("button", { name: "Reporte de la sucursal" }),
    );

    expect(screen.getByText("31|Sucursal Norte|sucursal")).toBeInTheDocument();
  });

  it("disables the filter report unless exactly one branch is selected", () => {
    renderPage();

    const reportButton = screen.getByRole("button", {
      name: "Reporte de la sucursal",
    });
    expect(reportButton).toBeDisabled();

    fireEvent.click(
      screen.getByRole("button", { name: "select-two-branches" }),
    );
    expect(reportButton).toBeDisabled();
  });

  it("warns when the selected branch has no registered movements", () => {
    mocks.entities = [];
    renderPage("/business/sucursales/accounting?branch=6");

    fireEvent.click(
      screen.getByRole("button", { name: "Reporte de la sucursal" }),
    );

    expect(
      screen.getByText("La sucursal no tiene movimientos registrados."),
    ).toBeInTheDocument();
    expect(
      screen.queryByTestId("branch-report-drawer"),
    ).not.toBeInTheDocument();
  });

  it("opens the branch report from the account detail drawer", () => {
    renderPage();

    fireEvent.click(
      screen.getByRole("button", { name: "Mostrar información" }),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "open-account-report" }),
    );

    expect(screen.getByText("30|Sucursal Centro|sucursal")).toBeInTheDocument();
  });

  it("opens the branch report from the financial summary", () => {
    renderPage();

    fireEvent.click(screen.getByRole("button", { name: "Resumen financiero" }));
    fireEvent.click(
      screen.getByRole("button", { name: "open-financial-branch-report" }),
    );

    expect(screen.getByText("30|Sucursal Centro|sucursal")).toBeInTheDocument();
  });
});
