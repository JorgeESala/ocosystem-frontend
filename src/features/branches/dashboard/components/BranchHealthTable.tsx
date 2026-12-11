import {
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeadCell,
  TableRow,
  Tooltip,
} from "flowbite-react";
import { Link, useNavigate } from "react-router-dom";
import { HiExclamationCircle } from "react-icons/hi";
import { InfoTip } from "@/components/InfoTip";
import { deltaPct } from "@/features/branches/reports/utils/consolidatedMetrics";
import DeltaWithValues from "./DeltaWithValues";
import { formatMXN, formatMXNCompact } from "@/utils/moneyNumbers";
import { formatHumanDate } from "@/utils/date.utils";
import type { BranchesDashboardBranchDTO } from "../api/branchesDashboard.types";

interface Props {
  rows: BranchesDashboardBranchDTO[];
  expectedDays: number;
  slug: string;
  startDate?: string;
  endDate?: string;
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
}

const formatQuantity = (value: number) =>
  value.toLocaleString("es-MX", { maximumFractionDigits: 2 });

const reconciliationLabel = (row: BranchesDashboardBranchDTO): string => {
  switch (row.reconciliationStatus) {
    case "MATCH":
      return "Coincide";
    case "DIFFERENCE":
      return `Diferencia ${(row.chickenVariancePct ?? 0).toFixed(1)}%`;
    case "INCOMPLETE":
      return "Incompleta";
    default:
      return "Sin datos";
  }
};

const reconciliationClass = (row: BranchesDashboardBranchDTO): string => {
  switch (row.reconciliationStatus) {
    case "MATCH":
      return "text-emerald-300";
    case "DIFFERENCE":
      return (row.chickenVariancePct ?? 0) >= 5
        ? "text-rose-300"
        : "text-amber-300";
    case "INCOMPLETE":
      return "text-slate-400";
    default:
      return "text-slate-500";
  }
};

const reconciliationMetric = (row: BranchesDashboardBranchDTO): string => {
  if (row.reconciliationStatus !== "DIFFERENCE") return "";
  const quantityVariance = row.quantityVariancePct ?? 0;
  const salesVariance = row.salesVariancePct ?? 0;
  if (quantityVariance > salesVariance) return " · piezas";
  return " · ventas";
};

const ReconciliationTooltip = ({
  row,
  expectedDays,
}: {
  row: BranchesDashboardBranchDTO;
  expectedDays: number;
}) => {
  const comparableSales = row.chickenComparableSales ?? row.chickenSales;
  const batchQuantity = row.chickenBatchQuantity ?? 0;
  const posQuantity = row.chickenPosQuantity ?? 0;
  const missingDates = row.missingPosDates ?? [];

  return (
    <div className="max-w-xs space-y-1 text-left text-xs">
      <p className="font-semibold text-white">Conciliación de pollo</p>
      <p>
        Subir reporte: {formatMXN(row.chickenPosSales)} ·{" "}
        {formatQuantity(posQuantity)} pzas
      </p>
      <p>
        Entradas y Ventas: {formatMXN(comparableSales)} ·{" "}
        {formatQuantity(batchQuantity)} pzas
      </p>
      <p>
        Diferencia: {formatMXN(comparableSales - row.chickenPosSales)} ·{" "}
        {formatQuantity(batchQuantity - posQuantity)} pzas
      </p>
      <p className="text-slate-400">
        Reportes: {row.posDays}/{expectedDays} días · Remesas: {row.chickenDays}{" "}
        días
      </p>
      {missingDates.length > 0 && (
        <p className="font-semibold text-amber-300">
          Falta reporte:{" "}
          {missingDates
            .map((date) => formatHumanDate(date, "short"))
            .join(", ")}
        </p>
      )}
      <p className="text-slate-400">
        {row.reconciliationStatus === "INCOMPLETE"
          ? "Falta una de las dos fuentes para comparar."
          : "Se excluyen remesas de días sin reporte POS."}
      </p>
    </div>
  );
};

export default function BranchHealthTable({
  rows,
  expectedDays,
  slug,
  startDate,
  endDate,
  isLoading = false,
  isError = false,
  onRetry,
}: Props) {
  const navigate = useNavigate();

  const openBranchReport = (branchId: number) => {
    navigate(`/business/${slug}/reports?branch=${branchId}`);
  };

  const reconciliationTo = (branchId: number) => {
    const params = new URLSearchParams();
    params.set("branches", String(branchId));
    if (startDate) params.set("start", startDate);
    if (endDate) params.set("end", endDate);
    return `/business/${slug}/profit?${params.toString()}#conciliacion-pollo`;
  };
  if (isError) {
    return (
      <section className="rounded-2xl border border-rose-900/60 bg-rose-950/30 p-5">
        <div className="flex items-start gap-3">
          <HiExclamationCircle className="mt-0.5 h-5 w-5 flex-shrink-0 text-rose-300" />
          <div className="flex-1">
            <p className="text-sm font-semibold text-rose-100">
              No se pudo cargar el estado de las sucursales.
            </p>
          </div>
          {onRetry && (
            <Button size="xs" color="failure" onClick={onRetry}>
              Reintentar
            </Button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-900/60">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <h2 className="text-sm font-semibold tracking-wider text-slate-300 uppercase">
          Estado por sucursal
        </h2>
        {isLoading && <span className="text-xs text-slate-500">Cargando…</span>}
      </div>

      {isLoading && rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">
          Cargando estado de sucursales…
        </p>
      ) : rows.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-400">
          Sin sucursales en el periodo.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <Table>
            <TableHead>
              <TableRow>
                <TableHeadCell>Sucursal</TableHeadCell>
                <TableHeadCell>Venta total</TableHeadCell>
                <TableHeadCell>vs anterior</TableHeadCell>
                <TableHeadCell>Pollo</TableHeadCell>
                <TableHeadCell>Otros</TableHeadCell>
                <TableHeadCell>Reportes</TableHeadCell>
                <TableHeadCell>
                  <span className="inline-flex items-center gap-1">
                    Conciliación pollo
                    <InfoTip title="Conciliación de pollo">
                      Compara las ventas y piezas de pollo de Subir reporte
                      contra las registradas en Entradas y Ventas. Se excluyen
                      las remesas de días sin reporte POS. Se considera
                      coincidencia una diferencia de hasta 1% (o 1 pieza).
                    </InfoTip>
                  </span>
                </TableHeadCell>
                <TableHeadCell>Pérdida neta (merma)</TableHeadCell>
              </TableRow>
            </TableHead>
            <TableBody className="divide-y divide-slate-800">
              {rows.map((row) => {
                const missingCount = row.missingPosDates?.length ?? 0;
                return (
                  <TableRow
                    key={row.branchId}
                    className="cursor-pointer bg-transparent hover:bg-slate-800/60"
                    onClick={() => openBranchReport(row.branchId)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openBranchReport(row.branchId);
                      }
                    }}
                    tabIndex={0}
                  >
                    <TableCell className="font-medium text-white">
                      <Link
                        to={`/business/${slug}/reports?branch=${row.branchId}`}
                        className="hover:text-blue-300 hover:underline"
                      >
                        {row.branchName}
                      </Link>
                    </TableCell>
                    <TableCell className="text-slate-200">
                      {formatMXNCompact(row.totalSales)}
                    </TableCell>
                    <TableCell>
                      <DeltaWithValues
                        value={deltaPct(row.totalSales, row.previousTotalSales)}
                        current={row.totalSales}
                        previous={row.previousTotalSales}
                        trimmedDays={
                          row.comparisonTrimmed ? row.trimmedDays : 0
                        }
                        suffix=""
                      />
                      {row.comparisonTrimmed && (
                        <span
                          title="Esta comparativa excluye los días sin reporte y los mismos días de la semana del periodo anterior"
                          className="mt-0.5 block text-[10px] font-semibold text-amber-300"
                        >
                          sin {row.trimmedDays}{" "}
                          {row.trimmedDays === 1 ? "día" : "días"}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-slate-300">
                      {formatMXNCompact(row.chickenSales)}
                    </TableCell>
                    <TableCell className="text-slate-300">
                      {formatMXNCompact(row.otherProductsSales)}
                    </TableCell>
                    <TableCell
                      className={
                        missingCount > 0
                          ? "font-semibold text-amber-300"
                          : "text-slate-300"
                      }
                      title={
                        missingCount > 0
                          ? `Falta el reporte de: ${row.missingPosDates
                              .map((date) => formatHumanDate(date, "long"))
                              .join(", ")}`
                          : undefined
                      }
                    >
                      {row.posDays}/{expectedDays}
                      {missingCount > 0 ? " ⚠" : ""}
                    </TableCell>
                    <TableCell
                      className={`font-medium ${reconciliationClass(row)}`}
                    >
                      <Tooltip
                        content={
                          <ReconciliationTooltip
                            row={row}
                            expectedDays={expectedDays}
                          />
                        }
                        placement="top"
                        className="max-w-xs"
                      >
                        <Link
                          to={reconciliationTo(row.branchId)}
                          onClick={(event) => event.stopPropagation()}
                          onKeyDown={(event) => event.stopPropagation()}
                          className="underline decoration-dotted underline-offset-2"
                          aria-label={`Ver conciliación de ${row.branchName}: ${reconciliationLabel(row)}${reconciliationMetric(row)}`}
                        >
                          {reconciliationLabel(row)}
                        </Link>
                      </Tooltip>
                      {reconciliationMetric(row) && (
                        <span className="ml-1 text-[10px] font-normal text-slate-500">
                          {reconciliationMetric(row)}
                        </span>
                      )}
                      {missingCount > 0 && (
                        <Link
                          to={`/business/${slug}/reports?tab=importar&branch=${row.branchId}`}
                          onClick={(event) => event.stopPropagation()}
                          onKeyDown={(event) => event.stopPropagation()}
                          className="mt-1 block text-[10px] font-semibold text-amber-300 hover:text-amber-200"
                        >
                          Falta {missingCount}{" "}
                          {missingCount === 1 ? "reporte" : "reportes"} · Subir
                        </Link>
                      )}
                    </TableCell>
                    <TableCell className="text-slate-300">
                      {row.mermaLossQuantity.toLocaleString("es-MX", {
                        maximumFractionDigits: 1,
                      })}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
