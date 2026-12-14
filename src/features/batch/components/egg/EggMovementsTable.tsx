import { EggQuantityDisplay } from "./EggQuantityDisplay";
import { formatHumanDate } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import type { BusinessUnitType } from "../../types.batch";
import TripInlineRow from "@/features/trips/components/TripInlineRow";
import { useTripsForBatch } from "@/features/trips/api/trips.queries";
import { buildTripGroups } from "@/features/trips/utils/tripGrouping";
import type { TripsUnitType } from "@/features/trips/types/trip.types";

const ADJUSTMENT_REASON_LABELS: Record<string, string> = {
  MERMA: "Merma por peso",
  MUERTE: "Muerte / descarte",
  ROTURA: "Huevo roto",
  PODRIDO: "Huevo podrido",
  CONSUMO: "Consumo interno",
};

const adjustmentReasonLabel = (reason?: string) => {
  if (!reason) return "Baja";
  return ADJUSTMENT_REASON_LABELS[reason.toUpperCase()] ?? reason;
};

export const EggMovementsTable: React.FC<{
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

  if (movements.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-slate-700 bg-slate-950/60 py-10 text-center text-sm text-slate-400">
        Aún no hay ventas ni bajas registradas.
      </div>
    );
  }

  const renderSaleColumns = (mov: any, isOtherBatch: boolean) => {
    const isAdjustment = mov.type === "ADJUSTMENT";
    const qty = Number(mov.quantity || 0);
    const isBrokenEggs = mov.metadata?.brokenEggs === true;

    if (isAdjustment) {
      return (
        <>
          <div className="col-span-3 truncate text-xs text-slate-400">
            {formatHumanDate(mov.date, "short")}
          </div>
          <div className="col-span-5 truncate text-xs text-red-300">
            ⚠️ {adjustmentReasonLabel(mov.reason)}
          </div>
          <div className="col-span-2 text-right">
            <EggQuantityDisplay totalPieces={qty} />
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
        <div className="col-span-4 truncate text-xs text-white">
          {mov.concept ?? mov.clientName ?? "Venta directa"}
          {mov.ally && (
            <span className="ml-2 inline-flex items-center rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400">
              Aliado
            </span>
          )}
          {isBrokenEggs && (
            <span className="ml-2 inline-flex items-center rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-400">
              🥚 Roto
            </span>
          )}
        </div>
        <div className="col-span-2 text-right">
          <EggQuantityDisplay totalPieces={qty} />
        </div>
        <div className="col-span-1 text-right font-mono text-xs text-white">
          {Number(mov.saleTotal ?? 0) > 0
            ? formatMXN(Number(mov.saleTotal))
            : "-"}
        </div>
        <div className="col-span-3 text-right">
          {isOtherBatch ? (
            <span className="text-[10px] whitespace-nowrap text-slate-500">
              {mov.batchLabel ?? (mov.batchId ? `Remesa #${mov.batchId}` : "")}
            </span>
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
      <div className="col-span-4 text-[10px] tracking-wider text-slate-500 uppercase">
        Cliente
      </div>
      <div className="col-span-2 text-center text-[10px] tracking-wider text-slate-500 uppercase">
        Cantidad
      </div>
      <div className="col-span-1 text-right text-[10px] tracking-wider text-slate-500 uppercase">
        $ Total
      </div>
      <div className="col-span-3 text-right text-[10px] tracking-wider text-slate-500 uppercase">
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
