export type CashReceiptMethod = "CASH" | "DEPOSIT";
export type CashReceiptStatus = "CONFIRMED" | "VOIDED";
export type CashReceiptDayStatus = "PENDING" | "MISSING_REPORT" | "COVERED";

export interface CashReceiptSettings {
  branchId: number;
  branchName: string;
  defaultReceiptMethod: CashReceiptMethod;
  cashTrackingStartDate: string;
}

export interface CashReceiptLine {
  id: number | null;
  businessUnitId: number | null;
  businessUnitName: string;
  expectedSales: number;
  expectedExpenses: number;
  expectedCash: number;
  receivedCash: number | null;
  difference: number | null;
}

export interface PendingDay {
  date: string;
  sales: number;
  expenses: number;
  expected: number;
  hasPosReport: boolean;
  coveredByReceiptId: number | null;
  status: CashReceiptDayStatus;
}

export interface PendingBranch {
  branchId: number;
  branchName: string;
  defaultReceiptMethod: CashReceiptMethod;
  trackingStartDate: string;
  pendingStart: string | null;
  pendingEnd: string | null;
  pendingDayCount: number;
  expectedPending: number;
  missingReportDays: number;
  previousBalance: number;
  totalPending: number;
  lastReceivedDate: string | null;
  daysSinceLastReceipt: number | null;
  days: PendingDay[];
  expectedByBusinessUnit?: BusinessUnitPending[];
  pendingExpectedByBusinessUnit?: BusinessUnitPending[];
  lastReceiptId?: number | null;
}

export interface PendingCashReceipts {
  asOf: string;
  branches: PendingBranch[];
  totalExpectedPending: number;
  totalPreviousBalance: number;
  totalPending: number;
  totalMissingReportDays: number;
  expectedByBusinessUnit: BusinessUnitPending[];
  pendingExpectedByBusinessUnit: BusinessUnitPending[];
}

export interface BusinessUnitPending {
  businessUnitId: number;
  businessUnitName: string;
  expectedCash: number;
}

export interface ReceivedMoneyBusinessUnit {
  businessUnitId: number | null;
  businessUnitName: string;
}

export interface ReceivedMoneyLine {
  businessUnitId: number | null;
  businessUnitName: string;
  receivedCash: number;
}

export interface ReceivedMoneyBusinessUnitTotal {
  businessUnitId: number | null;
  businessUnitName: string;
  receivedCash: number;
}

export type ReceiptBreakdownStatus = "COMPLETE" | "PARTIAL" | "NONE";

export interface ReceivedMoneyBranchReceipt {
  receiptId: number;
  periodStart: string;
  periodEnd: string;
  receivedDate: string;
  receivedTotal: number;
  breakdownStatus: ReceiptBreakdownStatus;
  missingBreakdownAmount: number;
}

export interface ReceivedMoneyReportRow {
  branchId: number;
  branchName: string;
  periodStart: string;
  periodEnd: string;
  receivedDates: string[];
  receivedTotal: number;
  hasBreakdown: boolean;
  amounts: ReceivedMoneyLine[];
  receipts?: ReceivedMoneyBranchReceipt[];
}

export interface OmittedNoBreakdownReceipt {
  receiptId: number;
  branchId: number;
  branchName: string;
  periodStart: string;
  periodEnd: string;
  receivedDate: string;
  receivedTotal: number;
}

export interface ReceivedMoneyRangeDifferences {
  shortageTotal: number;
  shortageCount: number;
  surplusTotal: number;
  surplusCount: number;
  balancedCount: number;
}

export interface ReceivedMoneyReport {
  from: string;
  to: string;
  excludeChicken: boolean;
  businessUnits: ReceivedMoneyBusinessUnit[];
  rows: ReceivedMoneyReportRow[];
  totalReceived: number;
  totalsByBusinessUnit: ReceivedMoneyBusinessUnitTotal[];
  omittedNoBreakdownReceipts: number;
  omittedNoBreakdownTotal: number;
  omittedReceipts?: OmittedNoBreakdownReceipt[];
  rangeDifferences?: ReceivedMoneyRangeDifferences;
}

export interface CashReceiptPreview {
  branchId: number;
  branchName: string;
  periodStart: string;
  periodEnd: string;
  expectedSales: number;
  expectedExpenses: number;
  expectedCash: number;
  previousBalance: number;
  lines: CashReceiptLine[];
  days: PendingDay[];
  missingReportDays: number;
}

export interface CashReceipt {
  id: number;
  branchId: number;
  branchName: string;
  periodStart: string;
  periodEnd: string;
  pickupDate: string | null;
  receivedDate: string;
  receivedAt: string;
  receivedMethod: CashReceiptMethod;
  expectedSales: number;
  expectedExpenses: number;
  expectedCash: number;
  previousBalance: number;
  receivedCash: number;
  difference: number;
  balanceAfter: number;
  driverId: number | null;
  driverName: string | null;
  receivedBy: number | null;
  receivedByName: string | null;
  bankReference: string | null;
  notes: string | null;
  status: CashReceiptStatus;
  createdAt: string;
  createdBy: number | null;
  voidedAt: string | null;
  voidReason: string | null;
  dateExceptionReason?: string | null;
  lines: CashReceiptLine[];
}

export interface CashReceiptLineRequest {
  businessUnitId: number | null;
  receivedCash: number;
}

export interface CreateCashReceiptRequest {
  branchId: number;
  periodStart: string;
  periodEnd: string;
  pickupDate?: string | null;
  receivedDate: string;
  receivedMethod: CashReceiptMethod;
  receivedCash: number;
  driverId?: number | null;
  bankReference?: string | null;
  notes?: string | null;
  clientRequestId?: string | null;
  allowDifferentDates?: boolean;
  dateExceptionReason?: string | null;
  lines?: CashReceiptLineRequest[];
}

export interface CashReceiptSalesCheck {
  hasSales: boolean;
  saleCount: number;
}

export interface UpdateCashReceiptSettingsRequest {
  defaultReceiptMethod: CashReceiptMethod;
  cashTrackingStartDate: string;
}

export interface CashReceiptListFilters {
  branchIds: number[];
  from: string;
  to: string;
  status?: CashReceiptStatus | "";
}
