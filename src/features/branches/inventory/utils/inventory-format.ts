import type { InventoryStatus } from "../types";

export const PIECES_PER_BOX = 360;
export const PIECES_PER_CARTON = 30;

export const formatCartons = (pieces: number | null | undefined): string =>
  ((pieces ?? 0) / PIECES_PER_CARTON).toFixed(1);

export const countedPieces = (input: {
  boxes: number;
  cartons: number;
  pieces: number;
}): number =>
  input.boxes * PIECES_PER_BOX +
  input.cartons * PIECES_PER_CARTON +
  input.pieces;

export const parseIntegerInput = (value: string): number | null => {
  const trimmed = value.trim();
  if (trimmed === "") return 0;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed < 0 || !Number.isInteger(parsed)) {
    return null;
  }
  return parsed;
};

export const differenceTone = (
  pieces: number | null | undefined,
): "negative" | "positive" | "neutral" => {
  if (pieces == null || pieces === 0) return "neutral";
  return pieces < 0 ? "negative" : "positive";
};

export const statusLabel = (status: InventoryStatus | null): string => {
  switch (status) {
    case "BASELINE":
      return "Línea base";
    case "OK":
      return "Sin diferencia";
    case "DIFFERENCE":
      return "Diferencia";
    case "INCOMPLETE":
      return "Datos incompletos";
    case "NO_PURCHASES":
      return "Sin compras registradas";
    default:
      return "Sin conteo";
  }
};

export const severityLabel = (severity: string | null): string => {
  switch (severity) {
    case "CRITICAL":
      return "Crítico";
    case "WARNING":
      return "Atención";
    default:
      return "OK";
  }
};
