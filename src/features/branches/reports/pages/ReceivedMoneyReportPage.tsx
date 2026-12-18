import { useEffect, useMemo, useRef, useState } from "react";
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
import { useSearchParams } from "react-router-dom";
import BranchMultiSelect from "@/components/BranchMultiSelect";
import DateRangeControls from "@/components/DateRangeControls";
import ExcludedBranchesNote from "@/components/ExcludedBranchesNote";
import { InfoTip } from "@/components/InfoTip";
import { useReportBranches } from "@/features/branches/branch/reportBranches.queries";
import { useReceivedMoneyReport } from "@/features/branches/cash-receipts/api/cashReceipts.queries";
import type {
  ReceivedMoneyBusinessUnit,
  ReceivedMoneyReportRow,
} from "@/features/branches/cash-receipts/types";
import { formatHumanDate, toLocalDateString } from "@/utils/date.utils";
import {
  REPORT_DATE_PRESETS,
  type DateRange,
} from "@/utils/dateRangePresets";
import { formatMXN } from "@/utils/moneyNumbers";
import { buildScopeSearch, parseScopeParams } from "@/utils/scopeParams";
import {
  defaultReceivedMoneyRange,
  exportReceivedMoneyReport,
  receivedMoneyUnitKey,
} from "../utils/receivedMoneyReport";

const isExcludeChickenParam = (value: string | null): boolean =>
  value === "1" || value === "true";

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

export default function ReceivedMoneyReportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    branches,
    excluded,
    isLoading: branchesLoading,
  } = useReportBranches();
  const [selectedBranchIds, setSelectedBranchIds] = useState<number[]>([]);
  const [dates, setDates] = useState<DateRange>(() =>
    defaultReceivedMoneyRange(),
  );
  const [excludeChicken, setExcludeChicken] = useState<boolean>(() =>
    isExcludeChickenParam(searchParams.get("excludeChicken")),
  );
  const scopeInitialized = useRef(false);

  useEffect(() => {
    if (scopeInitialized.current || branchesLoading) return;
    scopeInitialized.current = true;
    if (branches.length === 0) return;
    const scope = parseScopeParams(
      searchParams,
      branches.map((branch) => branch.id),
    );
    if (scope.branchIds.length > 0) {
      setSelectedBranchIds(scope.branchIds);
    }
    if (scope.start && scope.end) {
      setDates({ start: scope.start, end: scope.end });
    }
  }, [branches, branchesLoading, searchParams]);

  const effectiveBranchIds = useMemo(
    () =>
      selectedBranchIds.length > 0
        ? selectedBranchIds
        : branches.map((branch) => branch.id),
    [branches, selectedBranchIds],
  );
  const fromIso = toLocalDateString(dates.start);
  const toIso = toLocalDateString(dates.end);
  const reportQuery = useReceivedMoneyReport(
    effectiveBranchIds,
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

  const updateSearch = (
    branchIds: number[],
    nextDates: DateRange,
    nextExcludeChicken: boolean,
  ) => {
    const params = new URLSearchParams(
      buildScopeSearch(branchIds, nextDates.start, nextDates.end),
    );
    if (branchIds.length === 0) params.delete("branches");
    params.set("tab", "dinero-recibido");
    if (nextExcludeChicken) {
      params.set("excludeChicken", "1");
    } else {
      params.delete("excludeChicken");
    }
    setSearchParams(params, { replace: true });
  };

  const handleBranchesChange = (branchIds: number[]) => {
    setSelectedBranchIds(branchIds);
    updateSearch(branchIds, dates, excludeChicken);
  };

  const handleDatesChange = (nextDates: DateRange) => {
    setDates(nextDates);
    updateSearch(selectedBranchIds, nextDates, excludeChicken);
  };

  const handleExcludeChickenChange = (checked: boolean) => {
    setExcludeChicken(checked);
    updateSearch(selectedBranchIds, dates, checked);
  };

  const handleExport = () => {
    if (!report || report.rows.length === 0 || reportQuery.isFetching) return;
    exportReceivedMoneyReport(report);
  };

  const hasRows = (report?.rows.length ?? 0) > 0;

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="text-2xl font-semibold text-white">
            Dinero recibido
          </h1>
          {excludeChicken && (
            <span className="rounded-full border border-amber-500/40 bg-amber-500/10 px-2 py-0.5 text-[11px] font-medium text-amber-200">
              Sin pollo
            </span>
          )}
        </div>
        <p className="text-sm text-gray-400">
          Dinero recibido por sucursal en el rango de fechas de recepción. Cada
          fila muestra el periodo de cuentas que cubre y la fecha en que se
          recibió.
        </p>
        <ExcludedBranchesNote excluded={excluded} className="mt-2" />
      </div>

      {branchesLoading ? (
        <div className="flex justify-center py-12">
          <Spinner size="lg" />
        </div>
      ) : branches.length === 0 ? (
        <Alert color="info">
          No hay sucursales disponibles para analizar.
        </Alert>
      ) : (
        <>
          <section className="rounded-2xl border border-gray-800 bg-gray-950/60 p-4">
            <div className="flex flex-wrap items-end gap-3">
              <div className="min-w-64">
                <BranchMultiSelect
                  branches={branches}
                  selected={selectedBranchIds}
                  onChange={handleBranchesChange}
                />
              </div>
              <div>
                <p className="mb-1 text-xs font-medium text-gray-400">
                  Fecha de recepción
                </p>
                <DateRangeControls
                  value={dates}
                  onChange={handleDatesChange}
                  pinnedPresets={REPORT_DATE_PRESETS}
                />
              </div>
              <div className="flex items-center gap-2 pb-1">
                <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-200">
                  <Checkbox
                    checked={excludeChicken}
                    onChange={(event) =>
                      handleExcludeChickenChange(event.target.checked)
                    }
                  />
                  Sin pollo
                </label>
                <InfoTip title="Reporte sin pollo" align="left">
                  Quita la columna POLLO y su monto del total. Las recepciones
                  sin desglose que incluyen pollo se omiten porque no se puede
                  separar cuánto corresponde a pollo.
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
                <div className="rounded-2xl border border-gray-800 p-8 text-center text-sm text-gray-400">
                  No hay dinero recibido en el rango seleccionado.
                </div>
              ) : (
                <section className="rounded-2xl border border-gray-800 bg-gray-950/60 p-4">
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
                      <TableBody className="divide-y divide-gray-800">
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
                                    className="text-right font-mono text-gray-300"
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
                              <TableCell className="whitespace-nowrap text-gray-300">
                                {formatHumanDate(row.periodStart)}
                              </TableCell>
                              <TableCell className="whitespace-nowrap text-gray-300">
                                {formatHumanDate(row.periodEnd)}
                              </TableCell>
                              <TableCell className="text-gray-300">
                                {row.receivedDates
                                  .map((date) => formatHumanDate(date))
                                  .join(", ")}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                        <TableRow className="bg-gray-900/80">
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
                  <p className="mt-3 text-[11px] text-gray-500">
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
        </>
      )}
    </div>
  );
}
