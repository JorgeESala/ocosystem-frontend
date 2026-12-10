import { useEffect, useMemo, useRef, useState } from "react";
import {
  Alert,
  Badge,
  Button,
  Checkbox,
  Datepicker,
  Label,
  Modal,
  ModalBody,
  ModalHeader,
  Select,
  Spinner,
  TextInput,
} from "flowbite-react";
import { HiRefresh } from "react-icons/hi";
import { useDrivers } from "@/features/employee/api/employees.queries";
import {
  useGenerateRouteOrderSales,
  useRegenerateRouteOrderSales,
  useRouteOrderSaleCandidates,
} from "@/features/route-orders/api/routeOrders.queries";
import {
  roundMoney,
  toNumber,
} from "@/features/route-orders/utils/routeOrderCalc";
import type {
  GenerateRouteOrderSalesDTO,
  GenerateRouteOrderSalesResultDTO,
  RouteOrderSaleCandidateDTO,
} from "@/features/route-orders/types/routeOrder.types";
import { calculateEggUnits } from "@/utils/egg.utils";
import {
  splitLoadedWeight,
  type LoadedWeightSplitError,
} from "../utils/loadedWeightSplit";
import { formatHumanDate, toLocalDateString } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import type { BatchResponseDTO } from "../types.batch";

type UnitType = "EGG" | "LIVE_CHICKEN";

interface ActualValues {
  headCount: string;
  quantity: string;
  weight: string;
  kgSent: string;
  unitPrice: string;
  saleTotal: string;
  totalSource: "price" | "total";
  kgSentTouched: boolean;
  weightCalculated: boolean;
}

interface RouteGroup {
  orderId: number;
  routeId: number;
  routeName: string;
  driverId: number | null;
  driverName: string | null;
  tripId: number | null;
  salesRegenerationRequired: boolean;
  rows: RouteOrderSaleCandidateDTO[];
}

interface Props {
  batch: BatchResponseDTO;
  onClose: () => void;
}

const initialValues = (
  candidate: RouteOrderSaleCandidateDTO,
  unitType: UnitType,
): ActualValues => {
  const unitPrice = String(candidate.unitPrice ?? 0);
  const quantity = candidate.quantity != null ? String(candidate.quantity) : "";
  const weight = candidate.weight != null ? String(candidate.weight) : "";
  const total =
    unitType === "EGG"
      ? roundMoney(toNumber(quantity) * toNumber(unitPrice))
      : roundMoney(toNumber(weight) * toNumber(unitPrice));

  return {
    headCount: candidate.headCount != null ? String(candidate.headCount) : "",
    quantity,
    weight,
    kgSent: candidate.kgSent != null ? String(candidate.kgSent) : "",
    unitPrice,
    saleTotal: total.toFixed(2),
    totalSource: "price",
    kgSentTouched: toNumber(candidate.kgSent) > 0,
    weightCalculated: Boolean(
      candidate.alreadySold && candidate.existingSaleWeightCalculated,
    ),
  };
};

const lineTotal = (
  values: ActualValues | undefined,
  unitType: UnitType,
): number => {
  if (!values) return 0;
  if (values.totalSource === "total" && values.saleTotal.trim() !== "") {
    return roundMoney(toNumber(values.saleTotal));
  }
  if (unitType === "EGG") {
    return roundMoney(toNumber(values.quantity) * toNumber(values.unitPrice));
  }
  return roundMoney(toNumber(values.weight) * toNumber(values.unitPrice));
};

const formatInputMoney = (value: number): string =>
  roundMoney(value).toFixed(2);

const priceForInput = (value: number): string => {
  if (!Number.isFinite(value) || value <= 0) return "0";
  return String(Number(value.toFixed(4)));
};

const derivedUnitPrice = (values: ActualValues): number => {
  if (values.totalSource !== "total") return toNumber(values.unitPrice);
  const weight = toNumber(values.weight);
  if (values.saleTotal.trim() === "" || weight <= 0) {
    return toNumber(values.unitPrice);
  }
  return Number((toNumber(values.saleTotal) / weight).toFixed(10));
};

const effectiveKgSent = (values: ActualValues): number => {
  const kgSent = toNumber(values.kgSent);
  return kgSent > 0 ? kgSent : toNumber(values.weight);
};

const isKgSentMissing = (values: ActualValues): boolean =>
  toNumber(values.weight) > 0 && toNumber(values.kgSent) <= 0;

const eggHint = (cartons: string): string => {
  const totalPieces = toNumber(cartons) * 30;
  if (totalPieces <= 0) return "";
  const {
    boxes,
    cartons: cartonCount,
    pieces,
  } = calculateEggUnits(totalPieces);
  return `${boxes} cajas · ${cartonCount} casilleros · ${pieces} piezas`;
};

export const RouteOrderSalesModal: React.FC<Props> = ({ batch, onClose }) => {
  const unitType: UnitType =
    batch.type === "LIVE_CHICKEN" ? "LIVE_CHICKEN" : "EGG";
  const [date, setDate] = useState(toLocalDateString(new Date()));
  const [search, setSearch] = useState("");
  const [routeFilter, setRouteFilter] = useState("");
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [forced, setForced] = useState<Set<number>>(new Set());
  const [values, setValues] = useState<Record<number, ActualValues>>({});
  const [driverByOrder, setDriverByOrder] = useState<Record<number, number>>(
    {},
  );
  const [batchKgLoadedDrafts, setBatchKgLoadedDrafts] = useState<
    Record<number, string>
  >({});
  const [splitErrors, setSplitErrors] = useState<
    Record<number, LoadedWeightSplitError>
  >({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const submitErrorSource = useRef<"validation" | "server" | null>(null);
  const [result, setResult] = useState<GenerateRouteOrderSalesResultDTO | null>(
    null,
  );
  const [submittedLines, setSubmittedLines] = useState<
    GenerateRouteOrderSalesDTO["lines"] | null
  >(null);
  const initializedDateRef = useRef<string | null>(null);

  const clearSubmitError = () => {
    submitErrorSource.current = null;
    setSubmitError(null);
  };

  const showValidationError = (message: string) => {
    submitErrorSource.current = "validation";
    setSubmitError(message);
  };

  const showServerError = (message: string) => {
    submitErrorSource.current = "server";
    setSubmitError(message);
  };

  const {
    data: candidates = [],
    isLoading,
    isError,
    isSuccess,
    isFetching,
    refetch,
  } = useRouteOrderSaleCandidates(date, batch.id);
  const { data: drivers = [] } = useDrivers();
  const generateMutation = useGenerateRouteOrderSales();
  const regenerateMutation = useRegenerateRouteOrderSales();

  useEffect(() => {
    if (!isSuccess || initializedDateRef.current === date) return;
    initializedDateRef.current = date;
    setSelected(
      new Set(
        candidates
          .filter((candidate) => !candidate.alreadySold)
          .map((candidate) => candidate.lineId),
      ),
    );
    setValues(
      Object.fromEntries(
        candidates.map((candidate) => [
          candidate.lineId,
          initialValues(candidate, unitType),
        ]),
      ),
    );
    setForced(new Set());
    setDriverByOrder({});
    setBatchKgLoadedDrafts({});
    setSplitErrors({});
    submitErrorSource.current = null;
    setSubmitError(null);
    setResult(null);
    setSubmittedLines(null);
  }, [candidates, date, isSuccess, unitType]);

  useEffect(() => {
    if (submitErrorSource.current === "validation") {
      submitErrorSource.current = null;
      setSubmitError(null);
    }
  }, [values, driverByOrder, selected]);

  const routeOptions = useMemo(
    () =>
      Array.from(
        new Map(
          candidates.map((candidate) => [
            candidate.routeId,
            candidate.routeName,
          ]),
        ).entries(),
      ).sort((left, right) => left[1].localeCompare(right[1], "es")),
    [candidates],
  );

  const filteredCandidates = useMemo(() => {
    const term = search.trim().toLowerCase();
    return candidates.filter((candidate) => {
      if (routeFilter && String(candidate.routeId) !== routeFilter) {
        return false;
      }
      if (!term) return true;
      return [candidate.clientName, candidate.businessName, candidate.routeName]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [candidates, routeFilter, search]);

  const groups = useMemo(() => {
    const map = new Map<number, RouteGroup>();
    for (const candidate of filteredCandidates) {
      const group =
        map.get(candidate.orderId) ??
        ({
          orderId: candidate.orderId,
          routeId: candidate.routeId,
          routeName: candidate.routeName,
          driverId: candidate.driverId,
          driverName: candidate.driverName,
          tripId: candidate.tripId,
          salesRegenerationRequired: Boolean(
            candidate.salesRegenerationRequired,
          ),
          rows: [],
        } satisfies RouteGroup);
      group.salesRegenerationRequired =
        group.salesRegenerationRequired ||
        Boolean(candidate.salesRegenerationRequired);
      group.rows.push(candidate);
      map.set(candidate.orderId, group);
    }
    return Array.from(map.values());
  }, [filteredCandidates]);

  const selectedCandidates = useMemo(
    () => candidates.filter((candidate) => selected.has(candidate.lineId)),
    [candidates, selected],
  );

  const regenerationOrderIds = useMemo(
    () =>
      new Set(
        groups
          .filter((group) => group.salesRegenerationRequired)
          .map((group) => group.orderId),
      ),
    [groups],
  );

  const missingKgSentCandidates = useMemo(() => {
    if (unitType !== "LIVE_CHICKEN") return [];
    return candidates.filter((candidate) => {
      const willSubmit =
        selected.has(candidate.lineId) ||
        regenerationOrderIds.has(candidate.orderId);
      if (!willSubmit) return false;
      const current =
        values[candidate.lineId] ?? initialValues(candidate, unitType);
      return isKgSentMissing(current);
    });
  }, [candidates, regenerationOrderIds, selected, unitType, values]);

  const existingSaleWeightForGroup = (group: RouteGroup): number => {
    const batchExisting = group.rows[0]?.existingBatchSaleWeight;
    if (batchExisting != null) return toNumber(batchExisting);
    return group.rows.reduce((sum, candidate) => {
      if (!candidate.alreadySold) return sum;
      if (candidate.existingSaleBatchId !== batch.id) return sum;
      return sum + toNumber(candidate.existingSaleWeight);
    }, 0);
  };

  const defaultBatchKgLoaded = (group: RouteGroup): string => {
    const existing = existingSaleWeightForGroup(group);
    const first = group.rows[0];
    const source = toNumber(first?.batchKgLoaded);
    const total = toNumber(first?.tripTotalKgLoaded);
    const countedSource =
      source > 0 ? source : first?.tripBatchCount === 1 ? total : 0;
    if (group.salesRegenerationRequired) {
      return countedSource > 0 ? String(countedSource) : "";
    }
    if (existing > 0) return "";
    return countedSource > 0 ? String(countedSource) : "";
  };

  const batchKgLoadedFor = (group: RouteGroup): string =>
    batchKgLoadedDrafts[group.orderId] ?? defaultBatchKgLoaded(group);

  const setBatchKgLoadedDraft = (orderId: number, value: string) => {
    setBatchKgLoadedDrafts((previous) => ({ ...previous, [orderId]: value }));
    setSplitErrors((previous) => ({ ...previous, [orderId]: null }));
  };

  const distributeGroup = (group: RouteGroup, totalOverride?: number) => {
    const total = totalOverride ?? toNumber(batchKgLoadedFor(group));
    const rowsToSplit = group.salesRegenerationRequired
      ? candidates.filter((candidate) => candidate.orderId === group.orderId)
      : candidates.filter(
          (candidate) =>
            candidate.orderId === group.orderId &&
            selected.has(candidate.lineId),
        );
    const lines = rowsToSplit.map((candidate) => {
      const current =
        values[candidate.lineId] ?? initialValues(candidate, unitType);
      return {
        lineId: candidate.lineId,
        headCount: toNumber(candidate.headCount),
        manualWeight: current.weightCalculated ? 0 : toNumber(current.weight),
      };
    });
    const split = splitLoadedWeight(total, lines);
    setSplitErrors((previous) => ({
      ...previous,
      [group.orderId]: split.error,
    }));
    if (split.error || split.allocations.length === 0) return;

    const byLine = new Map(
      split.allocations.map((allocation) => [
        allocation.lineId,
        allocation.weight,
      ]),
    );
    setValues((previous) => {
      const next = { ...previous };
      for (const candidate of rowsToSplit) {
        const weight = byLine.get(candidate.lineId);
        if (weight == null) continue;
        const current =
          next[candidate.lineId] ?? initialValues(candidate, unitType);
        const patch: Partial<ActualValues> = {
          weight: String(weight),
          weightCalculated: true,
          ...(current.kgSentTouched ? {} : { kgSent: String(weight) }),
        };
        if (
          current.totalSource === "total" &&
          current.saleTotal.trim() !== ""
        ) {
          patch.unitPrice =
            weight > 0
              ? priceForInput(toNumber(current.saleTotal) / weight)
              : "0";
        } else {
          patch.saleTotal = formatInputMoney(
            weight * toNumber(current.unitPrice),
          );
          patch.totalSource = "price";
        }
        next[candidate.lineId] = { ...current, ...patch };
      }
      return next;
    });
  };

  const batchKgLoadedForOrder = (orderId: number): number | null => {
    const orderCandidates = candidates.filter(
      (candidate) => candidate.orderId === orderId,
    );
    if (orderCandidates.length === 0) return null;
    const group: RouteGroup = {
      orderId,
      routeId: orderCandidates[0].routeId,
      routeName: orderCandidates[0].routeName,
      driverId: orderCandidates[0].driverId,
      driverName: orderCandidates[0].driverName,
      tripId: orderCandidates[0].tripId,
      salesRegenerationRequired: orderCandidates.some(
        (candidate) => candidate.salesRegenerationRequired,
      ),
      rows: orderCandidates,
    };
    const value = toNumber(batchKgLoadedFor(group));
    return value > 0 ? value : null;
  };

  const calculatedCandidates = candidates.filter((candidate) => {
    const willSubmit =
      selected.has(candidate.lineId) ||
      regenerationOrderIds.has(candidate.orderId);
    if (!willSubmit) return false;
    const current =
      values[candidate.lineId] ?? initialValues(candidate, unitType);
    return current.weightCalculated;
  });

  const selectedTotal = useMemo(
    () =>
      selectedCandidates.reduce(
        (sum, candidate) =>
          sum +
          lineTotal(
            values[candidate.lineId] ?? initialValues(candidate, unitType),
            unitType,
          ),
        0,
      ),
    [selectedCandidates, unitType, values],
  );

  const selectedHeads = useMemo(
    () =>
      selectedCandidates.reduce(
        (sum, candidate) =>
          sum +
          toNumber(values[candidate.lineId]?.headCount ?? candidate.headCount),
        0,
      ),
    [selectedCandidates, values],
  );

  const selectedWeight = useMemo(
    () =>
      selectedCandidates.reduce(
        (sum, candidate) =>
          sum + toNumber(values[candidate.lineId]?.weight ?? candidate.weight),
        0,
      ),
    [selectedCandidates, values],
  );

  const selectedKgSent = useMemo(
    () =>
      selectedCandidates.reduce((sum, candidate) => {
        const current =
          values[candidate.lineId] ?? initialValues(candidate, unitType);
        return sum + effectiveKgSent(current);
      }, 0),
    [selectedCandidates, unitType, values],
  );

  const orderHeads = useMemo(
    () =>
      filteredCandidates.reduce(
        (sum, candidate) =>
          sum +
          toNumber(
            unitType === "EGG" ? candidate.quantity : candidate.headCount,
          ),
        0,
      ),
    [filteredCandidates, unitType],
  );

  const resultTotals = useMemo(() => {
    if (!submittedLines) return null;
    const skipped = new Set(result?.skippedLineIds ?? []);
    const regenerationOrders = new Set(
      result?.regenerationRequiredOrderIds ?? [],
    );
    const included = submittedLines.filter(
      (line) =>
        !skipped.has(line.lineId) && !regenerationOrders.has(line.orderId),
    );
    return {
      heads: included.reduce((sum, line) => sum + toNumber(line.headCount), 0),
      weight: included.reduce((sum, line) => sum + toNumber(line.weight), 0),
      kgSent: included.reduce((sum, line) => sum + toNumber(line.kgSent), 0),
    };
  }, [result, submittedLines]);

  const availableAves = Number(batch.remainingQuantity || 0);
  const exceedsAvailability =
    unitType === "LIVE_CHICKEN" && selectedHeads > availableAves;

  const selectable = (candidate: RouteOrderSaleCandidateDTO) =>
    !candidate.alreadySold || forced.has(candidate.lineId);

  const setLineValue = (lineId: number, patch: Partial<ActualValues>) => {
    setValues((previous) => ({
      ...previous,
      [lineId]: {
        ...(previous[lineId] ?? {
          headCount: "",
          quantity: "",
          weight: "",
          kgSent: "",
          unitPrice: "0",
          saleTotal: "",
          totalSource: "price",
          kgSentTouched: false,
          weightCalculated: false,
        }),
        ...patch,
      },
    }));
  };

  const handlePriceChange = (
    lineId: number,
    current: ActualValues,
    value: string,
  ) => {
    const quantity = unitType === "EGG" ? current.quantity : current.weight;
    setLineValue(lineId, {
      unitPrice: value,
      saleTotal: formatInputMoney(toNumber(quantity) * toNumber(value)),
      totalSource: "price",
    });
  };

  const handleLiveChickenWeightChange = (
    lineId: number,
    current: ActualValues,
    value: string,
  ) => {
    const weight = toNumber(value);
    const patch: Partial<ActualValues> = {
      weight: value,
      weightCalculated: false,
      ...(current.kgSentTouched ? {} : { kgSent: value }),
    };
    setSplitErrors({});

    if (current.totalSource === "total" && current.saleTotal.trim() !== "") {
      patch.unitPrice =
        weight > 0 ? priceForInput(toNumber(current.saleTotal) / weight) : "0";
    } else {
      patch.saleTotal = formatInputMoney(weight * toNumber(current.unitPrice));
      patch.totalSource = "price";
    }

    setLineValue(lineId, patch);
  };

  const handleLiveChickenTotalChange = (
    lineId: number,
    current: ActualValues,
    value: string,
  ) => {
    const weight = toNumber(current.weight);
    setLineValue(lineId, {
      saleTotal: value,
      unitPrice:
        weight > 0 && value.trim() !== ""
          ? priceForInput(toNumber(value) / weight)
          : current.unitPrice,
      totalSource: "total",
    });
  };

  const toggleSelected = (lineId: number) => {
    setSelected((previous) => {
      const next = new Set(previous);
      if (next.has(lineId)) next.delete(lineId);
      else next.add(lineId);
      return next;
    });
  };

  const toggleForced = (candidate: RouteOrderSaleCandidateDTO) => {
    setForced((previous) => {
      const next = new Set(previous);
      if (next.has(candidate.lineId)) {
        next.delete(candidate.lineId);
        setSelected((current) => {
          const updated = new Set(current);
          updated.delete(candidate.lineId);
          return updated;
        });
      } else {
        next.add(candidate.lineId);
        setSelected((current) => {
          const updated = new Set(current);
          updated.add(candidate.lineId);
          return updated;
        });
      }
      return next;
    });
  };

  const selectAllVisible = () => {
    setSelected(
      new Set(
        filteredCandidates
          .filter(selectable)
          .map((candidate) => candidate.lineId),
      ),
    );
  };

  const clearAll = () => setSelected(new Set());

  const applySoldKilosAsSent = () => {
    setValues((previous) => {
      const next = { ...previous };
      for (const candidate of missingKgSentCandidates) {
        const current =
          next[candidate.lineId] ?? initialValues(candidate, unitType);
        next[candidate.lineId] = {
          ...current,
          kgSent: current.weight,
          kgSentTouched: false,
        };
      }
      return next;
    });
  };

  const groupDriverId = (group: RouteGroup): number | null =>
    group.driverId ?? driverByOrder[group.orderId] ?? null;

  const selectGroup = (group: RouteGroup, checked: boolean) => {
    setSelected((previous) => {
      const next = new Set(previous);
      for (const candidate of group.rows.filter(selectable)) {
        if (checked) next.add(candidate.lineId);
        else next.delete(candidate.lineId);
      }
      return next;
    });
  };

  const groupIsFullySelected = (group: RouteGroup): boolean => {
    const rows = group.rows.filter(selectable);
    return rows.length > 0 && rows.every((row) => selected.has(row.lineId));
  };

  const groupTotals = (group: RouteGroup) => {
    const isEgg = unitType === "EGG";
    const orderHeads = group.rows.reduce(
      (sum, row) => sum + toNumber(isEgg ? row.quantity : row.headCount),
      0,
    );
    let selectedHeads = 0;
    let selectedWeight = 0;
    let selectedKgSent = 0;
    let selectedAmount = 0;
    for (const row of group.rows) {
      if (!selected.has(row.lineId)) continue;
      const current = values[row.lineId] ?? initialValues(row, unitType);
      selectedHeads += toNumber(isEgg ? current.quantity : current.headCount);
      selectedWeight += toNumber(current.weight);
      selectedKgSent += effectiveKgSent(current);
      selectedAmount += lineTotal(current, unitType);
    }
    return {
      orderHeads,
      selectedHeads,
      selectedWeight,
      selectedKgSent,
      selectedAmount,
    };
  };

  const buildLines = (
    candidates: RouteOrderSaleCandidateDTO[],
  ): GenerateRouteOrderSalesDTO["lines"] | null => {
    const lines: GenerateRouteOrderSalesDTO["lines"] = [];
    for (const candidate of candidates) {
      const current =
        values[candidate.lineId] ?? initialValues(candidate, unitType);
      const driverId = candidate.driverId ?? driverByOrder[candidate.orderId];
      if (!driverId) {
        showValidationError(
          `Selecciona un chofer para la ruta ${candidate.routeName}.`,
        );
        return null;
      }

      if (unitType === "EGG") {
        if (toNumber(current.quantity) <= 0) {
          showValidationError(
            `Captura los casilleros de ${candidate.clientName}.`,
          );
          return null;
        }
        lines.push({
          orderId: candidate.orderId,
          lineId: candidate.lineId,
          driverId,
          force: forced.has(candidate.lineId),
          quantity: toNumber(current.quantity),
          unitPrice: toNumber(current.unitPrice),
        });
      } else {
        if (toNumber(current.headCount) <= 0) {
          showValidationError(
            `Captura las cabezas de ${candidate.clientName}.`,
          );
          return null;
        }
        if (toNumber(current.weight) <= 0) {
          showValidationError(
            `Captura los kilos vendidos de ${candidate.clientName}.`,
          );
          return null;
        }
        lines.push({
          orderId: candidate.orderId,
          lineId: candidate.lineId,
          driverId,
          force: forced.has(candidate.lineId),
          headCount: toNumber(current.headCount),
          weight: toNumber(current.weight),
          kgSent: effectiveKgSent(current),
          batchKgLoaded: batchKgLoadedForOrder(candidate.orderId) ?? undefined,
          weightCalculated: current.weightCalculated,
          unitPrice: derivedUnitPrice(current),
        });
      }
    }
    return lines;
  };

  const onSubmit = () => {
    clearSubmitError();
    if (selectedCandidates.length === 0) {
      showValidationError("Selecciona al menos un cliente.");
      return;
    }

    const lines = buildLines(selectedCandidates);
    if (!lines) return;

    setSubmittedLines(lines);
    setResult(null);

    generateMutation.mutate(
      { batchId: batch.id, date, lines },
      {
        onSuccess: (response) => setResult(response),
        onError: (error: unknown) =>
          showServerError(
            error instanceof Error
              ? error.message
              : "No se pudieron generar las ventas",
          ),
      },
    );
  };

  const onRegenerate = (group: RouteGroup) => {
    clearSubmitError();
    const orderCandidates = candidates.filter(
      (candidate) => candidate.orderId === group.orderId,
    );
    const lines = buildLines(orderCandidates);
    if (!lines) return;
    if (lines.length === 0) {
      showValidationError("El pedido no tiene clientes para regenerar.");
      return;
    }

    setSubmittedLines(lines);
    setResult(null);

    regenerateMutation.mutate(
      {
        orderId: group.orderId,
        payload: { batchId: batch.id, date, lines },
      },
      {
        onSuccess: (response) => setResult(response),
        onError: (error: unknown) =>
          showServerError(
            error instanceof Error
              ? error.message
              : "No se pudieron regenerar las ventas",
          ),
      },
    );
  };

  return (
    <Modal show={true} onClose={onClose} size="7xl">
      <ModalHeader className="border-b border-gray-700 bg-gray-800 text-white">
        Generar ventas del pedido · Remesa #{batch.id}
      </ModalHeader>
      <ModalBody className="bg-gray-800">
        <div className="space-y-4">
          <div className="flex flex-wrap items-end gap-3 rounded-xl border border-gray-700 bg-gray-900/40 p-3">
            <div>
              <Label className="mb-1 block text-xs">Fecha de venta</Label>
              <Datepicker
                language="es-MX"
                value={new Date(`${date}T12:00:00`)}
                onChange={(next) => {
                  if (next) setDate(toLocalDateString(next));
                }}
              />
            </div>
            <div className="min-w-[180px] flex-1">
              <Label className="mb-1 block text-xs">Buscar cliente</Label>
              <TextInput
                sizing="sm"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Cliente, negocio o ruta..."
              />
            </div>
            <div className="min-w-[180px]">
              <Label className="mb-1 block text-xs">Ruta</Label>
              <Select
                sizing="sm"
                value={routeFilter}
                onChange={(event) => setRouteFilter(event.target.value)}
              >
                <option value="">Todas las rutas</option>
                {routeOptions.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </Select>
            </div>
            <Button
              size="xs"
              color="gray"
              onClick={() => refetch()}
              disabled={isFetching}
            >
              <HiRefresh className="mr-1 h-4 w-4" />
              {isFetching ? "Actualizando..." : "Actualizar"}
            </Button>
            <div className="ml-auto flex items-center gap-2">
              <Button size="xs" color="light" onClick={selectAllVisible}>
                Seleccionar visibles
              </Button>
              <Button size="xs" color="gray" onClick={clearAll}>
                Quitar todos
              </Button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-gray-300">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
              <span>
                Seleccionados: <strong>{selectedCandidates.length}</strong>{" "}
                clientes · Total: <strong>{formatMXN(selectedTotal)}</strong>
              </span>
              {unitType === "LIVE_CHICKEN" && (
                <span className="text-xs text-gray-400">
                  Aves seleccionadas:{" "}
                  <strong data-testid="selected-aves">
                    {selectedHeads.toLocaleString("es-MX")}
                  </strong>
                  {" · "}Kg vendidos:{" "}
                  <strong data-testid="selected-kg">
                    {selectedWeight.toFixed(2)}
                  </strong>
                  {" · "}Kg enviados:{" "}
                  <strong data-testid="selected-kg-sent">
                    {selectedKgSent.toFixed(2)}
                  </strong>
                </span>
              )}
            </div>
            <span className="text-xs text-gray-500">
              Pedido: {orderHeads.toLocaleString("es-MX")}{" "}
              {unitType === "EGG" ? "casilleros" : "aves"} ·{" "}
              {formatHumanDate(date, "long")} · {batch.supplierName}
            </span>
          </div>

          {unitType === "LIVE_CHICKEN" && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-md bg-gray-900/50 px-3 py-2 text-xs text-gray-300">
              <span>
                Disponible en remesa:{" "}
                <strong data-testid="batch-available-aves">
                  {availableAves.toLocaleString("es-MX")} aves
                </strong>
              </span>
              {exceedsAvailability && (
                <span className="font-medium text-amber-300">
                  La selección supera la disponibilidad de la remesa por{" "}
                  {(selectedHeads - availableAves).toLocaleString("es-MX")}{" "}
                  aves.
                </span>
              )}
            </div>
          )}

          {groups.some((group) => group.salesRegenerationRequired) && (
            <Alert color="warning">
              Hay pedidos con cambios pendientes. Sus ventas ya generadas no se
              actualizarán hasta que uses <strong>Regenerar ventas</strong>.
              {unitType === "LIVE_CHICKEN"
                ? " Verifica los kilos vendidos y enviados antes de regenerar."
                : ""}
            </Alert>
          )}

          {isLoading ? (
            <div className="flex justify-center py-10">
              <Spinner size="xl" />
            </div>
          ) : isError ? (
            <Alert color="failure">
              No se pudieron cargar los pedidos del día.
            </Alert>
          ) : filteredCandidates.length === 0 ? (
            <Alert color="warning">
              No hay pedidos con clientes para esta fecha y ruta.
            </Alert>
          ) : (
            <div className="max-h-[55vh] space-y-3 overflow-y-auto pr-1">
              <div className="sticky top-0 z-10 grid grid-cols-12 gap-2 border-b border-gray-700 bg-gray-800 px-3 py-2 text-[10px] tracking-wider text-gray-500 uppercase">
                <div className="col-span-5" title="Cliente del pedido.">
                  Cliente
                </div>
                <div
                  className="col-span-1 text-right"
                  title={
                    unitType === "EGG"
                      ? "Casilleros capturados en el pedido del cliente."
                      : "Aves capturadas en el pedido del cliente."
                  }
                >
                  {unitType === "EGG" ? "Pedido (cas.)" : "Pedido (aves)"}
                </div>
                {unitType === "EGG" ? (
                  <>
                    <div
                      className="col-span-2 text-center"
                      title="Casilleros que se venderán."
                    >
                      Casilleros
                    </div>
                    <div
                      className="col-span-1 text-center"
                      title="Precio por casillero."
                    >
                      Precio
                    </div>
                    <div
                      className="col-span-2 text-right"
                      title="Total calculado."
                    >
                      Total
                    </div>
                  </>
                ) : (
                  <>
                    <div
                      className="col-span-1 text-center"
                      title="Aves que se descontarán de esta remesa."
                    >
                      Aves a vender
                    </div>
                    <div
                      className="col-span-1 text-center"
                      title="Peso real vendido al cliente."
                    >
                      Kg vendidos
                    </div>
                    <div
                      className="col-span-1 text-center"
                      title="Peso registrado a la salida de la báscula."
                    >
                      Kg enviados
                    </div>
                    <div
                      className="col-span-1 text-center"
                      title="Precio por kilogramo."
                    >
                      Precio/kg
                    </div>
                    <div
                      className="col-span-1 text-right"
                      title="Total calculado."
                    >
                      Total
                    </div>
                  </>
                )}
                <div className="col-span-1" />
              </div>
              {groups.map((group) => (
                <div
                  key={group.orderId}
                  className="overflow-hidden rounded-xl border border-gray-700 bg-gray-900/40"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-700 bg-gray-800/70 px-3 py-2">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        checked={groupIsFullySelected(group)}
                        onChange={(event) =>
                          selectGroup(group, event.target.checked)
                        }
                      />
                      <div>
                        <p className="text-sm font-semibold text-white">
                          {group.routeName}
                        </p>
                        <p className="text-[11px] text-gray-400">
                          {group.driverName ??
                            (groupDriverId(group)
                              ? drivers.find(
                                  (driver) =>
                                    driver.id === groupDriverId(group),
                                )?.name
                              : "Sin chofer")}
                          {group.tripId ? ` · Viaje #${group.tripId}` : ""}
                        </p>
                        <p
                          className="mt-0.5 text-[11px] text-gray-500"
                          data-testid={`group-totals-${group.orderId}`}
                        >
                          Pedido:{" "}
                          {groupTotals(group).orderHeads.toLocaleString(
                            "es-MX",
                          )}{" "}
                          {unitType === "EGG" ? "casilleros" : "aves"} ·
                          Seleccionado:{" "}
                          {groupTotals(group).selectedHeads.toLocaleString(
                            "es-MX",
                          )}{" "}
                          {unitType === "EGG" ? "casilleros" : "aves"}
                          {unitType === "LIVE_CHICKEN" && (
                            <>
                              {" · "}
                              {groupTotals(group).selectedWeight.toFixed(2)} kg
                              vend. ·{" "}
                              {groupTotals(group).selectedKgSent.toFixed(2)} kg
                              env.
                            </>
                          )}
                          {" · "}
                          {formatMXN(groupTotals(group).selectedAmount)}
                        </p>
                      </div>
                    </div>
                    {group.driverId == null && (
                      <div className="flex items-center gap-2">
                        <Label className="text-xs text-gray-400">Chofer</Label>
                        <Select
                          sizing="sm"
                          value={driverByOrder[group.orderId] ?? ""}
                          onChange={(event) =>
                            setDriverByOrder((previous) => ({
                              ...previous,
                              [group.orderId]: Number(event.target.value),
                            }))
                          }
                        >
                          <option value="">Seleccionar...</option>
                          {drivers.map((driver) => (
                            <option key={driver.id} value={driver.id}>
                              {driver.name}
                            </option>
                          ))}
                        </Select>
                      </div>
                    )}
                    {group.salesRegenerationRequired && (
                      <Button
                        size="xs"
                        color="yellow"
                        onClick={() => onRegenerate(group)}
                        disabled={regenerateMutation.isPending}
                      >
                        {regenerateMutation.isPending
                          ? "Regenerando..."
                          : "Regenerar ventas"}
                      </Button>
                    )}
                  </div>

                  {unitType === "LIVE_CHICKEN" && (
                    <div className="flex flex-wrap items-center gap-2 border-b border-gray-700 bg-gray-900/60 px-3 py-2">
                      <Label className="text-xs text-gray-400">
                        {group.salesRegenerationRequired
                          ? "Kg cargados totales de esta remesa"
                          : "Kg cargados de esta remesa"}
                      </Label>
                      <TextInput
                        sizing="sm"
                        type="number"
                        min="0"
                        step="0.001"
                        value={batchKgLoadedFor(group)}
                        data-testid={`batch-kg-loaded-${group.orderId}`}
                        onChange={(event) => {
                          setBatchKgLoadedDraft(
                            group.orderId,
                            event.target.value,
                          );
                          const total = toNumber(event.target.value);
                          if (total > 0) distributeGroup(group, total);
                        }}
                        className="w-28 text-right"
                      />
                      <Button
                        size="xs"
                        color="light"
                        onClick={() => distributeGroup(group)}
                        disabled={toNumber(batchKgLoadedFor(group)) <= 0}
                      >
                        Distribuir
                      </Button>
                      {existingSaleWeightForGroup(group) > 0 &&
                        (group.salesRegenerationRequired ? (
                          <span className="text-[11px] text-amber-300">
                            Ya hay{" "}
                            {existingSaleWeightForGroup(group).toFixed(2)} kg
                            registrados. Al regenerar, este total reemplaza el
                            registrado. Usa Distribuir para repartirlo.
                          </span>
                        ) : (
                          <span className="text-[11px] text-amber-300">
                            Ya hay{" "}
                            {existingSaleWeightForGroup(group).toFixed(2)} kg
                            registrados para esta remesa en este viaje. Se
                            sumarán a este total.
                          </span>
                        ))}
                      {!group.salesRegenerationRequired &&
                        existingSaleWeightForGroup(group) > 0 &&
                        toNumber(batchKgLoadedFor(group)) > 0 && (
                          <span className="text-[11px] text-gray-400">
                            Total del lote:{" "}
                            {(
                              existingSaleWeightForGroup(group) +
                              toNumber(batchKgLoadedFor(group))
                            ).toFixed(2)}{" "}
                            kg
                          </span>
                        )}
                      {splitErrors[group.orderId] ===
                        "manual_exceeds_total" && (
                        <span className="text-[11px] text-red-300">
                          Los kilos vendidos capturados superan los kilos
                          cargados.
                        </span>
                      )}
                      {splitErrors[group.orderId] === "no_heads" && (
                        <span className="text-[11px] text-red-300">
                          No hay clientes sin kilos vendidos para repartir el
                          total.
                        </span>
                      )}
                    </div>
                  )}

                  <div className="divide-y divide-gray-800">
                    {group.rows.map((candidate) => {
                      const current =
                        values[candidate.lineId] ??
                        initialValues(candidate, unitType);
                      const disabled = !selectable(candidate);
                      const total = lineTotal(current, unitType);
                      const willSubmit =
                        selected.has(candidate.lineId) ||
                        regenerationOrderIds.has(candidate.orderId);
                      const missingKgSent =
                        !result && willSubmit && isKgSentMissing(current);
                      return (
                        <div
                          key={candidate.lineId}
                          className={`grid grid-cols-12 items-center gap-2 px-3 py-2 ${
                            disabled ? "opacity-60" : ""
                          }`}
                        >
                          <div className="col-span-1">
                            <Checkbox
                              checked={selected.has(candidate.lineId)}
                              disabled={disabled}
                              data-testid={`select-${candidate.lineId}`}
                              onChange={() => toggleSelected(candidate.lineId)}
                            />
                          </div>
                          <div className="col-span-4 min-w-0">
                            <p className="truncate text-sm font-medium text-white">
                              {candidate.clientName}
                            </p>
                            <p className="truncate text-[11px] text-gray-500">
                              {candidate.businessName || "—"}
                              {candidate.businessName && candidate.localityName
                                ? " · "
                                : ""}
                              {candidate.localityName || ""}
                            </p>
                            <div className="mt-1 flex flex-wrap gap-1">
                              {candidate.isInternalBranch && (
                                <Badge color="info" size="xs">
                                  Sucursal
                                </Badge>
                              )}
                              {candidate.isInternalClient &&
                                !candidate.isInternalBranch && (
                                  <Badge color="success" size="xs">
                                    Cliente interno
                                  </Badge>
                                )}
                              {candidate.alreadySold && (
                                <Badge color="warning" size="xs">
                                  Ya vendido
                                </Badge>
                              )}
                              {current.weightCalculated && willSubmit && (
                                <Badge color="warning" size="xs">
                                  Peso calculado
                                </Badge>
                              )}
                              {forced.has(candidate.lineId) && (
                                <Badge color="purple" size="xs">
                                  Forzada
                                </Badge>
                              )}
                            </div>
                          </div>

                          {unitType === "EGG" ? (
                            <>
                              <div className="col-span-1 text-right text-xs text-gray-400">
                                {candidate.quantity ?? 0}
                              </div>
                              <div className="col-span-2">
                                <TextInput
                                  sizing="sm"
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={current.quantity}
                                  data-testid={`cartons-${candidate.lineId}`}
                                  onChange={(event) =>
                                    setLineValue(candidate.lineId, {
                                      quantity: event.target.value,
                                    })
                                  }
                                />
                                <p className="mt-0.5 text-[9px] text-gray-500">
                                  {eggHint(current.quantity)}
                                </p>
                              </div>
                              <div className="col-span-1">
                                <TextInput
                                  sizing="sm"
                                  type="number"
                                  min="0"
                                  step="0.0001"
                                  value={current.unitPrice}
                                  data-testid={`price-${candidate.lineId}`}
                                  onChange={(event) =>
                                    handlePriceChange(
                                      candidate.lineId,
                                      current,
                                      event.target.value,
                                    )
                                  }
                                />
                              </div>
                              <div className="col-span-2 text-right font-mono text-xs text-white">
                                {formatMXN(total)}
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="col-span-1 text-right text-xs text-gray-400">
                                {candidate.headCount ?? 0}
                              </div>
                              <div className="col-span-1">
                                <TextInput
                                  sizing="sm"
                                  type="number"
                                  min="0"
                                  step="1"
                                  value={current.headCount}
                                  data-testid={`heads-${candidate.lineId}`}
                                  onChange={(event) =>
                                    setLineValue(candidate.lineId, {
                                      headCount: event.target.value,
                                    })
                                  }
                                />
                              </div>
                              <div className="col-span-1">
                                <TextInput
                                  sizing="sm"
                                  type="number"
                                  min="0"
                                  step="0.001"
                                  value={current.weight}
                                  data-testid={`kg-${candidate.lineId}`}
                                  onChange={(event) =>
                                    handleLiveChickenWeightChange(
                                      candidate.lineId,
                                      current,
                                      event.target.value,
                                    )
                                  }
                                />
                              </div>
                              <div className="col-span-1">
                                <TextInput
                                  sizing="sm"
                                  type="number"
                                  min="0"
                                  step="0.001"
                                  value={current.kgSent}
                                  data-testid={`kg-sent-${candidate.lineId}`}
                                  className={
                                    missingKgSent
                                      ? "ring-1 ring-amber-500"
                                      : undefined
                                  }
                                  title={
                                    missingKgSent
                                      ? "Sin kilos enviados: se usarán los kilos vendidos"
                                      : undefined
                                  }
                                  onChange={(event) =>
                                    setLineValue(candidate.lineId, {
                                      kgSent: event.target.value,
                                      kgSentTouched:
                                        event.target.value.trim() !== "",
                                    })
                                  }
                                />
                              </div>
                              <div className="col-span-1">
                                <TextInput
                                  sizing="sm"
                                  type="number"
                                  min="0"
                                  step="0.0001"
                                  value={current.unitPrice}
                                  data-testid={`price-${candidate.lineId}`}
                                  onChange={(event) =>
                                    handlePriceChange(
                                      candidate.lineId,
                                      current,
                                      event.target.value,
                                    )
                                  }
                                />
                              </div>
                              <div className="col-span-1">
                                <TextInput
                                  sizing="sm"
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  value={current.saleTotal}
                                  data-testid={`total-${candidate.lineId}`}
                                  onChange={(event) =>
                                    handleLiveChickenTotalChange(
                                      candidate.lineId,
                                      current,
                                      event.target.value,
                                    )
                                  }
                                  className="w-full text-right tabular-nums"
                                />
                              </div>
                            </>
                          )}

                          <div className="col-span-1 text-right">
                            {candidate.alreadySold && (
                              <button
                                type="button"
                                onClick={() => toggleForced(candidate)}
                                className="rounded bg-amber-500/10 px-2 py-0.5 text-[10px] font-semibold text-amber-300 hover:bg-amber-500/20"
                              >
                                {forced.has(candidate.lineId)
                                  ? "Quitar"
                                  : "Agregar otra"}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="sticky bottom-0 z-20 -mx-6 space-y-3 border-t border-gray-700 bg-gray-800 px-6 pt-4 pb-6">
            {!result && calculatedCandidates.length > 0 && (
              <Alert color="warning">
                {calculatedCandidates.length} venta
                {calculatedCandidates.length === 1 ? "" : "s"}{" "}
                {calculatedCandidates.length === 1 ? "usará" : "usarán"} el peso
                calculado. Revisa las ventas marcadas con «Peso calculado».
              </Alert>
            )}

            {!result && missingKgSentCandidates.length > 0 && (
              <Alert color="warning">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span>
                    Faltan kilos enviados en {missingKgSentCandidates.length}{" "}
                    cliente{missingKgSentCandidates.length === 1 ? "" : "s"}. Se
                    usarán los kilos vendidos.
                  </span>
                  <Button
                    size="xs"
                    color="warning"
                    onClick={applySoldKilosAsSent}
                  >
                    Usar kilos vendidos
                  </Button>
                </div>
              </Alert>
            )}

            {result && (
              <Alert
                color={
                  result.skippedCount > 0 ||
                  (result.regenerationRequiredOrderIds?.length ?? 0) > 0
                    ? "warning"
                    : "success"
                }
              >
                Se generaron {result.createdCount} venta
                {result.createdCount === 1 ? "" : "s"}
                {(result.updatedCount ?? 0) > 0
                  ? ` y se actualizaron ${result.updatedCount}`
                  : ""}{" "}
                por {formatMXN(result.totalAmount)}.
                {unitType === "LIVE_CHICKEN" && resultTotals && (
                  <span className="mt-1 block">
                    <span data-testid="result-aves">
                      {resultTotals.heads.toLocaleString("es-MX")} aves
                    </span>
                    {" · "}
                    <span data-testid="result-kg">
                      {resultTotals.weight.toFixed(2)} kg
                    </span>
                    {" · "}
                    <span data-testid="result-kg-sent">
                      {resultTotals.kgSent.toFixed(2)} kg
                    </span>
                  </span>
                )}
                {result.skippedCount > 0
                  ? ` Se omitieron ${result.skippedCount} cliente${
                      result.skippedCount === 1 ? "" : "s"
                    } porque ya tenían venta.`
                  : ""}
                {(result.regenerationRequiredOrderIds?.length ?? 0) > 0
                  ? ` ${result.regenerationRequiredOrderIds?.length} pedido${
                      result.regenerationRequiredOrderIds?.length === 1
                        ? ""
                        : "s"
                    } requiere${result.regenerationRequiredOrderIds?.length === 1 ? "" : "n"} regenerar sus ventas.`
                  : ""}
              </Alert>
            )}

            {submitError && <Alert color="failure">{submitError}</Alert>}

            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-gray-500">
                La remesa se toma de la pantalla actual. Para otra remesa,
                cierra y repite desde esa remesa.
              </p>
              <div className="flex gap-2">
                <Button color="gray" onClick={onClose}>
                  {result ? "Cerrar" : "Cancelar"}
                </Button>
                {!result && (
                  <Button
                    color="blue"
                    onClick={onSubmit}
                    disabled={
                      generateMutation.isPending ||
                      selectedCandidates.length === 0
                    }
                  >
                    {generateMutation.isPending
                      ? "Generando..."
                      : `Generar ventas (${selectedCandidates.length})`}
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </ModalBody>
    </Modal>
  );
};
