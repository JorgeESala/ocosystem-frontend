import { useEffect, useMemo, useRef, useState } from "react";
import { Spinner, TextInput, Tooltip } from "flowbite-react";
import {
  HiCheck,
  HiChevronDown,
  HiChevronUp,
  HiExclamation,
  HiMap,
  HiPlus,
  HiTruck,
} from "react-icons/hi";
import { FaGasPump } from "react-icons/fa";
import { formatHumanDate } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import { EggQuantityDisplay } from "@/features/batch/components/egg/EggQuantityDisplay";
import { useCreateRoute, useRoutes } from "@/core/api/route/routes.queries";
import FuelExpenseModal from "@/features/expenses/components/FuelExpenseModal";
import type { TripSaleDTO, TripsUnitType } from "../types/trip.types";
import {
  useCreateTrip,
  useTripSales,
  useUpdateTrip,
} from "../api/trips.queries";
import { useBulkUpdateBatchSaleRoute } from "@/features/batch/api/batch.queries";
import {
  formatRemesaLabel,
  splitMovementsByClientType,
  type TripGroup,
} from "../utils/tripGrouping";

interface TripInlineRowProps {
  unitType: TripsUnitType;
  currentBatchId: number;
  group: TripGroup;
  defaultExpanded?: boolean;
  onEditMovement?: (mov: any) => void;
  renderSaleColumns: (sale: any, isOtherBatch: boolean) => React.ReactNode;
  renderHeaderColumns: () => React.ReactNode;
  tripId?: number | null;
}

const formatKg = (kg: number | null | undefined) =>
  kg == null ? "-" : `${kg.toFixed(2)} kg`;

const isAdjustmentsGroup = (g: TripGroup) => g.key === "__adjustments__";
const isOrphanGroup = (g: TripGroup) => g.key === "__orphan_sales__";
const isPickupGroup = (g: TripGroup) => g.key === "__pickup__";

type SaveState = "idle" | "saving" | "saved" | "error";

export default function TripInlineRow({
  unitType,
  currentBatchId,
  group,
  defaultExpanded = false,
  onEditMovement,
  renderSaleColumns,
  renderHeaderColumns,
  tripId: externalTripId,
}: TripInlineRowProps) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [kgDraft, setKgDraft] = useState<string>("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [editError, setEditError] = useState<string | null>(null);
  const [fuelModalOpen, setFuelModalOpen] = useState(false);
  const lastSavedValueRef = useRef<string>("");

  const tripId = group.tripId ?? group.trip?.id ?? null;

  useEffect(() => {
    if (externalTripId != null && tripId === externalTripId) {
      setExpanded(true);
    }
  }, [externalTripId, tripId]);

  const fetchSales = !isAdjustmentsGroup(group);
  const { data: tripSales = [], isLoading: salesLoading } = useTripSales(
    unitType,
    fetchSales ? tripId : null,
    { enabled: expanded && fetchSales && tripId != null },
  );

  const updateMutation = useUpdateTrip(unitType);
  const createMutation = useCreateTrip(unitType);
  const bulkUpdateRouteMutation = useBulkUpdateBatchSaleRoute();

  const isEgg = unitType === "EGG";
  const [showRoutePicker, setShowRoutePicker] = useState(false);
  const { data: routes = [] } = useRoutes();
  const { mutate: createRoute, isPending: isCreatingRoute } = useCreateRoute();
  const [showNewRouteInput, setShowNewRouteInput] = useState(false);
  const [newRouteName, setNewRouteName] = useState("");

  const saleIds = useMemo(
    () =>
      group.movements
        .filter((m) => m.type === "SALE")
        .map((m) => m.id)
        .filter((id): id is number => typeof id === "number"),
    [group.movements],
  );

  const handleAssignRouteToAll = (routeId: number) => {
    if (saleIds.length === 0) return;
    bulkUpdateRouteMutation.mutate(
      { saleIds, routeId },
      {
        onSuccess: () => setShowRoutePicker(false),
      },
    );
  };

  const handleCreateAndAssignRoute = (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    const name = newRouteName.trim();
    if (!name) return;
    createRoute(
      { name },
      {
        onSuccess: (savedRoute: any) => {
          setNewRouteName("");
          setShowNewRouteInput(false);
          handleAssignRouteToAll(savedRoute.id);
        },
      },
    );
  };

  useEffect(() => {
    if (saveState === "saving" || saveState === "saved") return;
    if (document.activeElement === inputRef.current) return;
    const serverValue =
      group.trip && group.trip.totalKgLoaded != null
        ? String(group.trip.totalKgLoaded)
        : "";
    if (serverValue === lastSavedValueRef.current) return;
    setKgDraft(serverValue);
    lastSavedValueRef.current = serverValue;
  }, [group.trip?.totalKgLoaded, group.trip?.id, saveState]);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const displaySales = useMemo(() => {
    if (tripId == null) {
      return group.movements;
    }

    const currentMovementById = new Map(
      group.movements
        .filter((movement) => movement.type === "SALE")
        .map((movement) => [movement.id, movement]),
    );

    return (tripSales as TripSaleDTO[]).map((sale) => {
      const currentMovement = currentMovementById.get(sale.id);
      if (currentMovement) {
        return { ...currentMovement, batchId: currentBatchId };
      }

      const remesaLabel = formatRemesaLabel(sale.batchId, sale.batchLabel);
      const clientName = sale.clientName ?? "Venta directa";

      return {
        id: sale.id,
        type: "SALE" as const,
        date: sale.saleDate,
        concept: `${clientName}${remesaLabel ? ` · ${remesaLabel}` : ""}`,
        clientName,
        quantity: sale.quantity ?? 0,
        weight: sale.weight ?? null,
        kgSent: sale.kgSent ?? null,
        weightCalculated: sale.weightCalculated ?? false,
        saleTotal: sale.saleTotal,
        internalClient: sale.internalClient ?? false,
        tripId: sale.tripId,
        batchId: sale.batchId,
        batchLabel: sale.batchLabel,
        clientId: sale.clientId ?? undefined,
      };
    });
  }, [tripId, tripSales, group.movements, currentBatchId]);

  const headerTotals = useMemo(() => {
    if (!group.trip) return group.totals;
    return {
      kgSold: Number(group.trip.totalWeight ?? 0),
      kgSent: Number(group.trip.totalKgSent ?? 0),
      totalPieces: Number(group.trip.totalQuantity ?? 0),
      saleTotal: Number(group.trip.totalSaleAmount ?? 0),
      salesCount: Number(group.trip.salesCount ?? 0),
    };
  }, [group.trip, group.totals]);

  const clientSplit = useMemo(
    () => splitMovementsByClientType(displaySales),
    [displaySales],
  );

  const { currentBatchSales, otherBatchSales } = useMemo(() => {
    const current: any[] = [];
    const other: any[] = [];
    for (const mov of displaySales) {
      if (mov.batchId != null && mov.batchId !== currentBatchId) {
        other.push(mov);
      } else {
        current.push(mov);
      }
    }
    return { currentBatchSales: current, otherBatchSales: other };
  }, [displaySales, currentBatchId]);

  const handleSaveKg = () => {
    if (group.driverId == null || !group.date) {
      setEditError("No se puede crear un despacho sin chofer o fecha.");
      setSaveState("error");
      return;
    }
    const value = kgDraft === "" ? null : Number(kgDraft);
    if (value != null && (Number.isNaN(value) || value < 0)) {
      setEditError("El valor debe ser numérico y positivo.");
      setSaveState("error");
      return;
    }
    if (value === null && group.trip == null) {
      setEditError(null);
      setSaveState("idle");
      return;
    }
    const currentServer = group.trip?.totalKgLoaded ?? null;
    if (value === currentServer) {
      setEditError(null);
      setSaveState("idle");
      return;
    }

    setEditError(null);
    setSaveState("saving");

    const finishOk = () => {
      const savedValue = value == null ? "" : String(value);
      lastSavedValueRef.current = savedValue;
      setKgDraft(savedValue);
      setSaveState("saved");
      window.setTimeout(() => {
        if (document.activeElement !== inputRef.current) {
          setSaveState("idle");
        }
      }, 1500);
    };
    const finishErr = (err: unknown) => {
      setSaveState("error");
      setEditError(
        (err as any)?.response?.data?.message ??
          (err as Error)?.message ??
          "No se pudo guardar el total cargado.",
      );
    };

    if (group.trip == null) {
      const kgForSource = value ?? 0;
      createMutation.mutate(
        {
          driverId: group.driverId,
          routeId: group.routeId ?? null,
          departureDate: group.date,
          totalKgLoaded: value,
          batchSources: [{ batchId: currentBatchId, kgLoaded: kgForSource }],
        },
        { onSuccess: finishOk, onError: finishErr },
      );
    } else {
      updateMutation.mutate(
        { id: group.trip.id, payload: { totalKgLoaded: value } },
        { onSuccess: finishOk, onError: finishErr },
      );
    }
  };

  if (isAdjustmentsGroup(group)) {
    return (
      <AdjustmentsSection
        group={group}
        expanded={expanded}
        setExpanded={setExpanded}
        onEditMovement={onEditMovement}
        unitType={unitType}
      />
    );
  }

  if (isOrphanGroup(group)) {
    return (
      <OrphanSalesSection
        group={group}
        expanded={expanded}
        setExpanded={setExpanded}
        onEditMovement={onEditMovement}
        renderSaleColumns={renderSaleColumns}
      />
    );
  }

  if (isPickupGroup(group)) {
    return (
      <PickupSalesSection
        group={group}
        expanded={expanded}
        setExpanded={setExpanded}
        onEditMovement={onEditMovement}
        renderSaleColumns={renderSaleColumns}
        renderHeaderColumns={renderHeaderColumns}
        isEgg={isEgg}
      />
    );
  }

  const trip = group.trip;
  const kgLoss =
    trip?.totalKgLoaded != null && trip.totalKgLoaded > 0
      ? Math.max(0, trip.totalKgLoaded - headerTotals.kgSold)
      : null;

  return (
    <div className="rounded-xl border border-slate-700/70 bg-slate-900/40">
      <div
        className="flex cursor-pointer items-center justify-between gap-3 p-3 transition hover:bg-slate-800/40"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex flex-1 items-center gap-3">
          <HiTruck className="h-5 w-5 text-blue-400" />
          <div className="flex flex-col">
            <span className="font-semibold text-white">
              Despacho del {formatHumanDate(group.date, "short")}
            </span>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400">
              <span>Chofer: {group.driverName ?? "—"}</span>
              <span>·</span>
              <span>
                Ruta: {group.routeName ?? "—"}
                {saleIds.length > 0 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowRoutePicker(!showRoutePicker);
                    }}
                    className="ml-2 inline-flex items-center gap-1 rounded bg-blue-500/10 px-2 py-0.5 text-[11px] font-semibold text-blue-400 hover:bg-blue-500/20"
                    title="Asignar la misma ruta a todas las ventas de este despacho"
                  >
                    <HiMap className="h-3 w-3" />
                    {showRoutePicker ? "Cancelar" : "Asignar a todas"}
                  </button>
                )}
              </span>
              {trip?.vehicleName && (
                <>
                  <span>·</span>
                  <span>Camión: {trip.vehicleName}</span>
                </>
              )}
              {trip && (
                <>
                  <span>·</span>
                  <button
                    type="button"
                    onClick={(event) => {
                      event.stopPropagation();
                      setFuelModalOpen(true);
                    }}
                    className="flex items-center gap-1 rounded bg-amber-500/10 px-2 py-0.5 text-[11px] font-semibold text-amber-400 hover:bg-amber-500/20"
                    title={
                      trip.fuelExpenseId != null
                        ? "Editar gasolina del despacho"
                        : "Registrar gasolina del despacho"
                    }
                  >
                    <FaGasPump className="h-3 w-3" />
                    {trip.fuelExpenseId != null
                      ? `Gasolina ${formatMXN(Number(trip.fuelExpenseAmount ?? 0))}`
                      : "Gasolina"}
                  </button>
                </>
              )}
            </div>
            {showRoutePicker && saleIds.length > 0 && (
              <div className="mt-2 space-y-2">
                <div className="flex items-center gap-2">
                  <HiMap className="h-4 w-4 text-blue-400" />
                  <select
                    defaultValue=""
                    disabled={
                      bulkUpdateRouteMutation.isPending ||
                      isCreatingRoute ||
                      showNewRouteInput
                    }
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => {
                      const id = Number(e.target.value);
                      if (id) handleAssignRouteToAll(id);
                    }}
                    className="rounded border border-slate-600 bg-slate-700 px-2 py-1 text-xs text-white focus:border-blue-500 focus:ring-blue-500"
                  >
                    <option value="" disabled>
                      Selecciona una ruta…
                    </option>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                  <span className="text-[10px] text-slate-500">
                    ({saleIds.length} venta{saleIds.length === 1 ? "" : "s"})
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowNewRouteInput(!showNewRouteInput);
                    }}
                    className="flex items-center gap-1 text-[11px] font-semibold text-blue-400 hover:text-blue-300"
                  >
                    <HiPlus className="h-3 w-3" />
                    {showNewRouteInput ? "Cancelar" : "Nueva ruta"}
                  </button>
                  {bulkUpdateRouteMutation.isPending && <Spinner size="sm" />}
                  {bulkUpdateRouteMutation.isError && (
                    <span className="text-[10px] text-red-400">
                      No se pudo asignar
                    </span>
                  )}
                </div>
                {showNewRouteInput && (
                  <form
                    onSubmit={handleCreateAndAssignRoute}
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-2 pl-6"
                  >
                    <input
                      type="text"
                      autoFocus
                      value={newRouteName}
                      onChange={(e) => setNewRouteName(e.target.value)}
                      placeholder="Nombre de la ruta (Ej. Vía Corta)..."
                      disabled={isCreatingRoute}
                      className="flex-1 rounded border border-slate-600 bg-slate-700 px-2 py-1 text-xs text-white placeholder-slate-500 focus:border-blue-500 focus:ring-blue-500"
                    />
                    <button
                      type="submit"
                      disabled={isCreatingRoute || !newRouteName.trim()}
                      className="rounded bg-blue-600 px-2 py-1 text-[11px] font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                    >
                      {isCreatingRoute ? "Creando…" : "Crear y asignar"}
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-4 text-right text-sm">
          <div>
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">
              {tripId != null ? "Ventas viaje" : "Ventas"}
            </p>
            <p className="font-mono font-semibold text-white">
              {headerTotals.salesCount}
            </p>
          </div>
          <div>
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">
              Total
            </p>
            <p className="font-mono font-semibold text-white">
              {formatMXN(headerTotals.saleTotal)}
            </p>
          </div>
          {!isEgg && (
            <div>
              <p className="text-[10px] tracking-wider text-slate-500 uppercase">
                Aves
              </p>
              <p className="font-mono font-semibold text-white">
                {Math.round(headerTotals.totalPieces).toLocaleString("es-MX")}
              </p>
            </div>
          )}
          <div>
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">
              {isEgg ? "Piezas" : "Kg vendidos"}
            </p>
            {isEgg ? (
              <EggQuantityDisplay totalPieces={headerTotals.totalPieces} />
            ) : (
              <p className="font-mono font-semibold text-white">
                {formatKg(headerTotals.kgSold)}
              </p>
            )}
          </div>
          <div>
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">
              Enviado
            </p>
            <p className="font-mono text-slate-300">
              {formatKg(headerTotals.kgSent)}
            </p>
          </div>
          <div
            onClick={(e) => e.stopPropagation()}
            className="min-w-[150px] text-right"
          >
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">
              KG cargado
            </p>
            <div className="flex items-center justify-end gap-1">
              <KgLoadedInput
                inputRef={inputRef}
                value={kgDraft}
                saveState={saveState}
                onChange={setKgDraft}
                onCommit={handleSaveKg}
              />
            </div>
          </div>
          {kgLoss != null && trip?.totalKgLoaded != null && (
            <div>
              <p className="text-[10px] tracking-wider text-slate-500 uppercase">
                Merma viaje
              </p>
              <p
                className={`font-mono font-semibold ${
                  kgLoss > 0 ? "text-orange-400" : "text-green-400"
                }`}
              >
                {kgLoss.toFixed(2)} kg
              </p>
            </div>
          )}
          <div className="text-slate-500">
            {expanded ? <HiChevronUp size={20} /> : <HiChevronDown size={20} />}
          </div>
        </div>
      </div>

      {editError && (
        <div className="border-t border-slate-800 bg-red-950/30 px-3 py-2 text-xs text-red-300">
          {editError}
        </div>
      )}

      {expanded && (
        <div className="border-t border-slate-800">
          {salesLoading ? (
            <div className="flex items-center justify-center py-4">
              <Spinner size="md" />
            </div>
          ) : (
            <>
              {displaySales.length === 0 ? (
                <div className="px-3 py-3 text-xs text-slate-500">
                  {tripId != null
                    ? "Aún no hay ventas registradas en este viaje."
                    : "Aún no hay ventas registradas en este despacho."}
                </div>
              ) : clientSplit.internal.length > 0 ? (
                <div>
                  <MovementsSubsection
                    label="Clientes internos"
                    accentClassName="text-amber-300"
                    movements={clientSplit.internal}
                    totals={clientSplit.internalTotals}
                    isEgg={isEgg}
                    currentBatchId={currentBatchId}
                    renderSaleColumns={renderSaleColumns}
                    renderHeaderColumns={renderHeaderColumns}
                  />
                  <MovementsSubsection
                    label="Clientes externos"
                    accentClassName="text-slate-300"
                    movements={clientSplit.external}
                    totals={clientSplit.externalTotals}
                    isEgg={isEgg}
                    currentBatchId={currentBatchId}
                    renderSaleColumns={renderSaleColumns}
                    renderHeaderColumns={renderHeaderColumns}
                  />
                  <SubtotalBar
                    label="Total"
                    totals={headerTotals}
                    isEgg={isEgg}
                    className="border-t border-slate-700/60 bg-slate-950/50 px-3 py-2"
                  />
                </div>
              ) : (
                <div>
                  <div className="grid grid-cols-12 items-center gap-2 border-b border-slate-800 bg-slate-950/40 px-3 py-1.5">
                    {renderHeaderColumns()}
                  </div>
                  <div className="divide-y divide-slate-800/60">
                    {currentBatchSales.map((mov) => (
                      <div
                        key={`${mov.type}-${mov.id}`}
                        className="grid grid-cols-12 items-center gap-2 px-3 py-1.5 text-sm"
                      >
                        {renderSaleColumns(mov, false)}
                      </div>
                    ))}
                  </div>
                  {otherBatchSales.length > 0 && (
                    <div>
                      <div className="flex items-center justify-between gap-2 border-t border-slate-800 bg-slate-950/50 px-3 py-2">
                        <span className="text-[10px] font-semibold tracking-wider text-blue-300 uppercase">
                          Ventas de otras remesas (incluidas en el viaje)
                        </span>
                        <span className="text-[10px] text-slate-500">
                          No se editan desde esta remesa
                        </span>
                      </div>
                      <div className="divide-y divide-slate-800/60">
                        {otherBatchSales.map((mov) => (
                          <div
                            key={`${mov.type}-${mov.id}`}
                            className="grid grid-cols-12 items-center gap-2 px-3 py-1.5 text-sm"
                          >
                            {renderSaleColumns(mov, true)}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  <SubtotalBar
                    label="Total"
                    totals={headerTotals}
                    isEgg={isEgg}
                    className="border-t border-slate-700/60 bg-slate-950/50 px-3 py-2"
                  />
                </div>
              )}
            </>
          )}
        </div>
      )}
      {fuelModalOpen && trip && (
        <FuelExpenseModal
          unitType={unitType}
          trip={trip}
          expenseId={trip.fuelExpenseId ?? null}
          onClose={() => setFuelModalOpen(false)}
        />
      )}
    </div>
  );
}

function MovementsSubsection({
  label,
  accentClassName,
  movements,
  totals,
  isEgg,
  currentBatchId,
  renderSaleColumns,
  renderHeaderColumns,
}: {
  label: string;
  accentClassName: string;
  movements: any[];
  totals: TripGroup["totals"];
  isEgg: boolean;
  currentBatchId: number;
  renderSaleColumns: (sale: any, isOtherBatch: boolean) => React.ReactNode;
  renderHeaderColumns: () => React.ReactNode;
}) {
  return (
    <div className="border-b border-slate-800/60">
      <div className="flex items-center justify-between gap-3 bg-slate-950/30 px-3 py-2">
        <span
          className={`text-[10px] font-semibold tracking-wider uppercase ${accentClassName}`}
        >
          {label} ({movements.length})
        </span>
        <SubtotalBar label="" totals={totals} isEgg={isEgg} />
      </div>
      <div className="grid grid-cols-12 items-center gap-2 border-y border-slate-800 bg-slate-950/40 px-3 py-1.5">
        {renderHeaderColumns()}
      </div>
      <div className="divide-y divide-slate-800/60">
        {movements.map((mov) => {
          const isOtherBatch =
            mov.batchId != null && mov.batchId !== currentBatchId;
          return (
            <div
              key={`${mov.type}-${mov.id}`}
              className="grid grid-cols-12 items-center gap-2 px-3 py-1.5 text-sm"
            >
              {renderSaleColumns(mov, isOtherBatch)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function SubtotalBar({
  label,
  totals,
  isEgg,
  className,
}: {
  label: string;
  totals: TripGroup["totals"];
  isEgg: boolean;
  className?: string;
}) {
  return (
    <div
      className={`flex items-center justify-end gap-4 text-right text-xs ${className ?? ""}`}
    >
      {label && (
        <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
          {label}
        </span>
      )}
      <div>
        <p className="text-[10px] tracking-wider text-slate-500 uppercase">
          Ventas
        </p>
        <p className="font-mono font-semibold text-white">
          {totals.salesCount}
        </p>
      </div>
      <div>
        <p className="text-[10px] tracking-wider text-slate-500 uppercase">
          Total
        </p>
        <p className="font-mono font-semibold text-white">
          {formatMXN(totals.saleTotal)}
        </p>
      </div>
      {!isEgg && (
        <div>
          <p className="text-[10px] tracking-wider text-slate-500 uppercase">
            Aves
          </p>
          <p className="font-mono font-semibold text-white">
            {Math.round(totals.totalPieces).toLocaleString("es-MX")}
          </p>
        </div>
      )}
      <div>
        <p className="text-[10px] tracking-wider text-slate-500 uppercase">
          {isEgg ? "Piezas" : "Kg vendidos"}
        </p>
        {isEgg ? (
          <EggQuantityDisplay totalPieces={totals.totalPieces} />
        ) : (
          <p className="font-mono font-semibold text-white">
            {formatKg(totals.kgSold)}
          </p>
        )}
      </div>
      <div>
        <p className="text-[10px] tracking-wider text-slate-500 uppercase">
          Enviado
        </p>
        <p className="font-mono text-slate-300">{formatKg(totals.kgSent)}</p>
      </div>
    </div>
  );
}

function AdjustmentsSection({
  group,
  expanded,
  setExpanded,
  onEditMovement,
  unitType,
}: {
  group: TripGroup;
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  onEditMovement?: (mov: any) => void;
  unitType: TripsUnitType;
}) {
  const isEgg = unitType === "EGG";

  const totals = useMemo(
    () =>
      group.movements.reduce(
        (acc, m) => {
          acc.count += 1;
          acc.kg += Number(m.weight || 0);
          acc.quantity += Number(m.quantity || 0);
          return acc;
        },
        { count: 0, kg: 0, quantity: 0 },
      ),
    [group.movements],
  );

  const dates = useMemo(
    () =>
      group.movements
        .map((m) => m.date)
        .filter(Boolean)
        .sort(),
    [group.movements],
  );
  const mostRecent = dates[dates.length - 1];
  const oldest = dates[0];

  const reasonCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const m of group.movements) {
      const reason = m.reason ?? "Otra";
      map[reason] = (map[reason] || 0) + 1;
    }
    return map;
  }, [group.movements]);
  const reasonText = Object.entries(reasonCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([reason, count]) => `${count}× ${reason}`)
    .join(" · ");

  const renderQuantity = (qty: number) =>
    isEgg ? <EggQuantityDisplay totalPieces={qty} /> : <>{qty} aves</>;

  return (
    <div className="rounded-xl border border-red-900/40 bg-red-950/10">
      <div
        className="flex cursor-pointer items-center justify-between gap-3 p-3 transition hover:bg-red-950/20"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex flex-1 items-center gap-3">
          <span className="text-sm font-semibold text-red-300">
            Bajas / Ajustes ({totals.count})
          </span>
          {reasonText && (
            <span className="hidden truncate text-xs text-slate-500 md:inline">
              {reasonText}
            </span>
          )}
          {mostRecent && (
            <span className="hidden text-xs text-slate-500 lg:inline">
              ·{" "}
              {oldest && oldest !== mostRecent
                ? `${formatHumanDate(oldest, "short")} → ${formatHumanDate(mostRecent, "short")}`
                : formatHumanDate(mostRecent, "short")}
            </span>
          )}
        </div>

        <div className="flex items-center gap-4 text-right text-sm">
          <div>
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">
              {isEgg ? "Cantidad" : "Aves"}
            </p>
            <p className="font-mono font-semibold text-red-300">
              {isEgg ? (
                <EggQuantityDisplay totalPieces={totals.quantity} />
              ) : (
                `${totals.quantity.toFixed(0)}`
              )}
            </p>
          </div>
          <div>
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">
              KG
            </p>
            <p className="font-mono font-semibold text-red-300">
              {totals.kg.toFixed(2)} kg
            </p>
          </div>
          <div className="text-slate-500">
            {expanded ? <HiChevronUp size={20} /> : <HiChevronDown size={20} />}
          </div>
        </div>
      </div>
      {expanded && (
        <div className="border-t border-red-900/40 px-3 py-2 text-xs text-red-200/80">
          {group.movements.length === 0 ? (
            <p className="py-2 text-slate-500">No hay bajas registradas.</p>
          ) : (
            <div className="divide-y divide-red-900/30">
              {group.movements.map((m) => (
                <div
                  key={m.id}
                  className="flex items-center justify-between gap-2 py-2"
                >
                  <div className="flex-1">
                    <p className="font-medium text-white">
                      {m.reason ?? "Baja"}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      {formatHumanDate(m.date, "short")}
                    </p>
                  </div>
                  <div className="text-right text-sm">
                    {renderQuantity(Number(m.quantity ?? 0))}
                  </div>
                  <div className="text-right font-mono text-sm">
                    {formatKg(m.weight)}
                  </div>
                  {onEditMovement && (
                    <button
                      type="button"
                      onClick={() => onEditMovement(m)}
                      className="rounded bg-red-500/10 px-2 py-0.5 text-[11px] font-semibold text-red-400"
                    >
                      Editar
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function OrphanSalesSection({
  group,
  expanded,
  setExpanded,
  onEditMovement,
  renderSaleColumns,
}: {
  group: TripGroup;
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  onEditMovement?: (mov: any) => void;
  renderSaleColumns: (sale: any, isOtherBatch: boolean) => React.ReactNode;
}) {
  return (
    <Tooltip content="Ventas sin chofer, ruta o fecha. Asignales una para vincularlas a un despacho.">
      <div className="rounded-xl border border-slate-700/70 bg-slate-900/30">
        <div
          className="flex cursor-pointer items-center justify-between p-3 transition hover:bg-slate-800/40"
          onClick={() => setExpanded(!expanded)}
        >
          <div className="flex items-center gap-3">
            <span className="text-sm font-semibold text-slate-300">
              Ventas sin despacho ({group.movements.length})
            </span>
          </div>
          <div className="text-slate-500">
            {expanded ? <HiChevronUp size={20} /> : <HiChevronDown size={20} />}
          </div>
        </div>
        {expanded && (
          <div className="border-t border-slate-800">
            {group.movements.map((mov) => (
              <div
                key={`${mov.type}-${mov.id}`}
                className="grid grid-cols-12 items-center gap-2 px-3 py-2 text-sm"
              >
                {renderSaleColumns(mov, false)}
              </div>
            ))}
            {onEditMovement && group.movements.length > 0 && (
              <p className="px-3 pb-2 text-[11px] text-slate-500">
                Sugerencia: edita cada venta y asígnale un chofer + ruta + fecha
                para que se agrupe aquí.
              </p>
            )}
          </div>
        )}
      </div>
    </Tooltip>
  );
}

function PickupSalesSection({
  group,
  expanded,
  setExpanded,
  onEditMovement,
  renderSaleColumns,
  renderHeaderColumns,
  isEgg,
}: {
  group: TripGroup;
  expanded: boolean;
  setExpanded: (v: boolean) => void;
  onEditMovement?: (mov: any) => void;
  renderSaleColumns: (sale: any, isOtherBatch: boolean) => React.ReactNode;
  renderHeaderColumns: () => React.ReactNode;
  isEgg: boolean;
}) {
  return (
    <div className="rounded-xl border border-emerald-700/50 bg-emerald-950/20">
      <div
        className="flex cursor-pointer items-center justify-between gap-3 p-3 transition hover:bg-emerald-900/20"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-3">
          <HiTruck className="h-5 w-5 text-emerald-400" />
          <span className="text-sm font-semibold text-emerald-200">
            Recoge en CEDIS ({group.movements.length})
          </span>
        </div>
        <div className="flex items-center gap-4 text-right text-sm">
          <div>
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">
              Total
            </p>
            <p className="font-mono font-semibold text-white">
              {formatMXN(group.totals.saleTotal)}
            </p>
          </div>
          {!isEgg && (
            <div>
              <p className="text-[10px] tracking-wider text-slate-500 uppercase">
                Aves
              </p>
              <p className="font-mono font-semibold text-white">
                {Math.round(group.totals.totalPieces).toLocaleString("es-MX")}
              </p>
            </div>
          )}
          <div>
            <p className="text-[10px] tracking-wider text-slate-500 uppercase">
              {isEgg ? "Piezas" : "Kg vendidos"}
            </p>
            {isEgg ? (
              <EggQuantityDisplay totalPieces={group.totals.totalPieces} />
            ) : (
              <p className="font-mono font-semibold text-white">
                {formatKg(group.totals.kgSold)}
              </p>
            )}
          </div>
          <div className="text-slate-500">
            {expanded ? <HiChevronUp size={20} /> : <HiChevronDown size={20} />}
          </div>
        </div>
      </div>
      {expanded && (
        <div className="border-t border-emerald-900/40">
          <div className="grid grid-cols-12 items-center gap-2 border-b border-slate-800 bg-slate-950/40 px-3 py-1.5">
            {renderHeaderColumns()}
          </div>
          <div className="divide-y divide-slate-800/60">
            {group.movements.map((mov) => (
              <div
                key={`${mov.type}-${mov.id}`}
                className="grid grid-cols-12 items-center gap-2 px-3 py-1.5 text-sm"
              >
                {renderSaleColumns(mov, false)}
              </div>
            ))}
          </div>
          {onEditMovement && (
            <p className="px-3 pb-2 text-[11px] text-slate-500">
              Ventas sin chofer ni ruta: el cliente recogió en CEDIS.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface KgLoadedInputProps {
  inputRef: React.RefObject<HTMLInputElement | null>;
  value: string;
  saveState: SaveState;
  onChange: (next: string) => void;
  onCommit: () => void;
}

function KgLoadedInput({
  inputRef,
  value,
  saveState,
  onChange,
  onCommit,
}: KgLoadedInputProps) {
  const rightAdornment =
    saveState === "saving"
      ? () => <Spinner size="sm" />
      : saveState === "saved"
        ? () => <HiCheck className="h-4 w-4 text-green-400" />
        : saveState === "error"
          ? () => <HiExclamation className="h-4 w-4 text-red-400" />
          : undefined;

  return (
    <TextInput
      ref={inputRef}
      sizing="sm"
      type="number"
      step="0.001"
      min={0}
      placeholder="0.000"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      onBlur={onCommit}
      onKeyDown={(e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          (e.currentTarget as HTMLInputElement).blur();
        } else if (e.key === "Escape") {
          e.preventDefault();
          (e.currentTarget as HTMLInputElement).blur();
        }
      }}
      color={
        saveState === "error"
          ? "failure"
          : saveState === "saved"
            ? "success"
            : undefined
      }
      className="w-32 text-right font-mono"
      rightIcon={rightAdornment}
    />
  );
}
