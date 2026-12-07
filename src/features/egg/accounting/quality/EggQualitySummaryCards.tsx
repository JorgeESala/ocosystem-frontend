import { formatMXN } from "@/utils/moneyNumbers";
import { EggQuantityDisplay } from "@/features/batch/components/egg/EggQuantityDisplay";
import type { WeeklyEggQualityRow } from "./types";

interface Props {
  rows: WeeklyEggQualityRow[];
}

export const EggQualitySummaryCards = ({ rows }: Props) => {
  const totals = rows.reduce(
    (acc, row) => ({
      received: acc.received + (row.receivedPieces ?? 0),
      rotten: acc.rotten + (row.rottenPieces ?? 0),
      broken: acc.broken + (row.brokenPieces ?? 0),
      total: acc.total + (row.totalBadPieces ?? 0),
      rottenCost: acc.rottenCost + (row.rottenCost ?? 0),
      brokenCost: acc.brokenCost + (row.brokenCost ?? 0),
      totalCost: acc.totalCost + (row.totalCost ?? 0),
    }),
    {
      received: 0,
      rotten: 0,
      broken: 0,
      total: 0,
      rottenCost: 0,
      brokenCost: 0,
      totalCost: 0,
    },
  );

  const bySupplier = new Map<
    number,
    { name: string; pieces: number; cost: number }
  >();
  for (const row of rows) {
    if (row.supplierId == null) continue;
    const prev = bySupplier.get(row.supplierId) ?? {
      name: row.supplierName ?? "—",
      pieces: 0,
      cost: 0,
    };
    prev.pieces += row.totalBadPieces ?? 0;
    prev.cost += row.totalCost ?? 0;
    bySupplier.set(row.supplierId, prev);
  }

  let topSupplier: { name: string; pieces: number; cost: number } | null = null;
  for (const value of bySupplier.values()) {
    if (!topSupplier || value.pieces > topSupplier.pieces) {
      topSupplier = value;
    }
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-5 shadow-sm">
        <p className="text-xs font-medium tracking-wider text-gray-500 uppercase">
          Piezas podridas
        </p>
        <div className="mt-2">
          <EggQuantityDisplay totalPieces={totals.rotten} />
        </div>
        <p className="mt-1 text-[10px] text-amber-300 italic">
          {formatMXN(totals.rottenCost)} a acreditar.
        </p>
      </div>

      <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-5 shadow-sm">
        <p className="text-xs font-medium tracking-wider text-gray-500 uppercase">
          Piezas rotas
        </p>
        <div className="mt-2">
          <EggQuantityDisplay totalPieces={totals.broken} />
        </div>
        <p className="mt-1 text-[10px] text-red-300 italic">
          {formatMXN(totals.brokenCost)} a acreditar.
        </p>
      </div>

      <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-5 shadow-sm">
        <p className="text-xs font-medium tracking-wider text-gray-500 uppercase">
          Total mal estado
        </p>
        <div className="mt-2">
          <EggQuantityDisplay totalPieces={totals.total} />
        </div>
        <p className="mt-1 text-[10px] text-gray-400 italic">
          {formatMXN(totals.totalCost)} en el periodo.
        </p>
      </div>

      <div className="rounded-lg border border-gray-800 bg-gray-900/50 p-5 shadow-sm">
        <p className="text-xs font-medium tracking-wider text-gray-500 uppercase">
          Proveedor con mayor merma
        </p>
        <div className="mt-2 flex flex-col gap-1">
          {topSupplier ? (
            <>
              <span className="truncate text-lg font-bold text-white">
                {topSupplier.name}
              </span>
              <div className="flex items-center gap-2 text-sm font-semibold text-red-300">
                <EggQuantityDisplay totalPieces={topSupplier.pieces} />
                <span>{formatMXN(topSupplier.cost)}</span>
              </div>
            </>
          ) : (
            <span className="text-sm text-gray-400">—</span>
          )}
        </div>
      </div>
    </div>
  );
};
