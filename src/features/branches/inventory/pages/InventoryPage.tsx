import { useEffect, useMemo, useState } from "react";
import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { HiQuestionMarkCircle } from "react-icons/hi";
import {
  Alert,
  Badge,
  Button,
  Datepicker,
  Label,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "flowbite-react";
import { useAuth } from "@/context/AuthContext";
import { EggQuantityDisplay } from "@/features/batch/components/egg/EggQuantityDisplay";
import BranchMultiSelect from "@/components/BranchMultiSelect";
import { InfoTip } from "@/components/InfoTip";
import { useReportBranches } from "../../branch/reportBranches.queries";
import type {
  InventoryCountDTO,
  InventoryListFilters,
  InventorySummaryRowDTO,
} from "../types";
import { differenceTone, formatCartons } from "../utils/inventory-format";
import { toLocalDateString, formatHumanDate } from "@/utils/date.utils";
import {
  useInventoryCounts,
  useInventorySummary,
} from "../api/inventory.queries";
import InventoryStatusBadge from "../components/InventoryStatusBadge";
import InventoryCountModal from "../components/InventoryCountModal";
import InventoryDetailDrawer from "../components/InventoryDetailDrawer";
import InventoryConfigModal from "../components/InventoryConfigModal";
import {
  InventoryCountedHelpContent,
  InventoryDaysWithoutCountHelpContent,
  InventoryDifferenceHelpContent,
  InventoryEstimatedHelpContent,
  InventoryLastCountHelpContent,
} from "../components/InventoryHelpContent";

const defaultRange = () => {
  const to = new Date();
  const from = new Date();
  from.setDate(to.getDate() - 29);
  return { from, to };
};

const differenceClass = (pieces: number | null | undefined): string => {
  const tone = differenceTone(pieces);
  if (tone === "negative") return "text-red-400";
  if (tone === "positive") return "text-amber-300";
  return "text-slate-400";
};

const differenceText = (pieces: number | null | undefined): string => {
  if (pieces == null) return "—";
  const sign = pieces > 0 ? "+" : "";
  return `${sign}${formatCartons(pieces)}`;
};

const parseScopeBranchIds = (raw: string | null): number[] =>
  (raw ?? "")
    .split(",")
    .map((part) => Number(part.trim()))
    .filter((id) => Number.isInteger(id) && id > 0);

const parseScopeDate = (raw: string | null): Date | null => {
  if (!raw) return null;
  const [year, month, day] = raw.split("-").map(Number);
  if (!year || !month || !day) return null;
  return new Date(year, month - 1, day);
};

const summaryCards = (rows: InventorySummaryRowDTO[]) => {
  const dates = rows
    .map((row) => row.lastCountDate)
    .filter((value): value is string => Boolean(value))
    .sort();
  return {
    withCount: rows.filter((row) => row.hasCount).length,
    withoutCount: rows.filter((row) => !row.hasCount).length,
    withDifference: rows.filter(
      (row) =>
        row.lastStatus === "DIFFERENCE" ||
        (row.lastStatus === "NO_PURCHASES" &&
          row.lastSeverity !== null &&
          row.lastSeverity !== "OK"),
    ).length,
    lastDate: dates.length > 0 ? dates[dates.length - 1] : undefined,
  };
};

export default function InventoryPage() {
  const { branches, isLoading: loadingBranches } = useReportBranches();
  const { user } = useAuth();
  const { slug } = useParams();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const initialScopeIds = useMemo(
    () => parseScopeBranchIds(searchParams.get("branches")),
    [searchParams],
  );
  const initialStart = parseScopeDate(searchParams.get("start"));
  const initialEnd = parseScopeDate(searchParams.get("end"));
  const fallbackRange = defaultRange();

  const [selectedBranchIds, setSelectedBranchIds] =
    useState<number[]>(initialScopeIds);
  const [from, setFrom] = useState<Date | null>(
    initialStart ?? fallbackRange.from,
  );
  const [to, setTo] = useState<Date | null>(initialEnd ?? fallbackRange.to);
  const [countModalOpen, setCountModalOpen] = useState(false);
  const [editingCount, setEditingCount] = useState<InventoryCountDTO | null>(
    null,
  );
  const [defaultBranchId, setDefaultBranchId] = useState<number | undefined>();
  const [detailId, setDetailId] = useState<number | null>(null);
  const [configOpen, setConfigOpen] = useState(false);
  const [notice, setNotice] = useState<{
    tone: "success" | "warning" | "failure";
    text: string;
  } | null>(null);

  useEffect(() => {
    setSelectedBranchIds(parseScopeBranchIds(searchParams.get("branches")));
    const start = parseScopeDate(searchParams.get("start"));
    const end = parseScopeDate(searchParams.get("end"));
    if (start) setFrom(start);
    if (end) setTo(end);
  }, [searchParams, location.key]);

  const knownBranchIds = branches.map((branch) => branch.id);
  const effectiveBranchIds =
    selectedBranchIds.length > 0 ? selectedBranchIds : knownBranchIds;

  const today = toLocalDateString(new Date());
  const summaryQuery = useInventorySummary(effectiveBranchIds, today);
  const filters: InventoryListFilters = {
    branchIds: effectiveBranchIds,
    from: from ? toLocalDateString(from) : null,
    to: to ? toLocalDateString(to) : null,
  };
  const countsQuery = useInventoryCounts(filters);

  const rows = summaryQuery.data ?? [];
  const counts = countsQuery.data ?? [];
  const cards = summaryCards(rows);

  const openCreate = (branchId?: number) => {
    setEditingCount(null);
    setDefaultBranchId(branchId);
    setCountModalOpen(true);
  };

  const openEdit = (count: InventoryCountDTO) => {
    setDetailId(null);
    setEditingCount(count);
    setDefaultBranchId(count.branchId);
    setCountModalOpen(true);
  };

  const handleSaved = (count: InventoryCountDTO) => {
    const line = count.lines[0];
    const difference = line?.differenceBaseQuantity ?? 0;
    const isDifference = count.status === "DIFFERENCE";
    const isIncomplete =
      count.status === "INCOMPLETE" || count.status === "NO_PURCHASES";
    setNotice({
      tone: isDifference
        ? count.severity === "CRITICAL"
          ? "failure"
          : "warning"
        : isIncomplete
          ? "warning"
          : "success",
      text: isDifference
        ? `Conteo guardado. Diferencia: ${difference > 0 ? "+" : ""}${formatCartons(difference)} casilleros.`
        : isIncomplete
          ? `Conteo guardado en ${count.branchName}. Revisa los datos incompletos o las compras no registradas.`
          : `Conteo guardado en ${count.branchName}.`,
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 p-6">
      <header className="flex flex-col gap-3 border-b border-slate-800 pb-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-white">
            Existencias de huevo
          </h1>
          <p className="text-sm text-slate-400">
            Conteo físico por sucursal y estimado actual con recepciones y
            ventas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {user?.role === "ADMIN" && (
            <Button color="light" onClick={() => setConfigOpen(true)}>
              Configuración
            </Button>
          )}
          <Button onClick={() => openCreate()}>Registrar conteo</Button>
          <Link to={`/business/${slug ?? "sucursales"}/existencias/help`}>
            <Button color="light">
              <HiQuestionMarkCircle aria-hidden className="mr-2 h-4 w-4" />
              Ayuda
            </Button>
          </Link>
        </div>
      </header>

      {notice && (
        <Alert
          color={notice.tone}
          onDismiss={() => setNotice(null)}
          className="border border-slate-700"
        >
          {notice.text}
        </Alert>
      )}

      <div className="grid gap-3 rounded border border-slate-800 p-4 md:grid-cols-4">
        <BranchMultiSelect
          branches={branches}
          selected={selectedBranchIds}
          onChange={setSelectedBranchIds}
        />
        <div>
          <Label>Desde</Label>
          <Datepicker language="es-MX" value={from} onChange={setFrom} />
        </div>
        <div>
          <Label>Hasta</Label>
          <Datepicker language="es-MX" value={to} onChange={setTo} />
        </div>
        <div className="flex items-end">
          <Button
            color="light"
            onClick={() => {
              const range = defaultRange();
              setSelectedBranchIds([]);
              setFrom(range.from);
              setTo(range.to);
            }}
          >
            Limpiar
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        <div className="rounded border border-slate-800 p-4">
          <p className="text-xs text-slate-400">Con conteo</p>
          <p className="text-2xl font-semibold text-white">{cards.withCount}</p>
        </div>
        <div className="rounded border border-slate-800 p-4">
          <p className="text-xs text-slate-400">Sin conteo</p>
          <p className="text-2xl font-semibold text-white">
            {cards.withoutCount}
          </p>
        </div>
        <div className="rounded border border-slate-800 p-4">
          <p className="flex items-center gap-1 text-xs text-slate-400">
            Con diferencia
            <InfoTip title="¿Qué significa la diferencia?" align="left">
              <InventoryDifferenceHelpContent />
            </InfoTip>
          </p>
          <p className="text-2xl font-semibold text-white">
            {cards.withDifference}
          </p>
        </div>
        <div className="rounded border border-slate-800 p-4">
          <p className="flex items-center gap-1 text-xs text-slate-400">
            Último conteo
            <InfoTip title="¿Qué es el último conteo?" align="left">
              <InventoryLastCountHelpContent />
            </InfoTip>
          </p>
          <p className="text-sm font-semibold text-white">
            {cards.lastDate ? formatHumanDate(cards.lastDate) : "Sin conteos"}
          </p>
        </div>
      </div>

      {summaryQuery.isLoading || loadingBranches ? (
        <div className="flex justify-center py-10">
          <Spinner size="lg" />
        </div>
      ) : summaryQuery.isError ? (
        <Alert color="failure">No se pudo cargar el estimado de huevo.</Alert>
      ) : (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold text-white">
            Último conteo por sucursal
          </h2>
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeadCell>Sucursal</TableHeadCell>
                  <TableHeadCell>Último conteo</TableHeadCell>
                  <TableHeadCell>
                    <span className="inline-flex items-center gap-1">
                      Contado
                      <InfoTip title="¿Qué se cuenta?" align="left">
                        <InventoryCountedHelpContent />
                      </InfoTip>
                    </span>
                  </TableHeadCell>
                  <TableHeadCell>
                    <span className="inline-flex items-center gap-1">
                      Estimado actual
                      <InfoTip
                        title="¿Cómo se calcula el estimado?"
                        align="left"
                      >
                        <InventoryEstimatedHelpContent />
                      </InfoTip>
                    </span>
                  </TableHeadCell>
                  <TableHeadCell>
                    <span className="inline-flex items-center gap-1">
                      Diferencia
                      <InfoTip
                        title="¿Cómo se calcula la diferencia?"
                        align="left"
                      >
                        <InventoryDifferenceHelpContent />
                      </InfoTip>
                    </span>
                  </TableHeadCell>
                  <TableHeadCell>
                    <span className="inline-flex items-center gap-1">
                      Días sin conteo
                      <InfoTip title="Alerta de conteo pendiente" align="left">
                        <InventoryDaysWithoutCountHelpContent />
                      </InfoTip>
                    </span>
                  </TableHeadCell>
                  <TableHeadCell>Estado</TableHeadCell>
                  <TableHeadCell>Acciones</TableHeadCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {rows.map((row) => (
                  <TableRow key={row.branchId}>
                    <TableCell className="font-medium text-white">
                      {row.branchName}
                    </TableCell>
                    <TableCell>
                      {row.lastCountDate
                        ? formatHumanDate(row.lastCountDate)
                        : "—"}
                    </TableCell>
                    <TableCell>
                      {row.lastCountedPieces != null ? (
                        <div className="space-y-1">
                          <span className="text-slate-300">
                            <span>{formatCartons(row.lastCountedPieces)}</span>{" "}
                            casilleros
                          </span>
                          <EggQuantityDisplay
                            totalPieces={row.lastCountedPieces}
                          />
                        </div>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      {row.estimatedCurrentPieces != null ? (
                        <div className="space-y-1">
                          <span className="text-slate-300">
                            <span>
                              {formatCartons(row.estimatedCurrentPieces)}
                            </span>{" "}
                            casilleros
                          </span>
                          <EggQuantityDisplay
                            totalPieces={row.estimatedCurrentPieces}
                          />
                          {!row.estimateComplete && (
                            <Badge color="warning">Datos incompletos</Badge>
                          )}
                        </div>
                      ) : (
                        "—"
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <span
                          className={differenceClass(row.lastDifferencePieces)}
                        >
                          {differenceText(row.lastDifferencePieces)}
                        </span>
                        {row.lastDifferencePieces != null && (
                          <EggQuantityDisplay
                            totalPieces={Math.abs(row.lastDifferencePieces)}
                          />
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {row.hasCount ? `${row.daysSinceCount}` : "—"}
                    </TableCell>
                    <TableCell>
                      <InventoryStatusBadge
                        status={row.lastStatus}
                        severity={row.lastSeverity}
                      />
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        {row.lastCountId != null && (
                          <Button
                            size="xs"
                            color="light"
                            onClick={() => setDetailId(row.lastCountId)}
                          >
                            Ver
                          </Button>
                        )}
                        <Button
                          size="xs"
                          onClick={() => openCreate(row.branchId)}
                        >
                          Registrar
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold text-white">
          Historial de conteos
        </h2>
        {countsQuery.isLoading ? (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        ) : countsQuery.isError ? (
          <Alert color="failure">No se pudo cargar el historial.</Alert>
        ) : counts.length === 0 ? (
          <p className="text-sm text-slate-400">
            No hay conteos en el rango seleccionado.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHead>
                <TableRow>
                  <TableHeadCell>Fecha</TableHeadCell>
                  <TableHeadCell>Sucursal</TableHeadCell>
                  <TableHeadCell>Contado</TableHeadCell>
                  <TableHeadCell>Esperado</TableHeadCell>
                  <TableHeadCell>Diferencia</TableHeadCell>
                  <TableHeadCell>Compras ajuste</TableHeadCell>
                  <TableHeadCell>Estado</TableHeadCell>
                  <TableHeadCell>Registrado por</TableHeadCell>
                  <TableHeadCell>Acciones</TableHeadCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {counts.map((count) => {
                  const line = count.lines[0];
                  return (
                    <TableRow key={count.id}>
                      <TableCell>{formatHumanDate(count.countDate)}</TableCell>
                      <TableCell>{count.branchName}</TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <span>
                            {formatCartons(line?.countedBaseQuantity ?? 0)}{" "}
                            casilleros
                          </span>
                          <EggQuantityDisplay
                            totalPieces={line?.countedBaseQuantity ?? 0}
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        {line?.expectedBaseQuantity != null ? (
                          <div className="space-y-1">
                            <span>
                              {formatCartons(line.expectedBaseQuantity)}{" "}
                              casilleros
                            </span>
                            <EggQuantityDisplay
                              totalPieces={line.expectedBaseQuantity}
                            />
                          </div>
                        ) : (
                          "—"
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <span
                            className={differenceClass(
                              line?.differenceBaseQuantity,
                            )}
                          >
                            {differenceText(line?.differenceBaseQuantity)}
                          </span>
                          {line?.differenceBaseQuantity != null && (
                            <EggQuantityDisplay
                              totalPieces={Math.abs(
                                line.differenceBaseQuantity,
                              )}
                            />
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <span>
                            {formatCartons(
                              line?.purchaseAdjustmentBaseQuantity ?? 0,
                            )}{" "}
                            casilleros
                          </span>
                          <EggQuantityDisplay
                            totalPieces={
                              line?.purchaseAdjustmentBaseQuantity ?? 0
                            }
                          />
                        </div>
                      </TableCell>
                      <TableCell>
                        <InventoryStatusBadge
                          status={count.status}
                          severity={count.severity}
                        />
                      </TableCell>
                      <TableCell>{count.countedBy}</TableCell>
                      <TableCell>
                        <Button
                          size="xs"
                          color="light"
                          onClick={() => setDetailId(count.id)}
                        >
                          Ver
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}
      </div>

      <InventoryCountModal
        open={countModalOpen}
        branches={branches}
        initialCount={editingCount}
        defaultBranchId={defaultBranchId}
        onClose={() => {
          setCountModalOpen(false);
          setEditingCount(null);
        }}
        onSaved={handleSaved}
      />

      <InventoryDetailDrawer
        countId={detailId}
        onClose={() => setDetailId(null)}
        onEdit={openEdit}
      />

      <InventoryConfigModal
        open={configOpen}
        onClose={() => setConfigOpen(false)}
      />
    </div>
  );
}
