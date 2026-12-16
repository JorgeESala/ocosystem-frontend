import type { BatchResponseDTO } from "../../types.batch";
import React from "react";
import { StatItem } from "../common/StatItem";
import { AllySaleSummary } from "../common/AllySaleSummary";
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
        <StatItem label="Aves Iniciales" value={`${initialAves} aves`} />
        <StatItem label="Aves Vendidas" value={`${soldAves} aves`} />
        <StatItem label="Bajas" value={`${adjustedAves} aves`} />
        <StatItem
          label="Peso Declarado"
          value={`${weightDeclared.toFixed(2)} kg`}
        />
        <StatItem
          label="Peso Real Empresa"
          value={`${weightReal.toFixed(2)} kg`}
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
        />
        <StatItem
          label="Precio Proveedor"
          value={`${formatMXN(priceProvider)}/kg`}
        />
        <StatItem
          label="Precio Real / Kg"
          value={`${formatMXN(priceReal)}/kg`}
          className="text-blue-400"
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
