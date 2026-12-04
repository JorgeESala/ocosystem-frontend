export type InventoryStatus =
  | "BASELINE"
  | "OK"
  | "DIFFERENCE"
  | "INCOMPLETE"
  | "NO_PURCHASES";

export type InventorySeverity = "OK" | "WARNING" | "CRITICAL";

export interface InventoryCountLineDTO {
  id: number;
  scope: string;
  categoryId: number | null;
  displayName: string;
  baseUnit: string;
  countedBaseQuantity: number;
  expectedBaseQuantity: number | null;
  differenceBaseQuantity: number | null;
  inputBreakdown: Record<string, number>;
  purchaseAdjustmentBaseQuantity: number;
  purchaseAdjustmentBreakdown: Record<string, number>;
}

export interface InventoryCountDTO {
  id: number;
  branchId: number;
  branchName: string;
  countDate: string;
  countedAt: string;
  countedBy: string;
  notes: string | null;
  status: InventoryStatus;
  severity: InventorySeverity;
  dataComplete: boolean;
  missingReportDays: string[];
  lines: InventoryCountLineDTO[];
  createdAt: string;
  updatedAt: string;
}

export interface InventorySummaryRowDTO {
  branchId: number;
  branchName: string;
  hasCount: boolean;
  lastCountId: number | null;
  lastCountDate: string | null;
  lastCountedAt: string | null;
  lastCountedPieces: number | null;
  lastExpectedPieces: number | null;
  lastDifferencePieces: number | null;
  lastStatus: InventoryStatus | null;
  lastSeverity: InventorySeverity | null;
  estimatedCurrentPieces: number | null;
  estimateComplete: boolean;
  estimateMissingReportDays: string[];
  daysSinceCount: number;
}

export interface InventoryMovementDTO {
  barcode: string | null;
  name: string | null;
  categoryName: string | null;
  quantityPieces: number;
}

export interface InventoryRevisionDTO {
  id: number;
  changedAt: string;
  changedBy: number | null;
  previousValues: Record<string, unknown>;
  newValues: Record<string, unknown>;
  reason: string | null;
}

export interface InventoryCountDetailDTO {
  count: InventoryCountDTO;
  previousCountDate: string | null;
  openingPieces: number | null;
  recordedReceiptPieces: number;
  purchaseAdjustmentPieces: number;
  soldPieces: number;
  mermaPieces: number;
  receipts: InventoryMovementDTO[];
  sales: InventoryMovementDTO[];
  merma: InventoryMovementDTO[];
  revisions: InventoryRevisionDTO[];
}

export interface InventoryCountPreviewDTO {
  hasPreviousCount: boolean;
  previousCountDate: string | null;
  openingPieces: number | null;
  recordedReceiptPieces: number;
  soldPieces: number;
  mermaPieces: number;
  expectedBeforeAdjustmentPieces: number | null;
  dataComplete: boolean;
  missingReportDays: string[];
  hasPurchases: boolean;
}

export interface InventoryConfigDTO {
  scope: string;
  warningPct: number;
  warningBaseQuantity: number;
  warningCartons: number;
  criticalPct: number;
  criticalBaseQuantity: number;
  criticalCartons: number;
  maxDaysWithoutCount: number;
  updatedAt: string | null;
}

export interface InventoryListFilters {
  branchIds: number[];
  from: string | null;
  to: string | null;
}

export interface InventoryBreakdownInput {
  boxes: number;
  cartons: number;
  pieces: number;
}

export interface InventoryCountLinePayload {
  scope: "EGG";
  categoryId: number | null;
  displayName: string;
  baseUnit: "PIECE";
  inputBreakdown: InventoryBreakdownInput;
  purchaseAdjustmentBreakdown: InventoryBreakdownInput;
}

export interface InventoryCountPayload {
  scope: "EGG";
  branchId: number;
  countDate: string;
  countedBy: string;
  notes: string | null;
  lines: InventoryCountLinePayload[];
}

export interface InventoryConfigPayload {
  scope: "EGG";
  warningPct: number;
  warningCartons: number;
  criticalPct: number;
  criticalCartons: number;
  maxDaysWithoutCount: number;
}
