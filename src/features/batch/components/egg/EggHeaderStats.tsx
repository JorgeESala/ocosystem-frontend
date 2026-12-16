import { formatMXN } from "@/utils/moneyNumbers";
import type { BatchResponseDTO } from "../../types.batch";
import { StatItem } from "../common/StatItem";
import { AllySaleSummary } from "../common/AllySaleSummary";
import { MetricHelp } from "../common/MetricHelp";
import { formatEggUnits, formatMetricNumber } from "../common/metricFormat";
import { EggQuantityDisplay } from "./EggQuantityDisplay";
import React from "react";
export const EggHeaderStats: React.FC<{ batch: BatchResponseDTO }> = ({
  batch,
}) => {
  const totalCost = Number(batch.totalAmount || 0);
  const rawInitialPieces = Number(batch.initialQuantity || 0);
  const soldPieces = Number(batch.soldQuantity || 0);
  const allyQuantity = Number(batch.allyQuantity || 0);
  const allySalesAmount = Number(batch.allySalesAmount || 0);
  const initialPieces =
    batch.realInitialQuantity != null
      ? Number(batch.realInitialQuantity)
      : Math.max(0, rawInitialPieces - allyQuantity);
  const realSoldPieces =
    batch.realSoldQuantity != null
      ? Number(batch.realSoldQuantity)
      : Math.max(0, soldPieces - allyQuantity);
  const primaryCost =
    batch.primaryCost != null
      ? Number(batch.primaryCost)
      : totalCost - allySalesAmount;
  const hasAllySale = allyQuantity > 0 || allySalesAmount > 0;

  const totalBoxesInitial = initialPieces / 360;
  const boxesLabel =
    formatMetricNumber(totalBoxesInitial) === "1" ? "caja" : "cajas";
  const costPerBox =
    totalBoxesInitial > 0 ? primaryCost / totalBoxesInitial : 0;

  const costPerPiece = initialPieces > 0 ? primaryCost / initialPieces : 0;
  const totalOut = realSoldPieces + Number(batch.adjustedQuantity || 0);
  const salesProgress =
    initialPieces > 0 ? (totalOut / initialPieces) * 100 : 0;

  return (
    <div className="mt-2 flex flex-col gap-4">
      <div
        className={`grid grid-cols-1 items-end gap-6 border-b border-gray-700/30 pb-3 ${
          hasAllySale ? "sm:grid-cols-3" : "sm:grid-cols-2"
        }`}
      >
        <StatItem
          label="Inventario de Ocosur"
          value={<EggQuantityDisplay totalPieces={initialPieces} />}
          helpIcon={
            <MetricHelp
              title="¿De dónde sale este inventario?"
              ariaLabel="¿De dónde sale el inventario de Ocosur?"
            >
              <p>
                Es el inventario que le corresponde a Ocosur, sin las cajas
                vendidas al Aliado.
              </p>
              <p className="font-semibold text-gray-400">Fórmula:</p>
              <p className="rounded bg-gray-900 px-1.5 py-1 font-mono text-[10px] text-blue-400">
                {`Cantidad registrada (${formatEggUnits(rawInitialPieces)}) − Venta Aliado (${formatEggUnits(allyQuantity)}) = Inventario de Ocosur (${formatEggUnits(initialPieces)})`}
              </p>
              <p className="text-[10px] leading-snug text-gray-400">
                La venta al Aliado se muestra aparte en “Venta Aliado”. Si no
                hay venta al Aliado, coincide con lo registrado.
              </p>
            </MetricHelp>
          }
        />
        <StatItem
          label="Disponible en Bodega"
          value={
            <EggQuantityDisplay
              totalPieces={Number(batch.remainingQuantity || 0)}
            />
          }
          className="text-yellow-400"
        />
        {hasAllySale && (
          <AllySaleSummary
            unitType="EGG"
            quantity={allyQuantity}
            salesAmount={allySalesAmount}
          />
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <StatItem
          label="Costo primario de remesa"
          value={formatMXN(primaryCost)}
          className="font-semibold text-white"
          helpIcon={
            <MetricHelp
              title="¿Qué es el costo primario de la remesa?"
              ariaLabel="¿Qué es el costo primario de la remesa?"
            >
              <p>
                Es el costo total de la remesa menos el monto de la venta al
                Aliado. Sin venta al Aliado, es igual al costo total.
              </p>
              <p className="font-semibold text-gray-400">Fórmula:</p>
              <p className="rounded bg-gray-900 px-1.5 py-1 font-mono text-[10px] text-blue-400">
                {`Costo total (${formatMXN(totalCost)}) − Venta Aliado (${formatMXN(allySalesAmount)}) = Costo primario (${formatMXN(primaryCost)})`}
              </p>
            </MetricHelp>
          }
        />
        <StatItem
          label="Costo por Caja"
          value={`${formatMXN(costPerBox)} /cj`}
          className="text-blue-400"
          helpIcon={
            <MetricHelp
              title="¿Cómo se calcula el costo por caja?"
              ariaLabel="¿Cómo se calcula el costo por caja?"
            >
              <p>
                Es el costo primario de la remesa dividido entre las cajas de
                Ocosur.
              </p>
              <p className="font-semibold text-gray-400">Fórmula:</p>
              {totalBoxesInitial > 0 ? (
                <p className="rounded bg-gray-900 px-1.5 py-1 font-mono text-[10px] text-blue-400">
                  {`${formatMXN(primaryCost)} ÷ ${formatMetricNumber(totalBoxesInitial)} ${boxesLabel} de Ocosur = ${formatMXN(costPerBox)}/cj`}
                </p>
              ) : (
                <p className="text-[10px] leading-snug text-gray-400">
                  No hay cajas de Ocosur para calcular el costo por caja.
                </p>
              )}
              <p className="text-[10px] leading-snug text-gray-400">
                Si hay venta al Aliado, el costo primario ya descuenta su monto.
              </p>
            </MetricHelp>
          }
        />
        <StatItem
          label="Costo por Pieza"
          value={`${formatMXN(costPerPiece)} /pz`}
          className="text-gray-300"
          helpIcon={
            <MetricHelp
              title="¿Cómo se calcula el costo por pieza?"
              ariaLabel="¿Cómo se calcula el costo por pieza?"
            >
              <p>
                Es el costo primario de la remesa dividido entre las piezas de
                Ocosur.
              </p>
              <p className="font-semibold text-gray-400">Fórmula:</p>
              {initialPieces > 0 ? (
                <p className="rounded bg-gray-900 px-1.5 py-1 font-mono text-[10px] text-blue-400">
                  {`${formatMXN(primaryCost)} ÷ ${formatMetricNumber(initialPieces)} piezas de Ocosur = ${formatMXN(costPerPiece)}/pz`}
                </p>
              ) : (
                <p className="text-[10px] leading-snug text-gray-400">
                  No hay piezas de Ocosur para calcular el costo por pieza.
                </p>
              )}
              <p className="text-[10px] leading-snug text-gray-400">
                Si hay venta al Aliado, el costo primario ya descuenta su monto.
              </p>
            </MetricHelp>
          }
        />
        <StatItem
          label="Desplazamiento"
          value={`${salesProgress.toFixed(1)}% vendido`}
          className={
            salesProgress === 100
              ? "font-medium text-green-400"
              : "text-gray-400"
          }
        />
      </div>
    </div>
  );
};
