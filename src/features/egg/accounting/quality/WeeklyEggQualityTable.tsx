import { Fragment, useMemo, useState } from "react";
import {
  Button,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  Tooltip,
} from "flowbite-react";
import {
  HiChevronDown,
  HiChevronRight,
  HiDocumentText,
  HiSortAscending,
  HiSortDescending,
  HiTable,
} from "react-icons/hi";
import { addDays, parseISO } from "date-fns";
import { formatMXN } from "@/utils/moneyNumbers";
import { formatDateToISO, formatHumanDate } from "@/utils/date.utils";
import { EggQuantityDisplay } from "@/features/batch/components/egg/EggQuantityDisplay";
import {
  downloadEggQualityExcel,
  downloadEggQualityPdf,
  triggerDownload,
} from "./egg-quality.api";
import { useEggQualityBatches } from "./egg-quality.queries";
import type { EggQualityBatchRow, WeeklyEggQualityRow } from "./types";

type SortKey =
  | "weekStart"
  | "cedisName"
  | "supplierName"
  | "batchCount"
  | "receivedPieces"
  | "rottenPieces"
  | "brokenPieces"
  | "totalBadPieces"
  | "badPiecesPct"
  | "rottenCost"
  | "brokenCost"
  | "totalCost";

type SortDir = "asc" | "desc";

interface Props {
  rows: WeeklyEggQualityRow[];
  selectedStart?: string;
  selectedEnd?: string;
  hasSupplierFilter?: boolean;
}

const formatPct = (value: number) =>
  new Intl.NumberFormat("es-MX", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 2,
  }).format(value);

const formatInt = (value: number) =>
  new Intl.NumberFormat("es-MX").format(value);

const compare = (a: number, b: number, dir: SortDir): number => {
  if (Number.isNaN(a)) a = 0;
  if (Number.isNaN(b)) b = 0;
  return dir === "asc" ? a - b : b - a;
};

const compareStr = (a: string, b: string, dir: SortDir): number => {
  const result = a.localeCompare(b, "es");
  return dir === "asc" ? result : -result;
};

const isPartialWeek = (
  weekStart: string,
  selectedStart?: string,
  selectedEnd?: string,
): boolean => {
  if (!weekStart || !selectedStart || !selectedEnd) return false;
  return (
    weekStart < selectedStart ||
    formatDateToISO(addDays(parseISO(weekStart), 6)) > selectedEnd
  );
};

const PARTIAL_WEEK_TOOLTIP =
  "Datos parciales: el rango seleccionado no cubre toda esta semana (lunes a domingo). Las piezas y montos mostrados corresponden solo a los dias incluidos en el rango.";

const rowKey = (row: WeeklyEggQualityRow) =>
  `${row.cedisId ?? "x"}__${row.supplierId ?? "x"}__${row.weekStart ?? "x"}`;

const groupKey = (row: WeeklyEggQualityRow) =>
  `${row.cedisId ?? "x"}__${row.supplierId ?? "x"}`;

const PieceCell = ({ pieces }: { pieces: number }) => (
  <div className="flex justify-end">
    <EggQuantityDisplay totalPieces={pieces} />
  </div>
);

const BatchSubTable = ({
  weekStart,
  supplierId,
  cedisIds,
}: {
  weekStart: string;
  supplierId: number | null;
  cedisIds: number[];
}) => {
  const { data, isLoading, isError } = useEggQualityBatches(
    weekStart,
    supplierId,
    cedisIds,
    true,
  );
  const [exporting, setExporting] = useState<"pdf" | "xlsx" | null>(null);
  const [exportError, setExportError] = useState<string | null>(null);

  const handleExport = async (kind: "pdf" | "xlsx") => {
    setExporting(kind);
    setExportError(null);
    try {
      const start = weekStart;
      const end = formatDateToISO(addDays(parseISO(weekStart), 6));
      const blob =
        kind === "pdf"
          ? await downloadEggQualityPdf(start, end, supplierId, cedisIds)
          : await downloadEggQualityExcel(start, end, supplierId, cedisIds);
      const supplierPart = supplierId == null ? "" : `-prov-${supplierId}`;
      triggerDownload(blob, `nc-huevo-${start}_${end}${supplierPart}.${kind}`);
    } catch {
      setExportError("No se pudo exportar esta semana. Intenta de nuevo.");
    } finally {
      setExporting(null);
    }
  };

  const totals = useMemo(() => {
    if (!data) return null;
    return data.reduce(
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
  }, [data]);

  return (
    <div className="border-l-2 border-cyan-700 bg-gray-900/60 p-3">
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium tracking-wider text-gray-400 uppercase">
          Remesas de la semana
        </span>
        <div className="flex items-center gap-1">
          <Button
            size="xs"
            color="gray"
            onClick={() => handleExport("pdf")}
            disabled={
              exporting !== null || isLoading || !data || data.length === 0
            }
            title="Resumen de la semana en PDF"
          >
            {exporting === "pdf" ? (
              <Spinner size="sm" className="mr-1" />
            ) : (
              <HiDocumentText className="mr-1 h-3.5 w-3.5" />
            )}
            PDF
          </Button>
          <Button
            size="xs"
            color="gray"
            onClick={() => handleExport("xlsx")}
            disabled={
              exporting !== null || isLoading || !data || data.length === 0
            }
            title="Detalle de remesas en Excel"
          >
            {exporting === "xlsx" ? (
              <Spinner size="sm" className="mr-1" />
            ) : (
              <HiTable className="mr-1 h-3.5 w-3.5" />
            )}
            Excel
          </Button>
        </div>
      </div>

      {exportError && (
        <p role="alert" className="mb-2 text-xs text-red-400">
          {exportError}
        </p>
      )}

      {isLoading ? (
        <div className="flex items-center gap-2 p-4 text-xs text-gray-400">
          <Spinner size="sm" /> Cargando remesas...
        </div>
      ) : isError ? (
        <p className="p-4 text-xs text-red-400">
          No se pudieron cargar las remesas de esta semana.
        </p>
      ) : !data || data.length === 0 ? (
        <p className="p-4 text-xs text-gray-500 italic">
          No hay remesas con huevo podrido o roto en esta semana.
        </p>
      ) : (
        <Table className="text-xs">
          <TableHead>
            <TableRow>
              <TableHeadCell>Fecha</TableHeadCell>
              <TableHeadCell>Remesa</TableHeadCell>
              <TableHeadCell className="text-right">Recibidas</TableHeadCell>
              <TableHeadCell className="text-right">Podrido</TableHeadCell>
              <TableHeadCell className="text-right">Roto</TableHeadCell>
              <TableHeadCell className="text-right">Total</TableHeadCell>
              <TableHeadCell className="text-right">
                Costo / pieza
              </TableHeadCell>
              <TableHeadCell className="text-right">$ Podrido</TableHeadCell>
              <TableHeadCell className="text-right">$ Roto</TableHeadCell>
              <TableHeadCell className="text-right">$ Total</TableHeadCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {data.map((row: EggQualityBatchRow) => (
              <TableRow key={row.batchId} className="border-t border-gray-800">
                <TableCell className="whitespace-nowrap text-gray-200">
                  {row.entryDate ? formatHumanDate(row.entryDate, "long") : "—"}
                </TableCell>
                <TableCell className="text-gray-300">#{row.batchId}</TableCell>
                <TableCell className="text-right">
                  <PieceCell pieces={row.receivedPieces ?? 0} />
                </TableCell>
                <TableCell className="text-right">
                  <PieceCell pieces={row.rottenPieces ?? 0} />
                </TableCell>
                <TableCell className="text-right">
                  <PieceCell pieces={row.brokenPieces ?? 0} />
                </TableCell>
                <TableCell className="text-right">
                  <PieceCell pieces={row.totalBadPieces ?? 0} />
                </TableCell>
                <TableCell className="text-right text-gray-300">
                  {formatMXN(row.costPerPiece ?? 0)}
                </TableCell>
                <TableCell className="text-right font-semibold text-amber-300">
                  {formatMXN(row.rottenCost ?? 0)}
                </TableCell>
                <TableCell className="text-right font-semibold text-red-300">
                  {formatMXN(row.brokenCost ?? 0)}
                </TableCell>
                <TableCell className="text-right font-semibold text-white">
                  {formatMXN(row.totalCost ?? 0)}
                </TableCell>
              </TableRow>
            ))}
            {totals && (
              <TableRow className="border-t-2 border-gray-600 bg-gray-800/60 font-semibold">
                <TableCell className="text-white uppercase">Total</TableCell>
                <TableCell className="text-white">—</TableCell>
                <TableCell className="text-right">
                  <PieceCell pieces={totals.received} />
                </TableCell>
                <TableCell className="text-right">
                  <PieceCell pieces={totals.rotten} />
                </TableCell>
                <TableCell className="text-right">
                  <PieceCell pieces={totals.broken} />
                </TableCell>
                <TableCell className="text-right">
                  <PieceCell pieces={totals.total} />
                </TableCell>
                <TableCell className="text-right text-white">—</TableCell>
                <TableCell className="text-right text-amber-300">
                  {formatMXN(totals.rottenCost)}
                </TableCell>
                <TableCell className="text-right text-red-300">
                  {formatMXN(totals.brokenCost)}
                </TableCell>
                <TableCell className="text-right text-white">
                  {formatMXN(totals.totalCost)}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      )}
    </div>
  );
};

export const WeeklyEggQualityTable = ({
  rows,
  selectedStart,
  selectedEnd,
  hasSupplierFilter = false,
}: Props) => {
  const [sortKey, setSortKey] = useState<SortKey>("supplierName");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const toggleExpanded = (row: WeeklyEggQualityRow) => {
    const key = rowKey(row);
    setExpanded((previous) => {
      const next = new Set(previous);
      if (next.has(key)) {
        next.delete(key);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  const sorted = useMemo(() => {
    const copy = [...rows];
    copy.sort((a, b) => {
      let primary = 0;
      switch (sortKey) {
        case "weekStart":
          primary = compareStr(a.weekStart ?? "", b.weekStart ?? "", sortDir);
          break;
        case "cedisName":
          primary = compareStr(a.cedisName ?? "", b.cedisName ?? "", sortDir);
          break;
        case "supplierName":
          primary = compareStr(
            a.supplierName ?? "",
            b.supplierName ?? "",
            sortDir,
          );
          break;
        case "batchCount":
          primary = compare(a.batchCount ?? 0, b.batchCount ?? 0, sortDir);
          break;
        case "receivedPieces":
          primary = compare(
            a.receivedPieces ?? 0,
            b.receivedPieces ?? 0,
            sortDir,
          );
          break;
        case "rottenPieces":
          primary = compare(a.rottenPieces ?? 0, b.rottenPieces ?? 0, sortDir);
          break;
        case "brokenPieces":
          primary = compare(a.brokenPieces ?? 0, b.brokenPieces ?? 0, sortDir);
          break;
        case "totalBadPieces":
          primary = compare(
            a.totalBadPieces ?? 0,
            b.totalBadPieces ?? 0,
            sortDir,
          );
          break;
        case "badPiecesPct":
          primary = compare(a.badPiecesPct ?? 0, b.badPiecesPct ?? 0, sortDir);
          break;
        case "rottenCost":
          primary = compare(a.rottenCost ?? 0, b.rottenCost ?? 0, sortDir);
          break;
        case "brokenCost":
          primary = compare(a.brokenCost ?? 0, b.brokenCost ?? 0, sortDir);
          break;
        case "totalCost":
          primary = compare(a.totalCost ?? 0, b.totalCost ?? 0, sortDir);
          break;
      }
      if (primary !== 0) return primary;
      return compareStr(a.supplierName ?? "", b.supplierName ?? "", "asc");
    });
    return copy;
  }, [rows, sortKey, sortDir]);

  const totals = useMemo(() => {
    const sums = sorted.reduce(
      (acc, row) => ({
        received: acc.received + (row.receivedPieces ?? 0),
        rotten: acc.rotten + (row.rottenPieces ?? 0),
        broken: acc.broken + (row.brokenPieces ?? 0),
        total: acc.total + (row.totalBadPieces ?? 0),
        rottenCost: acc.rottenCost + (row.rottenCost ?? 0),
        brokenCost: acc.brokenCost + (row.brokenCost ?? 0),
        totalCost: acc.totalCost + (row.totalCost ?? 0),
        affected: acc.affected + (row.affectedBatchCount ?? 0),
        batches: acc.batches + (row.batchCount ?? 0),
      }),
      {
        received: 0,
        rotten: 0,
        broken: 0,
        total: 0,
        rottenCost: 0,
        brokenCost: 0,
        totalCost: 0,
        affected: 0,
        batches: 0,
      },
    );
    const pct = sums.received > 0 ? (sums.total / sums.received) * 100 : 0;
    return { ...sums, pct };
  }, [sorted]);

  if (rows.length === 0) {
    return (
      <p className="p-6 text-center text-sm text-gray-400">
        {hasSupplierFilter
          ? "No hay bajas de huevo podrido o roto para el proveedor seleccionado en este rango."
          : "No hay bajas de huevo podrido o roto en el rango seleccionado."}
      </p>
    );
  }

  const handleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((direction) => (direction === "asc" ? "desc" : "asc"));
    } else {
      setSortKey(key);
      setSortDir(
        key === "supplierName" || key === "cedisName" || key === "weekStart"
          ? "asc"
          : "desc",
      );
    }
  };

  const SortHeader = ({
    k,
    label,
    align = "left",
  }: {
    k: SortKey;
    label: string;
    align?: "left" | "right";
  }) => (
    <button
      type="button"
      onClick={() => handleSort(k)}
      className={`inline-flex items-center gap-1 text-xs font-medium text-gray-700 uppercase hover:text-cyan-600 dark:text-gray-300 dark:hover:text-cyan-400 ${align === "right" ? "ml-auto" : ""}`}
    >
      {label}
      {sortKey === k ? (
        sortDir === "desc" ? (
          <HiSortDescending className="h-3.5 w-3.5" />
        ) : (
          <HiSortAscending className="h-3.5 w-3.5" />
        )
      ) : null}
    </button>
  );

  let lastGroup = "";

  return (
    <div className="overflow-x-auto rounded-lg border border-gray-800">
      <Table className="min-w-full text-sm">
        <TableHead className="sticky top-0 z-10 bg-gray-900 text-xs">
          <TableRow>
            <TableHeadCell className="w-8"></TableHeadCell>
            <TableHeadCell>
              <SortHeader k="weekStart" label="Semana" />
            </TableHeadCell>
            <TableHeadCell>
              <SortHeader k="cedisName" label="CEDIS" />
            </TableHeadCell>
            <TableHeadCell>
              <SortHeader k="supplierName" label="Proveedor" />
            </TableHeadCell>
            <TableHeadCell className="text-right">
              <SortHeader k="batchCount" label="Remesas" align="right" />
            </TableHeadCell>
            <TableHeadCell className="text-right">
              <SortHeader k="receivedPieces" label="Recibidas" align="right" />
            </TableHeadCell>
            <TableHeadCell className="text-right">
              <SortHeader k="rottenPieces" label="Podrido" align="right" />
            </TableHeadCell>
            <TableHeadCell className="text-right">
              <SortHeader k="brokenPieces" label="Roto" align="right" />
            </TableHeadCell>
            <TableHeadCell className="text-right">
              <SortHeader k="totalBadPieces" label="Total" align="right" />
            </TableHeadCell>
            <TableHeadCell className="text-right">
              <SortHeader k="badPiecesPct" label="%" align="right" />
            </TableHeadCell>
            <TableHeadCell className="text-right">
              <SortHeader k="rottenCost" label="$ Podrido" align="right" />
            </TableHeadCell>
            <TableHeadCell className="text-right">
              <SortHeader k="brokenCost" label="$ Roto" align="right" />
            </TableHeadCell>
            <TableHeadCell className="text-right">
              <SortHeader k="totalCost" label="$ Total" align="right" />
            </TableHeadCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {sorted.map((row, index) => {
            const currentGroup = groupKey(row);
            const isFirstOfGroup = currentGroup !== lastGroup;
            lastGroup = currentGroup;
            const partial = isPartialWeek(
              row.weekStart ?? "",
              selectedStart,
              selectedEnd,
            );
            const key = rowKey(row);
            const isExpanded = expanded.has(key);
            return (
              <Fragment key={`${key}-${index}`}>
                <TableRow
                  key={`row-${key}-${index}`}
                  className={`cursor-pointer ${
                    isFirstOfGroup
                      ? "border-t-2 border-gray-700 bg-gray-800/30"
                      : "border-t border-gray-800"
                  } ${isExpanded ? "bg-gray-800/60" : ""}`}
                  onClick={() => toggleExpanded(row)}
                >
                  <TableCell className="w-8 text-gray-400">
                    <button
                      type="button"
                      aria-label={
                        isExpanded ? "Ocultar remesas" : "Ver remesas"
                      }
                      aria-expanded={isExpanded}
                      onClick={(event) => {
                        event.stopPropagation();
                        toggleExpanded(row);
                      }}
                      className="rounded p-1 hover:bg-gray-700"
                    >
                      {isExpanded ? (
                        <HiChevronDown className="h-4 w-4" />
                      ) : (
                        <HiChevronRight className="h-4 w-4" />
                      )}
                    </button>
                  </TableCell>
                  <TableCell className="whitespace-nowrap text-gray-200">
                    {row.weekStart
                      ? formatHumanDate(row.weekStart, "long")
                      : "—"}
                    {partial && (
                      <Tooltip content={PARTIAL_WEEK_TOOLTIP} placement="top">
                        <span className="ml-2 cursor-help rounded bg-yellow-900/40 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-yellow-300 uppercase">
                          Datos parciales
                        </span>
                      </Tooltip>
                    )}
                  </TableCell>
                  <TableCell className="text-gray-300">
                    {row.cedisName ?? "—"}
                  </TableCell>
                  <TableCell className="font-medium text-white">
                    {row.supplierName ?? "—"}
                  </TableCell>
                  <TableCell className="text-right text-gray-300">
                    <Tooltip
                      content={`${formatInt(row.affectedBatchCount ?? 0)} con N-C de ${formatInt(row.batchCount ?? 0)} recibidas`}
                    >
                      <span className="cursor-help">
                        {formatInt(row.affectedBatchCount ?? 0)} /{" "}
                        {formatInt(row.batchCount ?? 0)}
                      </span>
                    </Tooltip>
                  </TableCell>
                  <TableCell className="text-right">
                    <PieceCell pieces={row.receivedPieces ?? 0} />
                  </TableCell>
                  <TableCell className="text-right">
                    <PieceCell pieces={row.rottenPieces ?? 0} />
                  </TableCell>
                  <TableCell className="text-right">
                    <PieceCell pieces={row.brokenPieces ?? 0} />
                  </TableCell>
                  <TableCell className="text-right">
                    <PieceCell pieces={row.totalBadPieces ?? 0} />
                  </TableCell>
                  <TableCell className="text-right text-gray-300">
                    {formatPct(row.badPiecesPct ?? 0)}%
                  </TableCell>
                  <TableCell className="text-right font-semibold text-amber-300">
                    {formatMXN(row.rottenCost ?? 0)}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-red-300">
                    {formatMXN(row.brokenCost ?? 0)}
                  </TableCell>
                  <TableCell className="text-right font-semibold text-white">
                    {formatMXN(row.totalCost ?? 0)}
                  </TableCell>
                </TableRow>
                {isExpanded && row.weekStart && (
                  <TableRow
                    key={`sub-${key}-${index}`}
                    className="border-0 bg-gray-900/40"
                  >
                    <TableCell colSpan={13} className="p-0">
                      <BatchSubTable
                        weekStart={row.weekStart}
                        supplierId={row.supplierId}
                        cedisIds={[row.cedisId]}
                      />
                    </TableCell>
                  </TableRow>
                )}
              </Fragment>
            );
          })}
          <TableRow className="border-t-2 border-gray-600 bg-gray-900/80 font-semibold">
            <TableCell></TableCell>
            <TableCell className="text-white uppercase">Total</TableCell>
            <TableCell className="text-white">—</TableCell>
            <TableCell className="text-white">—</TableCell>
            <TableCell className="text-right text-white">
              {formatInt(totals.affected)} / {formatInt(totals.batches)}
            </TableCell>
            <TableCell className="text-right">
              <PieceCell pieces={totals.received} />
            </TableCell>
            <TableCell className="text-right">
              <PieceCell pieces={totals.rotten} />
            </TableCell>
            <TableCell className="text-right">
              <PieceCell pieces={totals.broken} />
            </TableCell>
            <TableCell className="text-right">
              <PieceCell pieces={totals.total} />
            </TableCell>
            <TableCell className="text-right text-white">
              {formatPct(totals.pct)}%
            </TableCell>
            <TableCell className="text-right text-amber-300">
              {formatMXN(totals.rottenCost)}
            </TableCell>
            <TableCell className="text-right text-red-300">
              {formatMXN(totals.brokenCost)}
            </TableCell>
            <TableCell className="text-right text-white">
              {formatMXN(totals.totalCost)}
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </div>
  );
};
