import { http } from "@/shared/api/http";

export interface ClientStatementMovement {
  accountsPayableId: number;
  creditorEntityId: number;
  movementDate: string;
  movementType: string;
  balanceBefore: number | null;
  amount: number;
  balanceAfter: number | null;
  folio?: string | null;
  note?: string | null;
  paymentId?: number | null;
  paymentStatus?: "ACTIVE" | "CANCELLED" | null;
}

export interface ClientStatementPayment {
  paymentId: number;
  paymentDate: string;
  amount: number;
  paymentMethod: string;
  folio?: string | null;
  note?: string | null;
  status: "ACTIVE" | "CANCELLED";
  receiverEntityId?: number | null;
  appliedAmount: number;
  remainingAmount: number;
}

export interface ClientStatementSummary {
  debtorEntityId: number;
  from: string;
  to: string;
  openingBalance: number;
  totalCharges: number;
  totalPayments: number;
  closingBalance: number;
  movements: ClientStatementMovement[];
  payments: ClientStatementPayment[];
}

export interface ClientMonthlyReportRow {
  movementDate: string;
  creditorName: string;
  movementType: string;
  amount: number;
  balanceAfter: number | null;
  folio?: string | null;
  note?: string | null;
}

export interface ClientMonthlyReportPaymentRow {
  paymentDate: string;
  creditorName: string;
  paymentMethod: string;
  amount: number;
  appliedAmount: number;
  remainingAmount: number;
  folio?: string | null;
  status: "ACTIVE" | "CANCELLED";
}

export interface ClientMonthlyReportPdfInput {
  debtorName: string;
  debtorLabel?: string;
  from: string;
  to: string;
  openingBalance: number;
  totalCharges: number;
  totalPayments: number;
  closingBalance: number;
  movements: ClientMonthlyReportRow[];
  payments: ClientMonthlyReportPaymentRow[];
}

export const fetchClientStatementSummary = async (params: {
  debtorEntityId: number;
  from: string;
  to: string;
}): Promise<ClientStatementSummary> => {
  const search = new URLSearchParams({
    debtorEntityId: String(params.debtorEntityId),
    from: params.from,
    to: params.to,
  });
  const { data } = await http.get<ClientStatementSummary>(
    `/api/read/accounts-payable/client-statement-summary?${search.toString()}`,
  );
  return data;
};
