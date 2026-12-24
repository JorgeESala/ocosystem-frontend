import React from "react";
import { HiInformationCircle } from "react-icons/hi";
import { formatMXN } from "@/utils/moneyNumbers";
import type { GrossProfitReport } from "../types";
import { formatPercent } from "../utils/profitFormat";
import { getMermaShare } from "../utils/profitFormulas";
import { FormulaLine, ProfitTooltip } from "./ProfitTooltip";

interface CardWithTooltipProps {
  label: string;
  value: string;
  className?: string;
  borderClass: string;
  bgClass: string;
  labelClass: string;
  tooltipTitle: string;
  tooltipDesc: React.ReactNode;
  testId: string;
}

const CardWithTooltip: React.FC<CardWithTooltipProps> = ({
  label,
  value,
  className,
  borderClass,
  bgClass,
  labelClass,
  tooltipTitle,
  tooltipDesc,
  testId,
}) => (
  <ProfitTooltip
    as="div"
    testId={testId}
    title={tooltipTitle}
    content={tooltipDesc}
    className={`rounded-lg border p-3 text-center ${borderClass} ${bgClass}`}
  >
    <div className="flex items-center justify-center gap-1">
      <p className={`text-[10px] tracking-wider uppercase ${labelClass}`}>
        {label}
      </p>
      <HiInformationCircle className="text-[11px] text-gray-500" />
    </div>
    <p className={`mt-1 text-lg font-bold ${className}`}>{value}</p>
  </ProfitTooltip>
);

interface Props {
  report: GrossProfitReport;
}

export const ProfitSummaryCards: React.FC<Props> = ({ report }) => {
  const profitColor =
    report.totalProfitOrLoss >= 0 ? "text-emerald-300" : "text-rose-300";
  const profitBorder =
    report.totalProfitOrLoss >= 0 ? "border-emerald-800" : "border-rose-800";
  const profitBg =
    report.totalProfitOrLoss >= 0 ? "bg-emerald-900/50" : "bg-rose-900/50";
  const estimatedBatches = report.batchDetails.filter((row) =>
    row.operatingCostWeeks.some((week) => week.estimated),
  );
  const missingExpensesBatches = report.batchDetails.filter((row) =>
    row.operatingCostWeeks.some((week) => !week.estimated && !week.hasExpenses),
  );
  const totalRegisteredSales = report.batchDetails.reduce(
    (sum, row) => sum + row.realSales + row.allySalesAmount,
    0,
  );
  const totalAllySales = report.batchDetails.reduce(
    (sum, row) => sum + row.allySalesAmount,
    0,
  );
  const totalPaid = report.batchDetails.reduce(
    (sum, row) => sum + row.totalPaid,
    0,
  );
  const totalPrimaryCostOfRemesas = report.batchDetails.reduce(
    (sum, row) => sum + row.primaryCost,
    0,
  );
  const totalRemainingInventory = report.batchDetails.reduce(
    (sum, row) => sum + row.remainingInventoryValue,
    0,
  );
  const first = report.batchDetails[0];
  const firstMermaShare = first ? getMermaShare(first) : null;
  const firstMermaLabel =
    first && (first.allyQuantity > 0 || (first.allyWeight ?? 0) > 0)
      ? "Participación de merma (sin aliado)"
      : "Participación de merma";

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <CardWithTooltip
        testId="profit-card-sales"
        label="Ventas"
        value={formatMXN(report.totalSales)}
        className="text-green-300"
        borderClass="border-green-800"
        bgClass="bg-green-900/50"
        labelClass="text-green-400"
        tooltipTitle="Ventas reales del periodo"
        tooltipDesc={
          <>
            <p>
              Suma de las ventas registradas de las remesas creadas en el rango,
              excluyendo la venta del aliado.
            </p>
            <p>Ventas registradas: {formatMXN(totalRegisteredSales)}</p>
            <p>Venta aliado ignorada: {formatMXN(totalAllySales)}</p>
            <FormulaLine>
              {formatMXN(totalRegisteredSales)} − {formatMXN(totalAllySales)} ={" "}
              {formatMXN(report.totalSales)}
            </FormulaLine>
          </>
        }
      />

      <CardWithTooltip
        testId="profit-card-primary"
        label="Costo primario"
        value={formatMXN(report.totalPrimaryCost)}
        className="text-orange-300"
        borderClass="border-orange-800"
        bgClass="bg-orange-900/50"
        labelClass="text-orange-400"
        tooltipTitle="Costo primario de lo vendido"
        tooltipDesc={
          <>
            <p>
              Costo de las unidades reales vendidas de cada remesa usando el
              costo primario: lo pagado por la remesa menos la venta del aliado,
              sin contar las unidades del aliado.
            </p>
            <p>Pagado por las remesas: {formatMXN(totalPaid)}</p>
            <p>Venta aliado: {formatMXN(totalAllySales)}</p>
            <FormulaLine>
              {formatMXN(totalPaid)} − {formatMXN(totalAllySales)} ={" "}
              {formatMXN(totalPrimaryCostOfRemesas)}
            </FormulaLine>
            <p>
              Costo primario de las remesas − Merma − Inventario restante =
              Costo primario vendido
            </p>
            <FormulaLine>
              {formatMXN(totalPrimaryCostOfRemesas)} −{" "}
              {formatMXN(report.totalMermaCost)} −{" "}
              {formatMXN(totalRemainingInventory)} ={" "}
              {formatMXN(report.totalPrimaryCost)}
            </FormulaLine>
          </>
        }
      />

      <CardWithTooltip
        testId="profit-card-merma"
        label="Costo de merma"
        value={formatMXN(report.totalMermaCost)}
        className="text-rose-300"
        borderClass="border-rose-800"
        bgClass="bg-rose-900/50"
        labelClass="text-rose-400"
        tooltipTitle="Costo de merma del periodo"
        tooltipDesc={
          <>
            <p>
              Costo de todas las bajas y mermas de las remesas creadas en el
              rango, valuado con el mismo costo primario por unidad y sin
              incluir las unidades del aliado.
            </p>
            {first && firstMermaShare ? (
              <>
                <p className="mt-1 font-semibold text-gray-400">
                  Ejemplo real (remesa #{first.batchId}):
                </p>
                {firstMermaShare.initial > 0 ? (
                  <>
                    <p>
                      {firstMermaLabel}: {formatPercent(firstMermaShare.ratio)}
                    </p>
                    <FormulaLine>
                      {formatMXN(first.primaryCost)} ×{" "}
                      {formatPercent(firstMermaShare.ratio)} ={" "}
                      {formatMXN(first.mermaCost)}
                    </FormulaLine>
                  </>
                ) : (
                  <p>{firstMermaLabel}: sin cantidad inicial para calcular.</p>
                )}
              </>
            ) : null}
            <FormulaLine>
              Suma de merma de {report.batchDetails.length}{" "}
              {report.batchDetails.length === 1 ? "remesa" : "remesas"} ={" "}
              {formatMXN(report.totalMermaCost)}
            </FormulaLine>
          </>
        }
      />

      <CardWithTooltip
        testId="profit-card-operating"
        label="Costo de operación"
        value={formatMXN(report.totalOperatingCost)}
        className="text-amber-300"
        borderClass="border-amber-800"
        bgClass="bg-amber-900/50"
        labelClass="text-amber-400"
        tooltipTitle="Costo de operación del periodo"
        tooltipDesc={
          <>
            <p>
              Cada remesa recibe su parte de los gastos de operación de cada
              semana en que vendió: los gastos de la semana se reparten entre el
              volumen real vendido en esa semana (piezas de huevo o kg en pollo
              vivo). Este total es la suma del costo de operación de todas las
              remesas del rango.
            </p>
            <p className="mt-1">
              La semana en curso aún no tiene gastos registrados: se estima con
              el costo por pieza/kg de la última semana cerrada con ventas y se
              marca con “Est.” en la tabla.
            </p>
            <p className="mt-1 font-semibold text-gray-400">
              Fórmula por remesa:
            </p>
            <FormulaLine>
              Gastos de la semana ÷ Volumen real vendido en la semana = Costo
              por pieza o kg
            </FormulaLine>
            <FormulaLine>
              Costo por pieza o kg × Volumen de la remesa vendido en la semana =
              Costo de operación de la remesa
            </FormulaLine>
            <FormulaLine>
              Suma de costo de operación de {report.batchDetails.length}{" "}
              {report.batchDetails.length === 1 ? "remesa" : "remesas"} ={" "}
              {formatMXN(report.totalOperatingCost)}
            </FormulaLine>
            {estimatedBatches.length > 0 ? (
              <p className="text-amber-300">
                {estimatedBatches.length === 1
                  ? "1 remesa incluye"
                  : `${estimatedBatches.length} remesas incluyen`}{" "}
                costo estimado de la semana en curso:{" "}
                {estimatedBatches.map((row) => `#${row.batchId}`).join(", ")}.
              </p>
            ) : null}
            {missingExpensesBatches.length > 0 ? (
              <p>
                {missingExpensesBatches.length === 1
                  ? "1 remesa vendió"
                  : `${missingExpensesBatches.length} remesas vendieron`}{" "}
                en una semana cerrada sin gastos registrados:{" "}
                {missingExpensesBatches
                  .map((row) => `#${row.batchId}`)
                  .join(", ")}
                . Su costo asignado en esa semana fue {formatMXN(0)}.
              </p>
            ) : null}
          </>
        }
      />

      <CardWithTooltip
        testId="profit-card-profit"
        label="Utilidad o pérdida"
        value={formatMXN(report.totalProfitOrLoss)}
        className={profitColor}
        borderClass={profitBorder}
        bgClass={profitBg}
        labelClass="text-blue-400"
        tooltipTitle="Utilidad o pérdida del periodo"
        tooltipDesc={
          <>
            <p>
              Ventas reales del rango menos el costo total de las remesas. Se
              pinta verde si es positiva y roja si es negativa.
            </p>
            <p className="mt-1 font-semibold text-gray-400">Fórmula:</p>
            <p>
              Ventas reales − Costo primario − Costo de merma − Costo de
              operación
            </p>
            <p className="mt-1 font-semibold text-gray-400">Ejemplo real:</p>
            <FormulaLine>
              {formatMXN(report.totalSales)} −{" "}
              {formatMXN(report.totalPrimaryCost)} −{" "}
              {formatMXN(report.totalMermaCost)} −{" "}
              {formatMXN(report.totalOperatingCost)} ={" "}
              {formatMXN(report.totalProfitOrLoss)}
            </FormulaLine>
          </>
        }
      />
    </div>
  );
};
