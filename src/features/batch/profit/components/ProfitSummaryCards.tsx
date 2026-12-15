import React from "react";
import { HiInformationCircle } from "react-icons/hi";
import { formatMXN } from "@/utils/moneyNumbers";
import { formatHumanDate } from "@/utils/date.utils";
import type { GrossProfitReport } from "../types";
import { formatPercent } from "../utils/profitFormat";

interface CardWithTooltipProps {
  label: string;
  value: string;
  className?: string;
  borderClass: string;
  bgClass: string;
  labelClass: string;
  tooltipTitle: string;
  tooltipDesc: React.ReactNode;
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
}) => (
  <div
    className={`group relative rounded-lg border p-3 text-center ${borderClass} ${bgClass}`}
  >
    <div className="flex items-center justify-center gap-1">
      <p className={`text-[10px] tracking-wider uppercase ${labelClass}`}>
        {label}
      </p>
      <HiInformationCircle className="text-[11px] text-gray-500 transition-colors group-hover:text-blue-400" />
    </div>
    <p className={`mt-1 text-lg font-bold ${className}`}>{value}</p>

    <div className="absolute bottom-full left-1/2 z-50 mb-2 hidden w-80 -translate-x-1/2 rounded-lg border border-gray-800 bg-gray-950 p-3 text-left text-[11px] leading-relaxed font-normal text-gray-300 shadow-xl group-hover:block">
      <p className="mb-1 border-b border-gray-800 pb-1 font-semibold text-white">
        {tooltipTitle}
      </p>
      <div className="space-y-1.5">{tooltipDesc}</div>
    </div>
  </div>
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
  const periodLabel = `${formatHumanDate(report.previousPeriodStart, "short")} – ${formatHumanDate(report.previousPeriodEnd, "short")}`;

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
      <CardWithTooltip
        label="Ventas"
        value={formatMXN(report.totalSales)}
        className="text-green-300"
        borderClass="border-green-800"
        bgClass="bg-green-900/50"
        labelClass="text-green-400"
        tooltipTitle="Ventas reales del periodo"
        tooltipDesc={
          <p>
            Suma de las ventas registradas de las remesas creadas en el rango,
            excluyendo la venta del aliado.
          </p>
        }
      />

      <CardWithTooltip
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
              Costo de las unidades vendidas de cada remesa usando el costo
              primario: lo pagado por la remesa menos la venta del aliado.
            </p>
            <p className="mt-1 font-semibold text-gray-400">Total del rango:</p>
            <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
              {formatMXN(report.totalPrimaryCost)}
            </p>
          </>
        }
      />

      <CardWithTooltip
        label="Costo de merma"
        value={formatMXN(report.totalMermaCost)}
        className="text-rose-300"
        borderClass="border-rose-800"
        bgClass="bg-rose-900/50"
        labelClass="text-rose-400"
        tooltipTitle="Costo de merma del periodo"
        tooltipDesc={
          <p>
            Costo de todas las bajas y mermas de las remesas creadas en el
            rango, valuado con el mismo costo primario por unidad.
          </p>
        }
      />

      <CardWithTooltip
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
              Porcentaje de nómina más combustible del periodo anterior sobre
              sus ventas reales, aplicado a las ventas reales de las remesas del
              rango.
            </p>
            <p className="mt-1 font-semibold text-gray-400">
              Periodo anterior: {periodLabel}
            </p>
            <p>Nómina: {formatMXN(report.previousPeriodPayroll)}</p>
            <p>Combustible: {formatMXN(report.previousPeriodFuel)}</p>
            <p>
              Ventas reales periodo anterior:{" "}
              {formatMXN(report.previousPeriodRealSales)}
            </p>
            {report.previousPeriodRealSales > 0 ? (
              <>
                <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                  ({formatMXN(report.previousPeriodPayroll)} +{" "}
                  {formatMXN(report.previousPeriodFuel)}) ÷{" "}
                  {formatMXN(report.previousPeriodRealSales)} ={" "}
                  {formatPercent(report.operatingRate)}
                </p>
                <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                  {formatPercent(report.operatingRate)} ×{" "}
                  {formatMXN(report.totalSales)} ={" "}
                  {formatMXN(report.totalOperatingCost)}
                </p>
              </>
            ) : (
              <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
                El periodo anterior no tuvo ventas reales; el costo de operación
                es {formatMXN(report.totalOperatingCost)}.
              </p>
            )}
          </>
        }
      />

      <CardWithTooltip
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
            <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
              Ventas reales − Costo primario − Costo de merma − Costo de
              operación
            </p>
            <p className="mt-1 font-semibold text-gray-400">Ejemplo real:</p>
            <p className="rounded bg-gray-900 px-1 py-0.5 font-mono text-[10px] text-blue-400">
              {formatMXN(report.totalSales)} −{" "}
              {formatMXN(report.totalPrimaryCost)} −{" "}
              {formatMXN(report.totalMermaCost)} −{" "}
              {formatMXN(report.totalOperatingCost)} ={" "}
              {formatMXN(report.totalProfitOrLoss)}
            </p>
          </>
        }
      />
    </div>
  );
};
