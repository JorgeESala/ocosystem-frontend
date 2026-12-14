import { Link, useParams } from "react-router-dom";
import { formatHumanDate } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import type { BusinessUnitType } from "../../types.batch";
import TripInlineRow from "@/features/trips/components/TripInlineRow";
import { useTripsForBatch } from "@/features/trips/api/trips.queries";
import {
  buildTripGroups,
  formatRemesaLabel,
} from "@/features/trips/utils/tripGrouping";
import type { TripsUnitType } from "@/features/trips/types/trip.types";

export const ChickenMovementsTable: React.FC<{
  movements: any[];
  onEdit: (mov: any) => void;
  unitType: BusinessUnitType;
  batchId: number;
  tripId?: number | null;
}> = ({ movements, onEdit, unitType, batchId, tripId }) => {
  const tripsUnitType: TripsUnitType =
    unitType === "EGG" ? "EGG" : "LIVE_CHICKEN";
  const { data: trips = [] } = useTripsForBatch(tripsUnitType, batchId);
  const groups = buildTripGroups(movements, trips);
  const { slug } = useParams();

  if (movements.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-950/60 py-10 text-center text-sm text-slate-400">
        Aún no hay ventas ni bajas registradas.
      </div>
    );
  }

  const renderSaleColumns = (mov: any, isOtherBatch: boolean) => {
    const isAdjustment = mov.type === "ADJUSTMENT";
    const kgVendidos = Number(mov.weight || 0);
    const kgEnviados = Number(mov.kgSent || mov.weight || 0);
    const difKg = kgVendidos - kgEnviados;
    const qty = Number(mov.quantity || 0);

    if (isAdjustment) {
      return (
        <>
          <div className="col-span-2 truncate text-xs text-slate-400">
            {formatHumanDate(mov.date, "short")}
          </div>
          <div className="col-span-4 truncate text-xs text-red-300">
            ⚠️ {mov.reason ?? "Baja"}
          </div>
          <div className="col-span-2 text-right font-mono text-xs text-slate-300">
            {qty.toFixed(0)} aves
          </div>
          <div className="col-span-2 text-right font-mono text-xs text-slate-300">
            {kgVendidos.toFixed(2)} kg
          </div>
          <div className="col-span-2 text-right">
            <button
              type="button"
              onClick={() => onEdit(mov)}
              className="rounded bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-400"
            >
              Editar
            </button>
          </div>
        </>
      );
    }

    return (
      <>
        <div className="col-span-2 truncate text-xs text-slate-400">
          {formatHumanDate(mov.date, "short")}
        </div>
        <div className="col-span-3 min-w-0">
          <p className="truncate text-xs text-white">
            {mov.concept ?? mov.clientName ?? "Venta directa"}
            {mov.ally && (
              <span className="ml-2 inline-flex items-center rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400">
                Aliado
              </span>
            )}
          </p>
          {mov.weightCalculated && (
            <span className="mt-0.5 inline-block rounded bg-amber-500/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-300">
              Peso calculado
            </span>
          )}
        </div>
        <div className="col-span-1 text-right font-mono text-xs text-slate-300">
          {qty.toFixed(0)} aves
        </div>
        <div className="col-span-1 text-right font-mono text-xs text-white">
          {kgVendidos.toFixed(2)} kg
        </div>
        <div className="col-span-1 text-right font-mono text-xs text-slate-500">
          {kgEnviados.toFixed(2)} kg
        </div>
        <div className="col-span-1 text-right font-mono text-xs text-slate-300">
          {qty > 0 ? (kgVendidos / qty).toFixed(3) : "-"}
        </div>
        <div
          className={`col-span-1 text-right font-mono text-xs ${
            difKg < 0 ? "text-orange-400" : "text-green-400"
          }`}
        >
          {difKg > 0 ? "+" : ""}
          {difKg.toFixed(2)}
        </div>
        <div className="col-span-1 text-right font-mono text-xs text-white">
          {Number(mov.saleTotal ?? 0) > 0
            ? formatMXN(Number(mov.saleTotal))
            : "-"}
        </div>
        <div className="col-span-1 text-right">
          {isOtherBatch ? (
            mov.batchId != null && slug ? (
              <Link
                to={`/business/${slug}/salesAndBatches?batch=${mov.batchId}${mov.tripId != null ? `&tripId=${mov.tripId}` : ""}`}
                className="inline-flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap text-blue-400 hover:text-blue-300 hover:underline"
                title="Ver remesa"
              >
                Ver remesa #{mov.batchId}
              </Link>
            ) : (
              <span className="text-[10px] whitespace-nowrap text-slate-500">
                {formatRemesaLabel(mov.batchId, mov.batchLabel)}
              </span>
            )
          ) : (
            <button
              type="button"
              onClick={() => onEdit(mov)}
              className="rounded bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-400"
            >
              Editar
            </button>
          )}
        </div>
      </>
    );
  };

  const renderHeaderColumns = () => (
    <>
      <div className="col-span-2 px-3 text-[10px] tracking-wider text-slate-500 uppercase">
        Fecha
      </div>
      <div className="col-span-3 text-[10px] tracking-wider text-slate-500 uppercase">
        Cliente
      </div>
      <div className="col-span-1 text-right text-[10px] tracking-wider text-slate-500 uppercase">
        Aves
      </div>
      <div className="col-span-1 text-right text-[10px] tracking-wider text-slate-500 uppercase">
        KG vend.
      </div>
      <div className="col-span-1 text-right text-[10px] tracking-wider text-slate-500 uppercase">
        KG env.
      </div>
      <div className="col-span-1 text-right text-[10px] tracking-wider text-slate-500 uppercase">
        Kg/Pollo
      </div>
      <div className="col-span-1 text-right text-[10px] tracking-wider text-slate-500 uppercase">
        Dif KG
      </div>
      <div className="col-span-1 text-right text-[10px] tracking-wider text-slate-500 uppercase">
        $ Total
      </div>
      <div className="col-span-1 text-right text-[10px] tracking-wider text-slate-500 uppercase">
        Acción
      </div>
    </>
  );

  const singleSaleSales: { mov: any; key: string }[] = [];
  const tripGroups = groups.filter((g) => !g.isSingleSale);
  for (const group of groups) {
    if (group.isSingleSale) {
      for (const mov of group.movements) {
        singleSaleSales.push({
          mov,
          key: `${group.key}-${mov.type}-${mov.id}`,
        });
      }
    }
  }

  return (
    <div className="space-y-3">
      {tripGroups.map((group) => (
        <TripInlineRow
          key={group.key}
          unitType={tripsUnitType}
          currentBatchId={batchId}
          group={group}
          onEditMovement={onEdit}
          renderSaleColumns={renderSaleColumns}
          renderHeaderColumns={renderHeaderColumns}
          tripId={tripId}
        />
      ))}

      {singleSaleSales.length > 0 && (
        <div className="rounded-xl border border-slate-700/70 bg-slate-900/40">
          <div className="flex items-center justify-between border-b border-slate-800/60 bg-slate-950/40 px-3 py-1.5">
            <span className="text-[10px] tracking-wider text-slate-500 uppercase">
              Ventas sin agrupar ({singleSaleSales.length})
            </span>
            <span className="text-[10px] tracking-wider text-slate-500 uppercase">
              Click en{" "}
              <span className="font-semibold text-blue-400">Editar</span> para
              asignar chofer + ruta + fecha
            </span>
          </div>
          <div className="grid grid-cols-12 items-center gap-2 border-b border-slate-800/40 bg-slate-950/20 px-3 py-1.5">
            {renderHeaderColumns()}
          </div>
          {singleSaleSales.map(({ mov, key }) => (
            <div
              key={key}
              className="grid grid-cols-12 items-center gap-2 px-3 py-1.5 text-sm"
            >
              {renderSaleColumns(mov, false)}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
