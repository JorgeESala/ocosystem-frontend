export interface WeeklyEggQualityRow {
  weekStart: string;
  cedisId: number;
  cedisName: string;
  supplierId: number;
  supplierName: string;
  batchCount: number;
  affectedBatchCount: number;
  receivedPieces: number;
  rottenPieces: number;
  brokenPieces: number;
  totalBadPieces: number;
  badPiecesPct: number;
  rottenCost: number;
  brokenCost: number;
  totalCost: number;
}

export interface EggQualityBatchRow {
  batchId: number;
  entryDate: string;
  cedisId: number;
  cedisName: string;
  supplierId: number;
  supplierName: string;
  receivedPieces: number;
  rottenPieces: number;
  brokenPieces: number;
  totalBadPieces: number;
  badPiecesPct: number;
  costPerPiece: number;
  rottenCost: number;
  brokenCost: number;
  totalCost: number;
}
