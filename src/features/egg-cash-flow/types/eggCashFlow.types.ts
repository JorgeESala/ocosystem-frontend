export type CashFlowAccount = "CASH" | "BANK";
export type CashFlowDirection = "IN" | "OUT";
export type EggCashFlowUnit = "EGG";

export type CashFlowCategory =
  | "TRIP_COLLECTION"
  | "PAYMENT_COLLECTION"
  | "CLIENT_COLLECTION"
  | "OTHER_INCOME"
  | "CASH_EXPENSE"
  | "DEPOSIT"
  | "REMESA_PAYMENT"
  | "ADJUSTMENT";

export type CashFlowSourceType =
  | "TRIP"
  | "PAYMENT"
  | "PAYMENT_REVERSAL"
  | "CLIENT"
  | "EXPENSE"
  | "ACCOUNTS_PAYABLE"
  | "OTHER";

export type CashFlowFeedAlertReason =
  | "SKIPPED_CLOSED_WEEK"
  | "FROZEN_CLOSED_WEEK"
  | "SKIPPED_BEFORE_TRACKING"
  | "SKIPPED_NO_SETTINGS"
  | "PAYMENT_CANCELLED_CLOSED_WEEK";

export interface CashFlowFeedAlert {
  id: number;
  movementDate: string;
  sourceType: CashFlowSourceType;
  sourceId: number;
  reason: CashFlowFeedAlertReason;
  detail: string;
  createdAt: string;
}

export interface CashFlowSettings {
  id: number;
  cashOpeningBalance: number;
  bankOpeningBalance: number;
  accountHolder: string;
  trackingStartDate: string;
  weeklyCashTarget: number;
  directDepositClientIds: number[];
  createdAt: string;
  updatedAt: string | null;
  updatedBy: number | null;
}

export interface CreateCashFlowSettingsDTO {
  cashOpeningBalance: number;
  bankOpeningBalance: number;
  accountHolder: string;
  trackingStartDate: string;
  weeklyCashTarget?: number;
  directDepositClientIds?: number[];
}

export interface UpdateCashFlowSettingsDTO {
  cashOpeningBalance: number;
  bankOpeningBalance: number;
  accountHolder: string;
  trackingStartDate: string;
  weeklyCashTarget?: number;
  directDepositClientIds?: number[];
}

export interface CashFlowMovement {
  id: number;
  movementDate: string;
  account: CashFlowAccount;
  direction: CashFlowDirection;
  category: CashFlowCategory;
  amount: number;
  transferGroupId: string | null;
  sourceType: CashFlowSourceType | null;
  sourceId: number | null;
  folio: string | null;
  description: string | null;
  note: string | null;
  auto: boolean;
  createdBy: number | null;
  createdAt: string;
}

export interface CreateIncomeRequestDTO {
  date: string;
  amount: number;
  tripId?: number | null;
  officeAmount?: number | null;
  account?: CashFlowAccount | null;
  paymentId?: number | null;
  clientId?: number | null;
  folio?: string | null;
  description?: string | null;
  note?: string | null;
}

export interface CreateDepositRequestDTO {
  date: string;
  amount: number;
  folio?: string | null;
  note?: string | null;
}

export interface CreateCashExpenseRequestDTO {
  expenseId: number;
  date?: string | null;
  amount?: number | null;
  note?: string | null;
}

export interface CreateRemesaPaymentRequestDTO {
  accountsPayableId: number;
  account: CashFlowAccount;
  date: string;
  amount: number;
  folio?: string | null;
  note?: string | null;
}

export interface CreateAdjustmentRequestDTO {
  account: CashFlowAccount;
  direction: CashFlowDirection;
  date: string;
  amount: number;
  reason: string;
  note?: string | null;
}

export interface MoveCashFlowMovementRequestDTO {
  account: CashFlowAccount;
  note?: string | null;
}

export interface CashFlowSummary {
  from: string;
  to: string;
  cashOpeningBalance: number;
  cashClosingBalance: number;
  bankOpeningBalance: number;
  bankClosingBalance: number;
  totalBalance: number;
  totalIncome: number;
  totalBankIncome: number;
  totalCollections: number;
  totalCashExpenses: number;
  totalDeposits: number;
  totalRemesaPayments: number;
  totalCashRemesaPayments: number;
  totalCashAdjustments: number;
  totalBankAdjustments: number;
  remesaDebtTotal: number;
  realBankBalance: number | null;
  realCashBalance: number | null;
  closed: boolean;
}

export interface CashFlowCut {
  id: number;
  weekStart: string;
  weekEnd: string;
  cashOpeningBalance: number;
  cashClosingBalance: number;
  bankOpeningBalance: number;
  bankClosingBalance: number;
  totalIncome: number;
  totalBankIncome: number;
  totalCollections: number;
  totalCashAdjustments: number;
  totalCashExpenses: number;
  totalDeposits: number;
  totalRemesaPayments: number;
  remesaDebtTotal: number;
  realBankBalance: number | null;
  realCashBalance: number | null;
  bankDifference: number | null;
  cashDifference: number | null;
  note: string | null;
  createdBy: number | null;
  createdAt: string;
}

export interface CreateCashFlowCutDTO {
  weekStart: string;
  weekEnd: string;
  realBankBalance?: number | null;
  realCashBalance?: number | null;
  note?: string | null;
}

export interface TripSuggestion {
  tripId: number;
  departureDate: string;
  driverId: number | null;
  driverName: string | null;
  routeId: number | null;
  collectible: number;
  collected: number;
  pending: number;
}

export type TripSettlementStatus =
  | "PENDING"
  | "PARTIAL"
  | "CONFIRMED"
  | "CLOSED";

export interface TripSettlement {
  tripId: number;
  departureDate: string;
  driverId: number | null;
  driverName: string | null;
  routeId: number | null;
  routeName: string | null;
  total: number;
  bankPosted: number;
  officePosted: number;
  officeAmount: number;
  pending: number;
  status: TripSettlementStatus;
  editable: boolean;
  weekClosed: boolean;
}

export interface ConfirmTripSettlementItemDTO {
  tripId: number;
  officeAmount: number;
}

export interface ConfirmTripSettlementsRequestDTO {
  items: ConfirmTripSettlementItemDTO[];
}

export interface WeeklyClosePreview {
  settlementId: number | null;
  from: string;
  to: string;
  selectedTripId: number | null;
  selectedTripDate: string | null;
  selectedTripDriverName: string | null;
  selectedTripRouteName: string | null;
  selectedTripTotal: number;
  selectedTripOfficePosted: number;
  routeCashTotal: number;
  targetOfficeCash: number;
  currentOfficeCash: number;
  baseOfficeCash: number;
  requiredRetention: number;
  retainedAmount: number;
  shortfall: number;
  priorExcessDeposit: number;
  projectedOfficeCash: number;
  expensesTotal: number;
  payrollTotal: number;
  hasPayroll: boolean;
  recorded: boolean;
  depositTransferGroup: string | null;
}

export interface WeeklyCloseRequestDTO {
  from: string;
  to: string;
  retentionTripId: number;
}

export interface CollectionSuggestion {
  paymentId: number;
  paymentDate: string;
  amount: number;
  folio: string | null;
  note: string | null;
  payerName: string | null;
  payerType: string | null;
  payerEntityId: number | null;
  collected: number;
  pending: number;
}

export interface Remesa {
  accountsPayableId: number;
  batchId: number | null;
  date: string;
  totalAmount: number;
  balance: number;
  paid: number;
  supplierName: string | null;
  status: "PENDIENTE" | "PARCIAL" | "PAGADA";
}

export interface AvailableExpense {
  id: number;
  date: string;
  amount: number;
  categoryCode: string | null;
  categoryName: string | null;
  reason: string | null;
  linked: boolean;
}

export interface CashFlowCollectionAvailability {
  writable: boolean;
  reason: "OK" | "NO_SETTINGS" | "BEFORE_TRACKING" | "CLOSED_WEEK";
  message: string | null;
}
