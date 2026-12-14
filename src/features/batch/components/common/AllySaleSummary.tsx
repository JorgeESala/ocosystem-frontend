import React from "react";
import { formatMXN } from "@/utils/moneyNumbers";
import { EggQuantityDisplay } from "../egg/EggQuantityDisplay";
import { StatItem } from "./StatItem";

export const AllySaleSummary: React.FC<{
  unitType: "EGG" | "LIVE_CHICKEN";
  quantity: number;
  weight?: number;
  salesAmount: number;
}> = ({ unitType, quantity, weight = 0, salesAmount }) => {
  if (quantity <= 0 && weight <= 0 && salesAmount <= 0) {
    return null;
  }

  return (
    <div
      data-testid="ally-sale-summary"
      className="rounded-lg border border-amber-700/40 bg-amber-950/20 px-3 py-2"
    >
      <p className="mb-1 text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
        Venta asociado
      </p>
      <div className="flex flex-wrap items-center gap-4">
        <StatItem
          label="Cantidad"
          value={
            unitType === "EGG" ? (
              <EggQuantityDisplay totalPieces={quantity} />
            ) : (
              <span className="text-white">
                {quantity.toLocaleString("es-MX")} aves
              </span>
            )
          }
        />
        {unitType === "LIVE_CHICKEN" && weight > 0 && (
          <StatItem label="Peso" value={`${weight.toFixed(2)} kg`} />
        )}
        <StatItem
          label="Monto de venta"
          value={
            <span className="font-semibold text-green-400">
              {formatMXN(salesAmount)}
            </span>
          }
        />
      </div>
    </div>
  );
};
