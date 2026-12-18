import { useEffect, useMemo, useRef, useState } from "react";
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
import { HiDownload } from "react-icons/hi";
import DateRangeControls from "@/components/DateRangeControls";
import { InfoTip } from "@/components/InfoTip";
import {
  REPORT_DATE_PRESETS,
  type DateRange,
} from "@/utils/dateRangePresets";
import { formatHumanDate, toLocalDateString } from "@/utils/date.utils";
import { formatMXN } from "@/utils/moneyNumbers";
import { useReceivedMoneyReport } from "../api/cashReceipts.queries";
import type {
  ReceivedMoneyBusinessUnit,
  ReceivedMoneyReportRow,
} from "../types";
import {
  exportReceivedMoneyReport,
  receivedMoneyUnitKey,
} from "../utils/receivedMoneyReport";

interface Props {
  branchIds: number[];
  branchesLoading: boolean;
  dates: DateRange;
  onDatesChange: (range: DateRange) => void;
  excludeChicken: boolean;
  onExcludeChickenChange: (excludeChicken: boolean) => void;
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

export default function ReceivedMoneyReportSection({
  branchIds,
  branchesLoading,
  dates,
  onDatesChange,
  excludeChicken,
  onExcludeChickenChange,
}: Props) {
  const fromIso = toLocalDateString(dates.start);
  const toIso = toLocalDateString(dates.end);
  const reportQuery = useReceivedMoneyReport(
    branchIds,
    fromIso,
    toIso,
    excludeChicken,
  );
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

  const handleExport = () => {
    if (!report || report.rows.length === 0 || reportQuery.isFetching) return;
    exportReceivedMoneyReport(report);
  };

  const hasRows = (report?.rows.length ?? 0) > 0;

  if (branchesLoading) {
    return (
      <div className="flex justify-center py-12">
        <Spinner size="lg" />
      </div>
    );
  }

  if (branchIds.length === 0) {
    return (
      <Alert color="info">
        No hay sucursales disponibles para analizar.
      </Alert>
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

        <div className="flex flex-wrap items-end gap-3">
          <div>
            <span className="mb-1 flex items-center gap-1 text-xs font-medium text-slate-400">
              Fecha de recepción
              <InfoTip title="Fecha de recepción">
                Filtra por el día en que llegó el dinero a la oficina, no por
                el periodo de ventas que cubre. Por defecto se muestran los
                últimos 7 días completos.
              </InfoTip>
            </span>
            <DateRangeControls
              value={dates}
              onChange={onDatesChange}
              pinnedPresets={REPORT_DATE_PRESETS}
            />
          </div>
          <div className="flex items-center gap-2 pb-1">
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
              cuánto corresponde a pollo.
            </InfoTip>
          </div>
          <div className="ml-auto flex items-center gap-2 pb-1">
            {reportQuery.isFetching && !reportQuery.isLoading && (
              <span role="status" aria-label="Actualizando reporte">
                <Spinner size="sm" />
              </span>
            )}
            <Button
              color="gray"
              size="sm"
              onClick={handleExport}
              disabled={
                !hasRows || reportQuery.isFetching || reportQuery.isLoading
              }
            >
              <HiDownload className="mr-2 h-4 w-4" />
              Exportar Excel
            </Button>
          </div>
        </div>
      </section>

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
                <Alert color="warning">
                  Se omitieron {report.omittedNoBreakdownReceipts}{" "}
                  {report.omittedNoBreakdownReceipts === 1
                    ? "recepción"
                    : "recepciones"}{" "}
                  sin desglose que incluyen pollo (
                  {formatMXN(report.omittedNoBreakdownTotal)} recibidos) porque
                  no se puede separar el monto de pollo.
                </Alert>
              )}

              {!hasRows ? (
                <div className="rounded-2xl border border-slate-800 p-8 text-center text-sm text-slate-400">
                  No hay dinero recibido en el rango seleccionado.
                </div>
              ) : (
                <section className="rounded-2xl border border-slate-800 bg-slate-950/60 p-4">
                  <div className="mb-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      Cuentas desde / hasta
                      <InfoTip title="Cuentas desde y hasta" align="left">
                        Periodo de ventas que cubre el dinero recibido. Si hay
                        varias recepciones por sucursal, abarca del primer
                        inicio al último fin.
                      </InfoTip>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      Recibido el
                      <InfoTip title="Fechas de recepción" align="left">
                        Días en que llegó el dinero. Con varias recepciones se
                        muestra la primera fecha y +N; pasa el cursor, enfoca o
                        toca +N para ver todas las fechas.
                      </InfoTip>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      Total y desglose
                      <InfoTip title="Total recibido y desglose" align="left">
                        Total recibido incluye todas las recepciones de la
                        sucursal. Las celdas con — indican recepciones sin
                        desglose por unidad de negocio; Sin desglose o Desglose
                        parcial señalan que falta el detalle de una o más
                        recepciones, pero su monto sí está en el total.
                      </InfoTip>
                    </span>
                  </div>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHead>
                        <TableRow>
                          <TableHeadCell>Sucursal</TableHeadCell>
                          {businessUnits.map((unit) => (
                            <TableHeadCell
                              key={receivedMoneyUnitKey(unit)}
                              className="text-right"
                            >
                              {unit.businessUnitName}
                            </TableHeadCell>
                          ))}
                          <TableHeadCell className="text-right">
                            Total recibido
                          </TableHeadCell>
                          <TableHeadCell>Cuentas desde</TableHeadCell>
                          <TableHeadCell>Cuentas hasta</TableHeadCell>
                          <TableHeadCell>Recibido el</TableHeadCell>
                        </TableRow>
                      </TableHead>
                      <TableBody className="divide-y divide-slate-800">
                        {report.rows.map((row) => {
                          const label = breakdownLabel(row);
                          return (
                            <TableRow key={row.branchId}>
                              <TableCell className="font-medium text-slate-100">
                                {row.branchName}
                              </TableCell>
                              {businessUnits.map((unit) => {
                                const amount = amountForUnit(row, unit);
                                return (
                                  <TableCell
                                    key={`${receivedMoneyUnitKey(unit)}-${row.branchId}`}
                                    className="text-right font-mono text-slate-300"
                                  >
                                    {amount == null ? "—" : formatMXN(amount)}
                                  </TableCell>
                                );
                              })}
                              <TableCell className="text-right">
                                <div className="flex flex-col items-end">
                                  <span className="font-mono font-semibold text-white">
                                    {formatMXN(row.receivedTotal)}
                                  </span>
                                  {label && (
                                    <span className="text-[10px] font-medium tracking-wide text-amber-300 uppercase">
                                      {label}
                                    </span>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-slate-300">
                                {formatHumanDate(row.periodStart)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-slate-300">
                                {formatHumanDate(row.periodEnd)}
                              </TableCell>
                              <TableCell className="text-slate-300">
                                <ReceivedDatesCell dates={row.receivedDates} />
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        <TableRow className="bg-slate-900/80">
                          <TableCell className="font-semibold text-white">
                            Total
                          </TableCell>
                          {businessUnits.map((unit) => (
                            <TableCell
                              key={`total-${receivedMoneyUnitKey(unit)}`}
                              className="text-right font-mono font-semibold text-white"
                            >
                              {formatMXN(
                                totalsByUnit.get(receivedMoneyUnitKey(unit)) ??
                                  0,
                              )}
                            </TableCell>
                          ))}
                          <TableCell className="text-right font-mono font-semibold text-white">
                            {formatMXN(report.totalReceived)}
                          </TableCell>
                          <TableCell colSpan={3} />
                        </TableRow>
                      </TableBody>
                    </Table>
                  </div>
                  <p className="mt-3 text-[11px] text-slate-500">
                    Las celdas con — indican recepciones sin desglose o
                    desglose parcial por unidad de negocio; su monto sí está
                    incluido en Total recibido. Hay una fila por sucursal:
                    Cuentas desde y Cuentas hasta abarcan del primer al último
                    periodo y Recibido el lista todas las fechas de recepción.
                    El filtro usa la fecha de recepción.
                    {excludeChicken
                      ? " En el reporte sin pollo se excluye la columna POLLO y su monto del total."
                      : ""}
                  </p>
                </section>
              )}
        </>
      )}
    </div>
  );
}
