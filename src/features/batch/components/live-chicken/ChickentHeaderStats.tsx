import type { BatchResponseDTO } from "../../types.batch";
import React from "react";
import { StatItem } from "../common/StatItem";
import { AllySaleSummary } from "../common/AllySaleSummary";
import { MetricHelp } from "../common/MetricHelp";
import { formatMetricNumber } from "../common/metricFormat";
import { formatMXN } from "@/utils/moneyNumbers";

export const ChickenHeaderStats: React.FC<{ batch: BatchResponseDTO }> = ({
  batch,
}) => {
  const rawInitialAves = Number(batch.initialQuantity || 0);
  const allyQuantity = Number(batch.allyQuantity || 0);
  const allyWeight = Number(batch.allyWeight || 0);
  const allySalesAmount = Number(batch.allySalesAmount || 0);
  const hasAllySale = allyQuantity > 0 || allyWeight > 0 || allySalesAmount > 0;
  const soldAves =
    batch.realSoldQuantity != null
      ? Number(batch.realSoldQuantity)
      : Math.max(0, Number(batch.soldQuantity || 0) - allyQuantity);
  const adjustedAves = Number(batch.adjustedQuantity || 0);
  const remainingAves = Number(batch.remainingQuantity || 0);
  const initialAves =
    batch.realInitialQuantity != null
      ? Number(batch.realInitialQuantity)
      : Math.max(0, rawInitialAves - allyQuantity);

  const weightDeclared = Number(batch.metadata?.declared_weight || 0);
  const rawWeightReal = Number(batch.weightReal || 0);
  const weightReal =
    batch.realInitialWeight != null
      ? Number(batch.realInitialWeight)
      : Math.max(0, rawWeightReal - allyWeight);
  const weightDiffArrival = rawWeightReal - weightDeclared;
  const avgWeight =
    initialAves > 0 && weightReal > 0 ? weightReal / initialAves : 0;

  const totalCost = Number(batch.totalAmount || 0);
  const primaryCost =
    batch.primaryCost != null
      ? Number(batch.primaryCost)
      : totalCost - allySalesAmount;
  const priceProvider = weightDeclared > 0 ? totalCost / weightDeclared : 0;

  const priceReal = weightReal > 0 ? primaryCost / weightReal : 0;
  const moneyDiffArrival = weightDiffArrival * priceProvider;

  return (
    <div className="mt-2 flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-4 border-b border-gray-700/30 pb-3 sm:grid-cols-4 xl:grid-cols-8">
        <StatItem
          label="Aves de Ocosur"
          value={`${initialAves} aves`}
          helpIcon={
            <MetricHelp
              title="¿De dónde salen estas aves?"
              ariaLabel="¿De dónde salen las aves de Ocosur?"
            >
              <p>
                Son las aves que le corresponden a Ocosur, sin las vendidas al
                Aliado.
              </p>
              <p className="font-semibold text-gray-400">Fórmula:</p>
              <p className="rounded bg-gray-900 px-1.5 py-1 font-mono text-[10px] text-blue-400">
                {`Aves registradas (${formatMetricNumber(rawInitialAves)} aves) − Aves del Aliado (${formatMetricNumber(allyQuantity)} aves) = Aves de Ocosur (${formatMetricNumber(initialAves)} aves)`}
              </p>
              <p className="text-[10px] leading-snug text-gray-400">
                La venta al Aliado se muestra aparte en “Venta Aliado”. Si no
                hay venta al Aliado, coincide con lo registrado.
              </p>
            </MetricHelp>
          }
        />
        <StatItem
          label="Aves Vendidas"
          value={`${soldAves} aves`}
          helpIcon={
            <MetricHelp
              title="Aves vendidas de Ocosur"
              ariaLabel="¿Qué incluyen las aves vendidas?"
            >
              <p>
                Solo incluye las aves vendidas por Ocosur. Las aves vendidas al
                Aliado se muestran aparte en “Venta Aliado”.
              </p>
            </MetricHelp>
          }
        />
        <StatItem label="Bajas" value={`${adjustedAves} aves`} />
        <StatItem
          label="Peso Declarado"
          value={`${weightDeclared.toFixed(2)} kg`}
        />
        <StatItem
          label="Peso Real Ocosur"
          value={`${weightReal.toFixed(2)} kg`}
          helpIcon={
            <MetricHelp
              title="¿De dónde sale este peso?"
              ariaLabel="¿De dónde sale el peso de Ocosur?"
            >
              <p>
                Es el peso recibido que le corresponde a Ocosur, sin los kilos
                vendidos al Aliado.
              </p>
              <p className="font-semibold text-gray-400">Fórmula:</p>
              <p className="rounded bg-gray-900 px-1.5 py-1 font-mono text-[10px] text-blue-400">
                {`Peso recibido (${rawWeightReal.toFixed(2)} kg) − Peso del Aliado (${allyWeight.toFixed(2)} kg) = Peso Real Ocosur (${weightReal.toFixed(2)} kg)`}
              </p>
              <p className="text-[10px] leading-snug text-gray-400">
                El Peso Declarado y la Dif. Kilos (Viaje) siguen siendo del
                total recibido en el viaje.
              </p>
            </MetricHelp>
          }
        />
        <StatItem
          label="Peso Promedio"
          value={avgWeight > 0 ? `${avgWeight.toFixed(2)} kg` : "—"}
        />
        <StatItem
          label="Disponible"
          value={`${remainingAves} aves`}
          className="font-bold text-yellow-400"
        />
        <StatItem
          label="Dif. Kilos (Viaje)"
          value={`${weightDiffArrival > 0 ? "+" : ""}${weightDiffArrival.toFixed(2)} kg`}
          className={
            weightDiffArrival < 0
              ? "font-semibold text-red-400"
              : "text-green-400"
          }
          helpIcon={
            <MetricHelp
              title="Diferencia de kilos del viaje"
              ariaLabel="¿Qué es la diferencia de kilos del viaje?"
            >
              <p>
                Compara el peso real recibido contra el peso declarado por el
                proveedor para toda la remesa. No descuenta la venta al Aliado.
              </p>
              <p className="rounded bg-gray-900 px-1.5 py-1 font-mono text-[10px] text-blue-400">
                {`${rawWeightReal.toFixed(2)} kg recibidos − ${weightDeclared.toFixed(2)} kg declarados = ${weightDiffArrival > 0 ? "+" : ""}${weightDiffArrival.toFixed(2)} kg`}
              </p>
            </MetricHelp>
          }
        />
      </div>

      {hasAllySale && (
        <AllySaleSummary
          unitType="LIVE_CHICKEN"
          quantity={allyQuantity}
          weight={allyWeight}
          salesAmount={allySalesAmount}
        />
      )}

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
          label="Precio Proveedor"
          value={`${formatMXN(priceProvider)}/kg`}
        />
        <StatItem
          label="Precio Real / Kg"
          value={`${formatMXN(priceReal)}/kg`}
          className="text-blue-400"
          helpIcon={
            <MetricHelp
              title="¿Cómo se calcula el precio real por kg?"
              ariaLabel="¿Cómo se calcula el precio real por kg?"
            >
              <p>
                Es el costo primario de la remesa dividido entre el Peso Real
                Ocosur.
              </p>
              <p className="font-semibold text-gray-400">Fórmula:</p>
              {weightReal > 0 ? (
                <p className="rounded bg-gray-900 px-1.5 py-1 font-mono text-[10px] text-blue-400">
                  {`${formatMXN(primaryCost)} ÷ ${weightReal.toFixed(2)} kg de Ocosur = ${formatMXN(priceReal)}/kg`}
                </p>
              ) : (
                <p className="text-[10px] leading-snug text-gray-400">
                  No hay kilos de Ocosur para calcular el precio real por kg.
                </p>
              )}
              <p className="text-[10px] leading-snug text-gray-400">
                Si hay venta al Aliado, el costo primario ya descuenta su monto.
              </p>
            </MetricHelp>
          }
        />
        <StatItem
          label="Merma en Dinero"
          value={formatMXN(moneyDiffArrival)}
          className={moneyDiffArrival < 0 ? "text-red-400" : "text-gray-400"}
        />
      </div>
    </div>
  );
};
