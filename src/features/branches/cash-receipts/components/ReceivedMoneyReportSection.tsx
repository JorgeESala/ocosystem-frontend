import {
  Fragment,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  Alert,
  Button,
  Checkbox,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
} from "flowbite-react";
import {
  HiChevronDown,
  HiChevronRight,
  HiChevronUp,
  HiDownload,
} from "react-icons/hi";
import DateRangeControls from "@/components/DateRangeControls";
import { InfoTip } from "@/components/InfoTip";
import { REPORT_DATE_PRESETS, type DateRange } from "@/utils/dateRangePresets";
import { formatHumanDate } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import type {
  OmittedNoBreakdownReceipt,
  ReceivedMoneyBranchReceipt,
  ReceivedMoneyBusinessUnit,
  ReceivedMoneyReport,
  ReceivedMoneyReportRow,
} from "../types";
import {
  exportReceivedMoneyReport,
  receivedMoneyUnitKey,
} from "../utils/receivedMoneyReport";

interface Props {
  reportQuery: {
    data: ReceivedMoneyReport | undefined;
    isLoading: boolean;
    isError: boolean;
    isFetching: boolean;
    refetch: () => unknown;
  };
  branchIds: number[];
  branchesLoading: boolean;
  dates: DateRange;
  onDatesChange: (range: DateRange) => void;
  excludeChicken: boolean;
  onExcludeChickenChange: (excludeChicken: boolean) => void;
  onOpenReceipt: (receiptId: number) => void;
}

const amountForUnit = (
  row: ReceivedMoneyReportRow,
  unit: ReceivedMoneyBusinessUnit,
): number | undefined => {
  const key = receivedMoneyUnitKey(unit);
  return row.amounts.find((amount) => receivedMoneyUnitKey(amount) === key)
    ?.receivedCash;
};

const breakdownLabel = (row: ReceivedMoneyReportRow): string | null => {
  if (!row.hasBreakdown || row.amounts.length === 0) {
    return "Sin desglose";
  }
  const captured = row.amounts.reduce(
    (sum, amount) => sum + amount.receivedCash,
    0,
  );
  return row.receivedTotal - captured > 0.01 ? "Desglose parcial" : null;
};

const ReceivedDatesCell = ({ dates }: { dates: string[] }) => {
  const [open, setOpen] = useState(false);
  const [position, setPosition] = useState<{
    left: number;
    top?: number;
    bottom?: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const formattedDates = dates.map((date) => formatHumanDate(date));
  const firstDate = formattedDates[0];
  const extra = formattedDates.length - 1;

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const onPointerDown = (event: PointerEvent) => {
      if (!triggerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [open]);

  if (!firstDate) {
    return <span>—</span>;
  }
  if (extra <= 0) {
    return <span className="whitespace-nowrap">{firstDate}</span>;
  }

  const show = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = 256;
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - width - 8),
    );
    const openAbove = rect.bottom + 180 > window.innerHeight;
    setPosition(
      openAbove
        ? { left, bottom: window.innerHeight - rect.top + 6 }
        : { left, top: rect.bottom + 6 },
    );
    setOpen(true);
  };

  return (
    <span className="inline-flex items-center gap-1.5">
      <span className="whitespace-nowrap">{firstDate}</span>
      <button
        ref={triggerRef}
        type="button"
        title={formattedDates.join(", ")}
        aria-label={`Ver las ${dates.length} fechas de recepción: ${formattedDates.join(", ")}`}
        aria-expanded={open}
        onMouseEnter={show}
        onMouseLeave={() => setOpen(false)}
        onFocus={show}
        onBlur={() => setOpen(false)}
        onClick={show}
        className="rounded bg-gray-800 px-1.5 py-0.5 text-[10px] font-medium text-gray-300 hover:bg-gray-700 focus:ring-1 focus:ring-cyan-500"
      >
        +{extra}
      </button>
      {open &&
        position &&
        createPortal(
          <div
            role="tooltip"
            data-testid="received-dates-tooltip"
            style={{
              position: "fixed",
              left: position.left,
              top: position.top,
              bottom: position.bottom,
            }}
            className="pointer-events-none z-[100] w-64 rounded-lg border border-gray-700 bg-gray-950 p-2.5 text-[11px] text-gray-200 shadow-xl"
          >
            <p className="mb-1 border-b border-gray-800 pb-1 text-[10px] font-semibold text-white">
              Fechas de recepción
            </p>
            <ul className="space-y-0.5">
              {formattedDates.map((date) => (
                <li key={date}>{date}</li>
              ))}
            </ul>
          </div>,
          document.body,
        )}
    </span>
  );
};

const reportHeadCellClass = "bg-slate-900/80 px-4 py-3 text-slate-300";
const reportCellClass = "px-4";
const omittedHeadCellClass = "bg-amber-950/50 px-4 py-3 text-amber-100";

const receiptStatusMeta: Record<
  ReceivedMoneyBranchReceipt["breakdownStatus"],
  { label: string; className: string }
> = {
  COMPLETE: {
    label: "Desglose completo",
    className: "border-emerald-500/30 bg-emerald-500/10 text-emerald-200",
  },
  PARTIAL: {
    label: "Desglose parcial",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  },
  NONE: {
    label: "Sin desglose",
    className: "border-amber-500/40 bg-amber-500/10 text-amber-200",
  },
};

const BreakdownStatusPill = ({
  status,
}: {
  status: ReceivedMoneyBranchReceipt["breakdownStatus"];
}) => {
  const meta = receiptStatusMeta[status] ?? receiptStatusMeta.NONE;
  return (
    <span
      className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${meta.className}`}
    >
      {meta.label}
    </span>
  );
};

const BranchReceiptsPanel = ({
  row,
  onOpenReceipt,
}: {
  row: ReceivedMoneyReportRow;
  onOpenReceipt: (receiptId: number) => void;
}) => {
  const receipts = row.receipts ?? [];
  if (receipts.length === 0) {
    return (
      <p className="border-t border-slate-800 bg-slate-950/50 px-4 py-3 text-xs text-slate-400">
        No hay detalle de recepciones para mostrar.
      </p>
    );
  }
  return (
    <div className="space-y-2 border-t border-slate-800 bg-slate-950/50 p-4">
      <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
        Recepciones de {row.branchName}
      </p>
      <div className="divide-y divide-slate-800 overflow-hidden rounded-lg border border-slate-800">
        {receipts.map((receipt) => (
          <button
            key={receipt.receiptId}
            type="button"
            onClick={() => onOpenReceipt(receipt.receiptId)}
            className="flex w-full flex-wrap items-center gap-x-4 gap-y-1.5 px-3 py-2 text-left text-xs transition-colors hover:bg-slate-900/70 focus:bg-slate-900/70 focus:ring-1 focus:ring-cyan-400 focus:outline-none"
            aria-label={`Ver detalle de la recepción del ${formatHumanDate(receipt.receivedDate)} de ${row.branchName}`}
          >
            <span className="font-medium text-slate-100">
              {formatHumanDate(receipt.receivedDate)}
            </span>
            <span className="text-slate-400">
              {formatHumanDate(receipt.periodStart)} –{" "}
              {formatHumanDate(receipt.periodEnd)}
            </span>
            <span className="font-mono font-semibold text-white">
              {formatMXN(receipt.receivedTotal)}
            </span>
            <BreakdownStatusPill status={receipt.breakdownStatus} />
            {receipt.breakdownStatus !== "COMPLETE" &&
              receipt.missingBreakdownAmount > 0.01 && (
                <span className="text-amber-200">
                  Sin asignar {formatMXN(receipt.missingBreakdownAmount)}
                </span>
              )}
            <span className="ml-auto inline-flex items-center gap-1 font-medium text-cyan-300">
              Ver detalle
              <HiChevronRight className="h-3 w-3" aria-hidden />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};

const breakdownActionLabel = (label: string, count: number) => {
  const suffix =
    label === "Sin desglose" ? "sin desglose" : "con desglose parcial";
  return count === 1
    ? `Ver recepción ${suffix}`
    : `Ver ${count} recepciones ${suffix}`;
};

const OmittedReceiptsWarning = ({
  count,
  total,
  receipts,
  onOpenReceipt,
}: {
  count: number;
  total: number;
  receipts: OmittedNoBreakdownReceipt[];
  onOpenReceipt: (receiptId: number) => void;
}) => {
  const hasList = receipts.length > 0;
  const displayedCount = hasList ? receipts.length : count;
  const singular = displayedCount === 1;
  const tableId = useId();
  const [expanded, setExpanded] = useState(receipts.length === 1);

  return (
    <Alert
      color="warning"
      className="border-amber-500/40 bg-amber-950/30 text-amber-100 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-100"
    >
      <div className="space-y-2">
        <p className="font-semibold text-amber-50">
          {singular
            ? `1 recepción no se incluye en este reporte sin pollo (${formatMXN(total)} recibidos).`
            : `${displayedCount} recepciones no se incluyen en este reporte sin pollo (${formatMXN(total)} recibidos).`}
        </p>
        <p className="text-sm text-amber-100/90">
          {singular
            ? "La recepción se registró solo con el monto total, sin dividirlo por unidad de negocio. Como su periodo incluye Pollo en el esperado, no se puede separar cuánto corresponde a Pollo y cuánto a las demás unidades. El monto indicado es el total recibido de la recepción, no solo el de Pollo."
            : "Las recepciones se registraron solo con el monto total, sin dividirlo por unidad de negocio. Como sus periodos incluyen Pollo en el esperado, no se puede separar cuánto corresponde a Pollo y cuánto a las demás unidades. El monto indicado es el total recibido de esas recepciones, no solo el de Pollo."}
        </p>
        {hasList && (
          <>
            <Button
              color="gray"
              size="xs"
              className="w-fit border border-amber-500/40 bg-amber-500/10 text-amber-100 hover:bg-amber-500/20 focus:ring-amber-400"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
              aria-controls={expanded ? tableId : undefined}
            >
              {expanded ? (
                <HiChevronUp className="mr-1.5 h-4 w-4" />
              ) : (
                <HiChevronDown className="mr-1.5 h-4 w-4" />
              )}
              {expanded
                ? singular
                  ? "Ocultar recepción omitida"
                  : `Ocultar ${displayedCount} recepciones omitidas`
                : singular
                  ? "Ver recepción omitida"
                  : `Ver ${displayedCount} recepciones omitidas`}
            </Button>
            {expanded && (
              <div
                id={tableId}
                className="overflow-x-auto rounded-lg border border-amber-500/30 bg-slate-950/60"
                data-testid="omitted-receipts-table"
              >
                <Table>
                  <caption className="sr-only">
                    Recepciones omitidas sin desglose
                  </caption>
                  <TableHead>
                    <TableRow>
                      <TableHeadCell className={omittedHeadCellClass}>
                        Sucursal
                      </TableHeadCell>
                      <TableHeadCell className={omittedHeadCellClass}>
                        Cuentas desde
                      </TableHeadCell>
                      <TableHeadCell className={omittedHeadCellClass}>
                        Cuentas hasta
                      </TableHeadCell>
                      <TableHeadCell className={omittedHeadCellClass}>
                        Recibido el
                      </TableHeadCell>
                      <TableHeadCell
                        className={`${omittedHeadCellClass} text-right`}
                      >
                        Total recibido
                      </TableHeadCell>
                    </TableRow>
                  </TableHead>
                  <TableBody className="divide-y divide-amber-500/20">
                    {receipts.map((receipt, index) => (
                      <TableRow
                        key={`${receipt.receiptId ?? "sin-id"}-${receipt.branchId}-${receipt.receivedDate}-${index}`}
                        className="cursor-pointer hover:bg-amber-500/10"
                        onClick={() => onOpenReceipt(receipt.receiptId)}
                      >
                        <TableCell
                          className={`${reportCellClass} font-medium text-slate-100`}
                        >
                          <button
                            type="button"
                            className="text-left underline-offset-2 hover:underline focus:ring-1 focus:ring-amber-400 focus:outline-none"
                            aria-label={`Ver recepción de ${receipt.branchName} del ${formatHumanDate(receipt.receivedDate)}`}
                            onClick={(event) => {
                              event.stopPropagation();
                              onOpenReceipt(receipt.receiptId);
                            }}
                          >
                            {receipt.branchName}
                          </button>
                        </TableCell>
                        <TableCell
                          className={`${reportCellClass} whitespace-nowrap text-slate-300`}
                        >
                          {formatHumanDate(receipt.periodStart)}
                        </TableCell>
                        <TableCell
                          className={`${reportCellClass} whitespace-nowrap text-slate-300`}
                        >
                          {formatHumanDate(receipt.periodEnd)}
                        </TableCell>
                        <TableCell
                          className={`${reportCellClass} whitespace-nowrap text-slate-300`}
                        >
                          {formatHumanDate(receipt.receivedDate)}
                        </TableCell>
                        <TableCell
                          className={`${reportCellClass} text-right font-mono font-semibold text-white`}
                        >
                          {formatMXN(receipt.receivedTotal)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </>
        )}
      </div>
    </Alert>
  );
};

export default function ReceivedMoneyReportSection({
  reportQuery,
  branchIds,
  branchesLoading,
  dates,
  onDatesChange,
  excludeChicken,
  onExcludeChickenChange,
  onOpenReceipt,
}: Props) {
  const [expandedBranchId, setExpandedBranchId] = useState<number | null>(null);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const toggleBranch = (branchId: number) =>
    setExpandedBranchId((current) => (current === branchId ? null : branchId));
  const report = reportQuery.data;
  const businessUnits = report?.businessUnits ?? [];
  const totalsByUnit = useMemo(
    () =>
      new Map(
        (report?.totalsByBusinessUnit ?? []).map((total) => [
          receivedMoneyUnitKey(total),
          total.receivedCash,
        ]),
      ),
    [report],
  );

  const handleExport = async () => {
    if (!report || reportQuery.isFetching || isExporting) return;
    if (report.rows.length === 0 && report.omittedNoBreakdownReceipts === 0) {
      return;
    }
    setIsExporting(true);
    setExportError(null);
    try {
      await exportReceivedMoneyReport(report);
    } catch {
      setExportError("No se pudo generar el archivo Excel. Intenta de nuevo.");
    } finally {
      setIsExporting(false);
    }
  };

  const hasRows = (report?.rows.length ?? 0) > 0;
  const canExport = hasRows || (report?.omittedNoBreakdownReceipts ?? 0) > 0;

  if (branchesLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (branchIds.length === 0) {
    return (
      <Alert color="info">No hay sucursales disponibles para analizar.</Alert>
    );
  }

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
        <div className="mb-3">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-white">
              Dinero recibido
            </h2>
            {excludeChicken && (
              <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
                Sin pollo
              </span>
            )}
            <InfoTip title="Dinero recibido" align="left">
              <span className="block">
                Muestra el dinero recibido por sucursal. Hay una fila por
                sucursal: si en el rango hay varias recepciones, los montos se
                suman, Cuentas desde y Cuentas hasta abarcan del primer al
                último periodo y Recibido el lista todas las fechas de
                recepción.
              </span>
            </InfoTip>
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Una fila por sucursal. El filtro usa la fecha de recepción; el
            periodo de cuentas puede ser anterior.
          </p>
        </div>

        <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
          <div
            className="min-w-0 flex-1"
            data-testid="received-report-date-filter"
          >
            <span className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-400">
              Fecha de recepción
              <InfoTip title="Fecha de recepción">
                Filtra por el día en que llegó el dinero a la oficina, no por el
                periodo de ventas que cubre. Por defecto se muestran los últimos
                7 días completos.
              </InfoTip>
            </span>
            <DateRangeControls
              value={dates}
              onChange={onDatesChange}
              pinnedPresets={REPORT_DATE_PRESETS}
            />
          </div>
          <div
            className="flex flex-wrap items-center justify-between gap-3 lg:flex-col lg:items-end lg:justify-start lg:gap-2 lg:pb-1"
            data-testid="received-report-actions"
          >
            <div className="flex items-center gap-2">
              <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-200">
                <Checkbox
                  checked={excludeChicken}
                  onChange={(event) =>
                    onExcludeChickenChange(event.target.checked)
                  }
                />
                Sin pollo
              </label>
              <InfoTip title="Reporte sin pollo" align="left">
                Quita la columna POLLO y su monto del total. Las recepciones sin
                desglose que incluyen pollo se omiten porque no se puede separar
                cuánto corresponde a pollo y se listan en el aviso del reporte.
              </InfoTip>
            </div>
            <div className="flex items-center gap-2">
              {reportQuery.isFetching && !reportQuery.isLoading && (
                <span role="status" aria-label="Actualizando reporte">
                  <Spinner size="sm" />
                </span>
              )}
              <Button
                color="gray"
                size="sm"
                onClick={() => void handleExport()}
                disabled={
                  !canExport ||
                  reportQuery.isFetching ||
                  reportQuery.isLoading ||
                  isExporting
                }
              >
                <HiDownload className="mr-2 h-4 w-4" />
                {isExporting ? "Exportando..." : "Exportar Excel"}
              </Button>
            </div>
          </div>
        </div>
      </section>

      {exportError && <Alert color="failure">{exportError}</Alert>}

      {reportQuery.isError && (
        <Alert color="failure">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>No se pudo cargar el dinero recibido.</span>
            <Button
              size="xs"
              color="gray"
              onClick={() => void reportQuery.refetch()}
            >
              Reintentar
            </Button>
          </div>
        </Alert>
      )}

      {!reportQuery.isError && reportQuery.isLoading && (
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      )}

      {!reportQuery.isError && report && (
        <>
          {report.omittedNoBreakdownReceipts > 0 && (
            <OmittedReceiptsWarning
              key={`${report.omittedNoBreakdownReceipts}:${report.omittedNoBreakdownTotal}:${(report.omittedReceipts ?? []).map((receipt) => receipt.receiptId).join(",")}`}
              count={report.omittedNoBreakdownReceipts}
              total={report.omittedNoBreakdownTotal}
              receipts={report.omittedReceipts ?? []}
              onOpenReceipt={onOpenReceipt}
            />
          )}

          {!hasRows ? (
            <div className="rounded-2xl border border-slate-800 p-8 text-center text-sm text-slate-400">
              {report.omittedNoBreakdownReceipts > 0
                ? "No hay dinero recibido incluido en este reporte; las recepciones del rango se omitieron en Sin pollo."
                : "No hay dinero recibido en el rango seleccionado."}
            </div>
          ) : (
            <section className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
              <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
                <span className="inline-flex items-center gap-1">
                  Cuentas desde / hasta
                  <InfoTip title="Cuentas desde y hasta" align="left">
                    Periodo de ventas que cubre el dinero recibido. Si hay
                    varias recepciones por sucursal, abarca del primer inicio al
                    último fin.
                  </InfoTip>
                </span>
                <span className="inline-flex items-center gap-1">
                  Recibido el
                  <InfoTip title="Fechas de recepción" align="left">
                    Días en que llegó el dinero. Con varias recepciones se
                    muestra la primera fecha y +N; pasa el cursor, enfoca o toca
                    +N para ver todas las fechas.
                  </InfoTip>
                </span>
                <span className="inline-flex items-center gap-1">
                  Total y desglose
                  <InfoTip title="Total recibido y desglose" align="left">
                    Total recibido incluye todas las recepciones de la sucursal.
                    Las celdas con — indican recepciones sin desglose por unidad
                    de negocio; Sin desglose o Desglose parcial señalan que
                    falta el detalle de una o más recepciones, pero su monto sí
                    está en el total.
                  </InfoTip>
                </span>
              </div>
              <div className="overflow-x-auto">
                <Table>
                  <TableHead>
                    <TableRow>
                      <TableHeadCell className={reportHeadCellClass}>
                        Sucursal
                      </TableHeadCell>
                      {businessUnits.map((unit) => (
                        <TableHeadCell
                          key={receivedMoneyUnitKey(unit)}
                          className={`${reportHeadCellClass} text-right`}
                        >
                          {unit.businessUnitName}
                        </TableHeadCell>
                      ))}
                      <TableHeadCell
                        className={`${reportHeadCellClass} text-right`}
                      >
                        Total recibido
                      </TableHeadCell>
                      <TableHeadCell className={reportHeadCellClass}>
                        Cuentas desde
                      </TableHeadCell>
                      <TableHeadCell className={reportHeadCellClass}>
                        Cuentas hasta
                      </TableHeadCell>
                      <TableHeadCell className={reportHeadCellClass}>
                        Recibido el
                      </TableHeadCell>
                    </TableRow>
                  </TableHead>
                  <TableBody className="divide-y divide-slate-800">
                    {report.rows.map((row) => {
                      const label = breakdownLabel(row);
                      const rowReceipts = row.receipts ?? [];
                      const affectedReceipts = rowReceipts.filter(
                        (receipt) => receipt.breakdownStatus !== "COMPLETE",
                      );
                      const expanded = expandedBranchId === row.branchId;
                      const openBreakdown = (
                        event: MouseEvent<HTMLButtonElement>,
                      ) => {
                        event.stopPropagation();
                        if (affectedReceipts.length === 1) {
                          onOpenReceipt(affectedReceipts[0].receiptId);
                          return;
                        }
                        setExpandedBranchId(row.branchId);
                      };
                      return (
                        <Fragment key={row.branchId}>
                          <TableRow
                            className={`cursor-pointer transition-colors hover:bg-slate-900/40 ${
                              expanded ? "bg-slate-900/30" : ""
                            }`}
                            onClick={(event) => {
                              if (
                                (event.target as HTMLElement).closest(
                                  "button,a",
                                )
                              ) {
                                return;
                              }
                              toggleBranch(row.branchId);
                            }}
                          >
                            <TableCell
                              className={`${reportCellClass} font-medium text-slate-100`}
                            >
                              <button
                                type="button"
                                className="flex items-center gap-2 text-left font-medium text-slate-100 hover:text-white focus:ring-1 focus:ring-cyan-400 focus:outline-none"
                                aria-expanded={expanded}
                                aria-label={`${expanded ? "Ocultar" : "Ver"} recepciones de ${row.branchName}`}
                                onClick={(event) => {
                                  event.stopPropagation();
                                  toggleBranch(row.branchId);
                                }}
                              >
                                {expanded ? (
                                  <HiChevronUp
                                    className="h-4 w-4 text-slate-400"
                                    aria-hidden
                                  />
                                ) : (
                                  <HiChevronDown
                                    className="h-4 w-4 text-slate-400"
                                    aria-hidden
                                  />
                                )}
                                {row.branchName}
                              </button>
                            </TableCell>
                            {businessUnits.map((unit) => {
                              const amount = amountForUnit(row, unit);
                              return (
                                <TableCell
                                  key={`${receivedMoneyUnitKey(unit)}-${row.branchId}`}
                                  className={`${reportCellClass} text-right font-mono text-slate-300`}
                                >
                                  {amount == null ? "—" : formatMXN(amount)}
                                </TableCell>
                              );
                            })}
                            <TableCell
                              className={`${reportCellClass} text-right`}
                            >
                              <div className="flex flex-col items-end">
                                <span className="font-mono font-semibold text-white">
                                  {formatMXN(row.receivedTotal)}
                                </span>
                                {label &&
                                  (affectedReceipts.length > 0 ? (
                                    <button
                                      type="button"
                                      className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold tracking-wide text-amber-300 uppercase underline decoration-amber-400/60 underline-offset-2 hover:text-amber-200 focus:ring-1 focus:ring-amber-400 focus:outline-none"
                                      aria-label={breakdownActionLabel(
                                        label,
                                        affectedReceipts.length,
                                      )}
                                      onClick={openBreakdown}
                                    >
                                      {label}
                                      <HiChevronRight
                                        className="h-3 w-3"
                                        aria-hidden
                                      />
                                    </button>
                                  ) : (
                                    <span className="text-[10px] font-medium tracking-wide text-amber-300 uppercase">
                                      {label}
                                    </span>
                                  ))}
                              </div>
                            </TableCell>
                            <TableCell
                              className={`${reportCellClass} whitespace-nowrap text-slate-300`}
                            >
                              {formatHumanDate(row.periodStart)}
                            </TableCell>
                            <TableCell
                              className={`${reportCellClass} whitespace-nowrap text-slate-300`}
                            >
                              {formatHumanDate(row.periodEnd)}
                            </TableCell>
                            <TableCell
                              className={`${reportCellClass} text-slate-300`}
                            >
                              <ReceivedDatesCell dates={row.receivedDates} />
                            </TableCell>
                          </TableRow>
                          {expanded && (
                            <TableRow className="bg-slate-900/30 hover:bg-transparent">
                              <TableCell
                                colSpan={businessUnits.length + 5}
                                className="p-0"
                              >
                                <BranchReceiptsPanel
                                  row={row}
                                  onOpenReceipt={onOpenReceipt}
                                />
                              </TableCell>
                            </TableRow>
                          )}
                        </Fragment>
                      );
                    })}
                    <TableRow className="bg-slate-900/80">
                      <TableCell
                        className={`${reportCellClass} font-semibold text-white`}
                      >
                        Total
                      </TableCell>
                      {businessUnits.map((unit) => (
                        <TableCell
                          key={`total-${receivedMoneyUnitKey(unit)}`}
                          className={`${reportCellClass} text-right font-mono font-semibold text-white`}
                        >
                          {formatMXN(
                            totalsByUnit.get(receivedMoneyUnitKey(unit)) ?? 0,
                          )}
                        </TableCell>
                      ))}
                      <TableCell
                        className={`${reportCellClass} text-right font-mono font-semibold text-white`}
                      >
                        {formatMXN(report.totalReceived)}
                      </TableCell>
                      <TableCell colSpan={3} className={reportCellClass} />
                    </TableRow>
                  </TableBody>
                </Table>
              </div>
              <p className="mt-3 text-[11px] text-slate-400">
                Las celdas con — indican recepciones sin desglose o desglose
                parcial por unidad de negocio; su monto sí está incluido en
                Total recibido. Hay una fila por sucursal: Cuentas desde y
                Cuentas hasta abarcan del primer al último periodo y Recibido el
                lista todas las fechas de recepción. El filtro usa la fecha de
                recepción.
                {excludeChicken
                  ? " En el reporte sin pollo se excluye la columna POLLO y su monto del total; las recepciones sin desglose que incluyen pollo se omiten y se listan en el aviso."
                  : ""}{" "}
                Haz clic en una sucursal para ver sus recepciones o en una
                alerta de desglose para abrir la recepción que necesita
                revisión.
              </p>
            </section>
          )}
        </>
      )}
    </div>
  );
}
