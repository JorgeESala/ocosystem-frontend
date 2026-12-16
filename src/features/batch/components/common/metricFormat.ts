import { calculateEggUnits } from "@/utils/egg.utils";

const numberFormat = new Intl.NumberFormat("es-MX", {
  maximumFractionDigits: 2,
});

export const formatMetricNumber = (value: number): string =>
  numberFormat.format(Number.isFinite(value) ? value : 0);

export const formatEggUnits = (totalPieces: number): string => {
  const { boxes, cartons, pieces } = calculateEggUnits(totalPieces);
  const parts: string[] = [];
  if (boxes > 0) {
    parts.push(
      `${formatMetricNumber(boxes)} ${boxes === 1 ? "caja" : "cajas"}`,
    );
  }
  if (cartons > 0) {
    parts.push(
      `${formatMetricNumber(cartons)} ${cartons === 1 ? "casillero" : "casilleros"}`,
    );
  }
  if (pieces > 0 || parts.length === 0) {
    parts.push(
      `${formatMetricNumber(pieces)} ${pieces === 1 ? "pieza" : "piezas"}`,
    );
  }
  return parts.join(", ");
};
